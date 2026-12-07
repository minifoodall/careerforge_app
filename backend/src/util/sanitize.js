"use strict";
const { emptyResume } = require("../parser");

const str = (v, max = 400) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "");
const strList = (v, max = 60, len = 300) => (Array.isArray(v) ? v.map((x) => str(x, len)).filter(Boolean).slice(0, max) : []);
const objList = (v, max, shape) => (Array.isArray(v) ? v.slice(0, max).map(shape).filter((o) => Object.values(o).some((x) => (Array.isArray(x) ? x.length : x))) : []);
const url = (v) => {
  const s = str(v, 400);
  if (!s) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s;
  return /^https?:\/\//i.test(withScheme) ? withScheme : ""; // blocks javascript: and other schemes
};
// profile photo: a small image data-URL (the app resizes before upload) or an https URL
const photo = (v) => {
  if (typeof v !== "string") return "";
  if (/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 400000) return v;
  return url(v);
};

const COPY_KEYS = ["summary", "skills", "projects", "experience", "education", "training", "certifications", "achievements", "learning", "languages", "interests", "contact"];
const SECTION_KEYS = ["summary", "experience", "projects", "skills", "education", "training", "certifications", "achievements", "learning", "languages", "interests"];

/** A certificate can arrive as a plain string (old data) or an object. */
const cert = (c) => (typeof c === "string"
  ? { title: str(c, 200), issuer: "", date: "", link: "" }
  : { title: str(c && c.title, 200), issuer: str(c && c.issuer, 120), date: str(c && c.date, 40), link: url(c && c.link) });

/** Whitelist + clamp user-edited portfolio data so only known fields are stored. */
function sanitizeData(input) {
  const d = input && typeof input === "object" ? input : {};
  const out = emptyResume();
  out.name = str(d.name, 80);
  out.headline = str(d.headline, 140);
  out.email = str(d.email, 120);
  out.phone = str(d.phone, 40);
  out.location = str(d.location, 100);
  out.summary = str(d.summary, 1500);
  out.photo = photo(d.photo);
  out.resumeUrl = url(d.resumeUrl);
  out.availability = str(d.availability, 60);
  out.about = typeof d.about === "string" ? d.about.replace(/\u0000/g, "").trim().slice(0, 6000) : "";
  out.logo = str(d.logo, 40);
  // optional per-section pill label / heading / subtitle overrides
  out.copy = {};
  if (d.copy && typeof d.copy === "object") {
    for (const k of COPY_KEYS) {
      const c = d.copy[k];
      if (!c || typeof c !== "object") continue;
      const v = { pill: str(c.pill, 40), title: str(c.title, 90), subtitle: str(c.subtitle, 200) };
      if (v.pill || v.title || v.subtitle) out.copy[k] = v;
    }
  }
  out.links = objList(d.links, 8, (l) => ({ label: str(l && l.label, 40), url: url(l && l.url) })).filter((l) => l.url);
  out.skillGroups = objList(d.skillGroups, 12, (g) => ({ name: str(g && g.name, 50), items: strList(g && g.items, 40, 40) })).filter((g) => g.items.length);
  out.skills = strList(d.skills, 120, 40);
  if (!out.skills.length) out.skills = out.skillGroups.flatMap((g) => g.items);
  out.experience = objList(d.experience, 20, (e) => ({
    title: str(e && e.title, 100), company: str(e && e.company, 100), location: str(e && e.location, 80),
    start: str(e && e.start, 30), end: str(e && e.end, 30), bullets: strList(e && e.bullets, 12, 400),
  }));
  out.education = objList(d.education, 10, (e) => ({
    degree: str(e && e.degree, 160), institution: str(e && e.institution, 160), location: str(e && e.location, 100),
    start: str(e && e.start, 30), end: str(e && e.end, 30), grade: str(e && e.grade, 40),
  }));
  out.projects = objList(d.projects, 12, (p) => {
    const github = url(p && p.github);
    const live = url(p && (p.live || (!p.github && p.link)));
    return { name: str(p && p.name, 120), year: str(p && p.year, 30), tech: strList(p && p.tech, 15, 40), github, live, link: live || github, bullets: strList(p && p.bullets, 8, 500) };
  });
  out.training = objList(d.training, 10, (t) => ({
    title: str(t && t.title, 140), org: str(t && t.org, 140), start: str(t && t.start, 30), end: str(t && t.end, 30),
    bullets: strList(t && t.bullets, 8, 400), link: url(t && t.link),
  }));
  out.certifications = objList(d.certifications, 30, cert);
  out.achievements = strList(d.achievements, 20, 220);
  out.learning = strList(d.learning, 12, 260);
  out.languages = strList(d.languages, 12, 40);
  out.interests = strList(d.interests, 12, 40);
  out.hidden = (Array.isArray(d.hidden) ? d.hidden : []).filter((k) => SECTION_KEYS.includes(k));
  out.order = [...new Set((Array.isArray(d.order) ? d.order : []).filter((k) => SECTION_KEYS.includes(k)))];
  out.custom = objList(d.custom, 6, (c) => ({ id: str(c && c.id, 20).replace(/[^a-z0-9-]/gi, "") || "c" + Math.random().toString(36).slice(2, 7), title: str(c && c.title, 60), items: strList(c && c.items, 12, 300) }))
    .filter((c) => c.title);
  const months = d.meta && Number.isFinite(Number(d.meta.months)) ? Math.max(0, Math.min(1200, Number(d.meta.months))) : 0;
  out.meta = { months };
  return out;
}

module.exports = { sanitizeData, SECTION_KEYS, COPY_KEYS };
