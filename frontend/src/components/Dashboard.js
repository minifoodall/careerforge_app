import React, { useCallback, useEffect, useRef, useState } from "react";
import { Shell } from "./Layout";
import { useAuth } from "../auth";
import * as api from "../api";
import { listPortfolios, deletePortfolio, uploadCv, errorMessage, resendVerification } from "../api";
import { getTemplate } from "../templates";
import { timeAgo } from "../utils";

export function Dashboard() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mail, setMail] = useState("");
  const fileRef = useRef(null);

  const refresh = useCallback(() => listPortfolios().then((r) => setItems(r.items)).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => {
    if (loading) return;
    if (!user) { window.location.hash = "#/login"; return; }
    refresh();
  }, [user, loading, refresh]);

  const remove = async (it) => {
    if (!window.confirm(`Delete "${it.name || "this portfolio"}"? ${it.published ? "Its live website will be taken down too. " : ""}This can't be undone.`)) return;
    await deletePortfolio(it.id).catch((e) => setError(errorMessage(e)));
    refresh();
  };
  const create = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try { const r = await uploadCv(file); window.location.hash = `#/edit/${r.portfolio.id}`; } catch (e) { setError(errorMessage(e)); setBusy(false); }
  };
  const resend = () => resendVerification().then(() => setMail("Verification email sent. Check your inbox.")).catch((e) => setMail(errorMessage(e)));

  return (
    <Shell>
      <div className="cf-page">
        <div className="cf-page-head">
          <div><h1>My portfolios</h1><p className="cf-muted">Hi {user ? user.name : ""}. Everything you build is saved here.</p></div>
          <div>
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => create(e.target.files[0])} />
            <button type="button" className="cf-btn primary" disabled={busy} onClick={() => fileRef.current.click()}>{busy ? "Reading…" : "+ New from CV (PDF)"}</button>
          </div>
        </div>
        {user && !user.verified ? (
          <div className="cf-alert warn">Verify your email to publish live links. <button type="button" className="cf-link" onClick={resend}>Resend verification email</button> {mail ? <b>{mail}</b> : null}</div>
        ) : null}
        {error ? <div className="cf-alert" role="alert">{error}</div> : null}
        {items === null ? <p className="cf-muted"><span className="cf-spin" /> Loading…</p> : null}
        {items && !items.length ? (
          <div className="cf-empty"><h2>No portfolios yet</h2><p className="cf-muted">Upload your CV to create your first one.</p><a className="cf-btn primary" href="#/">Go to the home page</a></div>
        ) : null}
        <ul className="cf-saved-grid">
          {(items || []).map((it) => (
            <li key={it.id} className="cf-saved-card">
              <a href={`#/edit/${it.id}`}>
                <b>{it.name || "Untitled"}</b>
                <span>{it.headline || "No headline"}</span>
                <small>{getTemplate(it.template).name} · ATS {it.atsScore ?? "-"} · edited {timeAgo(it.updatedAt)}</small>
                <span className="cf-tags">
                  {it.published ? <em className="cf-tag ok">Live</em> : null}
                  {it.isPublic ? <em className="cf-tag">Public link</em> : null}
                </span>
              </a>
              {it.published ? <a className="cf-card-link" href={it.published.url} target="_blank" rel="noopener noreferrer">{it.published.url.replace("https://", "")} ↗</a> : null}
              <button type="button" className="cf-icon-btn" aria-label={`Delete ${it.name || "portfolio"}`} onClick={() => remove(it)}>Delete</button>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
}

export function Account() {
  const { user, loading, setUser, logout } = useAuth();
  const [name, setName] = useState("");
  const [pw, setPw] = useState({ current: "", next: "" });
  const [del, setDel] = useState("");
  const [msg, setMsg] = useState({});
  useEffect(() => {
    if (loading) return;
    if (!user) window.location.hash = "#/login";
    else setName(user.name);
  }, [user, loading]);
  if (!user) return <Shell narrow><p className="cf-muted">Loading…</p></Shell>;
  const run = (key, fn) => async (e) => {
    e.preventDefault();
    setMsg({ ...msg, [key]: "…" });
    try { setMsg({ ...msg, [key]: (await fn()) || "Saved." }); } catch (err) { setMsg({ ...msg, [key]: errorMessage(err), bad: key }); }
  };
  return (
    <Shell narrow>
      <div className="cf-page">
        <h1>Account</h1>
        <p className="cf-muted">{user.email} · {user.verified ? "email verified" : "email not verified"} · {user.role}</p>
        {!user.verified ? <button type="button" className="cf-btn small" onClick={run("verify", async () => { await api.resendVerification(); return "Verification email sent."; })}>Resend verification email</button> : null}
        {msg.verify ? <span className="cf-muted"> {msg.verify}</span> : null}

        <form className="cf-panel-card cf-form" onSubmit={run("name", async () => { const r = await api.updateProfile(name); setUser(r.user); })}>
          <h2>Profile</h2>
          <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <button className="cf-btn primary">Save name</button>{msg.name ? <small className={msg.bad === "name" ? "cf-bad" : "cf-muted"}>{msg.name}</small> : null}
        </form>

        <form className="cf-panel-card cf-form" onSubmit={run("pw", async () => { await api.changePassword(pw.current, pw.next); setPw({ current: "", next: "" }); return "Password changed."; })}>
          <h2>Change password</h2>
          <label>Current password<input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
          <label>New password<input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /><small className="cf-muted">At least 8 characters, with a letter and a number.</small></label>
          <button className="cf-btn primary">Change password</button>{msg.pw ? <small className={msg.bad === "pw" ? "cf-bad" : "cf-muted"}>{msg.pw}</small> : null}
        </form>

        <form className="cf-panel-card cf-form danger" onSubmit={async (e) => {
          e.preventDefault();
          if (!window.confirm("Delete your account, all your portfolios and any published sites? This can't be undone.")) return;
          try { await api.deleteAccount(del); logout(); } catch (err) { setMsg({ ...msg, del: errorMessage(err), bad: "del" }); }
        }}>
          <h2>Delete account</h2>
          <p className="cf-muted">Removes your profile, every portfolio and every published site.</p>
          <label>Type your password to confirm<input type="password" value={del} onChange={(e) => setDel(e.target.value)} /></label>
          <button className="cf-btn danger" disabled={!del}>Delete my account</button>{msg.del ? <small className="cf-bad">{msg.del}</small> : null}
        </form>
      </div>
    </Shell>
  );
}
