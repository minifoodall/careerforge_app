import React, { useContext } from "react";

/* ------------------------------------------------------------ helpers */
export const has = (a) => Array.isArray(a) && a.length > 0;
export const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "CV";
export const dateRange = (s, e) => [s, e].filter(Boolean).join(" \u2013 ");

/** Smooth-scroll to a section inside the preview (avoids touching the app's hash router). */
export function jump(e, id) {
  e.preventDefault();
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Older data stored certificates as plain strings; newer data uses objects. */
export const certList = (d) =>
  (d.certifications || []).map((c) => (typeof c === "string" ? { title: c, issuer: "", date: "", link: "" } : c));

/** Project links: older data had a single `link`. */
export const projectLinks = (p) => ({ github: p.github || "", live: p.live || (!p.github && p.link) || "" });

/* ------------------------------------------------------- developer mode */
/**
 * null  -> clean, public rendering (what gets shared or downloaded)
 * {...} -> developer mode: empty sections and missing links show prompts, and
 *          sections / items get add, edit, hide and remove controls.
 *   add(section) edit(section, index) remove(section, index) hide(section)
 */
export const DevContext = React.createContext(null);
export const useDev = () => useContext(DevContext);

export function Prompt({ text, onClick, className = "" }) {
  const dev = useDev();
  if (!dev) return null;
  return (
    <button type="button" className={`pf-prompt ${className}`} onClick={onClick}>
      + {text}
    </button>
  );
}

/** Edit / remove buttons for one item (project, job, certificate...). */
export function DevItem({ section, index }) {
  const dev = useDev();
  if (!dev) return null;
  return (
    <span className="pf-dev-item">
      <button type="button" onClick={() => dev.edit(section, index)}>Edit</button>
      <button type="button" className="danger" onClick={() => dev.remove(section, index)} aria-label="Remove this item">Remove</button>
    </span>
  );
}

/* --------------------------------------------------------- small pieces */
export function ContactList({ d, className = "pf-contact" }) {
  const items = [];
  if (d.email) items.push({ k: "email", label: d.email, href: `mailto:${d.email}` });
  if (d.phone) items.push({ k: "phone", label: d.phone, href: `tel:${d.phone.replace(/[^\d+]/g, "")}` });
  if (d.location) items.push({ k: "loc", label: d.location });
  (d.links || []).forEach((l, i) => items.push({ k: "l" + i, label: l.label || l.url, href: l.url, ext: true }));
  if (!items.length) return null;
  return (
    <ul className={className}>
      {items.map((it) => (
        <li key={it.k}>
          {it.href ? (
            <a href={it.href} {...(it.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{it.label}</a>
          ) : (
            <span>{it.label}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Chips({ items, className = "pf-chips" }) {
  if (!has(items)) return null;
  return (
    <ul className={className}>
      {items.map((s, i) => (
        <li key={s + i}>{s}</li>
      ))}
    </ul>
  );
}

export function SkillGroups({ d }) {
  const groups = has(d.skillGroups) ? d.skillGroups : has(d.skills) ? [{ name: "", items: d.skills }] : [];
  if (!groups.length) return null;
  return (
    <div className="pf-skills">
      {groups.map((g, i) => (
        <div className="pf-skillgroup" key={g.name + i}>
          {g.name ? <h4>{g.name}</h4> : null}
          <Chips items={g.items} />
        </div>
      ))}
    </div>
  );
}

const Bullets = ({ items }) =>
  has(items) ? (
    <ul className="pf-bullets">
      {items.map((b, i) => (
        <li key={i}>{b}</li>
      ))}
    </ul>
  ) : null;

export function Experience({ d }) {
  if (!has(d.experience)) return null;
  return (
    <div className="pf-jobs">
      {d.experience.map((e, i) => {
        const primary = e.title || e.company;
        const secondary = e.title ? [e.company, e.location].filter(Boolean).join(", ") : e.location;
        const range = dateRange(e.start, e.end);
        return (
          <article className="pf-job" key={i}>
            <DevItem section="experience" index={i} />
            <header>
              <h3>{primary}</h3>
              {secondary ? <p className="pf-sub">{secondary}</p> : null}
              {range ? <p className="pf-date">{range}</p> : null}
            </header>
            <Bullets items={e.bullets} />
          </article>
        );
      })}
    </div>
  );
}

function TrainLink({ link, index }) {
  const dev = useDev();
  if (link) return <p className="pf-linkrow"><a className="pf-btn" href={link} target="_blank" rel="noopener noreferrer">View certificate</a></p>;
  if (!dev) return null;
  return <p className="pf-linkrow"><Prompt text="Add certificate link" onClick={() => dev.edit("training", index)} /></p>;
}

export function Training({ d }) {
  if (!has(d.training)) return null;
  return (
    <div className="pf-jobs">
      {d.training.map((t, i) => {
        const range = dateRange(t.start, t.end);
        return (
          <article className="pf-job pf-train" key={i}>
            <DevItem section="training" index={i} />
            <header>
              <h3>{t.title || t.org}</h3>
              {t.title && t.org ? <p className="pf-sub">{t.org}</p> : null}
              {range ? <p className="pf-date">{range}</p> : null}
            </header>
            <Bullets items={t.bullets} />
            <TrainLink link={t.link} index={i} />
          </article>
        );
      })}
    </div>
  );
}

function ProjectLinks({ github, live, index }) {
  const dev = useDev();
  if (!github && !live && !dev) return null;
  return (
    <div className="pf-linkrow">
      {github ? <a className="pf-btn" href={github} target="_blank" rel="noopener noreferrer">GitHub</a> : <Prompt text="Add GitHub link" onClick={() => dev.edit("projects", index)} />}
      {live ? <a className="pf-btn pf-btn-solid" href={live} target="_blank" rel="noopener noreferrer">Live demo</a> : <Prompt text="Add live demo link" onClick={() => dev.edit("projects", index)} />}
    </div>
  );
}

export function Projects({ d, numbered = false }) {
  if (!has(d.projects)) return null;
  return (
    <div className="pf-projs">
      {d.projects.map((p, i) => {
        const { github, live } = projectLinks(p);
        return (
          <article className="pf-proj" key={i}>
            <DevItem section="projects" index={i} />
            {numbered ? <p className="pf-proj-no">PROJECT {String(i + 1).padStart(2, "0")}</p> : null}
            {p.year ? <p className="pf-proj-year">{p.year}</p> : null}
            <header><h3>{p.name || "Untitled project"}</h3></header>
            {has(p.bullets) ? (numbered ? <p className="pf-proj-desc">{p.bullets.join(" ")}</p> : <Bullets items={p.bullets} />) : null}
            <Chips items={p.tech} className="pf-chips pf-tech" />
            <ProjectLinks github={github} live={live} index={i} />
          </article>
        );
      })}
    </div>
  );
}

export function Education({ d }) {
  if (!has(d.education)) return null;
  return (
    <div className="pf-edus">
      {d.education.map((e, i) => {
        const range = dateRange(e.start, e.end);
        return (
          <article className="pf-edu" key={i}>
            <DevItem section="education" index={i} />
            <header>
              <h3>{e.degree || e.institution}</h3>
              {e.degree && e.institution ? <p className="pf-sub">{e.institution}</p> : null}
              {e.location ? <p className="pf-sub pf-loc">{e.location}</p> : null}
              {range || e.grade ? <p className="pf-date">{[e.grade, range].filter(Boolean).join("  \u2013  ")}</p> : null}
            </header>
          </article>
        );
      })}
    </div>
  );
}

function CertLink({ link, index }) {
  const dev = useDev();
  if (link) return <p className="pf-linkrow"><a className="pf-btn" href={link} target="_blank" rel="noopener noreferrer">View</a></p>;
  if (!dev) return null;
  return <p className="pf-linkrow"><Prompt text="Add certificate link" onClick={() => dev.edit("certifications", index)} /></p>;
}

export function Certificates({ d }) {
  const list = certList(d);
  if (!list.length) return null;
  return (
    <div className="pf-certs">
      {list.map((c, i) => (
        <article className="pf-cert" key={i}>
          <DevItem section="certifications" index={i} />
          <h3>{c.title}</h3>
          {c.issuer ? <p className="pf-sub">{c.issuer}</p> : null}
          {c.date ? <p className="pf-date">{c.date}</p> : null}
          <CertLink link={c.link} index={i} />
        </article>
      ))}
    </div>
  );
}

export const SimpleList = ({ items }) =>
  has(items) ? (
    <ul className="pf-list">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  ) : null;

/* ------------------------------------------------------------ sections */
const EMPTY = {
  summary: ["Add a short summary about yourself.", "Add summary"],
  experience: ["No experience yet. Add a job or internship.", "Add experience"],
  projects: ["No projects yet. Add a project with its GitHub and live demo links.", "Add project"],
  skills: ["No skills yet. Add the skills you want to show.", "Add skills"],
  education: ["No education yet. Add your degree or school.", "Add education"],
  training: ["No training yet. Add a course or training programme.", "Add training"],
  certifications: ["No certificates yet. Add one, with a link to view it.", "Add certificate"],
  achievements: ["No achievements yet. Add awards or milestones.", "Add achievement"],
  learning: ["Add what you are learning right now.", "Add learning goals"],
  languages: ["Add the languages you speak.", "Add languages"],
  interests: ["Add your interests.", "Add interests"],
};

export const SECTION_DEFS = {
  summary: {
    title: "About",
    ok: (d) => !!(d.about || d.summary),
    render: (d) => (d.about || d.summary).split(/\n+/).filter(Boolean).map((t, i) => <p className="pf-summary" key={i}>{t.replace(/\*\*(.+?)\*\*/g, "$1")}</p>),
  },
  experience: { title: "Experience", ok: (d) => has(d.experience), render: (d) => <Experience d={d} /> },
  projects: { title: "Projects", ok: (d) => has(d.projects), render: (d) => <Projects d={d} /> },
  skills: { title: "Skills", ok: (d) => has(d.skills) || has(d.skillGroups), render: (d) => <SkillGroups d={d} /> },
  education: { title: "Education", ok: (d) => has(d.education), render: (d) => <Education d={d} /> },
  training: { title: "Training", ok: (d) => has(d.training), render: (d) => <Training d={d} /> },
  certifications: { title: "Certificates", ok: (d) => has(d.certifications), render: (d) => <Certificates d={d} /> },
  achievements: { title: "Achievements", ok: (d) => has(d.achievements), render: (d) => <SimpleList items={d.achievements} /> },
  learning: { title: "Currently learning", ok: (d) => has(d.learning), render: (d) => <SimpleList items={d.learning} /> },
  languages: { title: "Languages", ok: (d) => has(d.languages), render: (d) => <Chips items={d.languages} /> },
  interests: { title: "Interests", ok: (d) => has(d.interests), render: (d) => <Chips items={d.interests} /> },
};
export const SECTION_TITLES = Object.fromEntries(Object.entries(SECTION_DEFS).map(([k, v]) => [k, v.title]));
export const SECTION_KEYS = Object.keys(SECTION_DEFS);

export const isHidden = (d, key) => (d.hidden || []).includes(key);

/** A section appears if it has data, or (developer mode) so you can fill it in. Hidden ones never appear. */
export const isVisible = (d, key, dev) => !isHidden(d, key) && !!SECTION_DEFS[key] && (SECTION_DEFS[key].ok(d) || !!dev);

/** The given section keys in the portfolio's saved order (d.order); keys it doesn't list keep the layout's order, after it. */
export const ordered = (d, keys) => {
  const saved = d.order || [];
  const rank = (k) => (saved.includes(k) ? saved.indexOf(k) : saved.length + keys.indexOf(k));
  return [...keys].sort((a, b) => rank(a) - rank(b));
};

/** Every section key in display order: the saved order, or else the layout's own order (keys the layout doesn't use keep their usual place). */
export const fullOrder = (d, layoutKeys) => {
  if (has(d.order)) return ordered(d, SECTION_KEYS);
  const queue = [...layoutKeys];
  return SECTION_KEYS.map((k) => (layoutKeys.includes(k) ? queue.shift() : k));
};

/** Move section k into target's place: before it when moving up, after it when moving down. */
export const moveSection = (order, k, target) => {
  if (!target || k === target || !order.includes(k) || !order.includes(target)) return order;
  const next = order.filter((x) => x !== k);
  next.splice(next.indexOf(target) + (order.indexOf(k) < order.indexOf(target) ? 1 : 0), 0, k);
  return next;
};

/** Developer-mode arrows that move a section past its neighbour. keys = the sections as shown, in order. */
export function MoveButtons({ k, keys = [] }) {
  const dev = useDev();
  const i = keys.indexOf(k);
  if (!dev || !dev.move || i < 0 || keys.length < 2) return null;
  return (
    <>
      <button type="button" title="Move section up" aria-label="Move section up" disabled={i === 0} onClick={() => dev.move(k, keys[i - 1])}>↑</button>
      <button type="button" title="Move section down" aria-label="Move section down" disabled={i === keys.length - 1} onClick={() => dev.move(k, keys[i + 1])}>↓</button>
    </>
  );
}

export function Section({ id, title, className = "", children, sectionKey, moveKeys }) {
  const dev = useDev();
  const head = <h2 className="pf-h">{title}</h2>;
  return (
    <section className={`pf-sec pf-sec-${id} ${className}`} id={`pf-${id}`}>
      {dev ? (
        <div className="pf-sec-head">
          {head}
          <span className="pf-dev-bar">
            <MoveButtons k={sectionKey || id} keys={moveKeys} />
            <button type="button" onClick={() => dev.add(sectionKey || id)}>+ Add</button>
            <button type="button" onClick={() => dev.hide(sectionKey || id)}>Hide section</button>
          </span>
        </div>
      ) : head}
      <div className="pf-sec-body">{children}</div>
    </section>
  );
}

export function EmptyBlock({ section }) {
  const dev = useDev();
  const [msg, cta] = EMPTY[section] || ["Nothing here yet.", "Add"];
  return (
    <div className="pf-empty">
      <p>{msg}</p>
      <button type="button" className="pf-prompt" onClick={() => dev.add(section)}>+ {cta}</button>
    </div>
  );
}

export function CustomSections({ d }) {
  const dev = useDev();
  return (d.custom || []).map((c) => (
    <section className="pf-sec pf-sec-custom" id={`pf-custom-${c.id}`} key={c.id}>
      {dev ? (
        <div className="pf-sec-head">
          <h2 className="pf-h">{c.title}</h2>
          <span className="pf-dev-bar">
            <button type="button" onClick={() => dev.edit("custom:" + c.id)}>Edit</button>
            <button type="button" className="danger" onClick={() => dev.remove("custom", c.id)}>Delete section</button>
          </span>
        </div>
      ) : <h2 className="pf-h">{c.title}</h2>}
      <div className="pf-sec-body">
        {has(c.items) ? <SimpleList items={c.items} /> : dev ? (
          <div className="pf-empty"><p>This section is empty.</p><button type="button" className="pf-prompt" onClick={() => dev.edit("custom:" + c.id)}>+ Add items</button></div>
        ) : null}
      </div>
    </section>
  ));
}

/** Render the given section keys (in order), skipping hidden/empty ones (or prompting, in developer mode). */
export function Sections({ d, keys, className, withCustom = false }) {
  const dev = useDev();
  const shown = ordered(d, keys).filter((k) => isVisible(d, k, dev));
  return (
    <>
      {shown.map((k) => (
        <Section key={k} id={k} title={SECTION_DEFS[k].title} className={typeof className === "function" ? className(k) : className} sectionKey={k} moveKeys={shown}>
          {SECTION_DEFS[k].ok(d) ? SECTION_DEFS[k].render(d) : <EmptyBlock section={k} />}
        </Section>
      ))}
      {withCustom ? <CustomSections d={d} /> : null}
    </>
  );
}

export const hasSection = (d, k) => isVisible(d, k, false);
