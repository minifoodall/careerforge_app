"use strict";
const store = require("../store");

/** Record who did what. `actor` is a user doc (or null for the system). */
async function log(actor, action, meta = {}) {
  try {
    await store.insert("auditlog", { actorId: actor ? actor._id : null, actorEmail: actor ? actor.email : "system", action, meta });
  } catch (e) {
    console.error("Audit log failed:", e.message);
  }
}

async function list({ page = 1, limit = 50, action } = {}) {
  const filter = action ? { action: new RegExp("^" + String(action).replace(/[^a-z._]/gi, "")) } : {};
  const [items, total] = await Promise.all([
    store.find("auditlog", filter, { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }),
    store.count("auditlog", filter),
  ]);
  return { items: items.map(({ _id, ...rest }) => ({ id: _id, ...rest })), total, page, limit };
}

module.exports = { log, list };
