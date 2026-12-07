"use strict";
const store = require("../store");
const httpError = require("../util/httpError");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clip = (v, n) => String(v || "").trim().slice(0, n);

async function create({ name, email, subject, message }) {
  const doc = { name: clip(name, 80), email: clip(email, 120).toLowerCase(), subject: clip(subject, 150), message: clip(message, 4000), read: false };
  if (!doc.name || !EMAIL_RE.test(doc.email) || doc.message.length < 5) throw httpError(400, "Please enter your name, a valid email and a message.");
  await store.insert("messages", doc);
  return { ok: true };
}

async function list({ page = 1, limit = 30, unread } = {}) {
  const filter = unread ? { read: false } : {};
  const [items, total] = await Promise.all([
    store.find("messages", filter, { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }),
    store.count("messages", filter),
  ]);
  return { items: items.map(({ _id, ...rest }) => ({ id: _id, ...rest })), total, page, limit };
}

async function setRead(id, read) {
  const doc = await store.update("messages", { _id: String(id) }, { read: !!read });
  if (!doc) throw httpError(404, "Message not found.");
  return { ok: true };
}

async function remove(id) {
  if (!(await store.remove("messages", { _id: String(id) }))) throw httpError(404, "Message not found.");
  return { ok: true };
}

module.exports = { create, list, setRead, remove };
