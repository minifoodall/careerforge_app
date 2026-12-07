import React from "react";
import Portfolio from "../templates/Portfolio";
import { TEMPLATES, getTemplate } from "../templates";

const PRESETS = ["#2563eb", "#7c3aed", "#db2777", "#e11d48", "#ea580c", "#059669", "#0e7490", "#111827"];

export default function TemplatePicker({ disabled = [], data, current, accent, onTemplate, onAccent }) {
  const tpl = getTemplate(current);
  return (
    <div>
      <h2 className="cf-h2">Template</h2>
      <p className="cf-muted cf-tight">Each card is a live preview of your own content. Switching never changes your text.</p>
      <ul className="cf-tpl-grid">
        {TEMPLATES.filter((t) => !disabled.includes(t.id) || t.id === current).map((t) => (
          <li key={t.id}>
            <button type="button" className={`cf-tpl ${t.id === current ? "on" : ""}`} onClick={() => onTemplate(t.id)} aria-pressed={t.id === current}>
              <span className="cf-tpl-thumb" aria-hidden="true">
                <span className="cf-tpl-scale"><Portfolio data={data} templateId={t.id} /></span>
              </span>
              <b>{t.name}</b>
              <span className="cf-muted">{t.tagline}</span>
            </button>
          </li>
        ))}
      </ul>

      <h2 className="cf-h2">Accent colour</h2>
      <p className="cf-muted cf-tight">Overrides the highlight colour of {tpl.name}.</p>
      <div className="cf-swatches">
        <button type="button" className={`cf-swatch reset ${!accent ? "on" : ""}`} style={{ background: tpl.accent }} onClick={() => onAccent("")} aria-label="Template default colour" title="Template default" />
        {PRESETS.map((c) => (
          <button key={c} type="button" className={`cf-swatch ${accent === c ? "on" : ""}`} style={{ background: c }} onClick={() => onAccent(c)} aria-label={`Use ${c}`} />
        ))}
        <label className="cf-swatch custom" title="Pick any colour">
          <input type="color" value={accent || tpl.accent} onChange={(e) => onAccent(e.target.value)} aria-label="Custom accent colour" />
        </label>
      </div>
    </div>
  );
}
