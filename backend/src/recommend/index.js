"use strict";
const { ROLES } = require("../data/roles");
const { scanSkills, lookup, expandSkills } = require("../data/skills");
const { resumeText } = require("../util/resumeText");
const { buildIdf, vectorize, cosine, tokenize } = require("../util/tfidf");

const RRF_K = 60;

/** Lower-cased set of every skill the person lists or demonstrates. */
function skillSet(data) {
  const set = new Set();
  for (const s of data.skills || []) {
    const k = lookup(s);
    set.add((k ? k.name : s).toLowerCase());
  }
  for (const s of scanSkills(resumeText(data))) set.add(s.toLowerCase());
  return expandSkills(set);
}

const roleDoc = (r) =>
  [r.title, ...r.required.flatMap((s) => [s, s, s]), ...r.nice.flatMap((s) => [s, s]), r.keywords].join(" ");

function levelFor(months) {
  if (months < 12) return { key: "entry", label: "Fresher / Internship", query: "entry level" };
  if (months < 36) return { key: "junior", label: "Junior (1-3 years)", query: "junior" };
  if (months < 72) return { key: "mid", label: "Mid-level (3-6 years)", query: "" };
  return { key: "senior", label: "Senior (6+ years)", query: "senior" };
}

const links = (q) => [
  { label: "LinkedIn", url: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(q)}` },
  { label: "Google Jobs", url: `https://www.google.com/search?q=${encodeURIComponent(q + " jobs")}&ibp=htl;jobs` },
  { label: "Indeed", url: `https://www.indeed.com/jobs?q=${encodeURIComponent(q)}` },
];

/**
 * Rank roles for a person.
 * Two independent rankings are fused with Reciprocal Rank Fusion:
 *   1. weighted skill coverage (required = 1.0, nice-to-have = 0.5)
 *   2. TF-IDF cosine similarity between the CV text and the role description
 * Coverage gets double weight because it is the more reliable signal.
 */
function recommend(data, { limit = 6 } = {}) {
  const have = skillSet(data);
  const text = resumeText(data);
  const months = (data.meta && data.meta.months) || 0;
  const level = levelFor(months);

  const roleTokens = ROLES.map((r) => tokenize(roleDoc(r)));
  const resumeTokens = tokenize(text);
  const idf = buildIdf([...roleTokens, resumeTokens]);
  const rv = vectorize(resumeTokens, idf);

  const rows = ROLES.map((r, i) => {
    const reqHit = r.required.filter((s) => have.has(s.toLowerCase()));
    const niceHit = r.nice.filter((s) => have.has(s.toLowerCase()));
    const denom = r.required.length + r.nice.length * 0.5;
    const coverage = (reqHit.length + niceHit.length * 0.5) / denom;
    return {
      role: r,
      coverage,
      cosine: cosine(rv, vectorize(roleTokens[i], idf)),
      matched: [...reqHit, ...niceHit],
      missingRequired: r.required.filter((s) => !have.has(s.toLowerCase())),
      missingNice: r.nice.filter((s) => !have.has(s.toLowerCase())),
    };
  });

  const rankOf = (key) => {
    const order = [...rows].sort((a, b) => b[key] - a[key]);
    const m = new Map();
    order.forEach((row, idx) => m.set(row, idx + 1));
    return m;
  };
  const rc = rankOf("coverage");
  const rt = rankOf("cosine");
  rows.forEach((row) => {
    row.rrf = 2 / (RRF_K + rc.get(row)) + 1 / (RRF_K + rt.get(row));
  });
  rows.sort((a, b) => b.rrf - a.rrf);

  const shortlist = rows.filter((r) => r.coverage >= 0.15);
  const picked = (shortlist.length >= 3 ? shortlist : rows.slice(0, 3)).slice(0, limit);
  const roles = picked.map((row) => {
    const pct = Math.round(row.coverage * 100);
    const q = [level.query, row.role.title.replace(/\s*\(.*\)/, "")].filter(Boolean).join(" ");
    return {
      id: row.role.id,
      title: row.role.title,
      family: row.role.family,
      matchPercent: pct,
      strength: pct >= 70 ? "Strong match" : pct >= 45 ? "Good match" : pct >= 25 ? "Stretch" : "Early",
      matchedSkills: row.matched,
      missingRequired: row.missingRequired,
      missingNice: row.missingNice.slice(0, 5),
      projectIdeas: row.role.projects,
      searchQuery: q,
      searchLinks: links(q),
    };
  });

  // skills to learn next: most frequent missing-required skills across the top roles
  const freq = new Map();
  roles.slice(0, 3).forEach((r, idx) => r.missingRequired.forEach((s) => freq.set(s, (freq.get(s) || 0) + (3 - idx))));
  if (freq.size < 3) {
    roles.slice(0, 3).forEach((r, idx) => r.missingNice.forEach((s) => freq.set(s, (freq.get(s) || 0) + (3 - idx))));
  }
  const learnNext = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s]) => s);

  return { level: level.label, roles, learnNext };
}

module.exports = { recommend, skillSet, levelFor };
