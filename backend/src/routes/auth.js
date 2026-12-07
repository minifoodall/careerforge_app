"use strict";
const express = require("express");
const auth = require("../services/auth");
const settings = require("../services/settings");
const admin = require("../services/admin");
const { requireUser, rateLimit } = require("../auth/middleware");
const httpError = require("../util/httpError");

const router = express.Router();
const strict = rateLimit(10, 15 * 60 * 1000);
const body = (req) => req.body || {};

router.post("/auth/signup", strict, async (req, res) => {
  if (!(await settings.get()).allowSignups) throw httpError(403, "New sign-ups are paused right now.");
  res.status(201).json(await auth.signup(body(req)));
});
router.post("/auth/login", strict, async (req, res) => res.json(await auth.login(body(req))));
router.get("/auth/me", requireUser, (req, res) => res.json({ user: auth.publicUser(req.user) }));
router.post("/auth/verify", strict, async (req, res) => res.json({ user: await auth.verifyEmail(String(body(req).token || "")) }));
router.post("/auth/resend-verification", requireUser, strict, async (req, res) => res.json(await auth.resendVerification(req.user)));
router.post("/auth/forgot", strict, async (req, res) => res.json(await auth.forgotPassword(body(req).email)));
router.post("/auth/reset", strict, async (req, res) => res.json(await auth.resetPassword(String(body(req).token || ""), body(req).password)));
router.put("/auth/profile", requireUser, async (req, res) => res.json({ user: await auth.updateProfile(req.user, body(req)) }));
router.put("/auth/password", requireUser, strict, async (req, res) => res.json(await auth.changePassword(req.user, body(req))));
router.delete("/auth/account", requireUser, strict, async (req, res) => res.json(await admin.deleteOwnAccount(req.user, body(req).password)));

module.exports = router;
