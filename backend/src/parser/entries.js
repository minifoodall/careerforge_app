"use strict";
const { isBullet, stripBullet, mergeWrapped, dedupeCI } = require("../util/text");
const { findDateRange } = require("../util/dates");
const { ROLE_WORDS } = require("./contact");
const { lookup, scanSkills } = require("../data/skills");

const COMPANY_HINT = /\b(inc|llc|ltd|pvt|private|limited|technologies|technology|solutions|labs|systems|corp|corporation|software|bank|group|consulting|services|studio|studios|infotech|softech|industries|enterprises|university|institute|company|co\.)\b/i;
const URL_RE = /(?:https?:\/\/|www\.)[^\s,;)]+|github\.com\/[^\s,;)]+/gi;
const endsSentence = (l) => /[.!?]$/.test(l);

// ------------------------------------------------------------------ experience

function splitTitleCompany(pieces) {
  let parts = [];
  for (let p of pieces) {
    // "Software Developer Chandigarh, India" / "Junior Developer Remote" -> title + trailing location
    const tail = p.match(/^(.+?\b(?:engineer|developer|intern|analyst|manager|designer|lead|consultant|associate|architect|trainee|specialist|scientist|administrator|executive|programmer|tester|researcher|assistant|coordinator))\s+((?:Remote|Hybrid|[A-Z][A-Za-z.]+(?:\s[A-Z][A-Za-z.]+)?,\s*[A-Z][A-Za-z.]+(?:\s[A-Z][A-Za-z.]+)?))$/i);
    if (tail && !/,/.test(tail[1])) p = tail[1] + "   " + tail[2];
    const sp = p.split(/\s{3,}|\s+(?:at|@)\s+|\s*@\s*|\s*\|\s*|\s+[–—-]\s+/i).map((s) => s.trim()).filter(Boolean);
    parts.push(...sp);
  }
  if (parts.length === 1 && /,\s+\S/.test(parts[0])) {
    const [a, ...b] = parts[0].split(/,\s+/);
    parts = [a, b.join(", ")];
  }
  let title = "";
  let company = "";
  let location = "";
  const rest = [];
  for (const part of parts) {
    if (/^(?:remote|hybrid|on-?site)$/i.test(part)) location = part;
    else if (!title && ROLE_WORDS.test(part)) title = part;
    else rest.push(part);
  }
  for (const r of rest) {
    if (!company && (COMPANY_HINT.test(r) || !/^[A-Z][a-z]+,\s*[A-Z]/.test(r))) company = r;
    else if (!location && /^[A-Z][A-Za-z .]+,\s*[A-Z][A-Za-z .]+$/.test(r)) location = r;
  }
  const cm = company.match(/^(.*\S),\s+([A-Z][A-Za-z .]+(?:,\s*[A-Z][A-Za-z .]+)?)$/);
  if (cm && cm[2].split(/\s+/).length <= 4 && !COMPANY_HINT.test(cm[2])) {
    company = cm[1];
    location = location || cm[2];
  }
  if (!title && company && rest.length >= 2 && !COMPANY_HINT.test(company)) {
    title = company;
    company = rest.find((r) => r !== company) || "";
  } else if (!title && rest.length === 1) {
    title = company;
    company = "";
  }
  return { title, company, location };
}

function isHeaderCandidate(l) {
  return !isBullet(l) && l.length <= 130 && !endsSentence(l);
}

