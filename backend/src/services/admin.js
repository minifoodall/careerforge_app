"use strict";
const store = require("../store");
const httpError = require("../util/httpError");
const audit = require("./audit");
const portfolios = require("./portfolios");
const vercel = require("./vercel");
const { publicUser, verifyPassword } = require("./auth");

const DAY = 86400000;
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const dayKey = (d) => new Date(d).toISOString().slice(0, 10);

/** Dashboard numbers. shortcut: aggregates in Node over all docs; switch to Mongo aggregation pipelines past ~50k portfolios. */
async function stats() {
  const [users, docs, unread, messages] = await Promise.all([
    store.find("users", {}, { projection: { role: 1, verified: 1, blocked: 1, createdAt: 1 } }),
    store.find("portfolios", {}, { projection: { template: 1, createdAt: 1, published: 1, isPublic: 1, atsScore: 1, owner: 1 } }),
    store.count("messages", { read: false }),
    store.count("messages", {}),
  ]);
  const start = new Date(Date.now() - 29 * DAY);
  start.setUTCHours(0, 0, 0, 0);
  const days = Array.from({ length: 30 }, (_, i) => ({ date: dayKey(start.getTime() + i * DAY), signups: 0, portfolios: 0, publishes: 0 }));
  const byDay = new Map(days.map((d) => [d.date, d]));
  const bump = (date, field) => { const row = date && byDay.get(dayKey(date)); if (row) row[field]++; };
  users.forEach((u) => bump(u.createdAt, "signups"));
  docs.forEach((p) => { bump(p.createdAt, "portfolios"); if (p.published) bump(p.published.publishedAt, "publishes"); });

  const templates = {};
  docs.forEach((p) => { templates[p.template] = (templates[p.template] || 0) + 1; });
  const scores = docs.map((p) => p.atsScore).filter((n) => typeof n === "number");
  const buckets = [["0-49", 0, 49], ["50-69", 50, 69], ["70-84", 70, 84], ["85-100", 85, 100]].map(([label, lo, hi]) => ({ label, count: scores.filter((s) => s >= lo && s <= hi).length }));

  return {
    totals: {
      users: users.length, verified: users.filter((u) => u.verified).length, admins: users.filter((u) => u.role === "admin").length,
      blocked: users.filter((u) => u.blocked).length, portfolios: docs.length, guestPortfolios: docs.filter((p) => !p.owner).length,
      published: docs.filter((p) => p.published).length, publicLinks: docs.filter((p) => p.isPublic).length, messages, unread,
    },
    days,
    templates: Object.entries(templates).map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
    ats: { average: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null, buckets },
    storage: store.getMode(),
    publishing: vercel.configured(),
  };
}

async function listUsers({ q = "", page = 1, limit = 25, role } = {}) {
  const filter = {};
  if (q) filter.$or = [{ email: new RegExp(esc(q), "i") }, { name: new RegExp(esc(q), "i") }];
  if (role === "admin" || role === "user") filter.role = role;
  const [rows, total] = await Promise.all([
    store.find("users", filter, { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }),
    store.count("users", filter),
  ]);
  const counts = await Promise.all(rows.map((u) => store.count("portfolios", { owner: u._id })));
  return { items: rows.map((u, i) => ({ ...publicUser(u), portfolios: counts[i] })), total, page, limit };
}

async function updateUser(admin, id, patch = {}) {
  const user = await store.findOne("users", { _id: String(id) });
  if (!user) throw httpError(404, "User not found.");
  const self = String(user._id) === String(admin._id);
  const set = {};
  if (typeof patch.blocked === "boolean") {
    if (self) throw httpError(400, "You can't block your own account.");
    set.blocked = patch.blocked;
  }
  if (patch.role === "admin" || patch.role === "user") {
    if (self && patch.role !== "admin") throw httpError(400, "You can't remove your own admin role.");
    set.role = patch.role;
  }
  if (typeof patch.verified === "boolean") set.verified = patch.verified;
  const updated = await store.update("users", { _id: user._id }, set);
  await audit.log(admin, "admin.user_update", { userId: user._id, email: user.email, ...set });
  return publicUser(updated);
}

/** Delete a user and everything they own (portfolios + their published sites). */
async function deleteUserAndData(actor, user) {
  const owned = await store.find("portfolios", { owner: user._id });
  for (const doc of owned) await portfolios.removeDoc(doc, actor);
  await store.remove("users", { _id: user._id });
  await audit.log(actor, "user.delete", { userId: user._id, email: user.email, portfolios: owned.length });
  return { ok: true, portfolios: owned.length };
}

async function deleteUser(admin, id) {
  const user = await store.findOne("users", { _id: String(id) });
  if (!user) throw httpError(404, "User not found.");
  if (String(user._id) === String(admin._id)) throw httpError(400, "Delete your own account from the Account page instead.");
  return deleteUserAndData(admin, user);
}

/** Self-service account deletion; asks for the password again. */
async function deleteOwnAccount(user, password) {
  if (!verifyPassword(String(password || ""), user.passwordHash)) throw httpError(400, "Your password is wrong.");
  return deleteUserAndData(user, user);
}

async function listPortfolios({ q = "", page = 1, limit = 25, filter: kind } = {}) {
  const filter = {};
  if (q) filter.$or = [{ "data.name": new RegExp(esc(q), "i") }, { "data.email": new RegExp(esc(q), "i") }, { slug: new RegExp("^" + esc(q)) }];
  if (kind === "published") filter.published = { $ne: null };
  if (kind === "public") filter.isPublic = true;
  if (kind === "guest") filter.owner = null;
  const [rows, total] = await Promise.all([
    store.find("portfolios", filter, {
      sort: { updatedAt: -1 }, skip: (page - 1) * limit, limit,
      projection: { slug: 1, owner: 1, template: 1, atsScore: 1, isPublic: 1, published: 1, createdAt: 1, updatedAt: 1, "data.name": 1, "data.headline": 1, "data.email": 1 },
    }),
    store.count("portfolios", filter),
  ]);
  const ownerIds = [...new Set(rows.map((r) => r.owner).filter(Boolean))];
  const owners = await Promise.all(ownerIds.map((id) => store.findOne("users", { _id: id })));
  const emailOf = new Map(owners.filter(Boolean).map((u) => [String(u._id), u.email]));
  return {
    items: rows.map((r) => ({
      id: r.slug, name: (r.data || {}).name || "", headline: (r.data || {}).headline || "", template: r.template, atsScore: r.atsScore ?? null,
      ownerEmail: r.owner ? emailOf.get(String(r.owner)) || "(deleted user)" : null, isPublic: !!r.isPublic, published: r.published || null,
      createdAt: r.createdAt, updatedAt: r.updatedAt,
    })),
    total, page, limit,
  };
}

module.exports = { stats, listUsers, updateUser, deleteUser, deleteOwnAccount, listPortfolios };
