"use strict";
/**
 * Tiny document store used by every service.
 *  - MongoDB (through the mongoose connection) when it is reachable
 *  - otherwise in-memory arrays, so the app still runs (data is lost on restart)
 *
 * Filters support plain equality, RegExp values, dotted paths, $or, and the
 * operators $gte $lt $ne $in $exists. Both backends understand exactly this subset.
 */
const crypto = require("crypto");

let mode = "memory";
let db = null;
const mem = new Map();

const newId = () => crypto.randomBytes(12).toString("hex");
const table = (name) => {
  if (!mem.has(name)) mem.set(name, []);
  return mem.get(name);
};
const clone = (v) => (v == null ? v : structuredClone(v));
const get = (doc, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), doc);

function matches(doc, filter = {}) {
  for (const [key, want] of Object.entries(filter)) {
    if (key === "$or") {
      if (!want.some((f) => matches(doc, f))) return false;
      continue;
    }
    const have = get(doc, key);
    if (want instanceof RegExp) {
      if (typeof have !== "string" || !want.test(have)) return false;
    } else if (want && typeof want === "object" && !(want instanceof Date) && !Array.isArray(want)) {
      if ("$gte" in want && !(have >= want.$gte)) return false;
      if ("$lt" in want && !(have < want.$lt)) return false;
      if ("$ne" in want && (want.$ne === null ? have == null : have === want.$ne)) return false; // Mongo: $ne null also excludes missing
      if ("$in" in want && !want.$in.includes(have)) return false;
      if ("$exists" in want && (have !== undefined && have !== null) !== want.$exists) return false;
    } else if (have instanceof Date && want instanceof Date) {
      if (have.getTime() !== want.getTime()) return false;
    } else if (have !== want) return false;
  }
  return true;
}

function sortBy(rows, sort) {
  const [[field, dir] = []] = Object.entries(sort || {});
  if (!field) return rows;
  return rows.sort((a, b) => {
    const x = get(a, field), y = get(b, field);
    return (x > y ? 1 : x < y ? -1 : 0) * dir;
  });
}

/** Memory-mode equivalent of Mongo's exists:false on missing fields. */
const mongoFilter = (filter) => {
  const out = {};
  for (const [k, v] of Object.entries(filter || {})) {
    if (k === "$or") out.$or = v.map(mongoFilter);
    else if (v && typeof v === "object" && "$exists" in v && v.$exists === false) out[k] = { $in: [null] }; // matches missing or null, like memory mode
    else out[k] = v;
  }
  return out;
};

async function connect(uri, log = console) {
  try {
    const mongoose = require("mongoose");
    mongoose.set("strictQuery", true);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    db = mongoose.connection.db;
    await Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("portfolios").createIndex({ slug: 1 }, { unique: true }),
      db.collection("portfolios").createIndex({ owner: 1 }),
    ]).catch((e) => log.warn("Index setup warning:", e.message));
    mode = "mongo";
    log.log(`MongoDB connected (${mongoose.connection.host}:${mongoose.connection.port}/${mongoose.connection.name})`);
  } catch (err) {
    mode = "memory";
    db = null;
    log.warn(`MongoDB not available (${err.message}). Using in-memory storage - data will be lost on restart.`);
  }
  return mode;
}

async function find(name, filter = {}, { sort, skip = 0, limit = 0, projection } = {}) {
  if (db) {
    let cur = db.collection(name).find(mongoFilter(filter), projection ? { projection } : undefined);
    if (sort) cur = cur.sort(sort);
    if (skip) cur = cur.skip(skip);
    if (limit) cur = cur.limit(limit);
    return cur.toArray();
  }
  const rows = sortBy(table(name).filter((d) => matches(d, filter)), sort);
  return rows.slice(skip, limit ? skip + limit : undefined).map(clone);
}

async function findOne(name, filter) {
  if (db) return db.collection(name).findOne(mongoFilter(filter));
  return clone(table(name).find((d) => matches(d, filter)) || null);
}

async function count(name, filter = {}) {
  if (db) return db.collection(name).countDocuments(mongoFilter(filter));
  return table(name).filter((d) => matches(d, filter)).length;
}

async function insert(name, doc) {
  const now = new Date();
  const full = { _id: newId(), createdAt: now, updatedAt: now, ...doc };
  if (db) {
    await db.collection(name).insertOne(full);
    return full;
  }
  const t = table(name);
  if (name === "users" && t.some((u) => u.email === full.email)) throw Object.assign(new Error("duplicate email"), { code: 11000 });
  t.push(clone(full));
  if (name === "auditlog" && t.length > 5000) t.shift();
  return clone(full);
}

/** Set (and optionally unset) fields on the first match; returns the updated doc or null. */
async function update(name, filter, set = {}, unset = []) {
  const $set = { ...set, updatedAt: new Date() };
  if (db) {
    const ops = { $set };
    if (unset.length) ops.$unset = Object.fromEntries(unset.map((k) => [k, ""]));
    const res = await db.collection(name).findOneAndUpdate(mongoFilter(filter), ops, { returnDocument: "after" });
    return res && res.value !== undefined && res.ok !== undefined ? res.value : res;
  }
  const doc = table(name).find((d) => matches(d, filter));
  if (!doc) return null;
  for (const [k, v] of Object.entries($set)) {
    const parts = k.split(".");
    let o = doc;
    for (const p of parts.slice(0, -1)) o = o[p] = o[p] && typeof o[p] === "object" ? o[p] : {};
    o[parts[parts.length - 1]] = clone(v);
  }
  for (const k of unset) delete doc[k];
  return clone(doc);
}

async function remove(name, filter) {
  if (db) return (await db.collection(name).deleteOne(mongoFilter(filter))).deletedCount > 0;
  const t = table(name);
  const i = t.findIndex((d) => matches(d, filter));
  if (i < 0) return false;
  t.splice(i, 1);
  return true;
}

async function removeMany(name, filter) {
  if (db) return (await db.collection(name).deleteMany(mongoFilter(filter))).deletedCount;
  const t = table(name);
  const keep = t.filter((d) => !matches(d, filter));
  const n = t.length - keep.length;
  mem.set(name, keep);
  return n;
}

/** Test helper: wipe memory storage. */
const reset = () => mem.clear();

module.exports = { connect, find, findOne, count, insert, update, remove, removeMany, reset, matches, getMode: () => mode };
