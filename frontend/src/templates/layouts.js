import React from "react";
import { NeonLayout, ORDER as NEON_ORDER } from "./neon";
import { ShowcaseLayout, ORDER as SHOW_ORDER } from "./showcase";
import {
  ContactList, Sections, CustomSections, Chips, SimpleList, SkillGroups, Experience, Training, Projects, Education, Certificates,
  initials, isVisible, isHidden, SECTION_DEFS, SECTION_TITLES, jump, useDev, Prompt, EmptyBlock, ordered, MoveButtons,
} from "./sections";

const NAME = (d) => d.name || "Your name";

function Avatar({ d, className = "pf-avatar" }) {
  return d.photo ? (
    <img className={`${className} pf-avatar-img`} src={d.photo} alt={d.name ? `Photo of ${d.name}` : "Profile photo"} />
  ) : (
    <div className={className} aria-hidden="true">{initials(d.name)}</div>
  );
}

/* ----------------------------------------------------------------- stack */
const STACK_KEYS = ["experience", "projects", "skills", "education", "training", "certifications", "achievements", "learning", "languages", "interests"];
export function StackLayout({ d }) {
  return (
    <div className="pf-stack">
      <header className="pf-hero">
        <div className="pf-hero-in">
          <Avatar d={d} />
          <h1 className="pf-name">{NAME(d)}</h1>
          {d.headline ? <p className="pf-headline">{d.headline}</p> : null}
          {d.summary ? <p className="pf-summary">{d.summary}</p> : null}
          <ContactList d={d} />
        </div>
      </header>
      <main className="pf-main">
        <Sections withCustom d={d} keys={STACK_KEYS} />
      </main>
    </div>
  );
}

/* --------------------------------------------------------------- sidebar */
const SIDE_KEYS = ["skills", "languages"];
const SIDE_MAIN = ["summary", "experience", "projects", "education", "training", "certifications", "achievements", "learning", "interests"];
export function SidebarLayout({ d }) {
  return (
    <div className="pf-sidebar-layout">
      <aside className="pf-side">
        <Avatar d={d} />
        <h1 className="pf-name">{NAME(d)}</h1>
        {d.headline ? <p className="pf-headline">{d.headline}</p> : null}
        <ContactList d={d} className="pf-contact pf-contact-col" />
        <Sections d={d} keys={SIDE_KEYS} className="pf-side-sec" />
      </aside>
      <main className="pf-main">
        <Sections withCustom d={d} keys={SIDE_MAIN} />
      </main>
    </div>
  );
}

/* ----------------------------------------------------------------- split */
const SPLIT_KEYS = ["summary", "experience", "projects", "skills", "education", "training", "certifications", "achievements", "learning", "languages"];
export function SplitLayout({ d }) {
  const dev = useDev();
  const keys = ordered(d, SPLIT_KEYS);
  const nav = keys.filter((k) => isVisible(d, k, dev));
  return (
    <div className="pf-split">
      <aside className="pf-split-left">
        <div className="pf-split-sticky">
          <h1 className="pf-name">{NAME(d)}</h1>
          {d.headline ? <p className="pf-headline">{d.headline}</p> : null}
          <nav className="pf-nav" aria-label="Sections">
            {nav.map((k) => (
              <a key={k} href={`#pf-${k}`} onClick={(e) => jump(e, `pf-${k}`)}>{SECTION_TITLES[k]}</a>
            ))}
          </nav>
          <ContactList d={d} className="pf-contact pf-contact-col" />
        </div>
      </aside>
      <main className="pf-main">
        <Sections withCustom d={d} keys={keys} />
      </main>
    </div>
  );
}

