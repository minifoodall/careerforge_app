"use strict";

const LIG = { "ﬁ": "fi", "ﬂ": "fl", "ﬀ": "ff", "ﬃ": "ffi", "ﬄ": "ffl", "’": "'", "‘": "'", "“": '"', "”": '"' };

const BULLET_START = /^\s*(?:[•●▪■◦‣▸►➢➤✓✔·○□▫❖*]|[\uf000-\uf8ff]|[-–—](?=\s))\s*/;

/**
 * Clean raw extracted text and return an array of non-empty lines.
 * Bullets of every flavour (incl. Symbol-font private-use glyphs that Word PDFs
 * produce) become "• ".
 */
function normalizeToLines(raw) {
  let t = String(raw || "");
  t = t.replace(/\r\n?/g, "\n");
  t = t.replace(/[\u00a0\u2007\u202f\u200b-\u200d\u2060\ufeff]/g, " ");
  t = t.replace(/[ﬁﬂﬀﬃﬄ’‘“”]/g, (c) => LIG[c]);
  t = t.replace(/^\s*--\s*\d+\s+of\s+\d+\s*--\s*$/gim, ""); // pdf-parse page markers
  t = t.replace(/\t+/g, "   ");
  const out = [];
  for (let line of t.split("\n")) {
    line = line.replace(/ {4,}/g, "   ").trim();
    if (!line) continue;
    if (BULLET_START.test(line)) {
      const rest = line.replace(BULLET_START, "").trim();
      if (!rest) continue;
      line = "• " + rest;
    }
    line = line.replace(/[\uf000-\uf8ff]/g, " ").trim();
    out.push(line);
  }
  return out;
}

const isBullet = (l) => l.startsWith("• ");
const stripBullet = (l) => l.replace(/^•\s*/, "").trim();

/** Re-join lines that a PDF wrapped in the middle of a sentence. */
function mergeWrapped(lines) {
  const out = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    const startsLower = /^[a-z(]/.test(line);
    if (prev && !isBullet(line) && startsLower && !/[.:;!?]$/.test(prev) && prev.length > 30) {
      out[out.length - 1] = prev + " " + line;
    } else out.push(line);
  }
  return out;
}

const titleCase = (s) => s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, a, b) => a + b.toUpperCase());

const STOPWORDS = new Set(
  ("a an and are as at be been but by can for from has have in into is it its of on or our that the their this to " +
    "was were will with you your we they he she i my me not no than then there these those such via using used use " +
    "work worked working experience years year team teams ability strong good knowledge skills skill etc also other " +
    "including include based new more most all any each per over under between within across able both").split(/\s+/)
);

/** Lower-case word tokens that keep c++ / c# / node.js style terms intact. */
function tokenize(text) {
  return (String(text || "").toLowerCase().match(/[a-z][a-z0-9+#.]*[a-z0-9+#]|[a-z]/g) || []).filter(
    (w) => w.length > 1 && !STOPWORDS.has(w)
  );
}

const dedupeCI = (arr) => {
  const seen = new Set();
  return arr.filter((x) => {
    const k = String(x).toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

module.exports = { normalizeToLines, isBullet, stripBullet, mergeWrapped, titleCase, tokenize, dedupeCI, STOPWORDS };
