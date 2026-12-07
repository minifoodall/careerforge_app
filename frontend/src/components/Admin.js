import React, { useCallback, useEffect, useState } from "react";
import { Shell } from "./Layout";
import { useAuth } from "../auth";
import * as api from "../api";
import { TEMPLATES, getTemplate } from "../templates";
import { timeAgo } from "../utils";

const TABS = [["overview", "Overview"], ["users", "Users"], ["portfolios", "Portfolios"], ["messages", "Messages"], ["settings", "Settings"], ["audit", "Audit log"]];

/** Load data whenever `deps` change; returns [data, error, reload]. */
function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, error: "" });
  const load = useCallback(() => fn().then((data) => setState({ data, error: "" })).catch((e) => setState({ data: null, error: api.errorMessage(e) })), deps);
  useEffect(() => { load(); }, [load]);
  return [state.data, state.error, load];
}

function Err({ msg }) { return msg ? <div className="cf-alert" role="alert">{msg}</div> : null; }
function Pager({ page, total, limit, onPage }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="cf-pager"><button type="button" className="cf-btn small" disabled={page <= 1} onClick={() => onPage(page - 1)}>← Prev</button>
      <span className="cf-muted">Page {page} of {pages} · {total} total</span>
      <button type="button" className="cf-btn small" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next →</button></div>
  );
}

function Tile({ label, value, sub }) {
  return <div className="cf-tile"><span>{label}</span><b>{value}</b>{sub ? <small>{sub}</small> : null}</div>;
}

const SERIES = [["signups", "Sign-ups", "#3a3af0"], ["portfolios", "Portfolios", "#0e8f6b"], ["publishes", "Published", "#d9730d"]];

/** Grouped bars for the last 30 days, drawn as plain SVG. */
function DaysChart({ days }) {
  const W = 720, H = 190, pad = 24;
  const max = Math.max(1, ...days.flatMap((d) => SERIES.map(([k]) => d[k])));
  const gw = (W - pad * 2) / days.length;
  return (
    <figure className="cf-chart">
      <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label="Sign-ups, portfolios and publishes per day over the last 30 days">
        <line x1={pad} x2={W - pad} y1={H} y2={H} stroke="currentColor" opacity=".25" />
        <text x={2} y={12} fontSize="11" fill="currentColor" opacity=".6">{max}</text>
        {days.map((d, i) => SERIES.map(([k, , c], j) => {
          const h = (d[k] / max) * (H - 18);
          return <rect key={d.date + k} x={pad + i * gw + j * (gw / 3.3)} y={H - h} width={gw / 3.6} height={h} fill={c} rx="1"><title>{`${d.date}: ${d[k]} ${k}`}</title></rect>;
        }))}
        <text x={pad} y={H + 16} fontSize="11" fill="currentColor" opacity=".6">{days[0].date}</text>
        <text x={W - pad} y={H + 16} fontSize="11" textAnchor="end" fill="currentColor" opacity=".6">{days[days.length - 1].date}</text>
      </svg>
      <figcaption>{SERIES.map(([k, label, c]) => <span key={k}><i style={{ background: c }} />{label} ({days.reduce((a, d) => a + d[k], 0)})</span>)}</figcaption>
    </figure>
  );
}

function HBars({ rows, color = "#3a3af0" }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="cf-hbars">
      {rows.length ? rows.map((r) => (
        <li key={r.label}><span>{r.label}</span><div><i style={{ width: `${(r.count / max) * 100}%`, background: color }} /></div><b>{r.count}</b></li>
      )) : <li className="cf-muted">No data yet</li>}
    </ul>
  );
}