/* -------------------------------------------------------------- timeline */
const TL_KEYS = ["experience", "education", "training", "projects", "skills", "certifications", "achievements", "learning", "languages"];
const TL_LINE = ["experience", "education", "training"]; // drawn on the vertical line, wherever they sit in the order
export function TimelineLayout({ d }) {
  return (
    <div className="pf-tl">
      <header className="pf-hero">
        <div className="pf-hero-in">
          <Avatar d={d} />
          <div>
            <h1 className="pf-name">{NAME(d)}</h1>
            {d.headline ? <p className="pf-headline">{d.headline}</p> : null}
            {d.summary ? <p className="pf-summary">{d.summary}</p> : null}
            <ContactList d={d} />
          </div>
        </div>
      </header>
      <main className="pf-main">
        <Sections withCustom d={d} keys={TL_KEYS} className={(k) => (TL_LINE.includes(k) ? "pf-timeline-sec" : "")} />
      </main>
    </div>
  );
}

/* ----------------------------------------------------------------- bento */
const BENTO_KEYS = ["summary", "skills", "experience", "projects", "education", "training", "certifications", "achievements", "learning", "languages"];
export function BentoLayout({ d }) {
  const show = (k) => !isHidden(d, k) && SECTION_DEFS[k].ok(d);
  const T = ({ cls = "", title, children }) => (
    <section className={`pf-tile ${cls}`}>
      {title ? <h2 className="pf-h">{title}</h2> : null}
      {children}
    </section>
  );
  const TILES = {
    summary: () => <T key="summary" cls="w2" title="About"><p className="pf-summary">{d.summary}</p></T>,
    skills: () => <T key="skills" cls="w2" title="Skills"><SkillGroups d={d} /></T>,
    experience: () => <T key="experience" cls="w4" title="Experience"><Experience d={d} /></T>,
    projects: () => d.projects.map((p, i) => <T key={`p${i}`} cls="w2 pf-tile-proj"><Projects d={{ projects: [p] }} /></T>),
    education: () => <T key="education" cls="w2" title="Education"><Education d={d} /></T>,
    training: () => <T key="training" cls="w2" title="Training"><Training d={d} /></T>,
    certifications: () => <T key="certifications" cls="w4" title="Certificates"><Certificates d={d} /></T>,
    achievements: () => <T key="achievements" cls="w2" title="Achievements"><SimpleList items={d.achievements} /></T>,
    learning: () => <T key="learning" cls="w2" title="Currently learning"><SimpleList items={d.learning} /></T>,
    languages: () => <T key="languages" cls="w1" title="Languages"><Chips items={d.languages} /></T>,
  };
  const tiles = ordered(d, BENTO_KEYS).filter(show).flatMap((k) => TILES[k]());
  return (
    <div className="pf-bento">
      <T cls="w2 pf-tile-hero">
        <Avatar d={d} />
        <h1 className="pf-name">{NAME(d)}</h1>
        {d.headline ? <p className="pf-headline">{d.headline}</p> : null}
      </T>
      {tiles[0]}
      {/* the contact tile keeps its place after the first tile, as in the default design */}
      <T cls="w2 pf-tile-contact" title="Say hello"><ContactList d={d} className="pf-contact pf-contact-col" /></T>
      {tiles.slice(1)}
    </div>
  );
}

