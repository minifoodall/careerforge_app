import React from "react";
import {
  has, initials, dateRange, certList, projectLinks, isVisible, SECTION_DEFS, jump, useDev, DevItem, Prompt, EmptyBlock, ordered, MoveButtons,
} from "./sections";

/* ------------------------------------------------------------------ icons */
const PATHS = {
  code: <><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></>,
  globe: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>,
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  cap: <><path d="M22 10 12 5 2 10l10 5 10-5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>,
  book: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></>,
  award: <><circle cx="12" cy="8" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></>,
  calendar: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></>,
  linkedin: <><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" /></>,
  github: <><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></>,
  phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />,
  pin: <><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>,
  download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>,
  external: <><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></>,
  arrow: <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>,
  check: <><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>,
  cpu: <><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" /><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2" /></>,
  zap: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
  rocket: <><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" /><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" /><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" /><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" /></>,
  database: <><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></>,
  layers: <><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></>,
  phoneApp: <><rect x="5" y="2" width="14" height="20" rx="2" /><path d="M12 18h.01" /></>,
  briefcase: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>,
  star: <path d="m12 3 1.9 5.8H20l-4.9 3.6 1.9 5.8L12 14.6 7 18.2l1.9-5.8L4 8.8h6.1z" />,
};
export function Icon({ name, size = 24 }) {
  return (
    <svg className="pf-ico" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name] || PATHS.star}
    </svg>
  );
}

const TONES = ["cyan", "green", "purple", "pink"];
const GROUP_ICONS = [
  [/language|programming|coding/i, "code"], [/web|front|back|framework|stack/i, "globe"], [/tool|platform|devops|cloud|deploy/i, "shield"],
  [/soft|people|communication|interpersonal/i, "users"], [/database|sql|storage/i, "database"], [/data|machine|\bai\b|analytic/i, "cpu"],
  [/design|\bui\b|\bux\b/i, "layers"], [/mobile|android|ios/i, "phoneApp"],
];
const groupIcon = (name, i) => (GROUP_ICONS.find(([re]) => re.test(name)) || [null, ["code", "globe", "shield", "users", "cpu", "layers"][i % 6]])[1];
const Tile = ({ name, tone = "cyan" }) => <span className={`pf-tile-ico tone-${tone}`}><Icon name={name} size={28} /></span>;

/* ------------------------------------------------------------------ helpers */
const HERO_LIMIT = 420;
const shorten = (s, n = HERO_LIMIT) => {
  if (!s || s.length <= n) return s || "";
  const cut = s.slice(0, n);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end > 120 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…";
};
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Google Drive "view" links can be turned into a direct-download link. Other links get no download button. */
export const driveDownload = (url) => {
  const m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(url || "");
  return m ? `https://drive.google.com/uc?export=download&id=${m[1]}` : "";
};

const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
/** Sortable number for strings like "Aug 2025", "Jan-Apr 2025", "Oct 30, 2024", "2021-2022". -1 if no year. */
export function dateRank(text) {
  const years = (String(text).match(/(?:19|20)\d{2}/g) || []).map(Number);
  if (!years.length) return -1;
  const months = (String(text).toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g) || []).map((m) => MON[m.slice(0, 3)]);
  return Math.max(...years) * 12 + (months.length ? Math.max(...months) : 0);
}

/** About text: **words** become green highlights, listed skills cyan, project names green. */
function RichText({ text, skills = [], projects = [] }) {
  const green = projects.filter((p) => p && p.length > 2);
  const cyan = skills.filter((s) => s && s.length > 1);
  const tokens = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) tokens.push({ t: text.slice(last, m.index) });
    tokens.push({ t: m[1], cls: "pf-hl-g" });
    last = m.index + m[0].length;
  }
  if (last < text.length) tokens.push({ t: text.slice(last) });
  const rules = [
    ...(green.length ? [{ re: new RegExp(`(${green.sort((a, b) => b.length - a.length).map(escapeRe).join("|")})`, "gi"), cls: "pf-hl-g" }] : []),
    ...(cyan.length ? [{ re: new RegExp(`(?<![A-Za-z0-9+#.])(${cyan.sort((a, b) => b.length - a.length).map(escapeRe).join("|")})(?![A-Za-z0-9+#])`, "g"), cls: "pf-hl-c" }] : []),
  ];
  let parts = tokens;
  for (const rule of rules) {
    parts = parts.flatMap((p) => {
      if (p.cls) return [p];
      return p.t.split(rule.re).map((seg, i) => (i % 2 ? { t: seg, cls: rule.cls } : { t: seg })).filter((x) => x.t);
    });
  }
  return parts.map((p, i) => (p.cls ? <strong key={i} className={p.cls}>{p.t}</strong> : <React.Fragment key={i}>{p.t}</React.Fragment>));
}