function parseExperience(sectionLines) {
  const lines = mergeWrapped(sectionLines);
  const dated = [];
  lines.forEach((l, i) => {
    if (isBullet(l) || l.length > 130) return;
    const d = findDateRange(l);
    if (!d) return;
    const remainder = l.replace(d.text, " ").replace(/[()|,–—-]/g, " ").replace(/\s+/g, " ").trim();
    if (remainder.length <= 80) dated.push({ i, d, remainder: l.replace(d.text, " ").replace(/\s*[|,]\s*$/g, "").replace(/\(\s*\)/g, "").replace(/^\s*[|,–—-]\s*|\s*[|,–—-]\s*$/g, "").replace(/\s{2,}/g, " ").trim() });
  });
  if (!dated.length) return fallbackExperience(lines);

  const entries = [];
  let prevBodyStart = 0;
  for (let k = 0; k < dated.length; k++) {
    const { i, d, remainder } = dated[k];
    const nextDated = dated[k + 1];
    // header lines above the date line
    let hs = i;
    let up = 0;
    while (hs - 1 >= prevBodyStart && up < 2 && isHeaderCandidate(lines[hs - 1]) && !findDateRange(lines[hs - 1])) {
      hs--;
      up++;
    }
    const pieces = lines.slice(hs, i);
    if (remainder.length >= 3) pieces.push(remainder);
    // header lines just below the date line
    let bs = i + 1;
    const wantBelow = pieces.length === 0 ? 2 : pieces.length === 1 ? 1 : 0;
    for (let n = 0; n < wantBelow && bs < lines.length; n++) {
      const cand = lines[bs];
      if (!isHeaderCandidate(cand) || findDateRange(cand) || (nextDated && bs >= nextDated.i)) break;
      pieces.push(cand);
      bs++;
    }
    // body ends where next entry's header begins
    let bodyEnd = nextDated ? nextDated.i : lines.length;
    if (nextDated) {
      let nh = nextDated.i;
      let c = 0;
      while (nh - 1 >= bs && c < 2 && isHeaderCandidate(lines[nh - 1]) && !findDateRange(lines[nh - 1]) && !isBullet(lines[nh - 1])) {
        nh--;
        c++;
      }
      bodyEnd = nh;
    }
    const body = lines.slice(bs, Math.max(bs, bodyEnd));
    const { title, company, location } = splitTitleCompany(pieces);
    entries.push({
      title,
      company,
      location,
      start: d.start,
      end: d.end,
      bullets: body.map(stripBullet).filter((b) => b.length > 2),
    });
    prevBodyStart = bodyEnd;
  }
  return entries.filter((e) => e.title || e.company || e.bullets.length);
}

function fallbackExperience(lines) {
  const entries = [];
  let cur = null;
  for (const l of lines) {
    if (isBullet(l) && cur) {
      cur.bullets.push(stripBullet(l));
      continue;
    }
    if (isHeaderCandidate(l) && (ROLE_WORDS.test(l) || /\s+at\s+/i.test(l))) {
      const { title, company, location } = splitTitleCompany([l]);
      cur = { title, company, location, start: "", end: "", bullets: [] };
      entries.push(cur);
    } else if (cur) cur.bullets.push(stripBullet(l));
  }
  return entries;
}

// ------------------------------------------------------------------- education

const DEGREE_LONG = /\b(bachelor[s']*|master[s']*|diploma|associate degree|high school|secondary|senior secondary|higher secondary|intermediate|class\s*(?:x|xii|10|12)|(?:10|12)(?:th)|hsc|ssc|doctorate|post[- ]?graduate|undergraduate)\b/i;
const DEGREE_SHORT = /\b(?:B\.?\s?Tech|B\.\s?E\.?|BE|B\.?\s?Sc\.?|BSc|B\.\s?A\.?|BA|B\.?\s?Com|BCA|BBA|M\.?\s?Tech|M\.?\s?Sc\.?|MSc|M\.\s?E\.?|MCA|MBA|M\.\s?A\.?|MCom|Ph\.?\s?D|B\.?\s?Arch|LLB|MBBS|B\.?\s?Des|M\.?\s?Des)\b/;
const INSTITUTION = /\b(university|college|institute|school|academy|polytechnic|iit|nit|iiit|bits|vidyalaya|campus|faculty|institution)\b/i;
const GRADE_RE = /(?:(?:cgpa|gpa|percentage|percent|score|grade|marks)\s*[:\-]?\s*)?(\d{1,2}(?:\.\d{1,2})?\s*(?:\/\s*(?:10|4(?:\.0)?|100))|\d{2,3}(?:\.\d+)?\s*%)|(?:cgpa|gpa|percentage|score)\s*[:\-]?\s*\d{1,3}(?:\.\d+)?/i;
const YEAR_RE = /(?:19|20)\d{2}/g;