/* -------------------------------------------------------------- terminal */
export function TerminalLayout({ d }) {
  return (
    <div className="pf-term">
      <div className="pf-term-bar" aria-hidden="true">
        <i /><i /><i />
        <b>{(d.name || "you").toLowerCase().replace(/\s+/g, "-")}@portfolio: ~</b>
      </div>
      <div className="pf-term-body">
        <p className="pf-cmd">whoami</p>
        <h1 className="pf-name">{NAME(d)}</h1>
        {d.headline ? <p className="pf-headline">{d.headline}</p> : null}
        {d.summary ? <p className="pf-summary">{d.summary}</p> : null}
        <ContactList d={d} />
        <Sections withCustom d={d} keys={STACK_KEYS} />
        <p className="pf-cmd pf-cmd-end"><span className="pf-caret" /></p>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- folio
   Single-page developer portfolio: top nav, hero with photo, numbered
   project cards, certificate cards, contact. Mirrors the structure of a
   typical student/dev portfolio site. */
const FOLIO = {
  summary: ["About me", "About"],
  skills: ["Technical arsenal", "Skills & expertise"],
  projects: ["Selected work", "Featured projects"],
  experience: ["Experience", "Where I’ve worked"],
  education: ["Education", "Academic background"],
  training: ["Training", "Professional training"],
  certifications: ["Certificates", "Certifications"],
  achievements: ["Achievements", "Achievements"],
  learning: ["Growth", "Currently learning"],
  languages: ["Languages", "Languages"],
  interests: ["Interests", "Interests"],
};
const NAV_LABEL = { summary: "About", skills: "Skills", projects: "Projects", experience: "Experience", education: "Education", training: "Training", certifications: "Certificates", learning: "Learning" };
const FOLIO_ORDER = ["summary", "skills", "projects", "experience", "education", "training", "certifications", "achievements", "learning", "languages", "interests"];

const HERO_LIMIT = 230;
const shorten = (s, n = HERO_LIMIT) => {
  if (!s || s.length <= n) return s || "";
  const cut = s.slice(0, n);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end > 90 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…";
};

function FolioSection({ d, k, keys }) {
  const dev = useDev();
  const def = SECTION_DEFS[k];
  const [eyebrow, title] = FOLIO[k];
  let body;
  if (!def.ok(d)) body = <EmptyBlock section={k} />;
  else if (k === "projects") body = <Projects d={d} numbered />;
  else body = def.render(d);
  return (
    <section className={`pf-sec pf-fsec pf-sec-${k}`} id={`pf-${k}`}>
      <div className="pf-sec-head">
        <div>
          <p className="pf-eyebrow">{eyebrow}</p>
          <h2 className="pf-h">{title}</h2>
        </div>
        {dev ? (
          <span className="pf-dev-bar">
            <MoveButtons k={k} keys={keys} />
            <button type="button" onClick={() => dev.add(k)}>+ Add</button>
            <button type="button" onClick={() => dev.hide(k)}>Hide section</button>
          </span>
        ) : null}
      </div>
      <div className="pf-sec-body">{body}</div>
    </section>
  );
}

function ContactCards({ d }) {
  const dev = useDev();
  const rows = [];
  if (d.email) rows.push({ k: "email", label: "Email", value: d.email, href: `mailto:${d.email}` });
  if (d.phone) rows.push({ k: "phone", label: "Phone", value: d.phone, href: `tel:${d.phone.replace(/[^\d+]/g, "")}` });
  if (d.location) rows.push({ k: "loc", label: "Location", value: d.location });
  (d.links || []).forEach((l, i) => rows.push({ k: "l" + i, label: l.label || "Link", value: l.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), href: l.url, ext: true }));
  return (
    <div className="pf-contactcards">
      {rows.map((r) => (
        <div className="pf-ccard" key={r.k}>
          <p className="pf-ccard-label">{r.label}</p>
          {r.href ? <a href={r.href} {...(r.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{r.value}</a> : <p>{r.value}</p>}
        </div>
      ))}
      {dev && !d.email ? <Prompt text="Add your email" onClick={() => dev.edit("basics")} /> : null}
      {dev && !(d.links || []).length ? <Prompt text="Add LinkedIn or GitHub link" onClick={() => dev.edit("links")} /> : null}
    </div>
  );
}

export function FolioLayout({ d }) {
  const dev = useDev();
  const first = (d.name || "you").split(/\s+/)[0];
  // The hero already shows a short summary in full, so About only appears when there is more to say (or to prompt for one).
  const summaryFitsHero = !!d.summary && d.summary.length <= HERO_LIMIT && !d.about;
  const visible = ordered(d, FOLIO_ORDER).filter((k) => isVisible(d, k, dev) && !(k === "summary" && summaryFitsHero));
  const navKeys = visible.filter((k) => !["languages", "interests", "achievements"].includes(k));
  const aboutShown = visible.includes("summary");
  const heroText = aboutShown ? shorten(d.summary) : d.summary;
  return (
    <div className="pf-folio" id="pf-top">
      <nav className="pf-fnav" aria-label="Main">
        <div className="pf-fnav-in">
          <a className="pf-flogo" href="#pf-top" onClick={(e) => jump(e, "pf-top")}>&lt;{first} /&gt;</a>
          <ul>
            {navKeys.map((k) => (
              <li key={k}><a href={`#pf-${k}`} onClick={(e) => jump(e, `pf-${k}`)}>{NAV_LABEL[k]}</a></li>
            ))}
            <li><a href="#pf-contact" onClick={(e) => jump(e, "pf-contact")}>Contact</a></li>
          </ul>
          {d.resumeUrl ? <a className="pf-btn pf-btn-solid pf-fnav-cta" href={d.resumeUrl} target="_blank" rel="noopener noreferrer">Download CV</a> : null}
        </div>
      </nav>

      <header className="pf-fhero">
        <div className="pf-fhero-in">
          <div className="pf-fhero-text">
            {d.availability ? <p className="pf-badge"><i aria-hidden="true" />{d.availability}</p> : <Prompt text="Add availability badge" onClick={() => dev.edit("basics")} />}
            <h1 className="pf-name">{NAME(d)}</h1>
            {d.headline ? <p className="pf-role">{d.headline}</p> : <Prompt text="Add a headline (your role)" onClick={() => dev.edit("basics")} />}
            {heroText ? <p className="pf-summary">{heroText}</p> : null}
            <div className="pf-cta">
              {visible.includes("projects") ? <a className="pf-btn pf-btn-solid" href="#pf-projects" onClick={(e) => jump(e, "pf-projects")}>View projects</a> : null}
              {d.resumeUrl ? <a className="pf-btn" href={d.resumeUrl} target="_blank" rel="noopener noreferrer">Download resume</a> : <Prompt text="Add resume link" onClick={() => dev.edit("basics")} />}
            </div>
            {(d.links || []).length ? (
              <ul className="pf-social">
                {d.links.map((l, i) => <li key={i}><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label || "Link"}</a></li>)}
              </ul>
            ) : null}
          </div>
          <div className="pf-fhero-photo">
            {d.photo ? (
              <img src={d.photo} alt={d.name ? `Photo of ${d.name}` : "Profile photo"} />
            ) : dev ? (
              <button type="button" className="pf-photo-add" onClick={() => dev.edit("photo")}><span>+</span>Add your photo</button>
            ) : (
              <div className="pf-avatar pf-avatar-xl" aria-hidden="true">{initials(d.name)}</div>
            )}
          </div>
        </div>
      </header>

      <main className="pf-fmain">
        {visible.map((k) => <FolioSection key={k} d={d} k={k} keys={visible} />)}
        <CustomSections d={d} />
        <section className="pf-sec pf-fsec pf-sec-contact" id="pf-contact">
          <div className="pf-sec-head"><div><p className="pf-eyebrow">Get in touch</p><h2 className="pf-h">Let’s connect</h2></div></div>
          <div className="pf-sec-body"><ContactCards d={d} /></div>
        </section>
      </main>

      <footer className="pf-ffoot">
        <p>© {new Date().getFullYear()} {NAME(d)}</p>
      </footer>
    </div>
  );
}

export const LAYOUTS = {
  stack: StackLayout,
  sidebar: SidebarLayout,
  split: SplitLayout,
  timeline: TimelineLayout,
  bento: BentoLayout,
  terminal: TerminalLayout,
  folio: FolioLayout,
  neon: NeonLayout,
  showcase: ShowcaseLayout,
};

/** Each layout's sections in its own default order; the editor's "Arrange sections" list starts from it. */
export const LAYOUT_KEYS = {
  stack: STACK_KEYS, sidebar: [...SIDE_KEYS, ...SIDE_MAIN], split: SPLIT_KEYS, timeline: TL_KEYS, bento: BENTO_KEYS,
  terminal: STACK_KEYS, folio: FOLIO_ORDER, neon: NEON_ORDER, showcase: SHOW_ORDER,
};
