"use strict";
const express = require("express");
const admin = require("../services/admin");
const portfolios = require("../services/portfolios");
const settings = require("../services/settings");
const messages = require("../services/messages");
const audit = require("../services/audit");
const { requireAdmin } = require("../auth/middleware");

const router = express.Router();
router.use("/admin", requireAdmin);
const page = (q) => ({ page: Math.max(1, parseInt(q.page, 10) || 1), limit: Math.min(100, Math.max(1, parseInt(q.limit, 10) || 25)) });

router.get("/admin/stats", async (_req, res) => res.json(await admin.stats()));

router.get("/admin/users", async (req, res) => res.json(await admin.listUsers({ ...page(req.query), q: String(req.query.q || ""), role: req.query.role })));
router.patch("/admin/users/:id", async (req, res) => res.json({ user: await admin.updateUser(req.user, req.params.id, req.body || {}) }));
router.delete("/admin/users/:id", async (req, res) => res.json(await admin.deleteUser(req.user, req.params.id)));

router.get("/admin/portfolios", async (req, res) => res.json(await admin.listPortfolios({ ...page(req.query), q: String(req.query.q || ""), filter: req.query.filter })));
router.post("/admin/portfolios/:id/unpublish", async (req, res) => res.json({ portfolio: await portfolios.unpublish(req.params.id, req.user) }));
router.post("/admin/portfolios/:id/private", async (req, res) => res.json({ portfolio: await portfolios.setPublic(req.params.id, req.user, false) }));
router.delete("/admin/portfolios/:id", async (req, res) => res.json(await portfolios.remove(req.params.id, req.user)));

router.get("/admin/messages", async (req, res) => res.json(await messages.list({ ...page(req.query), unread: req.query.unread === "1" })));
router.patch("/admin/messages/:id", async (req, res) => res.json(await messages.setRead(req.params.id, !!(req.body || {}).read)));
router.delete("/admin/messages/:id", async (req, res) => res.json(await messages.remove(req.params.id)));

router.put("/admin/settings", async (req, res) => res.json(await settings.update(req.user, req.body || {})));
router.get("/admin/audit", async (req, res) => res.json(await audit.list({ ...page(req.query), action: req.query.action })));

module.exports = router;