const hasDegree = (s) => DEGREE_LONG.test(s) || DEGREE_SHORT.test(s);
const hasInst = (s) => INSTITUTION.test(s);

function parseEducation(sectionLines) {
  const lines = mergeWrapped(sectionLines).map(stripBullet);
  const entries = [];
  let cur = null;
  const fresh = () => ({ degree: "", institution: "", location: "", start: "", end: "", grade: "" });
  const ensure = (kind) => {
    if (!cur || (kind && cur[kind])) {
      cur = fresh();
      entries.push(cur);
    }
    return cur;
  };

  for (let line of lines) {
    const range = findDateRange(line);
    const grade = line.match(GRADE_RE);
    let text = line;
    let start = "";
    let end = "";
    if (range) {
      start = range.start;
      end = range.end;
      text = text.replace(range.text, " ");
    } else {
      const ys = text.match(YEAR_RE);
      if (ys) {
        end = ys[ys.length - 1];
        if (ys.length > 1) start = ys[0];
        text = text.replace(YEAR_RE, " ");
      }
    }
    if (grade) {
      text = text.replace(grade[0], " ");
      text = text.replace(/\b(?:cgpa|gpa|percentage|score|grade|marks)\b\s*[:\-]?/gi, " ");
    }
    text = text.replace(/\(\s*[,-]?\s*\)/g, " ").replace(/\s*[|,–—-]\s*$/g, "").replace(/^\s*[|,–—-]\s*/g, "").replace(/\s{2,}/g, " ").trim();

    const parts = text.split(/\s*[|–—]\s*|\s+-\s+|,\s+(?=[A-Z])|\s{3,}/).map((s) => s.trim()).filter(Boolean);
    let touched = false;
    for (const part of parts) {
      const inst = hasInst(part), deg = hasDegree(part);
      if (inst && (!deg || (cur && cur.degree && !cur.institution))) {
        ensure("institution").institution = part;
        touched = true;
      } else if (deg) {
        const e = ensure("degree");
        e.degree = part;
        if (inst) {
          const m = part.match(/^(.*?)(?:,|\bat\b|from)\s*(.*(?:university|college|institute|school).*)$/i);
          if (m) {
            e.degree = m[1].trim();
            e.institution = e.institution || m[2].trim();
          }
        }
        touched = true;
      } else if (cur && cur.institution && part.length < 40) {
        cur.location = [cur.location, part].filter(Boolean).join(", ");
        touched = true;
      } else if (cur && parts.length === 1 && part.length < 60 && !cur.degree) {
        cur.degree = part;
        touched = true;
      } else if (cur && cur.degree && part.length < 50 && /^(?:in|major|specialization|branch|stream)\b|^[A-Z][A-Za-z &]+$/.test(part) && !cur.institution && !inst) {
        cur.degree += (/\s[–—]\s/.test(line) ? " – " : ", ") + part.replace(/^(?:in|major|specialization|branch|stream)\s*[:\-]?\s*/i, "");
        touched = true;
      } else if (cur && !cur.institution && part.length < 70) {
        cur.institution = part;
        touched = true;
      }
    }
    if (cur && (start || end)) {
      if (!cur.end) {
        cur.start = start;
        cur.end = end;
      }
    }
    if (cur && grade && !cur.grade) cur.grade = grade[0].replace(/^\s*[:\-]\s*/, "").replace(/\s+/g, " ").trim();
    if (!touched && !cur && (start || end || grade)) ensure();
  }
  return entries.filter((e) => e.degree || e.institution);
}

// -------------------------------------------------------------------- projects

