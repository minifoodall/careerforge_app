"use strict";
const store = require("../store");
const { hashPassword, verifyPassword, signToken, verifyToken, oneTimeToken, sha256 } = require("../auth/crypto");
const { sendMail, appUrl } = require("../mail");
const httpError = require("../util/httpError");
const audit = require("./audit");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DAY = 86400000;

const adminEmails = () => (process.env.ADMIN_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
const normEmail = (e) => String(e || "").trim().toLowerCase();

function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < 8 || pw.length > 200 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    throw httpError(400, "Password must be at least 8 characters and contain a letter and a number.");
  }
}

/** What the frontend may see about a user. */
const publicUser = (u) => ({
  id: u._id, email: u.email, name: u.name || "", role: u.role || "user", verified: !!u.verified,
  blocked: !!u.blocked, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt || null,
});

async function sendVerification(user) {
  const { token, hash } = oneTimeToken();
  await store.update("users", { _id: user._id }, { verifyHash: hash, verifyExpires: new Date(Date.now() + DAY) });
  await sendMail({
    to: user.email,
    subject: "Verify your CareerForge email",
    text: `Hi ${user.name || "there"},\n\nConfirm your email address by opening this link (valid for 24 hours):\n${appUrl()}/#/verify/${token}\n\nIf you didn't create a CareerForge account, ignore this email.`,
  });
}

async function signup({ email, password, name }) {
  email = normEmail(email);
  name = String(name || "").trim().slice(0, 80);
  if (!EMAIL_RE.test(email)) throw httpError(400, "Enter a valid email address.");
  if (!name) throw httpError(400, "Enter your name.");
  checkPassword(password);
  if (await store.findOne("users", { email })) throw httpError(409, "An account with this email already exists. Log in instead.");
  let user;
  try {
    user = await store.insert("users", {
      email, name, passwordHash: hashPassword(password), role: adminEmails().includes(email) ? "admin" : "user", verified: false, blocked: false,
    });
  } catch (e) {
    if (e.code === 11000) throw httpError(409, "An account with this email already exists. Log in instead.");
    throw e;
  }
  await sendVerification(user).catch((e) => console.error("Verification email failed:", e.message));
  await audit.log(user, "user.signup", { email });
  return { token: signToken(user._id), user: publicUser(user) };
}

async function login({ email, password }) {
  const user = await store.findOne("users", { email: normEmail(email) });
  if (!user || !verifyPassword(String(password || ""), user.passwordHash)) throw httpError(401, "Wrong email or password.");
  if (user.blocked) throw httpError(403, "This account has been blocked. Contact support.");
  const updated = await store.update("users", { _id: user._id }, { lastLoginAt: new Date() });
  return { token: signToken(user._id), user: publicUser(updated || user) };
}

/** Resolve a bearer token to a user (or null). */
async function userFromToken(token) {
  const id = verifyToken(token);
  if (!id) return null;
  return store.findOne("users", { _id: id });
}

async function verifyEmail(token) {
  const user = await store.findOne("users", { verifyHash: sha256(token) });
  if (!user || !user.verifyExpires || new Date(user.verifyExpires) < new Date()) throw httpError(400, "This verification link is invalid or has expired. Request a new one from your account page.");
  const updated = await store.update("users", { _id: user._id }, { verified: true }, ["verifyHash", "verifyExpires"]);
  return publicUser(updated);
}

async function resendVerification(user) {
  if (user.verified) return { ok: true, alreadyVerified: true };
  await sendVerification(user);
  return { ok: true };
}

/** Always answers ok, so the endpoint can't be used to discover which emails have accounts. */
async function forgotPassword(email) {
  const user = await store.findOne("users", { email: normEmail(email) });
  if (user && !user.blocked) {
    const { token, hash } = oneTimeToken();
    await store.update("users", { _id: user._id }, { resetHash: hash, resetExpires: new Date(Date.now() + 3600000) });
    await sendMail({
      to: user.email,
      subject: "Reset your CareerForge password",
      text: `Hi ${user.name || "there"},\n\nReset your password with this link (valid for 1 hour):\n${appUrl()}/#/reset/${token}\n\nIf you didn't ask for this, ignore this email; your password stays the same.`,
    }).catch((e) => console.error("Reset email failed:", e.message));
  }
  return { ok: true };
}

async function resetPassword(token, password) {
  checkPassword(password);
  const user = await store.findOne("users", { resetHash: sha256(token) });
  if (!user || !user.resetExpires || new Date(user.resetExpires) < new Date()) throw httpError(400, "This reset link is invalid or has expired. Ask for a new one.");
  // a reset link proves the person controls the inbox, so it also verifies the email
  await store.update("users", { _id: user._id }, { passwordHash: hashPassword(password), verified: true }, ["resetHash", "resetExpires"]);
  await audit.log(user, "user.password_reset", {});
  return { ok: true };
}

async function updateProfile(user, { name }) {
  name = String(name || "").trim().slice(0, 80);
  if (!name) throw httpError(400, "Enter your name.");
  return publicUser(await store.update("users", { _id: user._id }, { name }));
}

async function changePassword(user, { current, next }) {
  if (!verifyPassword(String(current || ""), user.passwordHash)) throw httpError(400, "Your current password is wrong.");
  checkPassword(next);
  await store.update("users", { _id: user._id }, { passwordHash: hashPassword(next) });
  return { ok: true };
}

module.exports = {
  signup, login, userFromToken, verifyEmail, resendVerification, forgotPassword, resetPassword, updateProfile, changePassword,
  publicUser, normEmail, verifyPassword,
};
