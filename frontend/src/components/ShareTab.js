import React, { useState } from "react";
import { publishSite, unpublishSite, setPublicLink, errorMessage, isAuthError } from "../api";
import { slugify, timeAgo } from "../utils";

const copy = (text, setNote) => {
  const done = () => { setNote("Copied"); setTimeout(() => setNote(""), 1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => setNote("Press Ctrl+C to copy"));
  else setNote("Press Ctrl+C to copy");
};

export default function ShareTab({ doc, user, guard, getHtml, onDoc }) {
  const [name, setName] = useState(slugify(doc.data.name) || "my-portfolio");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [note2, setNote2] = useState("");
  const pub = doc.published;
  const appLink = `${window.location.origin}${window.location.pathname}#/p/${doc.id}`;

  const run = (label, fn) => async () => {
    if (!guard("Create a free account to publish your portfolio and get a live link.")) return;
    setBusy(label);
    setError("");
    try { onDoc(await fn()); } catch (e) {
      if (isAuthError(e)) guard("Log in to continue.", true);
      else setError(errorMessage(e));
    }
    setBusy("");
  };
  const publish = run("Publishing… this takes up to a minute", async () => (await publishSite(doc.id, pub ? pub.project : name, getHtml())).portfolio);
  const takeDown = run("Taking down…", async () => (await unpublishSite(doc.id)).portfolio);
  const toggle = run("", async () => (await setPublicLink(doc.id, !doc.isPublic)).portfolio);
  const verified = !user || user.verified || user.role === "admin";

  return (
    <div>
      <h2 className="cf-h2">Live website</h2>
      <p className="cf-muted cf-tight">Publish your portfolio as its own website that anyone can open, like <b>your-name.vercel.app</b>.</p>

      {pub ? (
        <div className="cf-share-box">
          <span className="cf-tag ok">Live</span>
          <a href={pub.url} target="_blank" rel="noopener noreferrer" className="cf-share-url">{pub.url}</a>
          <small className="cf-muted">Published {timeAgo(pub.publishedAt)}. It is a snapshot: press <b>Update live site</b> after you edit.</small>
          <div className="cf-row left">
            <button type="button" className="cf-btn small primary" onClick={publish} disabled={!!busy}>Update live site</button>
            <button type="button" className="cf-btn small" onClick={() => copy(pub.url, setNote)}>{note || "Copy link"}</button>
            <a className="cf-btn small" href={pub.url} target="_blank" rel="noopener noreferrer">Open ↗</a>
            <button type="button" className="cf-btn small danger" onClick={takeDown} disabled={!!busy}>Take down</button>
          </div>
        </div>
      ) : (
        <div className="cf-share-box">
          <label className="cf-field">Site name
            <span className="cf-affix"><input value={name} onChange={(e) => setName(slugify(e.target.value))} maxLength={40} aria-describedby="site-hint" /><em>.vercel.app</em></span>
          </label>
          <small id="site-hint" className="cf-muted">3-48 lowercase letters, numbers and single hyphens. If the name is taken you'll be asked to pick another. You can't rename later without republishing.</small>
          {!verified ? <div className="cf-alert warn">Verify your email first (check your inbox, or resend the link from your Account page).</div> : null}
          <button type="button" className="cf-btn primary" onClick={publish} disabled={!!busy || name.length < 3}>Publish live website</button>
        </div>
      )}
      {busy ? <p className="cf-muted"><span className="cf-spin" /> {busy}</p> : null}
      {error ? <div className="cf-alert" role="alert">{error}</div> : null}

      <h2 className="cf-h2">Simple link inside CareerForge</h2>
      <p className="cf-muted cf-tight">Instant, no setup. Anyone with the link sees your portfolio on this site while it is switched on.</p>
      <div className="cf-share-box">
        <label className="cf-switch"><input type="checkbox" checked={!!doc.isPublic} onChange={toggle} disabled={!!busy} /><span>{doc.isPublic ? "Public link is on" : "Public link is off"}</span></label>
        {doc.isPublic ? (
          <>
            <code className="cf-share-url">{appLink}</code>
            <div className="cf-row left"><button type="button" className="cf-btn small" onClick={() => copy(appLink, setNote2)}>{note2 || "Copy link"}</button><a className="cf-btn small" href={appLink} target="_blank" rel="noopener noreferrer">Open ↗</a></div>
          </>
        ) : null}
      </div>
      <p className="cf-fine">Published pages are plain static pages: they contain your name and contact details as shown on the portfolio, so check them before sharing.</p>
    </div>
  );
}
