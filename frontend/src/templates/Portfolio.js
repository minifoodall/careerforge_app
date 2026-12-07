import React from "react";
import { getTemplate } from "./index";
import { LAYOUTS } from "./layouts";
import { DevContext } from "./sections";
import "./templates.css";

/** Pick black or white text for a given background hex. */
export function readableOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#fff";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5 ? "#111" : "#fff";
}

/**
 * `dev` = null renders the clean, public page.
 * `dev` = { add, edit, remove, hide } renders developer mode (prompts + controls).
 */
export default function Portfolio({ data, templateId, accent, dev = null }) {
  const t = getTemplate(templateId);
  const Layout = LAYOUTS[t.layout];
  const style = accent ? { "--pf-accent": accent, "--pf-on-accent": readableOn(accent) } : undefined;
  return (
    <DevContext.Provider value={dev}>
      <div className={`pf-root pf-t-${t.id}${dev ? " pf-dev" : ""}`} style={style}>
        <Layout d={data || {}} />
      </div>
    </DevContext.Provider>
  );
}
