"use strict";
const { tokenize } = require("./text");

/** Smoothed inverse-document-frequency over an array of token arrays. */
function buildIdf(docs) {
  const df = new Map();
  for (const doc of docs) for (const t of new Set(doc)) df.set(t, (df.get(t) || 0) + 1);
  const n = docs.length;
  const idf = (term) => Math.log((n + 1) / ((df.get(term) || 0) + 1)) + 1;
  return idf;
}

function vectorize(tokens, idf) {
  const tf = new Map();
  for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
  const vec = new Map();
  for (const [t, c] of tf) vec.set(t, (1 + Math.log(c)) * idf(t));
  return vec;
}

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (const [, v] of a) na += v * v;
  for (const [, v] of b) nb += v * v;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  for (const [t, v] of small) if (big.has(t)) dot += v * big.get(t);
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

module.exports = { buildIdf, vectorize, cosine, tokenize };