const COPY = {
  summary: { pill: "About me", title: "" },
  skills: { pill: "Technical arsenal", title: "Skills & expertise" },
  projects: { pill: "", title: "Featured projects" },
  experience: { pill: "Experience", title: "Work experience" },
  education: { pill: "Education", title: "Academic background" },
  training: { pill: "Training", title: "Professional training" },
  certifications: { pill: "Certificates", title: "Certifications" },
  achievements: { pill: "Achievements", title: "Achievements" },
  learning: { pill: "", title: "Active learning path" },
  languages: { pill: "", title: "Languages" },
  interests: { pill: "", title: "Interests" },
  contact: { pill: "Get in touch", title: "Let’s connect" },
};
const NAV = { summary: "About", skills: "Skills", projects: "Projects", experience: "Experience", education: "Education", training: "Training", certifications: "Certificates", learning: "Learning" };
export const ORDER = ["summary", "skills", "projects", "experience", "education", "training", "certifications", "achievements", "learning", "languages", "interests"];
const WIDTH = { summary: "w1280", skills: "w1440", projects: "w1440", experience: "w1280", education: "w1280", training: "w1280", certifications: "w1120", achievements: "w1120", learning: "w1280", languages: "w1120", interests: "w1120", contact: "w1440" };

function Head({ d, k }) {
  const dev = useDev();
  const c = (d.copy && d.copy[k]) || {};
  const pill = c.pill || COPY[k].pill;
  const title = c.title || COPY[k].title;
  const sub = c.subtitle || "";
  return (
    <div className="pf-nhead">
      {pill ? <span className="pf-npill">{pill}</span> : null}
      {title ? <h2 className="pf-nh">{title}</h2> : dev ? <p className="pf-nprompt"><Prompt text="Add a heading for this section" onClick={() => dev.edit("headings")} /></p> : null}
      {sub ? <p className="pf-nsub">{sub}</p> : null}
    </div>
  );
}

function NSection({ d, k, keys, children }) {
  const dev = useDev();
  return (
    <section className={`pf-nsec pf-sec-${k}`} id={`pf-${k}`}>
      {dev && k !== "contact" ? (
        <span className="pf-dev-bar">
          <MoveButtons k={k} keys={keys} />
          <button type="button" onClick={() => dev.add(k)}>+ Add</button>
          <button type="button" onClick={() => dev.hide(k)}>Hide section</button>
        </span>
      ) : null}
      <Head d={d} k={k} />
      <div className={`pf-nbody ${WIDTH[k] || "w1280"}`}>{children}</div>
    </section>
  );
}

/* ---------------------------------------------------------- section bodies */
function Paragraphs({ text, d }) {
  const skills = (d.skills || []).slice();
  const projects = (d.projects || []).map((p) => p.name);
  return (
    <div className="pf-ncard pf-nabout">
      {String(text).split(/\n{2,}|\n/).filter(Boolean).map((para, i) => <p key={i}><RichText text={para} skills={skills} projects={projects} /></p>)}
    </div>
  );
}

function Skills({ d }) {
  const groups = has(d.skillGroups) ? d.skillGroups : has(d.skills) ? [{ name: "Skills", items: d.skills }] : [];
  return (
    <div className="pf-nskills">
      {groups.map((g, i) => (
        <div className="pf-ncard" key={g.name + i}>
          <div className="pf-nrow">
            <Tile name={groupIcon(g.name, i)} tone={TONES[i % 4]} />
            <h3 className="pf-nh3">{g.name}</h3>
          </div>
          <ul className="pf-nchips">{g.items.map((s, j) => <li key={s + j}>{s}</li>)}</ul>
        </div>
      ))}
    </div>
  );
}

function ProjLinks({ github, live, index }) {
  const dev = useDev();
  if (!github && !live && !dev) return null;
  return (
    <div className="pf-nlinks">
      {github ? <a className="pf-nbtn dark" href={github} target="_blank" rel="noopener noreferrer"><Icon name="github" size={20} />GitHub</a> : <Prompt text="Add GitHub link" onClick={() => dev.edit("projects", index)} />}
      {live ? <a className="pf-nbtn" href={live} target="_blank" rel="noopener noreferrer"><Icon name="external" size={20} />Live Demo</a> : <Prompt text="Add live demo link" onClick={() => dev.edit("projects", index)} />}
    </div>
  );
}

