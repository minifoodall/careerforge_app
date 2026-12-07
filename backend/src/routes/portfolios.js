"use strict";
const express = require("express");
const multer = require("multer");

const svc = require("../services/portfolios");
const settings = require("../services/settings");
const messages = require("../services/messages");
const { parseResume } = require("../parser");
const { extractText } = require("../util/extract");
const { requireUser, rateLimit } = require("../auth/middleware");
const httpError = require("../util/httpError");
const SAMPLE = require("../data/sampleResume");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = file.mimetype === "application/pdf" || /\.(pdf|txt)$/i.test(file.originalname);
    cb(ok ? null : httpError(400, "Please upload a PDF file."), ok);
  },
});

const claimOf = (req) => String(req.headers["x-claim-token"] || "");
const body = (req) => req.body || {};
const limitCreate = rateLimit(30, 60 * 60 * 1000);

// ---- public (no login) ----
router.get("/settings", async (_req, res) => res.json(await settings.get()));
router.post("/contact", rateLimit(5, 60 * 60 * 1000), async (req, res) => res.json(await messages.create(body(req))));
router.get("/public/:id", async (req, res) => res.json(await svc.publicGet(req.params.id)));

// ---- create: guests may try the product; they get a claim token and must log in to keep working ----
router.post("/portfolios", limitCreate, upload.single("cv"), async (req, res) => {
  let text = "", source = "";
  if (req.file) {
    source = req.file.originalname;
    try {
      text = await extractText(req.file.buffer, req.file.originalname);
    } catch (err) {
      console.error("PDF extraction failed:", err.message);
      throw httpError(422, "We couldn't read that PDF. It may be password-protected or damaged - try re-exporting it, or paste the text instead.");
    }
  } else if (typeof body(req).text === "string") {
    text = req.body.text;
    source = "pasted text";
  } else throw httpError(400, "Upload a PDF in the \"cv\" field, or send the CV text in \"text\".");
  const { data, report } = parseResume(text);
  report.textLength = text.length;
  res.status(201).json(await svc.create({ data, report, source, user: req.user }));
});

router.post("/sample", limitCreate, async (req, res) => {
  const { data, report } = parseResume(SAMPLE);
  res.status(201).json(await svc.create({ data, report, source: "sample CV", user: req.user }));
});

// ---- owner / guest ----
router.get("/portfolios", requireUser, async (req, res) => res.json({ items: await svc.listMine(req.user) }));
router.get("/portfolios/:id", async (req, res) => res.json(await svc.get(req.params.id, req.user, claimOf(req), req.query.role)));
router.put("/portfolios/:id", async (req, res) => res.json(await svc.update(req.params.id, req.user, body(req))));
router.post("/portfolios/:id/analyze", async (req, res) => res.json(await svc.analyze(req.params.id, req.user, body(req))));
router.post("/portfolios/:id/claim", requireUser, async (req, res) => res.json(await svc.claim(req.params.id, req.user, claimOf(req) || body(req).claimToken)));
router.put("/portfolios/:id/public", async (req, res) => res.json({ portfolio: await svc.setPublic(req.params.id, req.user, body(req).isPublic) }));
router.post("/portfolios/:id/publish", async (req, res) => res.json({ portfolio: await svc.publish(req.params.id, req.user, body(req)) }));
router.delete("/portfolios/:id/publish", async (req, res) => res.json({ portfolio: await svc.unpublish(req.params.id, req.user) }));
router.delete("/portfolios/:id", async (req, res) => res.json(await svc.remove(req.params.id, req.user)));

module.exports = router;
