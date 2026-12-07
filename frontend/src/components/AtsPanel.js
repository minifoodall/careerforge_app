import React, { useState } from "react";
import { errorMessage } from "../api";

const ICON = { pass: "✓", warn: "!", fail: "✕" };
const tone = (pct) => (pct >= 0.75 ? "ok" : pct >= 0.5 ? "mid" : "bad");

function Ring({ value, grade }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className={`cf-ring ${tone(value / 100)}`} role="img" aria-label={`ATS score ${value} out of 100, ${grade}`}>
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={r} className="track" />
        <circle cx="60" cy="60" r={r} className="bar" strokeDasharray={`${(c * value) / 100} ${c}`} transform="rotate(-90 60 60)" />
      </svg>
      <div><b>{value}</b><span>{grade}</span></div>
    </div>
  );
}

export default function AtsPanel({ ats, jd, roleId, roles, onAnalyze }) {
  const [text, setText] = useState(jd);
  const [role, setRole] = useState(roleId);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const run = async () => {
    setBusy(true);
    setErr("");
    try {
      await onAnalyze({ jd: text, role });
    } catch (e) {
      setErr(errorMessage(e));
    }
    setBusy(false);
  };
  const kw = ats.keywords;

  return (
    <div>
      <div className="cf-score">
        <Ring value={ats.total} grade={ats.grade} />
        <div>
          <h2 className="cf-h2">ATS readiness</h2>
          <p className="cf-muted cf-tight">{kw.mode === "jd" ? "Scored against the job description you pasted." : `Scored against a typical ${kw.target} role.`}</p>
        </div>
      </div>

      {ats.topFixes.length ? (
        <div className="cf-fixes">
          <h3>Biggest wins</h3>
          <ol>
            {ats.topFixes.map((f) => (
              <li key={f.label}><b>{f.label}</b> <em>+{f.gain} pts</em><span>{f.tip}</span></li>
            ))}
          </ol>
        </div>
      ) : null}

      <h3 className="cf-h3">Score breakdown</h3>
      {ats.layers.map((l) => (
        <details className="cf-layer" key={l.id}>
          <summary>
            <span className="cf-layer-name">{l.name}</span>
            <span className="cf-layer-score">{l.score}/{l.max}</span>
            <span className={`cf-meter ${tone(l.score / l.max)}`}><i style={{ width: `${(l.score / l.max) * 100}%` }} /></span>
          </summary>
          <p className="cf-muted cf-tight">{l.blurb}</p>
          <ul className="cf-checks">
            {l.checks.map((c) => (
              <li key={c.id} className={c.status}>
                <span className="cf-ico" aria-hidden="true">{ICON[c.status]}</span>
                <div>
                  <b>{c.label}</b> <small>{c.points}/{c.max}{c.detail ? ` (${c.detail})` : ""}</small>
                  {c.tip ? <p>{c.tip}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </details>
      ))}

      <h3 className="cf-h3">Test against a job</h3>
      <label className="cf-field">
        <span>Target role (when no job description is pasted)</span>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Best match for my CV</option>
          {roles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
        </select>
      </label>
      <label className="cf-field">
        <span>Paste a job description (optional)</span>
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the full job posting to see which keywords you’re missing." />
      </label>
      <button type="button" className="cf-btn primary" onClick={run} disabled={busy}>{busy ? "Scoring…" : "Re-score"}</button>
      {err ? <div className="cf-alert" role="alert">{err}</div> : null}

      {kw.matched.length || kw.missing.length ? (
        <div className="cf-kw">
          {kw.matched.length ? (<><h4>Found in your CV</h4><ul className="cf-tagrow good">{kw.matched.map((k) => <li key={k}>{k}</li>)}</ul></>) : null}
          {kw.missing.length ? (<><h4>Missing</h4><ul className="cf-tagrow miss">{kw.missing.map((k) => <li key={k}>{k}</li>)}</ul></>) : null}
        </div>
      ) : null}

      <p className="cf-fine">{ats.disclaimer}</p>
    </div>
  );
}
