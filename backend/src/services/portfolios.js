"use strict";
const crypto = require("crypto");
const store = require("../store");
const httpError = require("../util/httpError");
const { scoreResume } = require("../ats");
const { recommend } = require("../recommend");
const { sanitizeData } = require("../util/sanitize");
const { sha256 } = require("../auth/crypto");
const vercel = require("./vercel");
const audit = require("./audit");

const SLUG = /^[a-f0-9]{10}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const TEMPLATE = /^[a-z0-9-]{2,30}$/;
const DEFAULT_TEMPLATE = "neon";

const newSlug = () => crypto.randomBytes(5).toString("hex");
const isAdmin = (user) => !!user && user.role === "admin";

/**
 * Who may do what with a portfolio:
 *   owner / admin -> full access
 *   guest who created it before logging in (holds the claim token) -> read only, until they log in and claim it
 */
function accessOf(doc, user, claimToken) {
  if (user && doc.owner && String(doc.owner) === String(user._id)) return "owner";
  if (isAdmin(user)) return "admin";
  if (!doc.owner && claimToken && doc.claimHash && sha256(claimToken) === doc.claimHash) return "guest";
  return null;
}

async function load(id) {
  if (!SLUG.test(String(id))) throw httpError(404, "Portfolio not found.");
  const doc = await store.findOne("portfolios", { slug: String(id) });
  if (!doc) throw httpError(404, "Portfolio not found.");
  return doc;
}

async function loadFor(id, user, claimToken, need = "read") {
  const doc = await load(id);
  const access = accessOf(doc, user, claimToken);
  if (!access) throw httpError(user ? 403 : 401, user ? "This portfolio belongs to another account." : "Log in to open this portfolio.");
  if (need === "write" && access === "guest") throw httpError(401, "Create a free account (or log in) to edit, change templates, download or publish.");
  return { doc, access };
}

const plain = (doc) => ({
  id: doc.slug, template: doc.template, accent: doc.accent || "", data: doc.data, jd: doc.jd || "", source: doc.source || "",
  isPublic: !!doc.isPublic, published: doc.published || null, createdAt: doc.createdAt, updatedAt: doc.updatedAt,
});

/** The doc plus freshly computed analysis, as the editor needs it. */
function present(doc, access, opts = {}) {
  const jd = opts.jd !== undefined ? opts.jd : doc.jd;
  return {
    portfolio: plain(doc),
    access,
    ats: scoreResume(doc.data, { jd, roleId: opts.roleId }),
    recommendations: recommend(doc.data),
    report: doc.report || null,
    storage: store.getMode(),
  };
}

async function create({ data, report, source, user }) {
  const clean = sanitizeData(data);
  const claimToken = user ? null : crypto.randomBytes(24).toString("hex");
  const doc = await store.insert("portfolios", {
    slug: newSlug(), owner: user ? user._id : null, claimHash: claimToken ? sha256(claimToken) : null,
    template: DEFAULT_TEMPLATE, accent: "", data: clean, report, jd: "", source,
    atsScore: scoreResume(clean).total, isPublic: false, published: null,
  });
  await audit.log(user, "portfolio.create", { slug: doc.slug, source });
  return { ...present(doc, user ? "owner" : "guest"), claimToken };
}

async function get(id, user, claimToken, roleId) {
  const { doc, access } = await loadFor(id, user, claimToken);
  return present(doc, access, { roleId });
}

async function update(id, user, body = {}) {
  const { doc, access } = await loadFor(id, user, null, "write");
  const set = {};
  if (body.data !== undefined) {
    set.data = sanitizeData(body.data);
    set.atsScore = scoreResume(set.data, { jd: doc.jd }).total;
  }
  if (body.template !== undefined) {
    if (!TEMPLATE.test(String(body.template))) throw httpError(400, "Unknown template.");
    set.template = body.template;
  }
  if (body.accent !== undefined) {
    if (body.accent && !HEX.test(body.accent)) throw httpError(400, "Accent must be a hex colour like #3366ff.");
    set.accent = body.accent || "";
  }
  if (typeof body.jd === "string") set.jd = body.jd.slice(0, 8000);
  const updated = await store.update("portfolios", { slug: doc.slug }, set);
  return present(updated, access, { roleId: body.roleId });
}

async function analyze(id, user, { jd, roleId } = {}) {
  const { doc, access } = await loadFor(id, user, null, "write");
  jd = typeof jd === "string" ? jd.slice(0, 8000) : "";
  const updated = await store.update("portfolios", { slug: doc.slug }, { jd });
  return present(updated, access, { jd, roleId: typeof roleId === "string" ? roleId : undefined });
}

