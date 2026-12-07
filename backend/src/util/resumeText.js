"use strict";

/** Flatten the portfolio schema back into plain text (used by ATS + recommender). */
function resumeText(d) {
  const parts = [d.name, d.headline, d.summary, d.about, (d.skills || []).join(", ")];
  for (const e of d.experience || []) parts.push(e.title, e.company, ...(e.bullets || []));
  for (const p of d.projects || []) parts.push(p.name, (p.tech || []).join(", "), ...(p.bullets || []));
  for (const t of d.training || []) parts.push(t.title, t.org, ...(t.bullets || []));
  for (const e of d.education || []) parts.push(e.degree, e.institution);
  for (const c of d.certifications || []) parts.push(typeof c === "string" ? c : [c.title, c.issuer].filter(Boolean).join(" "));
  parts.push(...(d.achievements || []), ...(d.learning || []));
  for (const c of d.custom || []) parts.push(c.title, ...(c.items || []));
  return parts.filter(Boolean).join("\n");
}

module.exports = { resumeText };
