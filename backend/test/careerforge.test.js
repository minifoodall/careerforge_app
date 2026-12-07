"use strict";
const test = require("node:test");
const assert = require("node:assert");
const S = require("./samples");
const { parseResume } = require("../src/parser");
const { scoreResume } = require("../src/ats");
const { recommend } = require("../src/recommend");
const { sanitizeData } = require("../src/util/sanitize");
const store = require("../src/store");
const { ROLES } = require("../src/data/roles");
const { BY_NAME } = require("../src/data/skills");

test("every role skill exists in the taxonomy", () => {
  for (const r of ROLES) for (const s of [...r.required, ...r.nice]) assert.ok(BY_NAME.has(s.toLowerCase()), `${r.id}: ${s}`);
});

test("parses a fresher CV end to end", () => {
  const { data: d, report } = parseResume(S.fresher);
  assert.strictEqual(d.name, "Gunjan Kumar");
  assert.strictEqual(d.headline, "Full Stack Developer");
  assert.strictEqual(d.email, "gunjan.kumar@example.com");
  assert.strictEqual(d.location, "Ludhiana, Punjab");
  assert.deepStrictEqual(d.links.map((l) => l.label), ["LinkedIn", "GitHub"]);
  assert.ok(d.skillGroups.some((g) => g.name === "Frontend" && g.items.includes("React")));
  assert.strictEqual(d.experience.length, 1);
  assert.strictEqual(d.experience[0].company, "BrightPath Solutions");
  assert.strictEqual(d.education.length, 2);
  assert.strictEqual(d.projects.length, 2);
  assert.deepStrictEqual(d.languages, ["English", "Hindi", "Punjabi"]);
  assert.deepStrictEqual(report.warnings, []);
});

test("keeps 'Languages:' inside Skills as a skill category", () => {
  const { data: d } = parseResume(S.fresher);
  assert.ok(d.skills.includes("Python"));
  assert.ok(!d.languages.includes("Python"));
});

test("parses experience with company/title/date variants", () => {
  const { data: d } = parseResume(S.experienced);
  assert.strictEqual(d.experience.length, 2);
  assert.deepStrictEqual([d.experience[0].title, d.experience[0].company, d.experience[0].location], ["Senior Software Engineer", "Acme Payments Pvt. Ltd.", "Bengaluru"]);
  assert.strictEqual(d.experience[1].end, "Feb 2021");
  assert.ok(d.meta.months > 90);
});

test("handles the minimal 'Name: / Skills:' format from the original test file", () => {
  const { data: d } = parseResume(S.tiny);
  assert.strictEqual(d.name, "John Doe");
  assert.deepStrictEqual(d.skills, ["React", "Node.js", "MongoDB"]);
  assert.strictEqual(d.experience[0].title, "Software Engineer");
});

test("returns warnings (not a crash) for empty text", () => {
  const { data, report } = parseResume("");
  assert.strictEqual(data.name, "");
  assert.ok(report.warnings.length > 0);
});

test("ATS score is bounded, layered, and separates strong from weak CVs", () => {
  const strong = scoreResume(parseResume(S.fresher).data);
  const weak = scoreResume(parseResume(S.weak).data);
  for (const a of [strong, weak]) {
    assert.ok(a.total >= 0 && a.total <= 100);
    assert.strictEqual(a.layers.length, 5);
    assert.strictEqual(a.layers.reduce((s, l) => s + l.max, 0), 100);
  }
  assert.ok(strong.total - weak.total >= 25, `strong ${strong.total} vs weak ${weak.total}`);
  assert.ok(weak.total < 65, `weak CV scored ${weak.total}`);
  assert.ok(weak.topFixes.length > 0);
});

test("ATS job-description mode reports missing keywords", () => {
  const a = scoreResume(parseResume(S.fresher).data, { jd: "Looking for a developer with React, Node.js, Kubernetes, Terraform and TypeScript experience, plus strong REST API skills." });
  assert.strictEqual(a.keywords.mode, "jd");
  assert.ok(a.keywords.missing.includes("Kubernetes"));
  assert.ok(a.keywords.matched.includes("React"));
});

test("recommendations rank sensible roles and expand implied skills", () => {
  const r = recommend(parseResume(S.fresher).data);
  assert.ok(["Full-Stack Developer", "Backend Developer", "Frontend Developer"].includes(r.roles[0].title));
  const back = recommend(parseResume(S.experienced).data).roles.find((x) => x.id === "backend");
  assert.ok(!back.missingRequired.includes("SQL"), "PostgreSQL should imply SQL");
  const d = recommend(parseResume(S.designer).data);
  assert.strictEqual(d.roles[0].id, "uiux");
});

