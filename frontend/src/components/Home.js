import React, { useEffect, useRef, useState } from "react";
import { health, uploadCv, pasteCv, createSample, errorMessage } from "../api";
import { TEMPLATES } from "../templates";
import { Shell } from "./Layout";
import { FaqList } from "./Pages";
import { useAuth } from "../auth";

const FEATURES = [
  ["Smart CV reading", "Upload a PDF and sections, dates, skills, links and projects are pulled out for you. Nothing is guessed: missing details show as empty prompts."],
  [`${TEMPLATES.length} portfolio designs`,"From a dark developer site to clean editorial layouts. Preview every template with your own content and recolour it."],
  ["Edit right on the page", "Developer mode lets you add, edit, hide or remove anything, and create your own sections like Volunteering or Awards."],
  ["ATS score", "A five-layer 0-100 score with specific fixes, plus matching against a job description you paste in."],
  ["Job suggestions", "Roles ranked by how well your skills fit, with the skills you are missing for each."],
  ["Live shareable link", "Publish your portfolio as its own website (name.vercel.app) and put the link on your CV and LinkedIn."],
  ["Download anywhere", "Get a single HTML file that works offline, or print a clean PDF."],
  ["Private by default", "Only you can see your portfolio until you switch on a public link or publish."],
];
const STEPS = [
  ["Upload your CV", "Drop a PDF or paste the text. It takes a few seconds."],
  ["Pick a design", "Try every template on your real content, tweak colours, fill in anything missing."],
  ["Share the link", "Create a free account, publish, and send your live portfolio to recruiters."],
];

export default function Home() {
  const { user } = useAuth();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [text, setText] = useState("");
  const [api, setApi] = useState({ state: "checking" });
  const fileRef = useRef(null);

  useEffect(() => {
    health().then(() => setApi({ state: "up" })).catch((e) => setApi({ state: "down", message: errorMessage(e) }));
  }, []);

  const run = async (label, fn) => {
    setBusy(label);
    setError("");
    try {
      const r = await fn();
      window.location.hash = `#/edit/${r.portfolio.id}`;
    } catch (e) {
      setError(errorMessage(e));
      setBusy("");
    }
  };
  const onFile = (file) => {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") return setError("Please choose a PDF file.");
    run("Reading your CV…", () => uploadCv(file));
  };

  return (
    <Shell>
      <section className="cf-hero">
        <p className="cf-eyebrow">Free CV → portfolio builder</p>
        <h1>Turn your CV into a portfolio you’d be proud to send.</h1>
        <p className="cf-lead">Upload a PDF. We build your portfolio in one of {TEMPLATES.length} designs, score it the way recruiter software might, point you to roles that fit, and give you a live link to share.</p>

        {api.state === "down" ? <div className="cf-alert" role="alert"><b>Backend not reachable.</b> {api.message}</div> : null}

        <div
          className={`cf-drop ${drag ? "is-drag" : ""} ${busy ? "is-busy" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]); }}
        >
          <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => onFile(e.target.files[0])} />
          {busy ? (
            <p className="cf-drop-title"><span className="cf-spin" /> {busy}</p>
          ) : (
            <>
              <p className="cf-drop-title">Drop your CV here</p>
              <p className="cf-muted">PDF with selectable text, up to 8 MB. No account needed to try it.</p>
              <div className="cf-row">
                <button type="button" className="cf-btn primary" onClick={() => fileRef.current.click()} disabled={api.state !== "up"}>Choose a PDF</button>
                <button type="button" className="cf-btn" onClick={() => run("Building a sample…", createSample)} disabled={api.state !== "up"}>Try a sample CV</button>
                <button type="button" className="cf-btn ghost" onClick={() => setPasteOpen((v) => !v)}>{pasteOpen ? "Hide text box" : "Paste text instead"}</button>
              </div>
            </>
          )}
        </div>
        {pasteOpen && !busy ? (
          <div className="cf-paste">
            <label htmlFor="cvtext">Paste your CV text</label>
            <textarea id="cvtext" rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Your Name\nyou@example.com\n\nEXPERIENCE\n…"} />
            <button type="button" className="cf-btn primary" disabled={text.trim().length < 60} onClick={() => run("Reading your CV…", () => pasteCv(text))}>Build portfolio</button>
          </div>
        ) : null}
        {error ? <div className="cf-alert" role="alert">{error}</div> : null}
        {user ? <p className="cf-muted cf-hero-note">Welcome back, {user.name}. <a href="#/dashboard">Open your portfolios</a></p> : null}
      </section>

      <section id="features" className="cf-sec">
        <h2>Everything you need to get noticed</h2>
        <p className="cf-sec-sub">One tool for the whole path from a PDF to a link a recruiter can open.</p>
        <ul className="cf-feat">
          {FEATURES.map(([t, d], i) => (
            <li key={t}><span className="cf-feat-n">{String(i + 1).padStart(2, "0")}</span><b>{t}</b><p>{d}</p></li>
          ))}
        </ul>
      </section>

      <section id="how" className="cf-sec alt">
        <h2>How it works</h2>
        <ol className="cf-steps">
          {STEPS.map(([t, d], i) => <li key={t}><span>{i + 1}</span><b>{t}</b><p>{d}</p></li>)}
        </ol>
      </section>

      <section id="templates" className="cf-sec">
        <h2>{TEMPLATES.length} templates, one click apart</h2>
        <p className="cf-sec-sub">Switching never changes your text. Create an account to try them all on your own CV.</p>
        <ul className="cf-tpl-showcase">
          {TEMPLATES.map((t) => (
            <li key={t.id}>
              <span className="cf-tpl-chip" style={{ background: `linear-gradient(135deg, ${(t.swatch || [])[0] || t.accent} 50%, ${(t.swatch || [])[2] || t.accent} 50%)` }} aria-hidden="true">{t.name.slice(0, 2)}</span>
              <b>{t.name}</b>
              <span className="cf-muted">{t.tagline}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="faq" className="cf-sec alt">
        <h2>Questions</h2>
        <FaqList />
      </section>

      <section className="cf-cta">
        <h2>Ready to build yours?</h2>
        <p>It takes less than a minute and it’s free.</p>
        <button type="button" className="cf-btn primary" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Upload your CV</button>
      </section>
    </Shell>
  );
}
