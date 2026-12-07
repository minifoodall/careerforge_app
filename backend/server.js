"use strict";
try { require("dotenv").config(); } catch (_) { /* dotenv is optional */ }

const express = require("express");
const cors = require("cors");
const store = require("./src/store");
const portfolios = require("./src/routes/portfolios");
const authRoutes = require("./src/routes/auth");
const adminRoutes = require("./src/routes/admin");
const { attachUser } = require("./src/auth/middleware");

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/careerforge";
// Any localhost port is allowed (React moves to 3001/3002 when 3000 is busy), plus anything listed in CLIENT_ORIGIN.
const EXTRA = (process.env.CLIENT_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const app = express();
app.use(cors({ origin: (origin, cb) => cb(null, !origin || LOCAL.test(origin) || EXTRA.includes(origin)) }));
app.use(express.json({ limit: "6mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, storage: store.getMode() }));
app.set("trust proxy", 1); // behind Render/Vercel proxies, so rate limits see the real client IP
app.use("/api", attachUser);
app.use("/api", authRoutes);
app.use("/api", adminRoutes);
app.use("/api", portfolios);

app.use("/api", (_req, res) => res.status(404).json({ error: "Not found." }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "That file is larger than 8 MB." });
  const status = err.status || (err.name === "MulterError" ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Something went wrong on the server." : err.message });
});

function fail(err) {
  if (err && err.code === "EADDRINUSE") {
    console.error(`\nPort ${PORT} is already in use, so this server did NOT start.`);
    console.error(`Another program (probably an older copy of this app) is running there.`);
    console.error(`Find it:  netstat -ano | findstr :${PORT}    then stop it:  taskkill /PID <pid> /F`);
  } else console.error("Server failed to start:", err);
  process.exit(1);
}

store.connect(MONGODB_URI).then((mode) => {
  const server = app.listen(PORT, (err) => {
    if (err) return fail(err); // Express 5 passes startup errors to this callback
    console.log(`CareerForge API on http://localhost:${PORT} (storage: ${mode})`);
  });
  server.on("error", fail);
});
