import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Portfolio from "../templates/Portfolio";
import { getTemplate } from "../templates";
import { LAYOUT_KEYS } from "../templates/layouts";
import { fullOrder, moveSection } from "../templates/sections";
import { getPortfolio, savePortfolio, analyze, errorMessage } from "../api";
import { prune, downloadHtml, buildHtml } from "../utils";
import { useAuth } from "../auth";
import { AuthGate } from "./AuthPages";
import { AccountMenu, useDismiss } from "./Layout";
import ShareTab from "./ShareTab";
import TemplatePicker from "./TemplatePicker";
import Editor, { accFor, SECTION_LABELS } from "./Editor";
import AtsPanel from "./AtsPanel";
import JobsPanel from "./JobsPanel";

const TABS = [
  { id: "design", label: "Design" },
  { id: "content", label: "Content" },
  { id: "ats", label: "ATS score" },
  { id: "jobs", label: "Jobs" },
  { id: "share", label: "Share" },
];

// blank items for list sections ("+ Add" in developer mode)
const BLANK = {
  experience: () => ({ title: "", company: "", location: "", start: "", end: "", bullets: [] }),
  projects: () => ({ name: "", year: "", tech: [], github: "", live: "", bullets: [] }),
  education: () => ({ degree: "", institution: "", location: "", start: "", end: "", grade: "" }),
  training: () => ({ title: "", org: "", start: "", end: "", bullets: [], link: "" }),
  certifications: () => ({ title: "", issuer: "", date: "", link: "" }),
};
const NOUN = { experience: "job", projects: "project", education: "education entry", training: "training entry", certifications: "certificate", custom: "section" };

