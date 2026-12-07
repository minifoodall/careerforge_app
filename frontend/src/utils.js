/** Remove empty strings from arrays so half-typed list items never reach the preview. */
export function prune(value) {
  if (Array.isArray(value)) {
    return value
      .map((v) => (typeof v === "string" ? v.trim() : prune(v)))
      .filter((v) => (typeof v === "string" ? v : true) && v !== "");
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = prune(v);
    return out;
  }
  return value;
}

export const timeAgo = (iso) => {
  if (!iso) return "";
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};

/** Collect the CSS rules that style the portfolio (.pf-*) from the page's stylesheets. */
function portfolioCss() {
  let css = "";
  for (const sheet of Array.from(document.styleSheets)) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch (_) {
      continue; // cross-origin sheet (Google Fonts) - linked separately below
    }
    for (const rule of Array.from(rules || [])) {
      if (rule.cssText.includes(".pf-") || rule.cssText.startsWith("@keyframes pf-")) css += rule.cssText + "\n";
    }
  }
  return css;
}

/** The complete standalone page (inline CSS, no scripts) for a portfolio. `markup` is the clean (non-developer-mode) page. */
export function buildHtml(markup, title) {
  const fonts = Array.from(document.querySelectorAll('link[href*="fonts.googleapis.com"]')).map((l) => `<link rel="stylesheet" href="${l.href}">`).join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${String(title || "Portfolio").replace(/</g, "&lt;")}</title>
${fonts}
<style>html,body{margin:0;min-height:100%;scroll-behavior:smooth}${portfolioCss()}</style></head>
<body>${markup}</body></html>`;
}

export function downloadHtml(markup, title) {
  const blob = new Blob([buildHtml(markup, title)], { type: "text/html" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${(title || "portfolio").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** "Gunj Kumar" -> "gunj-kumar" (a starting point for a site name). */
export const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

const SIMPLE = ["login", "signup", "forgot", "dashboard", "account", "about", "contact", "privacy", "terms", "faq"];
export function parseRoute(hash) {
  const m = (hash || "").replace(/^#/, "").split("/").filter(Boolean);
  if (m[0] === "edit" && m[1]) return { name: "edit", id: m[1] };
  if (m[0] === "p" && m[1]) return { name: "public", id: m[1] };
  if ((m[0] === "reset" || m[0] === "verify") && m[1]) return { name: m[0], token: m[1] };
  if (m[0] === "admin") return { name: "admin", tab: m[1] || "overview" };
  if (SIMPLE.includes(m[0])) return { name: m[0] };
  return { name: "home" };
}
