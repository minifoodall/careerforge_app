"use strict";
/**
 * CareerForge ATS estimator - five scoring layers, 100 points in total.
 *   1. Parsing & contact          20
 *   2. Keyword & skill match      25
 *   3. Experience & impact        25
 *   4. Structure & readability    15
 *   5. Credibility & consistency  15
 *
 * This is a transparent heuristic estimate. Real ATS products (Workday, Greenhouse,
 * Lever, ...) are proprietary and differ from each other, so treat the score as
 * guidance on what to fix, not as a prediction of any specific system.
 */
const { ROLES } = require("../data/roles");
const { scanSkills, lookup, expandSkills } = require("../data/skills");
const { recommend, skillSet } = require("../recommend");
const { resumeText } = require("../util/resumeText");
const { buildIdf, vectorize, cosine, tokenize } = require("../util/tfidf");
const { toDate, monthsBetween } = require("../util/dates");
const { VERBS, FILLER } = require("./verbs");

const r1 = (n) => Math.round(n * 10) / 10;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function check(id, label, ratio, max, tip, detail) {
  ratio = clamp01(ratio);
  const status = ratio >= 0.99 ? "pass" : ratio >= 0.5 ? "warn" : "fail";
  return { id, label, points: r1(ratio * max), max, status, tip: status === "pass" ? "" : tip, detail: detail || "" };
}

