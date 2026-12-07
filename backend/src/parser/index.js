"use strict";
const { normalizeToLines } = require("../util/text");
const { splitSections } = require("./sections");
const { extractContact, extractNameAndHeadline, looksContact } = require("./contact");
const { parseSkills } = require("./skills");
const { parseExperience, parseEducation, parseProjects, parseList, parseLanguages, parseCertifications, parseTraining } = require("./entries");
const { toDate, monthsBetween } = require("../util/dates");

const emptyResume = () => ({
  name: "", headline: "", email: "", phone: "", location: "", links: [], summary: "",
  skills: [], skillGroups: [], experience: [], education: [], projects: [],
  certifications: [], achievements: [], languages: [], interests: [],
  training: [], learning: [], custom: [], hidden: [],
  photo: "", resumeUrl: "", availability: "", about: "", logo: "", copy: {},
});

/** Total months of (non-overlapping) work experience, from parsed entries. */
function monthsOfExperience(experience) {
  const spans = experience
    .map((e) => [toDate(e.start), toDate(e.end)])
    .filter(([a, b]) => a && b && b >= a)
    .sort((x, y) => x[0] - y[0]);
  let total = 0;
  let curStart = null;
  let curEnd = null;
  for (const [a, b] of spans) {
    if (!curStart) { curStart = a; curEnd = b; continue; }
    if (a <= curEnd) { if (b > curEnd) curEnd = b; }
    else { total += monthsBetween(curStart, curEnd); curStart = a; curEnd = b; }
  }
  if (curStart) total += monthsBetween(curStart, curEnd);
  return total;
}

/**
 * Parse resume text into the CareerForge portfolio schema.
 * @param {string} rawText text extracted from a PDF (or pasted)
 * @returns {{ data: object, report: { warnings: string[], sectionsFound: string[], inferredSkills: string[] } }}
 */
function parseResume(rawText) {
  const lines = normalizeToLines(rawText);
  const data = emptyResume();
  const warnings = [];
  if (lines.join(" ").length < 60) {
    warnings.push("Very little text could be read. If your CV is a scanned image, export it as a text-based PDF and try again.");
    data.meta = { months: 0 };
    return { data, report: { warnings, sectionsFound: [], inferredSkills: [] } };
  }

  const { preamble, sections } = splitSections(lines);
  const contact = extractContact(lines, preamble);
  Object.assign(data, { email: contact.email, phone: contact.phone, location: contact.location, links: contact.links });

  const { name, headline } = extractNameAndHeadline(preamble.length ? preamble : lines, contact.email);
  data.name = name;
  data.headline = headline;
  if (!name) warnings.push("Could not detect your name - please type it in on the Content tab.");

  // summary: dedicated section, else long sentences in the header block
  if (sections.summary) data.summary = sections.summary.join(" ").replace(/\s+/g, " ").trim().slice(0, 900);
  else {
    const para = preamble
      .filter((l) => l.length > 80 && !l.startsWith("• ") && !looksContact(l) && !/[|@]/.test(l) && l.split(/\s+/).length >= 10)
      .join(" ");
    if (para) data.summary = para.slice(0, 900);
  }

  const sk = parseSkills(sections.skills, lines.join("\n"));
  data.skills = sk.skills;
  data.skillGroups = sk.skillGroups;

  if (sections.experience) data.experience = parseExperience(sections.experience);
  if (sections.education) data.education = parseEducation(sections.education);
  if (sections.projects) data.projects = parseProjects(sections.projects);
  if (sections.certifications) data.certifications = parseCertifications(sections.certifications);
  if (sections.training) data.training = parseTraining(sections.training);
  if (sections.learning) data.learning = parseList(sections.learning);
  if (sections.achievements) data.achievements = parseList(sections.achievements);
  if (sections.languages) data.languages = parseLanguages(sections.languages);
  if (sections.interests) data.interests = parseLanguages(sections.interests);

  if (!sections.experience && !sections.projects) warnings.push("No experience or projects section was found.");
  if (!sections.education) warnings.push("No education section was found.");
  if (!sk.skills.length) warnings.push("No skills were detected.");
  if (!data.email) warnings.push("No email address was found.");

  data.meta = { months: monthsOfExperience(data.experience) };
  return {
    data,
    report: { warnings, sectionsFound: Object.keys(sections), inferredSkills: sk.inferred },
  };
}

module.exports = { parseResume, emptyResume, monthsOfExperience };
