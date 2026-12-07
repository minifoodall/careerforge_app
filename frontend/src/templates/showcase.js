import React from "react";
import { Projects, SECTION_DEFS, CustomSections, EmptyBlock, Prompt, has, initials, certList, isVisible, isHidden, jump, useDev, ordered, MoveButtons } from "./sections";

/* -------------------------------------------------------------- showcase
   A premium one-page portfolio: floating glass nav, large gradient name,
   framed photo, a strip of headline numbers, numbered sections, project
   cards and a closing call to action. The themes (Aurora, Skyline, Paper,
   Obsidian) only change CSS variables in templates.css. */

const TITLES = {
  summary: "About me",
  skills: "Skills & tools",
  projects: "Selected projects",
  experience: "Experience",
  education: "Education",
  training: "Training",
  certifications: "Certificates",
  achievements: "Achievements",
  learning: "Currently learning",
  languages: "Languages",
  interests: "Interests",
};
export const ORDER = Object.keys(TITLES);
const NAV = { summary: "About", skills: "Skills", projects: "Work", experience: "Experience", education: "Education", certifications: "Certificates" };
const NAME = (d) => d.name || "Your name";
const HERO_LIMIT = 220;

/** Cut a long summary at a sentence end, for the hero. */
const shorten = (s) => {
  if (!s || s.length <= HERO_LIMIT) return s || "";
  const cut = s.slice(0, HERO_LIMIT);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end > 80 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…";
};

/** Headline numbers under the hero: only what the CV itself backs up, and never from a hidden section. */
export function stats(d) {
  const show = (k) => !isHidden(d, k);
  const skills = has(d.skills) ? d.skills.length : (d.skillGroups || []).reduce((n, g) => n + (g.items || []).length, 0);
  const years = show("experience") ? Math.floor(((d.meta && d.meta.months) || 0) / 12) : 0;
  const projects = show("projects") ? (d.projects || []).length : 0;
  const certs = show("certifications") ? certList(d).length : 0;
  return [
    years ? [`${years}+`, years === 1 ? "Year of experience" : "Years of experience"] : null,
    projects ? [String(projects), projects === 1 ? "Project" : "Projects"] : null,
    skills && show("skills") ? [String(skills), "Skills"] : null,
    certs ? [String(certs), certs === 1 ? "Certificate" : "Certificates"] : null,
  ].filter(Boolean);
}

const Social = ({ d }) =>
  has(d.links) ? (
    <ul className="pf-social">
      {d.links.map((l, i) => <li key={i}><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label || "Link"}</a></li>)}
    </ul>
  ) : null;

