"use strict";
const { lookup } = require("../data/skills");

const ALIASES = {
  summary: [
    "summary", "professional summary", "career summary", "profile", "professional profile", "about me", "about",
    "objective", "career objective", "personal statement", "executive summary", "personal profile",
  ],
  experience: [
    "experience", "work experience", "professional experience", "work history", "employment history", "employment",
    "internships", "internship experience", "internship", "career history", "relevant experience", "industry experience",
    "experience and internships", "work experience and internships", "professional background", "internship and experience",
  ],
  education: [
    "education", "academic background", "academic qualifications", "education and training", "educational qualifications",
    "academics", "qualifications", "academic details", "educational background", "academic profile", "education details",
  ],
  skills: [
    "skills", "technical skills", "core competencies", "key skills", "skills and tools", "technologies", "tech stack",
    "technical proficiency", "areas of expertise", "competencies", "tools and technologies", "technical expertise",
    "skill set", "it skills", "professional skills", "tools", "technical skills and tools", "skills and technologies",
    "programming skills", "technical competencies", "skills summary",
  ],
  projects: [
    "projects", "academic projects", "personal projects", "key projects", "selected projects", "project experience",
    "major projects", "side projects", "notable projects", "technical projects", "project work", "projects and research",
  ],
  certifications: [
    "certifications", "certificates", "licenses and certifications", "courses", "certifications and courses",
    "training and certifications", "courses and certifications", "professional certifications",
    "certifications and licenses", "online courses", "training and courses", "certificates and courses",
  ],
  training: ["training", "professional training", "industrial training", "summer training", "trainings", "internships and training"],
  learning: ["currently learning", "learning path", "active learning path", "currently exploring", "upskilling", "currently working on", "learning goals"],
  achievements: [
    "achievements", "awards", "honors", "honours", "awards and achievements", "achievements and awards",
    "accomplishments", "awards and honors", "honors and awards", "extracurricular", "extracurricular activities",
    "activities", "leadership", "positions of responsibility", "volunteering", "volunteer experience",
    "co curricular activities", "leadership and activities", "achievements and extracurriculars", "awards and recognition",
  ],
  languages: ["languages", "language proficiency", "spoken languages", "languages known"],
  interests: ["interests", "hobbies", "hobbies and interests", "interests and hobbies", "personal interests"],
};

const MAP = new Map();
for (const [key, list] of Object.entries(ALIASES)) for (const a of list) MAP.set(a, key);

const clean = (s) =>
  s
    .replace(/&/g, " and ")
    .replace(/[^A-Za-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Key of the section if `line` is *exactly* a section header, else null. */
function headerKey(line) {
  if (!line || line.length > 55 || line.startsWith("• ")) return null;
  return MAP.get(clean(line)) || null;
}

/** "Skills: React, Node" -> { key: "skills", rest: "React, Node" } */
function inlineHeader(line) {
  const m = line.match(/^([A-Za-z &/]{3,40}?)\s*[:：]\s+(\S.*)$/);
  if (!m) return null;
  const key = MAP.get(clean(m[1]));
  return key ? { key, rest: m[2].trim() } : null;
}

/**
 * Split lines into a preamble (header block with name/contact) and sections.
 * Repeated headers of the same kind are merged.
 */
function splitSections(lines) {
  const preamble = [];
  const sections = {};
  let current = null;
  for (const line of lines) {
    const key = headerKey(line);
    if (key) {
      current = key;
      sections[key] = sections[key] || [];
      continue;
    }
    const inl = inlineHeader(line);
    // "Languages: Python, Java" inside a Skills block is a skill category, not the spoken-languages section
    const techRest = inl && inl.key === "languages" && current === "skills" && inl.rest.split(/[,;|]/).some((x) => lookup(x.trim()));
    if (inl && !techRest) {
      current = inl.key;
      sections[current] = sections[current] || [];
      sections[current].push(inl.rest);
      continue;
    }
    if (current) sections[current].push(line);
    else preamble.push(line);
  }
  return { preamble, sections };
}

module.exports = { headerKey, inlineHeader, splitSections, ALIASES };
