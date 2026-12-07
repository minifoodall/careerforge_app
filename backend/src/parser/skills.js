"use strict";
const { lookup, scanSkills, categoryOf, isProficiencyWord, CATEGORY_ORDER } = require("../data/skills");
const { stripBullet, dedupeCI, titleCase } = require("../util/text");

const CATEGORY_LABEL = /^([A-Za-z0-9 &/+#.()-]{2,40}?)\s*[:：]\s*(.*)$/;

function splitItems(str) {
  // pull "(a, b)" groups out so their commas don't split the parent item
  const items = [];
  const inner = [];
  const flat = str.replace(/\(([^)]*)\)/g, (_, g) => {
    inner.push(g);
    return " ";
  });
  const pieces = [...flat.split(/[,;|•·●▪]|\s{3,}/), ...inner.flatMap((g) => g.split(/[,;/]/))];
  for (let raw of pieces) {
    raw = raw.replace(/^and\s+/i, "").replace(/[.\s]+$/, "").trim();
    if (!raw) continue;
    const known = lookup(raw);
    if (known) {
      items.push(known.name);
      continue;
    }
    if (raw.includes("/")) {
      const sub = raw.split("/").map((s) => s.trim());
      if (sub.some((s) => lookup(s))) {
        sub.forEach((s) => s && items.push(lookup(s) ? lookup(s).name : s));
        continue;
      }
    }
    if (isProficiencyWord(raw)) continue;
    const words = raw.split(/\s+/);
    if (raw.length > 32 || words.length > 4 || !/[A-Za-z]/.test(raw) || /^[\d.%]+$/.test(raw)) continue;
    items.push(raw);
  }
  return items;
}

/**
 * @returns {{ skills: string[], skillGroups: {name:string, items:string[]}[], inferred: string[] }}
 */
function parseSkills(sectionLines, fullText) {
  const explicit = []; // {name, items}
  const loose = [];
  let pending = null;

  for (const rawLine of sectionLines || []) {
    const line = stripBullet(rawLine);
    const m = line.match(CATEGORY_LABEL);
    if (m && !lookup(m[1])) {
      const label = m[1].trim();
      if (label.split(/\s+/).length <= 4) {
        if (m[2].trim()) {
          explicit.push({ name: titleCase(label), items: splitItems(m[2]) });
          pending = null;
        } else {
          pending = { name: titleCase(label), items: [] };
          explicit.push(pending);
        }
        continue;
      }
    }
    const items = splitItems(line);
    if (pending) pending.items.push(...items);
    else loose.push(...items);
  }

  const groupsMap = new Map();
  const add = (cat, item) => {
    if (!groupsMap.has(cat)) groupsMap.set(cat, []);
    groupsMap.get(cat).push(item);
  };
  const listed = new Set();
  for (const g of explicit) {
    g.items = dedupeCI(g.items);
    g.items.forEach((i) => listed.add(i.toLowerCase()));
  }
  const looseUnique = dedupeCI(loose).filter((i) => !listed.has(i.toLowerCase()));
  looseUnique.forEach((i) => listed.add(i.toLowerCase()));
  looseUnique.forEach((i) => add(categoryOf(i), i));

  // Skills mentioned elsewhere in the CV but not listed are only *suggested* (never added automatically).
  const inferred = [...scanSkills(fullText)].filter((s) => !listed.has(s.toLowerCase())).slice(0, 25);

  const groups = explicit.filter((g) => g.items.length).map((g) => ({ name: g.name, items: g.items }));
  const explicitNames = new Set(groups.map((g) => g.name.toLowerCase()));
  for (const cat of CATEGORY_ORDER) {
    const items = groupsMap.get(cat);
    if (items && items.length) {
      const existing = groups.find((g) => g.name.toLowerCase() === cat.toLowerCase());
      if (existing) existing.items = dedupeCI([...existing.items, ...items]);
      else if (!explicitNames.has(cat.toLowerCase())) groups.push({ name: cat, items: dedupeCI(items) });
    }
  }
  const skills = dedupeCI(groups.flatMap((g) => g.items));
  return { skills, skillGroups: groups, inferred };
}

module.exports = { parseSkills, splitItems };