function ShowSection({ d, k, n, keys }) {
  const dev = useDev();
  const def = SECTION_DEFS[k];
  let body;
  if (!def.ok(d)) body = <EmptyBlock section={k} />;
  else if (k === "projects") body = <Projects d={d} numbered />;
  else body = def.render(d);
  return (
    <section className={`pf-sec pf-ssec pf-sec-${k}`} id={`pf-${k}`}>
      <div className="pf-sec-head">
        <div>
          <p className="pf-snum">{String(n).padStart(2, "0")}</p>
          <h2 className="pf-h">{TITLES[k]}</h2>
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

function ContactBlock({ d }) {
  const dev = useDev();
  return (
    <section className="pf-sec pf-ssec pf-scontact" id="pf-contact">
      <div className="pf-scta">
        <p className="pf-snum">Contact</p>
        <h2 className="pf-h">Let’s work together</h2>
        <div className="pf-cta">
          {d.email ? <a className="pf-btn pf-btn-solid" href={`mailto:${d.email}`}>{d.email}</a> : <Prompt text="Add your email" onClick={() => dev.edit("basics")} />}
          {d.phone ? <a className="pf-btn" href={`tel:${d.phone.replace(/[^\d+]/g, "")}`}>{d.phone}</a> : null}
        </div>
        {has(d.links) ? <Social d={d} /> : <Prompt text="Add LinkedIn or GitHub link" onClick={() => dev.edit("links")} />}
        {d.location ? <p className="pf-scta-loc">Based in {d.location}</p> : null}
      </div>
    </section>
  );
}

export function ShowcaseLayout({ d }) {
  const dev = useDev();
  // A short summary already reads in full in the hero, so About only appears when there is more to say (or to prompt for one).
  const summaryFitsHero = !!d.summary && d.summary.length <= HERO_LIMIT && !d.about;
  const visible = ordered(d, ORDER).filter((k) => isVisible(d, k, dev) && !(k === "summary" && summaryFitsHero));
  const heroText = visible.includes("summary") ? shorten(d.summary) : d.summary;
  const nums = stats(d);
  return (
    <div className="pf-show" id="pf-top">
      <nav className="pf-snav" aria-label="Main">
        <div className="pf-snav-in">
          <a className="pf-slogo" href="#pf-top" onClick={(e) => jump(e, "pf-top")}>{initials(d.name)}<i aria-hidden="true" /></a>
          <ul>
            {visible.filter((k) => NAV[k]).map((k) => (
              <li key={k}><a href={`#pf-${k}`} onClick={(e) => jump(e, `pf-${k}`)}>{NAV[k]}</a></li>
            ))}
          </ul>
          <a className="pf-btn pf-btn-solid pf-snav-cta" href="#pf-contact" onClick={(e) => jump(e, "pf-contact")}>Let’s talk</a>
        </div>
      </nav>

      <header className="pf-shero">
        <div className="pf-shero-in">
          <div className="pf-shero-text">
            {d.availability ? <p className="pf-badge"><i aria-hidden="true" />{d.availability}</p> : <Prompt text="Add availability badge" onClick={() => dev.edit("basics")} />}
            <p className="pf-shello">Hi, I’m</p>
            <h1 className="pf-name">{NAME(d)}</h1>
            {d.headline ? <p className="pf-role">{d.headline}</p> : <Prompt text="Add a headline (your role)" onClick={() => dev.edit("basics")} />}
            {heroText ? <p className="pf-summary">{heroText}</p> : null}
            <div className="pf-cta">
              {visible.includes("projects") ? <a className="pf-btn pf-btn-solid" href="#pf-projects" onClick={(e) => jump(e, "pf-projects")}>See my work</a> : null}
              {d.resumeUrl ? <a className="pf-btn" href={d.resumeUrl} target="_blank" rel="noopener noreferrer">Download CV</a> : <Prompt text="Add resume link" onClick={() => dev.edit("basics")} />}
            </div>
            <Social d={d} />
          </div>
          <div className="pf-shero-photo">
            {d.photo ? (
              <img src={d.photo} alt={d.name ? `Photo of ${d.name}` : "Profile photo"} />
            ) : dev ? (
              <button type="button" className="pf-photo-add" onClick={() => dev.edit("photo")}><span>+</span>Add your photo</button>
            ) : (
              <div className="pf-avatar pf-avatar-xl" aria-hidden="true">{initials(d.name)}</div>
            )}
            {d.location ? <p className="pf-sloc">Based in {d.location}</p> : null}
          </div>
        </div>
      </header>

      {nums.length ? (
        <ul className="pf-sstats">
          {nums.map(([value, label]) => <li key={label}><b>{value}</b><span>{label}</span></li>)}
        </ul>
      ) : null}

      <main className="pf-smain">
        {visible.map((k, i) => <ShowSection key={k} d={d} k={k} n={i + 1} keys={visible} />)}
        <CustomSections d={d} />
        <ContactBlock d={d} />
      </main>

      <footer className="pf-sfoot">
        <p>© {new Date().getFullYear()} {NAME(d)}</p>
        <a href="#pf-top" onClick={(e) => jump(e, "pf-top")}>Back to top ↑</a>
      </footer>
    </div>
  );
}
