"use strict";
const { userFromToken } = require("../services/auth");
const httpError = require("../util/httpError");

/** Attach req.user when a valid "Authorization: Bearer <token>" header is present. */
async function attachUser(req, _res, next) {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || "");
  if (m) {
    const user = await userFromToken(m[1]);
    if (user && !user.blocked) req.user = user;
  }
  next();
}

const requireUser = (req, _res, next) => next(req.user ? undefined : httpError(401, "Please log in."));
const requireAdmin = (req, _res, next) => next(!req.user ? httpError(401, "Please log in.") : req.user.role !== "admin" ? httpError(403, "Admins only.") : undefined);

/** shortcut: per-process memory counter; use a shared store (e.g. Redis) when running more than one server. */
function rateLimit(max, windowMs) {
  const hits = new Map();
  return (req, _res, next) => {
    const now = Date.now();
    const key = req.ip + req.path;
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 10000) hits.clear();
    next(recent.length > max ? httpError(429, "Too many attempts. Wait a few minutes and try again.") : undefined);
  };
}

module.exports = { attachUser, requireUser, requireAdmin, rateLimit };