const REPO_HOST = /github\.com|gitlab\.com|bitbucket\.org/i;
const withScheme = (u) => (/^https?:\/\//i.test(u) ? u : "https://" + u.replace(/^www\./i, "www."));
const YEAR_ONLY = /^(?:19|20)\d{2}$/;

function attachUrl(p, raw) {
  const url = withScheme(raw.replace(/[.,;]+$/, ""));
  if (REPO_HOST.test(url)) { if (!p.github) p.github = url; }
  else if (!p.live) p.live = url;
}
const blankProject = () => ({ name: "", year: "", tech: [], github: "", live: "", bullets: [] });

function parseProjects(sectionLines) {
  const lines = mergeWrapped(sectionLines);
  const entries = [];
  let cur = null;
  for (const l of lines) {
    const urls = l.match(URL_RE);
    const tech = l.match(/^(?:tech(?:nologies)?(?:\s*stack)?|tools?|built with|stack|technology used|technologies used)\s*[:\-]\s*(.+)$/i);
    if (tech && cur) {
      cur.tech.push(...tech[1].split(/[,;|•·]/).map((x) => (lookup(x) ? lookup(x).name : x.trim())).filter((x) => x && x.length < 30));
      continue;
    }
    if (cur && YEAR_ONLY.test(l.trim()) && !cur.year) { cur.year = l.trim(); continue; }
    if (cur && urls && /^(?:github|git hub|gitlab|live demo|live|demo|link|code|repo|repository|source(?: code)?|website|deployed|view(?: project)?|preview)(?:\s+(?:link|url|demo|site))?\s*[:\-–]/i.test(l)) {
      urls.forEach((u) => attachUrl(cur, u));
      continue;
    }

    const startsNew =
      !isBullet(l) && l.length <= 100 && !/^[a-z]/.test(l) && !endsSentence(l) &&
      (!cur || cur.bullets.length > 0 || cur.tech.length > 0 || cur.github || cur.live);
    if (startsNew) {
      cur = blankProject();
      entries.push(cur);
      let title = l;
      if (urls) { urls.forEach((u) => attachUrl(cur, u)); title = title.replace(URL_RE, " "); }
      const range = findDateRange(title);
      if (range) { cur.year = range.text; title = title.replace(range.text, " "); }
      const yr = title.match(/[\s(,|–—-]((?:19|20)\d{2})\)?\s*$/);
      if (yr && !cur.year) { cur.year = yr[1]; title = title.replace(yr[0], " "); }
      const paren = title.match(/\(([^)]{2,80})\)\s*$/);
      const bar = title.split(/\s*[|–—]\s+|\s+-\s+/).map((x) => x.trim()).filter(Boolean);
      let techStr = "";
      const subtitles = [];
      if (bar.length > 1) {
        title = bar[0];
        for (const piece of bar.slice(1)) {
          const items = piece.split(/[,;/]/).map((x) => x.trim()).filter(Boolean);
          if (items.some((x) => lookup(x))) techStr += (techStr ? ", " : "") + piece;
          else subtitles.push(piece);
        }
      } else if (paren) {
        techStr = paren[1];
        title = title.replace(paren[0], "");
      }
      cur.name = [title.replace(/[\s:|,–—-]+$/g, "").trim(), ...subtitles].filter(Boolean).join(" – ");
      if (techStr) {
        const items = techStr.split(/[,;/|]/).map((x) => x.trim()).filter(Boolean);
        if (items.some((x) => lookup(x))) cur.tech.push(...items.map((x) => (lookup(x) ? lookup(x).name : x)));
        else if (!urls) cur.bullets.push(techStr);
      }
      continue;
    }
    if (!cur) { cur = blankProject(); entries.push(cur); }
    if (urls) {
      urls.forEach((u) => attachUrl(cur, u));
      const rest = l.replace(URL_RE, " ").replace(/\b(?:link|demo|live|github|code|repo|source|website|deployed)\b\s*[:\-]?/gi, " ").replace(/\s+/g, " ").trim();
      if (rest.length > 8) cur.bullets.push(stripBullet(rest));
      continue;
    }
    const text = stripBullet(l);
    if (text.length > 2) cur.bullets.push(text);
  }
  for (const p of entries) {
    p.tech = dedupeCI(p.tech);
    if (!p.tech.length) p.tech = [...scanSkills(p.bullets.join(" ") + " " + p.name)].slice(0, 6);
  }
  return entries.filter((p) => p.name || p.bullets.length);
}

