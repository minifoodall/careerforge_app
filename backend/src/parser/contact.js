"use strict";
const { headerKey } = require("./sections");
const { titleCase } = require("../util/text");
const { lookup } = require("../data/skills");

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(?<![\d/])(?:\+\s?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}(?![\d/])/g;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/(?:in|pub)\/[\w\-%.]+/i;
const GITHUB_RE = /(?:https?:\/\/)?(?:www\.)?github\.com\/[\w\-.]+/i;
const OTHER_URL_RE = /(?:https?:\/\/)?(?:www\.)?[a-z0-9][a-z0-9-]*\.(?:dev|io|me|app|com|in|org|net|co|tech|xyz|site|portfolio)(?:\/[^\s,;|)]*)?/gi;
const NOT_A_SITE = /^(?:www\.)?(?:asp\.net|node\.js|vue\.js|next\.js|express\.js|three\.js|d3\.js|react\.js|chart\.js|socket\.io|\.net)/i;

const ROLE_WORDS =
  /\b(engineer|developer|intern|analyst|manager|designer|lead|consultant|associate|architect|trainee|executive|specialist|scientist|administrator|officer|head|director|assistant|coordinator|freelanc\w*|founder|student|programmer|researcher|tester|writer|marketer|strategist|technician|fellow|undergraduate|graduate|full[- ]?stack|front[- ]?end|back[- ]?end|devops|sde|qa)\b/i;

const withScheme = (u) => (/^https?:\/\//i.test(u) ? u : "https://" + u.replace(/^www\./i, "www."));

function extractContact(lines, preamble) {
  const head = (preamble && preamble.length ? preamble : lines).slice(0, 14);
  const headText = head.join("\n");
  const fullText = lines.join("\n");
  const out = { email: "", phone: "", location: "", links: [] };

  const em = headText.match(EMAIL_RE) || fullText.match(EMAIL_RE);
  if (em) out.email = em[0];

  // phone: prefer header block; need 10-13 digits
  const noEmail = (s) => s.replace(EMAIL_RE, " ");
  for (const text of [noEmail(headText), noEmail(fullText)]) {
    const cands = (text.match(PHONE_RE) || []).map((s) => s.trim()).filter((s) => {
      const d = s.replace(/\D/g, "");
      return d.length >= 10 && d.length <= 13 && !/^(19|20)\d{2}\s*[-–]\s*(19|20)\d{2}$/.test(s);
    });
    if (cands.length) {
      out.phone = cands[0];
      break;
    }
  }

  const links = [];
  const li = fullText.match(LINKEDIN_RE);
  if (li) links.push({ label: "LinkedIn", url: withScheme(li[0]) });
  const gh = fullText.match(GITHUB_RE);
  if (gh) links.push({ label: "GitHub", url: withScheme(gh[0]) });
  const scrubbed = noEmail(headText).replace(LINKEDIN_RE, " ").replace(GITHUB_RE, " ");
  for (const u of scrubbed.match(OTHER_URL_RE) || []) {
    if (NOT_A_SITE.test(u) || /\.(js|json)$/i.test(u)) continue;
    if (!links.some((l) => l.url.includes(u))) {
      links.push({ label: /^(?:https?:\/\/)?(?:www\.)?(?:leetcode|kaggle|behance|dribbble|medium|hackerrank|codeforces|codechef|stackoverflow|twitter|x|youtube)\./i.test(u) ? hostLabel(u) : "Website", url: withScheme(u) });
    }
    if (links.length >= 5) break;
  }
  out.links = links;

  // location: "City, State" fragment in the header block
  const stripped = (l) =>
    l.replace(EMAIL_RE, "|").replace(LINKEDIN_RE, "|").replace(GITHUB_RE, "|").replace(PHONE_RE, "|").replace(OTHER_URL_RE, "|");
  for (const line of head) {
    const labelled = line.match(/^(?:location|address|city|based in)\s*[:\-]\s*(.+)$/i);
    if (labelled) {
      out.location = labelled[1].trim();
      break;
    }
    for (const frag of stripped(line).split(/\s*[|•·●▪]\s*|\s{3,}/)) {
      const f = frag.trim().replace(/^(?:address|location)\s*[:\-]\s*/i, "");
      if (
        /^[A-Z][A-Za-z.\- ]{2,}(?:,\s*[A-Z][A-Za-z.\- ]{1,})(?:,\s*[A-Za-z.\- ]{2,})?$/.test(f) &&
        f.split(/\s+/).length <= 6 &&
        !ROLE_WORDS.test(f) &&
        !f.split(",").some((x) => lookup(x.trim())) &&
        !headerKey(f)
      ) {
        out.location = f;
        break;
      }
    }
    if (out.location) break;
  }
  return out;
}

function hostLabel(u) {
  const m = u.match(/(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+)\./i);
  return m ? titleCase(m[1]) : "Website";
}

const looksContact = (l) => EMAIL_RE.test(l) || LINKEDIN_RE.test(l) || GITHUB_RE.test(l) || (l.match(/\d/g) || []).length >= 8;

function isNameLike(line) {
  const l = line.replace(/^(?:name|full name)\s*[:\-]\s*/i, "").trim();
  if (!l || l.length > 40 || looksContact(l) || /[@/\\|:•]/.test(l) || /\d/.test(l)) return null;
  if (headerKey(l) || ROLE_WORDS.test(l) || /\b(resume|curriculum|vitae|cv|portfolio|profile|contact)\b/i.test(l)) return null;
  const words = l.split(/\s+/);
  if (words.length < 2 || words.length > 4) return null;
  if (!words.every((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w))) return null;
  const caps = words.every((w) => /^[A-Z]/.test(w));
  if (!caps) return null;
  return l === l.toUpperCase() ? titleCase(l) : l;
}

/** Find the person's name and a headline (job title / tagline) in the header block. */
function extractNameAndHeadline(preamble, email) {
  const limit = preamble.slice(0, 10);
  let name = "";
  let nameIdx = -1;
  for (let i = 0; i < limit.length; i++) {
    const n = isNameLike(limit[i]);
    if (n) {
      name = n;
      nameIdx = i;
      break;
    }
  }
  if (!name && email) {
    const local = email.split("@")[0].replace(/\d+/g, "");
    const parts = local.split(/[._-]+/).filter((p) => p.length > 1);
    if (parts.length >= 2) name = titleCase(parts.slice(0, 3).join(" "));
  }

  let headline = "";
  const rest = nameIdx >= 0 ? limit.slice(nameIdx + 1) : limit;
  for (const l of rest.slice(0, 4)) {
    if (looksContact(l) || headerKey(l) || l.length < 4 || l.length > 90 || l.startsWith("• ")) continue;
    if (/^[A-Z][A-Za-z.\- ]+,\s*[A-Z][A-Za-z.\- ]+$/.test(l) && !ROLE_WORDS.test(l)) continue; // location line
    if (ROLE_WORDS.test(l)) {
      headline = l.replace(/^(?:title|designation)\s*[:\-]\s*/i, "");
      break;
    }
  }
  return { name, headline, nameIdx };
}

module.exports = { extractContact, extractNameAndHeadline, looksContact, ROLE_WORDS, EMAIL_RE };