function Overview() {
  const [s, err] = useLoad(api.adminStats, []);
  if (err) return <Err msg={err} />;
  if (!s) return <p className="cf-muted"><span className="cf-spin" /> Loading…</p>;
  const t = s.totals;
  return (
    <>
      <div className="cf-tiles">
        <Tile label="Users" value={t.users} sub={`${t.verified} verified · ${t.admins} admin`} />
        <Tile label="Portfolios" value={t.portfolios} sub={`${t.guestPortfolios} not yet claimed`} />
        <Tile label="Live websites" value={t.published} sub={`${t.publicLinks} public links`} />
        <Tile label="Messages" value={t.messages} sub={`${t.unread} unread`} />
        <Tile label="Avg ATS score" value={s.ats.average ?? "-"} />
        <Tile label="Blocked users" value={t.blocked} />
      </div>
      <div className="cf-panel-card"><h2>Last 30 days</h2><DaysChart days={s.days} /></div>
      <div className="cf-two">
        <div className="cf-panel-card"><h2>Templates in use</h2><HBars rows={s.templates.map((x) => ({ label: getTemplate(x.id).name, count: x.count }))} /></div>
        <div className="cf-panel-card"><h2>ATS score spread</h2><HBars rows={s.ats.buckets} color="#0e8f6b" /></div>
      </div>
      <p className="cf-muted">Storage: <b>{s.storage === "mongo" ? "MongoDB" : "in-memory (data is lost on restart)"}</b> · Publishing to Vercel: <b>{s.publishing ? "configured" : "not configured (VERCEL_TOKEN missing)"}</b></p>
    </>
  );
}