test("sanitizer whitelists fields and blocks javascript: URLs", () => {
  const d = sanitizeData({ name: " Ann ", evil: "x", links: [{ label: "x", url: "javascript:alert(1)" }, { label: "Site", url: "ann.dev" }], projects: [{ name: "P", link: "javascript:1", bullets: ["a"] }] });
  assert.strictEqual(d.name, "Ann");
  assert.strictEqual(d.evil, undefined);
  assert.deepStrictEqual(d.links, [{ label: "Site", url: "https://ann.dev" }]);
  assert.strictEqual(d.projects[0].link, "");
});

test("in-memory store CRUD, filters and unset work when MongoDB is unavailable", async () => {
  await store.connect("mongodb://127.0.0.1:1/none", { log() {}, warn() {} });
  assert.strictEqual(store.getMode(), "memory");
  const doc = await store.insert("things", { slug: "a", n: 1, tag: "x" });
  await store.insert("things", { slug: "b", n: 5 });
  assert.strictEqual((await store.findOne("things", { slug: "a" })).n, 1);
  assert.strictEqual(await store.count("things", { n: { $gte: 2 } }), 1);
  assert.strictEqual(await store.count("things", { tag: { $exists: false } }), 1);
  assert.strictEqual((await store.find("things", {}, { sort: { n: -1 } }))[0].slug, "b");
  const up = await store.update("things", { _id: doc._id }, { n: 2 }, ["tag"]);
  assert.strictEqual(up.n, 2);
  assert.strictEqual(up.tag, undefined);
  assert.ok(await store.remove("things", { slug: "a" }));
  assert.strictEqual(await store.findOne("things", { slug: "a" }), null);
});

const auth = require("../src/services/auth");
const portfolios = require("../src/services/portfolios");
const admin = require("../src/services/admin");
const settings = require("../src/services/settings");
const messages = require("../src/services/messages");
const vercel = require("../src/services/vercel");
const crypto2 = require("../src/auth/crypto");
const raw = async (email) => store.findOne("users", { email });

test("signup/login, bad passwords, duplicate email, admin seeding, token round-trip", async () => {
  store.reset();
  process.env.ADMIN_EMAILS = "boss@x.com";
  await assert.rejects(auth.signup({ email: "a@x.com", password: "short", name: "A" }), /Password/);
  const a = await auth.signup({ email: "A@x.com", password: "passw0rdd", name: "Ann" });
  assert.strictEqual(a.user.email, "a@x.com");
  assert.strictEqual(a.user.role, "user");
  await assert.rejects(auth.signup({ email: "a@x.com", password: "passw0rdd", name: "Ann" }), /already exists/);
  assert.strictEqual((await auth.signup({ email: "boss@x.com", password: "passw0rdd", name: "B" })).user.role, "admin");
  await assert.rejects(auth.login({ email: "a@x.com", password: "wrongpass1" }), /Wrong email/);
  const l = await auth.login({ email: "a@x.com", password: "passw0rdd" });
  assert.strictEqual((await auth.userFromToken(l.token)).email, "a@x.com");
  assert.strictEqual(await auth.userFromToken(l.token + "x"), null);
});