const words = (s) => (String(s).match(/\b[\w'+#.-]+\b/g) || []).length;
const firstWord = (b) => (b.replace(/^[^A-Za-z]+/, "").split(/\s+/)[0] || "").toLowerCase().replace(/[^a-z-]/g, "");

function allBullets(d) {
  return [
    ...(d.experience || []).flatMap((e) => e.bullets || []),
    ...(d.projects || []).flatMap((p) => p.bullets || []),
  ].filter((b) => b && b.trim().length > 3);
}

// ---------------------------------------------------------------- layer 1
function layerParsing(d, stats) {
  const hasProfessionalLink = (d.links || []).length > 0;
  const checks = [
    check("name", "Name detected", d.name ? 1 : 0, 3, "Add your full name at the top of the CV."),
    check("email", "Email address", d.email ? 1 : 0, 4, "Add a professional email address in the header."),
    check("phone", "Phone number", d.phone ? 1 : 0, 3, "Add a phone number so recruiters can reach you."),
    check("links", "LinkedIn, GitHub or portfolio link", hasProfessionalLink ? 1 : 0, 4, "Add a LinkedIn or GitHub URL - recruiters check them."),
    check("location", "Location", d.location ? 1 : 0, 2, "Add your city so location filters can match you."),
    check("text", "Readable text content", stats.words / 150, 4, "Very little text was extracted. Use a text-based PDF, not a scanned image.", `${stats.words} words found`),
  ];
  return { id: "parsing", name: "Parsing & contact", blurb: "Can a machine read your CV and reach you?", max: 20, checks };
}

// ---------------------------------------------------------------- layer 2
function layerKeywords(d, text, opts) {
  const have = skillSet(d);
  const checks = [];
  let target = null;
  let missingKeywords = [];
  let matchedKeywords = [];
  let mode = "role";

  const jd = (opts.jd || "").trim();
  if (jd.length > 40) {
    mode = "jd";
    let jdSkills = [...scanSkills(jd)];
    const tf = new Map();
    if (jdSkills.length < 5) {
      for (const t of tokenize(jd)) tf.set(t, (tf.get(t) || 0) + 1);
      const extra = [...tf.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t]) => t);
      jdSkills = [...new Set([...jdSkills, ...extra])];
    }
    const resumeTokens = new Set(tokenize(text));
    const present = (k) => have.has(k.toLowerCase()) || resumeTokens.has(k.toLowerCase());
    const withImplied = expandSkills(have);
    matchedKeywords = jdSkills.filter((k) => present(k) || withImplied.has(k.toLowerCase()));
    missingKeywords = jdSkills.filter((k) => !matchedKeywords.includes(k));
    const cov = jdSkills.length ? matchedKeywords.length / jdSkills.length : 0;

    const rTok = tokenize(text);
    const jTok = tokenize(jd);
    const idf = buildIdf([...ROLES.map((r) => tokenize(r.keywords)), rTok, jTok]);
    const sim = cosine(vectorize(rTok, idf), vectorize(jTok, idf));

    checks.push(check("jd-skills", "Skills and keywords from the job description", cov, 15, `Work these into your CV where truthful: ${missingKeywords.slice(0, 8).join(", ")}.`, `${matchedKeywords.length} of ${jdSkills.length} found`));
    checks.push(check("jd-sim", "Overall wording similarity to the job description", sim / 0.35, 7, "Mirror the job description's own wording in your summary and bullets.", `similarity ${Math.round(sim * 100)}%`));
  } else {
    const rec = recommend(d, { limit: 6 });
    const pick = opts.roleId ? rec.roles.find((r) => r.id === opts.roleId) || null : null;
    const role = pick ? ROLES.find((r) => r.id === pick.id) : ROLES.find((r) => r.id === (rec.roles[0] || {}).id) || ROLES[0];
    target = role.title;
    const reqHit = role.required.filter((s) => have.has(s.toLowerCase()));
    const niceHit = role.nice.filter((s) => have.has(s.toLowerCase()));
    missingKeywords = role.required.filter((s) => !have.has(s.toLowerCase()));
    matchedKeywords = [...reqHit, ...niceHit];
    checks.push(check("req", `Core skills for ${role.title}`, reqHit.length / role.required.length, 15, `Add or evidence: ${missingKeywords.join(", ")}.`, `${reqHit.length} of ${role.required.length} core skills`));
    checks.push(check("nice", "Supporting skills for the role", niceHit.length / Math.max(1, Math.min(6, role.nice.length)), 7, `Consider adding: ${role.nice.filter((s) => !have.has(s.toLowerCase())).slice(0, 5).join(", ")}.`, `${niceHit.length} supporting skills`));
  }
  const listed = (d.skills || []).length;
  checks.push(check("skills-count", "Skills section has enough entries", listed / 8, 3, "List at least 8 relevant skills, grouped by type.", `${listed} listed`));
  return { id: "keywords", name: "Keyword & skill match", blurb: mode === "jd" ? "How well you match the pasted job description." : `How well you match a typical ${target} role.`, max: 25, checks, target, mode, matchedKeywords, missingKeywords };
}

// ---------------------------------------------------------------- layer 3
function layerImpact(d) {
  const bullets = allBullets(d);
  const n = bullets.length;
  const verbHits = bullets.filter((b) => VERBS.has(firstWord(b))).length;
  const numHits = bullets.filter((b) => /\d/.test(b)).length;
  const goodLen = bullets.filter((b) => { const w = words(b); return w >= 8 && w <= 30; }).length;
  const evidence = (d.experience || []).length > 0 ? 1 : Math.min(1, (d.projects || []).filter((p) => (p.bullets || []).length).length / 2);
  const none = n === 0;
  const checks = [
    check("evidence", "Experience or projects shown", evidence, 5, "Add work experience, internships or at least two detailed projects."),
    check("verbs", "Bullets start with strong action verbs", none ? 0 : verbHits / n / 0.7, 8, "Start bullets with verbs like Built, Reduced, Led, Designed - not \"Responsible for\".", `${verbHits} of ${n} bullets`),
    check("numbers", "Bullets include numbers or results", none ? 0 : numHits / n / 0.45, 8, "Quantify results: users, % improvements, time saved, scale.", `${numHits} of ${n} bullets`),
    check("length", "Bullets are concise (8-30 words)", none ? 0 : goodLen / n / 0.8, 4, "Keep each bullet to one or two lines (8-30 words).", `${goodLen} of ${n} bullets`),
  ];
  return { id: "impact", name: "Experience & impact", blurb: "Do your bullets show results, not duties?", max: 25, checks };
}

// ---------------------------------------------------------------- layer 4
function layerStructure(d, stats, text) {
  const sumWords = words(d.summary || "");
  const first = (text.match(/\b(I|my|me|I'm|I've)\b/g) || []).length;
  const filler = (text.match(FILLER) || []).length;
  const long = allBullets(d).filter((b) => words(b) > 40).length;
  const checks = [
    check("sec-work", "Experience or projects section", (d.experience || []).length || (d.projects || []).length ? 1 : 0, 2, "Add an Experience or Projects section."),
    check("sec-edu", "Education section", (d.education || []).length ? 1 : 0, 1.5, "Add an Education section."),
    check("sec-skills", "Skills section", (d.skills || []).length ? 1 : 0, 1.5, "Add a Skills section."),
    check("summary", "Short professional summary", !sumWords ? 0 : sumWords >= 20 && sumWords <= 90 ? 1 : 0.6, 3, sumWords ? "Aim for a 2-3 sentence summary (20-90 words)." : "Add a 2-3 sentence summary at the top.", sumWords ? `${sumWords} words` : ""),
    check("length", "Length is appropriate", stats.words < 250 ? stats.words / 250 : stats.words > 900 ? Math.max(0, 1 - (stats.words - 900) / 600) : 1, 3, stats.words < 250 ? "Your CV looks thin - add detail on projects and results." : "Trim to one or two pages.", `${stats.words} words`),
    check("pronouns", "No first-person pronouns", first === 0 ? 1 : first <= 2 ? 0.5 : 0, 2, "Remove \"I\" and \"my\" - write bullets in implied first person.", first ? `${first} found` : ""),
    check("filler", "No filler phrases", filler === 0 ? 1 : filler <= 2 ? 0.5 : 0, 2, "Replace phrases like \"responsible for\" or \"worked on\" with a concrete action.", filler ? `${filler} found` : ""),
  ];
  if (long) checks[4].tip = (checks[4].tip ? checks[4].tip + " " : "") + `${long} bullet(s) run over 40 words.`;
  return { id: "structure", name: "Structure & readability", blurb: "Is it organised the way recruiters and parsers expect?", max: 15, checks };
}

// ---------------------------------------------------------------- layer 5
function layerCredibility(d) {
  const evidenceText = [
    ...(d.experience || []).flatMap((e) => [e.title, e.company, ...(e.bullets || [])]),
    ...(d.projects || []).flatMap((p) => [p.name, ...(p.tech || []), ...(p.bullets || [])]),
    ...(d.training || []).flatMap((t) => [t.title, t.org, ...(t.bullets || [])]),
    ...(d.certifications || []).map((c) => (typeof c === "string" ? c : [c.title, c.issuer].join(" "))),
  ].join("\n").toLowerCase();
  const listed = (d.skills || []).filter((s) => lookup(s));
  const backed = listed.filter((s) => evidenceText.includes(s.toLowerCase()));
  const ratio = listed.length ? backed.length / listed.length : 0;
  const unbacked = listed.filter((s) => !backed.includes(s));

  const exp = d.experience || [];
  const dated = exp.filter((e) => e.start && e.end);
  const now = new Date();
  const spans = dated.map((e) => [toDate(e.start), toDate(e.end)]).filter(([a, b]) => a && b).sort((x, y) => x[0] - y[0]);
  const futureOrReversed = spans.filter(([a, b]) => a > new Date(now.getFullYear(), now.getMonth() + 1, 1) || b < a).length;
  let bigGaps = 0;
  for (let i = 1; i < spans.length; i++) if (monthsBetween(spans[i - 1][1], spans[i][0]) > 12) bigGaps++;
  const edu = d.education || [];
  const eduOk = edu.length ? edu.filter((e) => (e.end || e.start) && e.grade).length / edu.length : 0;

  const checks = [
    check("evidence", "Listed skills are backed by projects or experience", ratio / 0.5, 6, `Show where you used: ${unbacked.slice(0, 6).join(", ")}.`, `${backed.length} of ${listed.length} skills evidenced`),
    check("dates", "Every job has start and end dates", exp.length ? dated.length / exp.length : 1, 3, "Add dates (Mon YYYY - Mon YYYY) to every role."),
    check("date-sanity", "Dates are in a sensible order", futureOrReversed === 0 ? 1 : 0, 2, "Check for end dates before start dates or future start dates."),
    check("gaps", "No unexplained gaps over 12 months", bigGaps === 0 ? 1 : 0.5, 2, "Briefly explain longer gaps (study, freelance, projects)."),
    check("edu", "Education has years and grades", eduOk, 2, "Add graduation year and CGPA/percentage."),
  ];
  return { id: "credibility", name: "Credibility & consistency", blurb: "Does the evidence back up the claims?", max: 15, checks };
}

// -------------------------------------------------------------------- main

/**
 * @param {object} data  portfolio schema
 * @param {{ jd?: string, roleId?: string }} [opts]
 */
function scoreResume(data, opts = {}) {
  const text = resumeText(data);
  const stats = { words: words(text) };
  const layers = [
    layerParsing(data, stats),
    layerKeywords(data, text, opts),
    layerImpact(data),
    layerStructure(data, stats, text),
    layerCredibility(data),
  ].map((l) => ({ ...l, score: r1(l.checks.reduce((s, c) => s + c.points, 0)) }));

  const total = Math.round(layers.reduce((s, l) => s + l.score, 0));
  const grade = total >= 85 ? "Excellent" : total >= 70 ? "Good" : total >= 50 ? "Needs work" : "Weak";
  const fixes = layers
    .flatMap((l) => l.checks.filter((c) => c.status !== "pass").map((c) => ({ layer: l.name, label: c.label, tip: c.tip, gain: r1(c.max - c.points) })))
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 6);
  const kw = layers[1];
  return {
    total,
    grade,
    layers,
    topFixes: fixes,
    keywords: { mode: kw.mode, target: kw.target, matched: kw.matchedKeywords, missing: kw.missingKeywords },
    stats,
    disclaimer: "Estimate from a transparent rule-set. Real ATS products differ, so use this as a checklist, not a guarantee.",
  };
}

module.exports = { scoreResume };