function useDebounced(v, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

function Users({ me }) {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const [res, err, reload] = useLoad(() => api.adminUsers({ q: dq, role, page }), [dq, role, page]);
  const [msg, setMsg] = useState("");
  const act = async (fn, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setMsg("");
    try { await fn(); reload(); } catch (e) { setMsg(api.errorMessage(e)); }
  };
  return (
    <>
      <div className="cf-toolbar">
        <input type="search" placeholder="Search name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search users" />
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter by role"><option value="">All roles</option><option value="admin">Admins</option><option value="user">Users</option></select>
      </div>
      <Err msg={err || msg} />
      <div className="cf-table-wrap"><table className="cf-table">
        <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Portfolios</th><th>Joined</th><th>Last login</th><th /></tr></thead>
        <tbody>
          {(res ? res.items : []).map((u) => (
            <tr key={u.id}>
              <td><b>{u.name}</b><br /><span className="cf-muted">{u.email}</span></td>
              <td>{u.role}</td>
              <td>{u.blocked ? <em className="cf-tag bad">Blocked</em> : u.verified ? <em className="cf-tag ok">Verified</em> : <em className="cf-tag">Unverified</em>}</td>
              <td>{u.portfolios}</td>
              <td>{timeAgo(u.createdAt)}</td>
              <td>{u.lastLoginAt ? timeAgo(u.lastLoginAt) : "never"}</td>
              <td className="cf-actions">
                {u.id !== me.id ? (
                  <>
                    <button type="button" className="cf-btn small" onClick={() => act(() => api.adminUpdateUser(u.id, { role: u.role === "admin" ? "user" : "admin" }), `Make ${u.email} ${u.role === "admin" ? "a normal user" : "an admin"}?`)}>{u.role === "admin" ? "Remove admin" : "Make admin"}</button>
                    <button type="button" className="cf-btn small" onClick={() => act(() => api.adminUpdateUser(u.id, { blocked: !u.blocked }))}>{u.blocked ? "Unblock" : "Block"}</button>
                    {!u.verified ? <button type="button" className="cf-btn small" onClick={() => act(() => api.adminUpdateUser(u.id, { verified: true }))}>Mark verified</button> : null}
                    <button type="button" className="cf-btn small danger" onClick={() => act(() => api.adminDeleteUser(u.id), `Delete ${u.email} and all of their portfolios and live sites?`)}>Delete</button>
                  </>
                ) : <span className="cf-muted">You</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
      {res ? <Pager page={page} total={res.total} limit={res.limit} onPage={setPage} /> : null}
    </>
  );
}

function Portfolios() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const [res, err, reload] = useLoad(() => api.adminPortfolios({ q: dq, filter, page }), [dq, filter, page]);
  const [msg, setMsg] = useState("");
  const act = async (fn, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setMsg("");
    try { await fn(); reload(); } catch (e) { setMsg(api.errorMessage(e)); }
  };
  return (
    <>
      <div className="cf-toolbar">
        <input type="search" placeholder="Search name, email or id" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search portfolios" />
        <select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }} aria-label="Filter portfolios">
          <option value="">All</option><option value="published">Live websites</option><option value="public">Public links</option><option value="guest">Unclaimed (guest)</option>
        </select>
      </div>
      <Err msg={err || msg} />
      <div className="cf-table-wrap"><table className="cf-table">
        <thead><tr><th>Portfolio</th><th>Owner</th><th>Template</th><th>ATS</th><th>Sharing</th><th>Updated</th><th /></tr></thead>
        <tbody>
          {(res ? res.items : []).map((p) => (
            <tr key={p.id}>
              <td><b>{p.name || "Untitled"}</b><br /><span className="cf-muted">{p.headline}</span></td>
              <td>{p.ownerEmail || <em className="cf-tag">guest</em>}</td>
              <td>{getTemplate(p.template).name}</td>
              <td>{p.atsScore ?? "-"}</td>
              <td>{p.published ? <a href={p.published.url} target="_blank" rel="noopener noreferrer">{p.published.url.replace("https://", "")} ↗</a> : null}{p.isPublic ? <><br /><a href={`#/p/${p.id}`} target="_blank" rel="noopener noreferrer">public link ↗</a></> : null}{!p.published && !p.isPublic ? <span className="cf-muted">private</span> : null}</td>
              <td>{timeAgo(p.updatedAt)}</td>
              <td className="cf-actions">
                {p.published ? <button type="button" className="cf-btn small" onClick={() => act(() => api.adminUnpublish(p.id), "Take this live website down?")}>Take down site</button> : null}
                {p.isPublic ? <button type="button" className="cf-btn small" onClick={() => act(() => api.adminMakePrivate(p.id))}>Make private</button> : null}
                <button type="button" className="cf-btn small danger" onClick={() => act(() => api.adminDeletePortfolio(p.id), "Delete this portfolio permanently?")}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
      {res ? <Pager page={page} total={res.total} limit={res.limit} onPage={setPage} /> : null}
    </>
  );
}

function Messages() {
  const [unread, setUnread] = useState(false);
  const [page, setPage] = useState(1);
  const [res, err, reload] = useLoad(() => api.adminMessages({ unread: unread ? 1 : 0, page }), [unread, page]);
  const [open, setOpen] = useState(null);
  return (
    <>
      <div className="cf-toolbar"><label className="cf-switch"><input type="checkbox" checked={unread} onChange={(e) => { setUnread(e.target.checked); setPage(1); }} /><span>Unread only</span></label></div>
      <Err msg={err} />
      {res && !res.items.length ? <p className="cf-muted">No messages.</p> : null}
      <ul className="cf-inbox">
        {(res ? res.items : []).map((m) => (
          <li key={m.id} className={m.read ? "" : "unread"}>
            <button type="button" className="cf-inbox-head" aria-expanded={open === m.id} onClick={() => { setOpen(open === m.id ? null : m.id); if (!m.read) api.adminReadMessage(m.id, true).then(reload); }}>
              <b>{m.subject || "(no subject)"}</b><span>{m.name} &lt;{m.email}&gt;</span><small>{timeAgo(m.createdAt)}</small>
            </button>
            {open === m.id ? (
              <div className="cf-inbox-body">
                <p>{m.message}</p>
                <div className="cf-row left">
                  <a className="cf-btn small" href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + (m.subject || "your message"))}`}>Reply by email</a>
                  <button type="button" className="cf-btn small" onClick={() => api.adminReadMessage(m.id, !m.read).then(reload)}>Mark {m.read ? "unread" : "read"}</button>
                  <button type="button" className="cf-btn small danger" onClick={() => window.confirm("Delete this message?") && api.adminDeleteMessage(m.id).then(reload)}>Delete</button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {res ? <Pager page={page} total={res.total} limit={res.limit} onPage={setPage} /> : null}
    </>
  );
}

function SettingsTab() {
  const { settings, refreshSettings } = useAuth();
  const [text, setText] = useState(settings.announcement.text);
  const [active, setActive] = useState(settings.announcement.active);
  const [off, setOff] = useState(settings.disabledTemplates);
  const [signups, setSignups] = useState(settings.allowSignups);
  const [state, setState] = useState("");
  const save = async () => {
    setState("Saving…");
    try {
      await api.adminSaveSettings({ announcement: { text, active }, disabledTemplates: off, allowSignups: signups });
      await refreshSettings();
      setState("Saved.");
    } catch (e) { setState(api.errorMessage(e)); }
  };
  const flip = (id) => setOff(off.includes(id) ? off.filter((x) => x !== id) : [...off, id]);
  return (
    <div className="cf-form wide">
      <div className="cf-panel-card">
        <h2>Announcement banner</h2>
        <p className="cf-muted">Shown at the top of every page.</p>
        <label>Text<input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="e.g. New templates added this week!" /></label>
        <label className="cf-switch"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /><span>Show the banner</span></label>
      </div>
      <div className="cf-panel-card">
        <h2>Sign-ups</h2>
        <label className="cf-switch"><input type="checkbox" checked={signups} onChange={(e) => setSignups(e.target.checked)} /><span>Allow new sign-ups</span></label>
      </div>
      <div className="cf-panel-card">
        <h2>Templates</h2>
        <p className="cf-muted">Switch a template off to hide it from the picker. Portfolios already using it keep working.</p>
        <ul className="cf-checks">
          {TEMPLATES.map((t) => <li key={t.id}><label className="cf-switch"><input type="checkbox" checked={!off.includes(t.id)} onChange={() => flip(t.id)} /><span>{t.name}</span></label></li>)}
        </ul>
      </div>
      <div className="cf-row left"><button type="button" className="cf-btn primary" onClick={save}>Save settings</button><span className="cf-muted">{state}</span></div>
    </div>
  );
}

function Audit() {
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [res, err] = useLoad(() => api.adminAudit({ action, page }), [action, page]);
  return (
    <>
      <div className="cf-toolbar">
        <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} aria-label="Filter by action">
          <option value="">All actions</option><option value="user">User</option><option value="portfolio">Portfolio</option><option value="admin">Admin</option><option value="settings">Settings</option>
        </select>
      </div>
      <Err msg={err} />
      <div className="cf-table-wrap"><table className="cf-table">
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Details</th></tr></thead>
        <tbody>
          {(res ? res.items : []).map((a) => (
            <tr key={a.id}><td title={new Date(a.createdAt).toLocaleString()}>{timeAgo(a.createdAt)}</td><td>{a.actorEmail}</td><td><code>{a.action}</code></td><td className="cf-muted cf-clip">{JSON.stringify(a.meta)}</td></tr>
          ))}
        </tbody>
      </table></div>
      {res ? <Pager page={page} total={res.total} limit={res.limit} onPage={setPage} /> : null}
    </>
  );
}

export default function Admin({ tab }) {
  const { user, loading } = useAuth();
  useEffect(() => {
    if (loading) return;
    if (!user) window.location.hash = "#/login";
    else if (user.role !== "admin") window.location.hash = "#/dashboard";
  }, [user, loading]);
  if (!user || user.role !== "admin") return <Shell><p className="cf-muted cf-page">Checking access…</p></Shell>;
  return (
    <Shell>
      <div className="cf-page wide">
        <h1>Admin panel</h1>
        <nav className="cf-subtabs" aria-label="Admin sections">
          {TABS.map(([id, label]) => <a key={id} href={`#/admin/${id}`} className={tab === id ? "on" : ""} aria-current={tab === id ? "page" : undefined}>{label}</a>)}
        </nav>
        {tab === "overview" ? <Overview /> : null}
        {tab === "users" ? <Users me={user} /> : null}
        {tab === "portfolios" ? <Portfolios /> : null}
        {tab === "messages" ? <Messages /> : null}
        {tab === "settings" ? <SettingsTab /> : null}
        {tab === "audit" ? <Audit /> : null}
      </div>
    </Shell>
  );
}