function Projects({ d }) {
  return (
    <div className="pf-nprojs">
      {d.projects.map((p, i) => {
        const { github, live } = projectLinks(p);
        return (
          <article className="pf-ncard pf-nproj" key={i}>
            <DevItem section="projects" index={i} />
            <p className="pf-nproj-no">PROJECT {String(i + 1).padStart(2, "0")}</p>
            {p.year ? <p className="pf-nmuted">{p.year}</p> : null}
            <h3 className="pf-nh3">{p.name || "Untitled project"}</h3>
            {has(p.bullets) ? <p className="pf-ndesc">{p.bullets.join(" ")}</p> : null}
            {has(p.tech) ? <ul className="pf-ntags">{p.tech.map((t, j) => <li key={t + j}>{t}</li>)}</ul> : null}
            <ProjLinks github={github} live={live} index={i} />
          </article>
        );
      })}
    </div>
  );
}

const Checks = ({ items }) => (has(items) ? <ul className="pf-nchecks">{items.map((b, i) => <li key={i}><Icon name="check" size={22} /><span>{b}</span></li>)}</ul> : null);
const DateLine = ({ text }) => (text ? <p className="pf-ndate"><Icon name="calendar" size={18} />{text}</p> : null);

function Experience({ d }) {
  return (
    <div className="pf-nstack">
      {d.experience.map((e, i) => (
        <article className="pf-ncard pf-nitem" key={i}>
          <DevItem section="experience" index={i} />
          <div className="pf-nitem-top">
            <Tile name="briefcase" tone="cyan" />
            <div className="pf-nitem-main">
              <h3 className="pf-nh3">{e.title || e.company}</h3>
              {e.title && e.company ? <p className="pf-ngreen">{e.company}</p> : null}
              {e.location ? <p className="pf-nmuted">{e.location}</p> : null}
            </div>
            <DateLine text={dateRange(e.start, e.end)} />
          </div>
          <Checks items={e.bullets} />
        </article>
      ))}
    </div>
  );
}

function Education({ d }) {
  return (
    <div className="pf-nstack">
      {d.education.map((e, i) => (
        <article className="pf-ncard pf-nitem" key={i}>
          <DevItem section="education" index={i} />
          <div className="pf-nitem-top">
            <Tile name="cap" tone="cyan" />
            <div className="pf-nitem-main">
              <h3 className="pf-nh3">{e.degree || e.institution}</h3>
              {e.degree && e.institution ? <p className="pf-ngreen">{e.institution}</p> : null}
              {e.location ? <p className="pf-nmuted">{e.location}</p> : null}
              {e.grade ? <p className="pf-ngrade">{e.grade}</p> : null}
            </div>
            <DateLine text={dateRange(e.start, e.end)} />
          </div>
        </article>
      ))}
    </div>
  );
}

function TrainLink({ link, index }) {
  const dev = useDev();
  if (link) return <a className="pf-nbtn" href={link} target="_blank" rel="noopener noreferrer">View Training Certificate<Icon name="external" size={20} /></a>;
  return dev ? <Prompt text="Add certificate link" onClick={() => dev.edit("training", index)} /> : null;
}

function Training({ d }) {
  return (
    <div className="pf-nstack">
      {d.training.map((t, i) => (
        <article className="pf-ncard pf-nitem" key={i}>
          <DevItem section="training" index={i} />
          <div className="pf-nitem-top">
            <Tile name="book" tone="cyan" />
            <div className="pf-nitem-main">
              <h3 className="pf-nh3">{t.title || t.org}</h3>
              {t.title && t.org ? <p className="pf-ngreen">{t.org}</p> : null}
              <DateLine text={dateRange(t.start, t.end)} />
            </div>
          </div>
          <Checks items={t.bullets} />
          <div className="pf-nlinks"><TrainLink link={t.link} index={i} /></div>
        </article>
      ))}
    </div>
  );
}

function CertButtons({ link, index }) {
  const dev = useDev();
  const dl = driveDownload(link);
  if (!link) return dev ? <div className="pf-nlinks"><Prompt text="Add certificate link" onClick={() => dev.edit("certifications", index)} /></div> : null;
  return (
    <div className="pf-nlinks pf-ncertbtns">
      <a className="pf-nbtn outline grow" href={link} target="_blank" rel="noopener noreferrer">View<Icon name="external" size={18} /></a>
      {dl ? <a className="pf-nbtn outline sq" href={dl} aria-label="Download certificate" target="_blank" rel="noopener noreferrer"><Icon name="download" size={20} /></a> : null}
    </div>
  );
}

