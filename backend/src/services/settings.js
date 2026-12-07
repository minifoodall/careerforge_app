"use strict";
const store = require("../store");
const audit = require("./audit");
const httpError = require("../util/httpError");

const DEFAULTS = { announcement: { text: "", active: false }, disabledTemplates: [], allowSignups: true };

async function get() {
  const doc = await store.findOne("settings", { _id: "site" });
  return {
    announcement: { ...DEFAULTS.announcement, ...((doc && doc.announcement) || {}) },
    disabledTemplates: (doc && doc.disabledTemplates) || [],
    allowSignups: doc && typeof doc.allowSignups === "boolean" ? doc.allowSignups : true,
  };
}

async function update(admin, patch = {}) {
  const set = {};
  if (patch.announcement) {
    set.announcement = { text: String(patch.announcement.text || "").trim().slice(0, 300), active: !!patch.announcement.active };
  }
  if (Array.isArray(patch.disabledTemplates)) {
    if (!patch.disabledTemplates.every((t) => /^[a-z0-9-]{2,30}$/.test(t))) throw httpError(400, "Unknown template id.");
    set.disabledTemplates = [...new Set(patch.disabledTemplates)].slice(0, 50);
  }
  if (typeof patch.allowSignups === "boolean") set.allowSignups = patch.allowSignups;
  if (!(await store.findOne("settings", { _id: "site" }))) await store.insert("settings", { _id: "site", ...DEFAULTS });
  await store.update("settings", { _id: "site" }, set);
  await audit.log(admin, "settings.update", set);
  return get();
}

module.exports = { get, update };