test("guest portfolio: read-only with claim token, then claimed; others are locked out", async () => {
  store.reset();
  await auth.signup({ email: "ann@x.com", password: "passw0rdd", name: "ann" });
  const ann = await raw("ann@x.com");
  await auth.signup({ email: "bob@x.com", password: "passw0rdd", name: "bob" });
  const bob = await raw("bob@x.com");
  const { data, report } = parseResume(S.gunj);
  const g = await portfolios.create({ data, report, source: "t", user: null });
  const id = g.portfolio.id;
  assert.ok(g.claimToken);
  assert.strictEqual((await portfolios.get(id, null, g.claimToken)).access, "guest");
  await assert.rejects(portfolios.get(id, null, "wrong"), /Log in/);
  await assert.rejects(portfolios.update(id, null, { template: "quiet" }), /Log in/);
  await assert.rejects(portfolios.claim(id, ann, "wrong"), /can't be used/);
  assert.strictEqual((await portfolios.claim(id, ann, g.claimToken)).access, "owner");
  await assert.rejects(portfolios.claim(id, bob, g.claimToken), /another account/);
  await assert.rejects(portfolios.get(id, bob, ""), /another account/);
  assert.strictEqual((await portfolios.update(id, ann, { template: "quiet" })).portfolio.template, "quiet");
  assert.strictEqual((await portfolios.listMine(ann)).length, 1);
  assert.strictEqual((await portfolios.listMine(bob)).length, 0);
});

test("editing one section does not touch another (server side)", async () => {
  store.reset();
  await auth.signup({ email: "ann@x.com", password: "passw0rdd", name: "ann" });
  const ann = await raw("ann@x.com");
  const { data, report } = parseResume(S.gunj);
  const p = (await portfolios.create({ data, report, source: "t", user: ann })).portfolio;
  const edited = { ...p.data, skills: [{ name: "Only", items: ["One"] }] };
  const after = (await portfolios.update(p.id, ann, { data: edited })).portfolio;
  assert.deepStrictEqual(after.data.projects, p.data.projects);
  assert.deepStrictEqual(after.data.education, p.data.education);
});

test("public link toggle and publish guards", async () => {
  store.reset();
  await auth.signup({ email: "ann@x.com", password: "passw0rdd", name: "ann" });
  const ann = await raw("ann@x.com");
  const { data, report } = parseResume(S.gunj);
  const id = (await portfolios.create({ data, report, source: "t", user: ann })).portfolio.id;
  await assert.rejects(portfolios.publicGet(id), /isn't public/);
  await portfolios.setPublic(id, ann, true);
  assert.strictEqual((await portfolios.publicGet(id)).id, id);
  delete process.env.VERCEL_TOKEN;
  await assert.rejects(portfolios.publish(id, ann, { siteName: "ann-site", html: "x" }), /isn't set up/);
  process.env.VERCEL_TOKEN = "t";
  await assert.rejects(portfolios.publish(id, ann, { siteName: "ann-site", html: "x".repeat(60) }), /Verify your email/);
  delete process.env.VERCEL_TOKEN;
});

test("vercel.checkHtml blocks scripts, forms, handlers, javascript: links", () => {
  const ok = "<html><body>" + "<p>hello</p>".repeat(10) + "</body></html>";
  assert.doesNotThrow(() => vercel.checkHtml(ok));
  for (const bad of ["<script>1</script>", "<form action=x>", '<a onclick="x()">', '<a href="javascript:1">', "<iframe src=x>"]) {
    assert.throws(() => vercel.checkHtml(ok + bad), /can't contain/, bad);
  }
  assert.throws(() => vercel.checkHtml("<p>"), /empty/);
  assert.ok(vercel.SITE_NAME.test("gunj-portfolio") && !vercel.SITE_NAME.test("-bad") && !vercel.SITE_NAME.test("ab"));
});

test("admin: stats, guards on self-block/self-delete, settings, messages, account deletion", async () => {
  store.reset();
  process.env.ADMIN_EMAILS = "boss@x.com";
  await auth.signup({ email: "boss@x.com", password: "passw0rdd", name: "boss" });
  const boss = await raw("boss@x.com");
  await auth.signup({ email: "ann@x.com", password: "passw0rdd", name: "ann" });
  const ann = await raw("ann@x.com");
  const { data, report } = parseResume(S.gunj);
  await portfolios.create({ data, report, source: "t", user: ann });
  await portfolios.create({ data, report, source: "t", user: null });
  const st = await admin.stats();
  assert.strictEqual(st.totals.users, 2);
  assert.strictEqual(st.totals.portfolios, 2);
  assert.strictEqual(st.totals.guestPortfolios, 1);
  assert.strictEqual(st.days.length, 30);
  await assert.rejects(admin.updateUser(boss, boss._id, { blocked: true }), /own account/);
  await assert.rejects(admin.updateUser(boss, boss._id, { role: "user" }), /own admin/);
  await assert.rejects(admin.deleteUser(boss, boss._id), /Account page/);
  assert.strictEqual((await admin.updateUser(boss, ann._id, { blocked: true })).blocked, true);
  await assert.rejects(auth.login({ email: "ann@x.com", password: "passw0rdd" }), /blocked/);
  assert.strictEqual((await admin.listUsers({ q: "ann" })).total, 1);
  assert.strictEqual((await admin.listPortfolios({ filter: "guest" })).total, 1);

  const s = await settings.update(boss, { disabledTemplates: ["quiet"], announcement: { text: "Hi", active: true } });
  assert.deepStrictEqual(s.disabledTemplates, ["quiet"]);
  assert.strictEqual((await settings.get()).announcement.active, true);
  await assert.rejects(settings.update(boss, { disabledTemplates: ["../x"] }), /Unknown/);

  await messages.create({ name: "N", email: "n@x.com", message: "hello there" });
  await assert.rejects(messages.create({ name: "", email: "bad", message: "x" }), /Please enter/);
  assert.strictEqual((await messages.list()).total, 1);

  const fresh = await store.findOne("users", { _id: ann._id });
  await assert.rejects(admin.deleteOwnAccount(fresh, "nope"), /password is wrong/);
  assert.strictEqual((await admin.deleteOwnAccount(fresh, "passw0rdd")).portfolios, 1);
  assert.strictEqual(await store.count("users", { email: "ann@x.com" }), 0);
});

test("one-time tokens are stored hashed", () => {
  const { token, hash } = crypto2.oneTimeToken();
  assert.notStrictEqual(token, hash);
  assert.strictEqual(crypto2.sha256(token), hash);
});

test("parses training, dated certificates and repo/live project links", () => {
  const { data: d } = parseResume(S.gunj);
  assert.strictEqual(d.projects.length, 2);
  assert.strictEqual(d.projects[0].github, "https://github.com/minifoodall/TownOfHonai");
  assert.strictEqual(d.projects[0].live, "https://minifoodall.github.io/TownOfHonai/");
  assert.strictEqual(d.projects[0].year, "2025");
  assert.strictEqual(d.projects[1].live, "", "a project with no live link must stay empty, not be guessed");
  assert.strictEqual(d.training[0].title, "Advanced Data Structures Training");
  assert.deepStrictEqual(d.certifications.map((c) => c.issuer), ["Infosys | Springboard", "NPTEL", "Coursera"]);
  assert.strictEqual(d.certifications[1].date, "Jan-Apr 2025");
  assert.strictEqual(d.education[2].location, "Sarlahi, Nepal");
  assert.strictEqual(d.photo, "");
  assert.strictEqual(d.resumeUrl, "");
  assert.ok(d.skillGroups.some((g) => g.name === "Soft Skills"));
  assert.strictEqual(d.learning.length, 2);
});

test("sanitizer accepts new fields, converts old string certificates, rejects bad photos", () => {
  const d = sanitizeData({
    certifications: ["AWS Essentials", { title: "T", issuer: "I", date: "2025", link: "drive.google.com/x" }],
    photo: "javascript:alert(1)", resumeUrl: "javascript:1",
    hidden: ["projects", "nope"], order: ["projects", "nope", "skills", "projects"], custom: [{ title: "Volunteering", items: ["a", ""] }],
    projects: [{ name: "P", github: "github.com/a/b" }],
  });
  assert.deepStrictEqual(d.certifications[0], { title: "AWS Essentials", issuer: "", date: "", link: "" });
  assert.strictEqual(d.certifications[1].link, "https://drive.google.com/x");
  assert.strictEqual(d.photo, "");
  assert.strictEqual(d.resumeUrl, "");
  assert.deepStrictEqual(d.hidden, ["projects"]);
  assert.deepStrictEqual(d.order, ["projects", "skills"]);
  assert.strictEqual(d.custom[0].title, "Volunteering");
  assert.deepStrictEqual(d.custom[0].items, ["a"]);
  assert.strictEqual(d.projects[0].github, "https://github.com/a/b");
  assert.strictEqual(sanitizeData({ photo: "data:image/png;base64,AAAA" }).photo, "data:image/png;base64,AAAA");
});

test("sanitizer keeps about text, logo and per-section copy; drops unknown copy keys", () => {
  const d = sanitizeData({ about: "Para one\n\nPara **two**", logo: "Gunj.dev", copy: { skills: { pill: "Technical arsenal", title: "Skills & Expertise", subtitle: "x" }, evil: { title: "no" }, projects: {} } });
  assert.strictEqual(d.about, "Para one\n\nPara **two**");
  assert.strictEqual(d.logo, "Gunj.dev");
  assert.deepStrictEqual(Object.keys(d.copy), ["skills"]);
  assert.strictEqual(d.copy.skills.subtitle, "x");
  assert.strictEqual(sanitizeData({}).about, "");
});