export default function Workspace({ id }) {
  const { user, settings } = useAuth();
  const [gate, setGate] = useState(null);
  const [doc, setDoc] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("design");
  const [device, setDevice] = useState("desktop");
  const [save, setSave] = useState("saved");
  const [roleId, setRoleId] = useState("");
  const [devMode, setDevMode] = useState(true);
  const [focus, setFocus] = useState(null);
  const [menu, setMenu] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const docRef = useRef(null);
  const pending = useRef({});
  const timer = useRef(null);
  const roleRef = useRef("");
  const menuRef = useRef(null);
  useDismiss(menuRef, menu, setMenu);

  useEffect(() => {
    let live = true;
    getPortfolio(id)
      .then((r) => {
        if (!live) return;
        docRef.current = r.portfolio;
        setDoc(r.portfolio);
        setAnalysis(r);
      })
      .catch((e) => live && setError(errorMessage(e)));
    return () => { live = false; };
  }, [id]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const patch = pending.current;
    pending.current = {};
    if (!Object.keys(patch).length) return Promise.resolve();
    return savePortfolio(id, { ...patch, roleId: roleRef.current || undefined })
      .then((r) => {
        setAnalysis(r);
        setSave(Object.keys(pending.current).length ? "saving" : "saved");
      })
      .catch(() => {
        pending.current = { ...patch, ...pending.current };
        setSave("error");
      });
  }, [id]);

  // save anything still pending when leaving the page
  useEffect(() => () => {
    clearTimeout(timer.current);
    if (Object.keys(pending.current).length) savePortfolio(id, pending.current).catch(() => {});
  }, [id]);

  const isGuest = !!analysis && analysis.access === "guest";
  const guestRef = useRef(false);
  guestRef.current = isGuest;
  /** Guests can look around; anything that changes or exports needs an account. Returns true when allowed. */
  const guard = useCallback((reason, force) => {
    if (guestRef.current || force) { setGate(reason || true); return false; }
    return true;
  }, []);

  const apply = useCallback((patch) => {
    if (guestRef.current) { setGate("Create a free account to edit your portfolio. Your CV has already been turned into a portfolio, and it will be saved to your account."); return; }
    docRef.current = { ...docRef.current, ...patch };
    setDoc(docRef.current);
    pending.current = { ...pending.current, ...patch };
    setSave("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 700);
  }, [flush]);

  const focusOn = useCallback((section, index) => {
    setTab("content");
    setFocus({ section, acc: accFor(section), index, nonce: Date.now() });
  }, []);

  /** Handlers the template calls in developer mode. */
  const devApi = useMemo(() => ({
    add(section) {
      const d = docRef.current.data;
      if (BLANK[section]) {
        const list = [...(d[section] || []), BLANK[section]()];
        apply({ data: { ...d, [section]: list } });
        focusOn(section, list.length - 1);
      } else focusOn(section);
    },
    edit: (section, index) => focusOn(section, index),
    remove(section, key) {
      if (!window.confirm(`Remove this ${NOUN[section] || "item"}? This can't be undone.`)) return;
      const d = docRef.current.data;
      if (section === "custom") apply({ data: { ...d, custom: (d.custom || []).filter((c) => c.id !== key) } });
      else apply({ data: { ...d, [section]: (d[section] || []).filter((_, i) => i !== key) } });
    },
    hide(section) {
      const d = docRef.current.data;
      apply({ data: { ...d, hidden: [...new Set([...(d.hidden || []), section])] } });
    },
    move(section, target) {
      const d = docRef.current.data;
      const keys = LAYOUT_KEYS[getTemplate(docRef.current.template).layout];
      apply({ data: { ...d, order: moveSection(fullOrder(d, keys), section, target) } });
    },
  }), [apply, focusOn]);

  const showSection = (key) => {
    const d = docRef.current.data;
    apply({ data: { ...d, hidden: (d.hidden || []).filter((k) => k !== key) } });
  };
  const addCustom = () => {
    const title = newTitle.trim();
    if (!title) return;
    const d = docRef.current.data;
    const sec = { id: "c" + Math.random().toString(36).slice(2, 7), title, items: [] };
    apply({ data: { ...d, custom: [...(d.custom || []), sec] } });
    setNewTitle("");
    setMenu(false);
    focusOn("custom:" + sec.id);
  };

  const runAnalyze = async ({ jd, role }) => {
    if (!guard("Create a free account to score your CV against a job description.")) return;
    roleRef.current = role || "";
    setRoleId(role || "");
    await flush();
    const r = await analyze(id, { jd, roleId: role || undefined });
    docRef.current = { ...docRef.current, jd };
    setAnalysis(r);
  };

  const view = useMemo(() => (doc ? prune(doc.data) : null), [doc]);
  const tpl = doc ? getTemplate(doc.template) : null;

  /** The page exactly as visitors see it: no prompts, no controls. */
  const cleanMarkup = () => renderToStaticMarkup(<Portfolio data={view} templateId={doc.template} accent={doc.accent} dev={null} />);
  const printClean = () => {
    if (!guard("Create a free account to download or print your portfolio.")) return;
    const was = devMode;
    setDevMode(false);
    setTimeout(() => { window.print(); setDevMode(was); }, 150);
  };

  if (error) {
    return (
      <div className="cf-center">
        <h1>Couldn’t open this portfolio</h1>
        <p className="cf-muted">{error}</p>
        <a className="cf-btn primary" href="#/">Back to home</a>
      </div>
    );
  }
  if (!doc || !analysis) return <div className="cf-center"><p className="cf-muted"><span className="cf-spin" /> Loading…</p></div>;

  const ats = analysis.ats;
  const hidden = doc.data.hidden || [];
  return (
    <div className="cf-work">
      {gate ? <AuthGate reason={typeof gate === "string" ? gate : ""} onClose={() => setGate(null)} onDone={() => window.location.reload()} /> : null}
      <header className="cf-bar cf-hide-print">
        <a className="cf-back" href={user ? "#/dashboard" : "#/"} aria-label={user ? "Back to my portfolios" : "Back to home"}>← {user ? "My portfolios" : "Home"}</a>
        <div className="cf-bar-title">
          <b>{doc.data.name || "Untitled portfolio"}</b>
          <span className={`cf-save ${save}`} role="status">{save === "saving" ? "Saving…" : save === "error" ? "Not saved - retrying on next edit" : "All changes saved"}</span>
        </div>
        {user && user.role === "admin" ? (
          <span className={`cf-pill ${analysis.storage === "mongo" ? "ok" : "warn"}`} title={analysis.storage === "mongo" ? "Stored in MongoDB" : "MongoDB is not connected: data resets when the server restarts"}>
            {analysis.storage === "mongo" ? "MongoDB" : "Memory only"}
          </span>
        ) : null}
        <div className="cf-bar-actions">
          <button type="button" className="cf-btn small" onClick={() => setTab("share")}>Share</button>
          <button type="button" className="cf-btn small" onClick={() => guard("Create a free account to download your portfolio.") && downloadHtml(cleanMarkup(), doc.data.name)}>Download HTML</button>
          <button type="button" className="cf-btn small primary" onClick={printClean}>Print / PDF</button>
        </div>
        <AccountMenu />
      </header>

      {isGuest ? (
        <div className="cf-guest-bar cf-hide-print" role="status">
          <span>You’re previewing your portfolio. <b>Create a free account</b> to edit it, try other templates, download it and publish a live link.</span>
          <button type="button" className="cf-btn small primary" onClick={() => setGate(true)}>Sign up / Log in</button>
        </div>
      ) : null}
      <div className="cf-layout">
        <aside className="cf-panel cf-hide-print">
          <nav className="cf-tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
                {t.label}
                {t.id === "ats" ? <em className={`cf-badge ${ats.total >= 70 ? "ok" : ats.total >= 50 ? "mid" : "bad"}`}>{ats.total}</em> : null}
              </button>
            ))}
          </nav>
          <div className="cf-panel-body">
            {tab === "design" ? (
              <TemplatePicker disabled={settings.disabledTemplates} data={view} current={doc.template} accent={doc.accent} onTemplate={(t) => apply({ template: t })} onAccent={(a) => apply({ accent: a })} />
            ) : null}
            {tab === "content" ? <Editor data={doc.data} report={analysis.report} focus={focus} layoutKeys={LAYOUT_KEYS[tpl.layout]} onChange={(d) => apply({ data: d })} /> : null}
            {tab === "ats" ? <AtsPanel ats={ats} jd={doc.jd || ""} roleId={roleId} roles={analysis.recommendations.roles} onAnalyze={runAnalyze} /> : null}
            {tab === "jobs" ? <JobsPanel recs={analysis.recommendations} /> : null}
            {tab === "share" ? (
              <ShareTab doc={doc} user={user} guard={guard} getHtml={() => buildHtml(cleanMarkup(), doc.data.name)}
                onDoc={(p) => { docRef.current = { ...docRef.current, isPublic: p.isPublic, published: p.published }; setDoc(docRef.current); }} />
            ) : null}
          </div>
        </aside>

        <section className="cf-preview">
          <div className="cf-preview-bar cf-hide-print">
            <span>{tpl.name}</span>
            <div className="cf-preview-tools">
              <label className="cf-switch" title="Shows prompts for missing data and add / edit / hide / remove controls on the page">
                <input type="checkbox" checked={devMode} onChange={(e) => setDevMode(e.target.checked)} />
                <span>Developer mode</span>
              </label>
              {devMode ? (
                <div className="cf-menu" ref={menuRef}>
                  <button type="button" className="cf-btn small" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>+ Add section</button>
                  {menu ? (
                    <div className="cf-menu-pop" role="menu">
                      {hidden.length ? (
                        <>
                          <p className="cf-menu-h">Hidden sections</p>
                          {hidden.map((k) => <button key={k} type="button" role="menuitem" onClick={() => { showSection(k); setMenu(false); }}>Show {SECTION_LABELS[k] || k}</button>)}
                        </>
                      ) : null}
                      <p className="cf-menu-h">Your own section</p>
                      <div className="cf-menu-new">
                        <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCustom()} placeholder="e.g. Volunteering" aria-label="New section title" autoFocus />
                        <button type="button" className="cf-btn small primary" onClick={addCustom} disabled={!newTitle.trim()}>Add</button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
              <div className="cf-seg" role="group" aria-label="Preview size">
                <button type="button" className={device === "desktop" ? "on" : ""} onClick={() => setDevice("desktop")}>Desktop</button>
                <button type="button" className={device === "mobile" ? "on" : ""} onClick={() => setDevice("mobile")}>Phone</button>
              </div>
            </div>
          </div>
          <div className="cf-preview-scroll">
            <div className={`cf-frame ${device}`}>
              <div className="cf-print-target">
                <Portfolio data={view} templateId={doc.template} accent={doc.accent} dev={devMode ? devApi : null} />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
