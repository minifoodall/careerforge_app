"use strict";
/** Password hashing (scrypt) and signed login tokens (JWT, HS256) using only Node's crypto. */
const crypto = require("crypto");

let SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  SECRET = crypto.randomBytes(32).toString("hex");
  if (process.env.NODE_ENV !== "test") console.warn("JWT_SECRET is not set: using a random one, so everyone is logged out when the server restarts. Set JWT_SECRET in .env.");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  const [algo, salt, hash] = String(stored || "").split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const got = crypto.scryptSync(password, salt, 64);
  const want = Buffer.from(hash, "hex");
  return want.length === got.length && crypto.timingSafeEqual(got, want);
}

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const sign = (data) => crypto.createHmac("sha256", SECRET).update(data).digest("base64url");

/** Login token valid for `days` days. Carries only the user id; the user is re-read on every request. */
function signToken(userId, days = 7) {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({ sub: String(userId), exp: Math.floor(Date.now() / 1000) + days * 86400 });
  return `${head}.${body}.${sign(`${head}.${body}`)}`;
}

/** Returns the user id, or null for a bad/expired token. */
function verifyToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const body = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    if (!body.sub || !body.exp || body.exp * 1000 < Date.now()) return null;
    return body.sub;
  } catch (_) {
    return null;
  }
}

/** Random one-time token (sent by email) + its sha256 (stored in the database). */
function oneTimeToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: sha256(token) };
}
const sha256 = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, oneTimeToken, sha256 };