function Certificates({ d }) {
  // newest first, like the reference site; items without a date keep their order at the end
  const list = certList(d).map((c, _i) => ({ ...c, _i, rank: dateRank(c.date) }));
  const sorted = list.some((c) => c.rank >= 0) ? [...list].sort((a, b) => b.rank - a.rank) : list;
  const tones = ["purple", "cyan", "green"];
  return (
    <div className="pf-ncerts">
      {sorted.map((c, i) => (
        <article className="pf-ncard pf-ncert" key={c._i}>
          <DevItem section="certifications" index={c._i} />
          <Tile name="award" tone={tones[i % 3]} />
          <h3 className="pf-nh3">{c.title}</h3>
          {c.issuer ? <p className="pf-ngreen">{c.issuer}</p> : null}
          <DateLine text={c.date} />
          <CertButtons link={c.link} index={c._i} />
        </article>
      ))}
    </div>
  );
}

function SimpleCards({ items, icons }) {
  return (
    <div className="pf-nlearn">
      {items.map((t, i) => (
        <div className="pf-ncard pf-nlearn-item" key={i}>
          <Tile name={icons[i % icons.length]} tone="green" />
          <p>{t}</p>
        </div>
      ))}
    </div>
  );
}

const ChipsCard = ({ items }) => (
  <div className="pf-ncard"><ul className="pf-nchips">{items.map((s, j) => <li key={s + j}>{s}</li>)}</ul></div>
);

