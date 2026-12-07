// Template registry. `layout` picks the structure, `id` picks the theme in templates.css.
export const TEMPLATES = [
  // --- Neon: recreation of the owner's own portfolio site (dark grid, cyan-green gradients, glowing photo)
  { id: "neon", name: "Neon Dev", layout: "neon", tagline: "Dark grid, cyan-to-green gradients, glowing photo", accent: "#00ffff", swatch: ["#0a0e1a", "#121828", "#00ffff"] },
  // --- Showcase family: premium one-page portfolio (floating nav, gradient name, headline numbers, project cards, closing call to action)
  { id: "aurora", name: "Aurora", layout: "showcase", tagline: "Deep space with a violet-to-cyan glow", accent: "#8b5cf6", swatch: ["#070812", "#0f1124", "#8b5cf6"] },
  { id: "skyline", name: "Skyline", layout: "showcase", tagline: "Crisp white with indigo-to-sky gradients", accent: "#4f46e5", swatch: ["#f5f7ff", "#ffffff", "#4f46e5"] },
  { id: "paper", name: "Paper", layout: "showcase", tagline: "Warm editorial serif on cream paper", accent: "#c2410c", swatch: ["#f6f1e7", "#fffdf8", "#c2410c"] },
  { id: "obsidian", name: "Obsidian", layout: "showcase", tagline: "Black and gold, quietly luxurious", accent: "#e7b75f", swatch: ["#0b0b0d", "#141417", "#e7b75f"] },
  // --- Folio family: single-page developer portfolio (nav, hero with photo, numbered projects, certificate cards)
  { id: "arsenal", name: "Arsenal", layout: "folio", tagline: "Dark navy, cyan accent, glowing cards", accent: "#38bdf8", swatch: ["#0b1220", "#111a2e", "#38bdf8"] },
  { id: "daylight", name: "Daylight", layout: "folio", tagline: "Bright and airy with soft shadows", accent: "#2563eb", swatch: ["#f8fafc", "#ffffff", "#2563eb"] },
  { id: "ember", name: "Ember", layout: "folio", tagline: "Charcoal with a warm orange accent", accent: "#fb923c", swatch: ["#17130f", "#221b15", "#fb923c"] },
  { id: "mint", name: "Mint", layout: "folio", tagline: "Fresh light green, rounded and friendly", accent: "#059669", swatch: ["#f0fdf6", "#ffffff", "#059669"] },
  { id: "mono", name: "Mono", layout: "folio", tagline: "Black and white, sharp edges, code type", accent: "#111111", swatch: ["#ffffff", "#111111", "#7c7c7c"] },
  { id: "violet", name: "Violet", layout: "folio", tagline: "Deep purple night with lilac highlights", accent: "#a78bfa", swatch: ["#140f26", "#1d1638", "#a78bfa"] },
  // --- Original templates

  { id: "harbor", name: "Harbor", layout: "sidebar", tagline: "Deep teal sidebar with serif headings", accent: "#c9822b", swatch: ["#0f3b46", "#f6f8f6", "#c9822b"] },
  { id: "quiet", name: "Quiet", layout: "stack", tagline: "Spacious white page, one blue accent", accent: "#2f5bff", swatch: ["#ffffff", "#14171c", "#2f5bff"] },
  { id: "nocturne", name: "Nocturne", layout: "stack", tagline: "Dark glass panels over a violet glow", accent: "#ff9e7a", swatch: ["#0e0b1f", "#9b8cff", "#ff9e7a"] },
  { id: "slab", name: "Slab", layout: "stack", tagline: "Loud, bordered and unapologetic", accent: "#ff4d8d", swatch: ["#fff36b", "#111111", "#ff4d8d"] },
  { id: "studio", name: "Studio", layout: "stack", tagline: "Oversized name, editorial rows", accent: "#ff4f2e", swatch: ["#e8edf3", "#0b1b33", "#ff4f2e"] },
  { id: "bento", name: "Bento", layout: "bento", tagline: "Pastel tiles in a tidy grid", accent: "#5b4bff", swatch: ["#eceff4", "#e3f6ec", "#5b4bff"] },
  { id: "bentonight", name: "Bento Night", layout: "bento", tagline: "The grid, after dark", accent: "#4dd4ff", swatch: ["#0a0f1c", "#131b2e", "#4dd4ff"] },
  { id: "timeline", name: "Timeline", layout: "timeline", tagline: "Your story on a vertical line", accent: "#ef6351", swatch: ["#ffffff", "#f1c9c3", "#ef6351"] },
  { id: "terminal", name: "Terminal", layout: "terminal", tagline: "A shell session for developers", accent: "#ffb454", swatch: ["#15110e", "#e8dcc8", "#ffb454"] },
  { id: "corporate", name: "Corporate", layout: "stack", tagline: "Navy header band, clean cards", accent: "#0e7c86", swatch: ["#13294b", "#f3f5f8", "#0e7c86"] },
  { id: "meridian", name: "Meridian", layout: "split", tagline: "Sticky burgundy panel, scrolling story", accent: "#b3294e", swatch: ["#3b0d1e", "#f6d5dc", "#b3294e"] },
  { id: "campus", name: "Campus", layout: "stack", tagline: "Friendly and bright, made for freshers", accent: "#2563eb", swatch: ["#f2f7ff", "#ffd84d", "#2563eb"] },
];

export const DEFAULT_TEMPLATE = "neon";
export const getTemplate = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
