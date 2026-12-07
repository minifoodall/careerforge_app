"use strict";
/**
 * Publishes a portfolio as its own static site on Vercel through the REST API:
 *   POST /v13/deployments with the page inlined as index.html, target "production".
 * The site gets <project>.vercel.app (or a variant Vercel picks if that name is taken globally).
 * Needs VERCEL_TOKEN (and VERCEL_TEAM_ID when the token belongs to a team).
 */
const httpError = require("../util/httpError");

const API = "https://api.vercel.com";
const SITE_NAME = /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const configured = () => !!process.env.VERCEL_TOKEN;

async function call(method, path, body) {
  const url = new URL(API + path);
  if (process.env.VERCEL_TEAM_ID) url.searchParams.set("teamId", process.env.VERCEL_TEAM_ID);
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${process.env.VERCEL_TOKEN}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw httpError(502, "Could not reach Vercel. Check the server's internet connection.");
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = httpError(res.status === 404 ? 404 : 502, `Vercel: ${(json.error && json.error.message) || res.statusText}`);
    err.vercelStatus = res.status;
    throw err;
  }
  return json;
}

/**
 * Only plain static pages can be published under the owner's Vercel account:
 * no scripts, event handlers, forms, frames or javascript: links (stops phishing pages).
 */
function checkHtml(html) {
  if (typeof html !== "string" || html.length < 50) throw httpError(400, "The page to publish is empty.");
  if (html.length > 4_000_000) throw httpError(413, "The page is too large to publish (max 4 MB). Use a smaller photo.");
  if (/<\s*(script|iframe|form|object|embed|base|meta\s+http-equiv)\b/i.test(html) || /<[^>]*\son[a-z]+\s*=/i.test(html) || /(href|src|action)\s*=\s*["']?\s*javascript:/i.test(html)) {
    throw httpError(400, "Published pages can't contain scripts, forms or embedded frames.");
  }
}

async function projectExists(name) {
  try {
    await call("GET", `/v9/projects/${encodeURIComponent(name)}`);
    return true;
  } catch (e) {
    if (e.vercelStatus === 404) return false;
    throw e;
  }
}

/** Deploy `html` as the production version of project `name`. Returns { url, deploymentId }. */
async function deploy(name, html) {
  const dep = await call("POST", "/v13/deployments?skipAutoDetectionConfirmation=1", {
    name, project: name, target: "production",
    files: [{ file: "index.html", data: html }],
    projectSettings: { framework: null },
  });
  let d = dep;
  for (let i = 0; i < 40 && !["READY", "ERROR", "CANCELED"].includes(d.readyState); i++) {
    await sleep(1500);
    d = await call("GET", `/v13/deployments/${dep.id}`);
  }
  if (d.readyState !== "READY") throw httpError(502, `Vercel deployment did not finish (state: ${d.readyState || "unknown"}). Try again in a minute.`);
  // A portfolio is meant to be public: turn off Vercel's login wall for this project (ignore if not allowed on the plan).
  await call("PATCH", `/v9/projects/${encodeURIComponent(name)}`, { ssoProtection: null }).catch(() => {});
  const domains = await call("GET", `/v9/projects/${encodeURIComponent(name)}/domains`).catch(() => ({ domains: [] }));
  const vercelApp = (domains.domains || []).map((x) => x.name).find((n) => n.endsWith(".vercel.app"));
  return { url: `https://${vercelApp || d.url}`, deploymentId: dep.id };
}

async function removeProject(name) {
  try {
    await call("DELETE", `/v9/projects/${encodeURIComponent(name)}`);
  } catch (e) {
    if (e.vercelStatus !== 404) throw e;
  }
}

module.exports = { configured, checkHtml, projectExists, deploy, removeProject, SITE_NAME };