function Contact({ d }) {
  const dev = useDev();
  const rows = [];
  if (d.email) rows.push({ k: "email", icon: "mail", label: "Email", value: d.email, href: `mailto:${d.email}` });
  (d.links || []).forEach((l, i) => {
    const name = (l.label || "").toLowerCase();
    rows.push({ k: "l" + i, icon: name.includes("linkedin") ? "linkedin" : name.includes("github") ? "github" : "globe", label: l.label || "Link", value: l.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), href: l.url, ext: true });
  });
  if (d.phone) rows.push({ k: "phone", icon: "phone", label: "Mobile", value: d.phone, href: `tel:${d.phone.replace(/[^\d+]/g, "")}` });
  if (d.location) rows.push({ k: "loc", icon: "pin", label: "Location", value: d.location });
  return (
    <div className="pf-ncontact">
      {rows.map((r) => (
        <div className="pf-ncard pf-nc" key={r.k}>
          <Tile name={r.icon} tone="cyan" />
          <div>
            <h4>{r.label}</h4>
            {r.href ? <a href={r.href} {...(r.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{r.value}</a> : <p>{r.value}</p>}
          </div>
        </div>
      ))}
      {dev && !d.email ? <Prompt text="Add your email" onClick={() => dev.edit("basics")} /> : null}
      {dev && !d.phone ? <Prompt text="Add your phone number" onClick={() => dev.edit("basics")} /> : null}
      {dev && !(d.links || []).length ? <Prompt text="Add LinkedIn or GitHub link" onClick={() => dev.edit("links")} /> : null}
    </div>
  );
}

const customSection = (d, c) => {
  return (
    <section className="pf-nsec pf-sec-custom" id={`pf-custom-${c.id}`} key={c.id}>
      <CustomDev c={c} />
      <div className="pf-nhead"><span className="pf-npill">More</span><h2 className="pf-nh">{c.title}</h2></div>
      <div className="pf-nbody w1120">
        {has(c.items) ? <div className="pf-ncard"><ul className="pf-nchecks">{c.items.map((x, i) => <li key={i}><Icon name="check" size={22} /><span>{x}</span></li>)}</ul></div> : <CustomEmpty c={c} />}
      </div>
    </section>
  );
};
function CustomDev({ c }) {
  const dev = useDev();
  if (!dev) return null;
  return (
    <span className="pf-dev-bar">
      <button type="button" onClick={() => dev.edit("custom:" + c.id)}>Edit</button>
      <button type="button" className="danger" onClick={() => dev.remove("custom", c.id)}>Delete section</button>
    </span>
  );
}
function CustomEmpty({ c }) {
  const dev = useDev();
  return dev ? <div className="pf-empty"><p>This section is empty.</p><button type="button" className="pf-prompt" onClick={() => dev.edit("custom:" + c.id)}>+ Add items</button></div> : null;
}

/* --------------------------------------------------------------------- page */
export function NeonLayout({ d }) {
  const dev = useDev();
  const first = (d.name || "you").split(/\s+/)[0];
  const logo = d.logo || first;
  const aboutText = d.about || (d.summary && d.summary.length > HERO_LIMIT ? d.summary : "");
  const visible = ordered(d, ORDER).filter((k) => (k === "summary" ? !(d.hidden || []).includes("summary") && (!!aboutText || !!dev) : isVisible(d, k, dev)));
  const navKeys = visible.filter((k) => NAV[k]);
  const role = (d.headline || "").trim();
  const heroText = shorten(d.summary);
  const sectionBody = (k) => {
    if (k === "summary") return aboutText ? <Paragraphs text={aboutText} d={d} /> : <EmptyBlock section="summary" />;
    if (!SECTION_DEFS[k].ok(d)) return <EmptyBlock section={k} />;
    switch (k) {
      case "skills": return <Skills d={d} />;
      case "projects": return <Projects d={d} />;
      case "experience": return <Experience d={d} />;
      case "education": return <Education d={d} />;
      case "training": return <Training d={d} />;
      case "certifications": return <Certificates d={d} />;
      case "achievements": return <SimpleCards items={d.achievements} icons={["award", "star"]} />;
      case "learning": return <SimpleCards items={d.learning} icons={["code", "cpu", "zap", "rocket"]} />;
      case "languages": return <ChipsCard items={d.languages} />;
      case "interests": return <ChipsCard items={d.interests} />;
      default: return null;
    }
  };
  const contactVisible = !(d.hidden || []).includes("contact");
  return (
    <div className="pf-neon" id="pf-top">
      <nav className="pf-nnav" aria-label="Main">
        <div className="pf-nnav-in">
          <a className="pf-nlogo" href="#pf-top" onClick={(e) => jump(e, "pf-top")}>&lt;{logo} /&gt;</a>
          <ul>
            {navKeys.map((k) => <li key={k}><a href={`#pf-${k}`} onClick={(e) => jump(e, `pf-${k}`)}>{NAV[k]}</a></li>)}
            <li><a href="#pf-contact" onClick={(e) => jump(e, "pf-contact")}>Contact</a></li>
          </ul>
          {d.resumeUrl ? <a className="pf-nbtn" href={d.resumeUrl} target="_blank" rel="noopener noreferrer"><Icon name="download" size={20} />Download CV</a> : null}
        </div>
      </nav>

      <header className="pf-nhero">
        <div className="pf-nhero-in">
          <div className="pf-nhero-text">
            {d.availability ? <p className="pf-nbadge"><Icon name="rocket" size={18} />{d.availability}</p> : <Prompt text="Add availability badge" onClick={() => dev.edit("basics")} />}
            <h1 className="pf-nname">{d.name || "Your name"}</h1>
            {role ? <p className="pf-nrole" style={{ "--n": role.length }}><span>{role}</span></p> : <Prompt text="Add a headline (your role)" onClick={() => dev.edit("basics")} />}
            {heroText ? <p className="pf-nsum">{heroText}</p> : null}
            <div className="pf-ncta">
              {visible.includes("projects") ? <a className="pf-nbtn" href="#pf-projects" onClick={(e) => jump(e, "pf-projects")}>View Projects<Icon name="arrow" size={20} /></a> : null}
              {d.resumeUrl ? <a className="pf-nbtn alt" href={d.resumeUrl} target="_blank" rel="noopener noreferrer"><Icon name="download" size={20} />Download Resume</a> : <Prompt text="Add resume link" onClick={() => dev.edit("basics")} />}
            </div>
          </div>
          <div className="pf-nphoto">
            {d.photo ? <img src={d.photo} alt={d.name ? `Photo of ${d.name}` : "Profile photo"} /> : dev ? (
              <button type="button" className="pf-photo-add" onClick={() => dev.edit("photo")}><span>+</span>Add your photo</button>
            ) : <div className="pf-nphoto-fallback" aria-hidden="true">{initials(d.name)}</div>}
          </div>
        </div>
      </header>

      <main className="pf-nmain">
        {visible.map((k) => <NSection key={k} d={d} k={k} keys={visible}>{sectionBody(k)}</NSection>)}
        {(d.custom || []).map((c) => customSection(d, c))}
        {contactVisible ? <NSection d={d} k="contact"><Contact d={d} /></NSection> : null}
      </main>

      <footer className="pf-nfoot">
        <p>© {new Date().getFullYear()} {d.name || "Your name"}. All rights reserved.</p>
      </footer>
    </div>
  );
}