// ------------------------------------------------------- certifications + training

const MON = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const MONTH_YEAR = new RegExp(`\\b(?:${MON}\\s*[-–—]\\s*)?(?:${MON}\\s*,?\\s*)?(?:19|20)\\d{2}(?:\\s*[-–—]\\s*(?:${MON}\\s*)?(?:19|20)?\\d{2})?\\b`, "i");

/** "Title - Issuer (Mon 2025)" / "Title (Issuer)" / "Title, Issuer, 2024" -> {title, issuer, date, link} */
function parseCertifications(sectionLines) {
  const out = [];
  for (let line of mergeWrapped(sectionLines).map(stripBullet)) {
    if (line.length < 3 || line.length > 240) continue;
    let link = "";
    const u = line.match(URL_RE);
    if (u) { link = withScheme(u[0]); line = line.replace(URL_RE, " ").replace(/\s{2,}/g, " ").trim(); }
    let date = "";
    const m = line.match(MONTH_YEAR);
    if (m) { date = m[0].trim(); line = line.replace(m[0], " ").replace(/\(\s*\)|\[\s*\]/g, " ").replace(/\s{2,}/g, " ").trim(); }
    line = line.replace(/[\s|,;–—-]+$/g, "").replace(/^[\s|,;–—-]+/g, "").trim();
    let title = line, issuer = "";
    const paren = line.match(/^(.*\S)\s*\(([^)]{2,60})\)\s*$/);
    const dash = line.match(/^(.*?)(?:\s+[–—-]\s+|\s+by\s+|\s+from\s+|\s*\|\s*)(.+)$/i);
    if (dash) { title = dash[1].trim(); issuer = dash[2].trim(); }
    else if (paren && !/\d/.test(paren[2])) { title = paren[1].trim(); issuer = paren[2].trim(); }
    else if (/,\s+[A-Z]/.test(line)) {
      const [t, ...rest] = line.split(/,\s+/);
      if (rest.join(", ").split(/\s+/).length <= 4) { title = t; issuer = rest.join(", "); }
    }
    if (title) out.push({ title, issuer, date, link });
  }
  return out.slice(0, 30);
}

/** Training programmes parse like experience: title, organisation, dates, bullets. */
function parseTraining(sectionLines) {
  return parseExperience(sectionLines).map((e) => ({
    title: e.title || e.company, org: e.title ? e.company : "", start: e.start, end: e.end, bullets: e.bullets, link: "",
  }));
}

// ------------------------------------------------------------------ simple lists

function parseList(sectionLines) {
  return dedupeCI(
    mergeWrapped(sectionLines)
      .map(stripBullet)
      .map((s) => s.replace(/^[A-Za-z]+:\s*$/, ""))
      .filter((s) => s.length > 2 && s.length < 220)
  );
}

function parseLanguages(sectionLines) {
  const items = [];
  for (const l of sectionLines) {
    const clean = stripBullet(l).replace(/\(([^)]*)\)/g, (m) => m.replace(/,/g, "·"));
    for (const p of clean.split(/[,;|•]/)) {
      const t = p.replace(/·/g, ",").trim();
      if (t && t.length < 40) items.push(t);
    }
  }
  return dedupeCI(items);
}

module.exports = { parseExperience, parseEducation, parseProjects, parseList, parseLanguages, parseCertifications, parseTraining, splitTitleCompany };
