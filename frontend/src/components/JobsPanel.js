import React from "react";

export default function JobsPanel({ recs }) {
  return (
    <div>
      <h2 className="cf-h2">Roles that fit you</h2>
      <p className="cf-muted cf-tight">Level detected: <b>{recs.level}</b>. Ranked by skill coverage and CV-to-role text similarity, fused with Reciprocal Rank Fusion. These are role suggestions with search links, not live job listings.</p>

      {recs.learnNext.length ? (
        <div className="cf-fixes">
          <h3>Learn next</h3>
          <p className="cf-muted cf-tight">Skills that would unlock the most of your top matches.</p>
          <ul className="cf-tagrow miss">{recs.learnNext.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      ) : null}

      {recs.roles.map((r) => (
        <article className="cf-role" key={r.id}>
          <header>
            <div>
              <h3>{r.title}</h3>
              <small className="cf-muted">{r.family} · {r.strength}</small>
            </div>
            <b className={`cf-pct ${r.matchPercent >= 70 ? "ok" : r.matchPercent >= 45 ? "mid" : "bad"}`}>{r.matchPercent}%</b>
          </header>
          <span className={`cf-meter ${r.matchPercent >= 70 ? "ok" : r.matchPercent >= 45 ? "mid" : "bad"}`}><i style={{ width: `${r.matchPercent}%` }} /></span>

          {r.matchedSkills.length ? (<><h4>You have</h4><ul className="cf-tagrow good">{r.matchedSkills.map((s) => <li key={s}>{s}</li>)}</ul></>) : null}
          {r.missingRequired.length ? (<><h4>Core skills to add</h4><ul className="cf-tagrow miss">{r.missingRequired.map((s) => <li key={s}>{s}</li>)}</ul></>) : null}

          <details>
            <summary>Project ideas to close the gap</summary>
            <ul className="cf-ideas">{r.projectIdeas.map((p) => <li key={p}>{p}</li>)}</ul>
          </details>
          <div className="cf-links">
            {r.searchLinks.map((l) => (
              <a key={l.label} className="cf-btn small" href={l.url} target="_blank" rel="noopener noreferrer">Search on {l.label}</a>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