/** After logging in, a guest takes ownership of the portfolio they created. */
async function claim(id, user, claimToken) {
  const doc = await load(id);
  if (doc.owner) {
    if (String(doc.owner) === String(user._id)) return present(doc, "owner");
    throw httpError(403, "This portfolio already belongs to another account.");
  }
  if (!claimToken || sha256(claimToken) !== doc.claimHash) throw httpError(403, "This link can't be used to claim the portfolio.");
  const updated = await store.update("portfolios", { slug: doc.slug }, { owner: user._id }, ["claimHash"]);
  await audit.log(user, "portfolio.claim", { slug: doc.slug });
  return present(updated, "owner");
}

async function listMine(user) {
  const docs = await store.find("portfolios", { owner: user._id }, { sort: { updatedAt: -1 }, limit: 100 });
  return docs.map((d) => ({
    id: d.slug, template: d.template, name: (d.data || {}).name || "", headline: (d.data || {}).headline || "",
    atsScore: d.atsScore ?? null, isPublic: !!d.isPublic, published: d.published || null, updatedAt: d.updatedAt, createdAt: d.createdAt,
  }));
}

/** Toggle the in-app public link (#/p/<id>). */
async function setPublic(id, user, isPublic) {
  const { doc } = await loadFor(id, user, null, "write");
  const updated = await store.update("portfolios", { slug: doc.slug }, { isPublic: !!isPublic });
  return plain(updated);
}

/** Read-only data for the public page: only when the owner switched the public link on. */
async function publicGet(id) {
  const doc = await load(id).catch(() => null);
  if (!doc || !doc.isPublic) throw httpError(404, "This portfolio isn't public.");
  return { id: doc.slug, template: doc.template, accent: doc.accent || "", data: doc.data };
}

async function publish(id, user, { siteName, html }) {
  const { doc } = await loadFor(id, user, null, "write");
  if (!vercel.configured()) throw httpError(503, "Publishing isn't set up on this server yet (VERCEL_TOKEN is missing). See DEPLOY.md.");
  if (!user.verified && !isAdmin(user)) throw httpError(403, "Verify your email before publishing. Check your inbox, or resend the link from your account page.");
  const name = String(siteName || "").trim().toLowerCase();
  if (!vercel.SITE_NAME.test(name) || name.includes("--")) throw httpError(400, "Site name: 3-48 lowercase letters, numbers and single hyphens, e.g. gunj-portfolio.");
  vercel.checkHtml(html);

  const current = doc.published && doc.published.project;
  if (current !== name) {
    const taken = await store.findOne("portfolios", { "published.project": name });
    if (taken && taken.slug !== doc.slug) throw httpError(409, "That site name is already used by another CareerForge portfolio. Pick another.");
    // Never overwrite a Vercel project this app didn't create (e.g. the owner's real portfolio).
    if (await vercel.projectExists(name)) throw httpError(409, "A site with that name already exists in this Vercel account. Pick another name.");
  }
  const { url, deploymentId } = await vercel.deploy(name, html);
  if (current && current !== name) await vercel.removeProject(current).catch((e) => console.error("Old site removal failed:", e.message));
  const published = { project: name, url, deploymentId, publishedAt: new Date() };
  const updated = await store.update("portfolios", { slug: doc.slug }, { published });
  await audit.log(user, "portfolio.publish", { slug: doc.slug, url });
  return plain(updated);
}

async function unpublish(id, user) {
  const { doc } = await loadFor(id, user, null, "write");
  if (doc.published && doc.published.project) await vercel.removeProject(doc.published.project);
  const updated = await store.update("portfolios", { slug: doc.slug }, { published: null });
  await audit.log(user, "portfolio.unpublish", { slug: doc.slug });
  return plain(updated);
}

async function remove(id, user) {
  const { doc } = await loadFor(id, user, null, "write");
  await removeDoc(doc, user);
  return { ok: true };
}

/** Delete a portfolio and take its published site down (shared with account deletion and admin). */
async function removeDoc(doc, actor) {
  if (doc.published && doc.published.project && vercel.configured()) {
    await vercel.removeProject(doc.published.project).catch((e) => console.error("Site removal failed:", e.message));
  }
  await store.remove("portfolios", { slug: doc.slug });
  await audit.log(actor, "portfolio.delete", { slug: doc.slug });
}

module.exports = { create, get, update, analyze, claim, listMine, setPublic, publicGet, publish, unpublish, remove, removeDoc, accessOf };
