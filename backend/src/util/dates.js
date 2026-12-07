"use strict";

const MONTHS =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const YEAR = "(?:19|20)\\d{2}";
const D = `(?:(?:${MONTHS})\\.?,?\\s*['’]?\\d{2,4}|\\d{1,2}\\s*[/.\\-]\\s*${YEAR}|${YEAR})`;
const OPEN = "present|current|currently|now|ongoing|till date|to date|today|continuing";
const RANGE = new RegExp(`(${D})\\s*(?:-|–|—|to|until|till)\\s*(${D}|${OPEN})`, "i");
const MONTH_IDX = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const OPEN_RE = new RegExp(`^(?:${OPEN})$`, "i");

function prettyDate(s) {
  s = String(s).trim();
  if (OPEN_RE.test(s)) return "Present";
  return s.replace(/\s+/g, " ").replace(/,/g, "");
}

/** Convert "Jan 2022", "03/2021", "2020" to a Date (first of month). null if unknown. */
function toDate(s) {
  if (!s) return null;
  s = String(s).trim();
  if (OPEN_RE.test(s)) return new Date();
  let m = s.match(new RegExp(`(${MONTHS})\\.?,?\\s*['’]?(\\d{2,4})`, "i"));
  if (m) {
    let y = parseInt(m[2], 10);
    if (y < 100) y += y > 50 ? 1900 : 2000;
    return new Date(y, MONTH_IDX[m[1].slice(0, 3).toLowerCase()], 1);
  }
  m = s.match(/(\d{1,2})\s*[/.\-]\s*((?:19|20)\d{2})/);
  if (m) return new Date(parseInt(m[2], 10), Math.min(11, Math.max(0, parseInt(m[1], 10) - 1)), 1);
  m = s.match(/((?:19|20)\d{2})/);
  if (m) return new Date(parseInt(m[1], 10), 0, 1);
  return null;
}

/** Find a date range in a line. */
function findDateRange(line) {
  const m = String(line).match(RANGE);
  if (!m) return null;
  return { start: prettyDate(m[1]), end: prettyDate(m[2]), text: m[0], index: m.index };
}

/** Whole months between two dates (>= 0). */
const monthsBetween = (a, b) => Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()));

module.exports = { findDateRange, toDate, monthsBetween, prettyDate };
