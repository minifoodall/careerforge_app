import React, { useEffect, useRef, useState } from "react";
import { fullOrder, moveSection } from "../templates/sections";

/* ------------------------------------------------------------ section map */
const ACC = {
  summary: "basics", photo: "basics", basics: "basics", links: "links", skills: "skills", experience: "experience", projects: "projects",
  education: "education", training: "training", certifications: "certifications", achievements: "achievements",
  learning: "learning", languages: "languages", interests: "interests", headings: "headings",
};
/** Which accordion edits a given portfolio section ("custom:abc" -> "custom"). */
export const accFor = (section) => (String(section).startsWith("custom:") ? "custom" : ACC[section] || "basics");

export const SECTION_LABELS = {
  summary: "About / summary", experience: "Experience", projects: "Projects", skills: "Skills", education: "Education", training: "Training",
  certifications: "Certificates", achievements: "Achievements", learning: "Currently learning", languages: "Languages", interests: "Interests",
};

const HEADING_KEYS = [
  ["summary", "About"], ["skills", "Skills"], ["projects", "Projects"], ["experience", "Experience"], ["education", "Education"],
  ["training", "Training"], ["certifications", "Certificates"], ["learning", "Learning path"], ["achievements", "Achievements"], ["contact", "Contact"],
];

/* ---------------------------------------------------------------- fields */
const Field = ({ label, value, onChange, type = "text", placeholder, half }) => (
  <label className={`cf-field ${half ? "half" : ""}`}>
    <span>{label}</span>
    <input type={type} value={value || ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  </label>
);

const Area = ({ label, value, onChange, rows = 4, placeholder }) => (
  <label className="cf-field">
    <span>{label}</span>
    <textarea rows={rows} value={value || ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  </label>
);

/**
 * A text box that edits a list but keeps the user's raw typing (so Enter / trailing commas work).
 * It resyncs whenever the list changes from outside (an item removed, moved or added elsewhere);
 * without that, a box kept the previous item's text and edits landed in the wrong item.
 */
function useListText(value, sep, parse) {
  const joined = (value || []).join(sep);
  const [text, setText] = useState(joined);
  const lastEmitted = useRef(joined);
  useEffect(() => {
    if (joined !== lastEmitted.current) {
      lastEmitted.current = joined;
      setText(joined);
    }
  }, [joined]);
  const onType = (raw, onChange) => {
    setText(raw);
    const items = parse(raw);
    lastEmitted.current = items.join(sep);
    onChange(items);
  };
  return [text, onType];
}

/** One item per line. */
function Lines({ label, value, onChange, rows = 4, placeholder }) {
  const [text, onType] = useListText(value, "\n", (raw) => raw.split("\n"));
  return (
    <label className="cf-field">
      <span>{label}</span>
      <textarea rows={rows} value={text} placeholder={placeholder} onChange={(e) => onType(e.target.value, onChange)} />
    </label>
  );
}

/** Comma-separated tags. */
function Tags({ label, value, onChange, placeholder, half }) {
  const [text, onType] = useListText(value, ", ", (raw) => raw.split(",").map((s) => s.trim()));
  return (
    <label className={`cf-field ${half ? "half" : ""}`}>
      <span>{label}</span>
      <input value={text} placeholder={placeholder} onChange={(e) => onType(e.target.value, onChange)} />
    </label>
  );
}

/** Photo upload: resized in the browser so it stays small (about 50 KB). */
function PhotoField({ value, onChange }) {
  const [err, setErr] = useState("");
  const pick = (file) => {
    setErr("");
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return setErr("Use a PNG, JPG or WebP image.");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 520;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const side = Math.min(img.width, img.height);
      // centre-crop to a square so every template frames it well
      const canvas = document.createElement("canvas");
      const out = Math.min(max, Math.round(side * scale));
      canvas.width = canvas.height = out;
      canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out);
      onChange(canvas.toDataURL("image/jpeg", 0.85));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { setErr("That image couldn't be read."); URL.revokeObjectURL(url); };
    img.src = url;
  };
  return (
    <div className="cf-field">
      <span>Profile photo</span>
      <div className="cf-photo">
        {value ? <img src={value} alt="Your profile" /> : <div className="cf-photo-empty">No photo</div>}
        <div>
          <label className="cf-btn small">
            {value ? "Replace photo" : "Upload photo"}
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pick(e.target.files[0])} />
          </label>
          {value ? <button type="button" className="cf-btn small ghost" onClick={() => onChange("")}>Remove</button> : null}
        </div>
      </div>
      {err ? <small className="cf-err">{err}</small> : <small className="cf-muted">Cropped to a square and shrunk on your computer. Nothing is uploaded anywhere else.</small>}
    </div>
  );
}

/** Reorderable list of card-shaped items. Children remount on structural changes so local field state never goes stale. */
function ListEditor({ items = [], onChange, blank, title, render, addLabel, highlight }) {
  const [ver, setVer] = useState(0);
  const flashRef = useRef(null);
  useEffect(() => {
    if (highlight !== undefined && flashRef.current) flashRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlight]);
  const structural = (next) => { onChange(next); setVer((v) => v + 1); };
  const patch = (i, p) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    structural(next);
  };
  return (
    <div className="cf-list">
      {items.map((it, i) => (
        <div className={`cf-card ${highlight === i ? "flash" : ""}`} key={`${ver}-${i}`} ref={highlight === i ? flashRef : null}>
          <div className="cf-card-head">
            <b>{title(it, i) || `Item ${i + 1}`}</b>
            <span className="cf-card-tools">
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" aria-label="Remove" onClick={() => structural(items.filter((_, j) => j !== i))}>Remove</button>
            </span>
          </div>
          <div className="cf-grid">{render(it, (p) => patch(i, p))}</div>
        </div>
      ))}
      <button type="button" className="cf-btn small" onClick={() => structural([...items, blank()])}>+ {addLabel}</button>
    </div>
  );
}

/** Accordion that opens (and scrolls into view) when the preview asks to edit it. */
function Acc({ id, title, count, open, focus, children }) {
  const ref = useRef(null);
  const focused = !!focus && focus.acc === id;
  useEffect(() => {
    if (focused && ref.current) ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focused, focus]);
  return (
    <details className="cf-acc" open={open || focused} ref={ref} key={`${id}-${focused ? focus.nonce : 0}`}>
      <summary>{title}{count !== undefined ? <em>{count}</em> : null}</summary>
      <div className="cf-acc-body">{children}</div>
    </details>
  );
}

/* ---------------------------------------------------------------- editor */
export default function Editor({ data, report, onChange, focus, layoutKeys = Object.keys(SECTION_LABELS) }) {
  const [dragKey, setDragKey] = useState(null);
  const [overKey, setOverKey] = useState(null);
  const set = (patch) => onChange({ ...data, ...patch });
  const warnings = (report && report.warnings) || [];
  const certs = (data.certifications || []).map((c) => (typeof c === "string" ? { title: c, issuer: "", date: "", link: "" } : c));
  const hl = (acc) => (focus && focus.acc === acc && Number.isInteger(focus.index) ? focus.index : undefined);

  // skills mentioned elsewhere in the CV but not listed: suggested, never added automatically
  const listed = new Set((data.skills || []).map((s) => s.toLowerCase()));
  const suggestions = ((report && report.inferredSkills) || []).filter((s) => !listed.has(s.toLowerCase()));
  const addSkill = (name) => {
    const groups = [...(data.skillGroups || [])];
    const i = groups.findIndex((g) => g.name === "Other");
    if (i >= 0) groups[i] = { ...groups[i], items: [...groups[i].items, name] };
    else groups.push({ name: "Other", items: [name] });
    set({ skillGroups: groups, skills: groups.flatMap((g) => g.items) });
  };

  const hidden = data.hidden || [];
  const toggleSection = (k) => set({ hidden: hidden.includes(k) ? hidden.filter((x) => x !== k) : [...hidden, k] });
  // sections this design places in its page, in their current order (the rest sit in the header or aren't used)
  const order = fullOrder(data, layoutKeys);
  const rows = order.filter((k) => layoutKeys.includes(k));
  const moveTo = (k, target) => set({ order: moveSection(order, k, target) });
  const endDrag = () => { setDragKey(null); setOverKey(null); };
  const customFocus = focus && String(focus.section || "").startsWith("custom:") ? focus.section.slice(7) : null;

  return (
    <div>
      <h2 className="cf-h2">Content</h2>
      <p className="cf-muted cf-tight">Check what we read from your CV. Anything missing is left empty for you to fill in. Edits show in the preview and save automatically.</p>
      {warnings.length ? (
        <div className="cf-alert warn" role="status">
          <b>Worth a look:</b>
          <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      ) : null}

      <Acc id="basics" title="Basics" open focus={focus}>
        <div className="cf-grid">
          <Field label="Full name" value={data.name} onChange={(v) => set({ name: v })} />
          <Field label="Headline (your role)" value={data.headline} onChange={(v) => set({ headline: v })} placeholder="e.g. MERN Stack Developer" />
          <Field label="Logo text (top-left of the page)" value={data.logo} onChange={(v) => set({ logo: v })} placeholder="e.g. Gunj.dev (blank = your first name)" />
          <Field label="Availability badge (optional)" value={data.availability} onChange={(v) => set({ availability: v })} placeholder="e.g. Available for opportunities" />
          <Field label="Email" value={data.email} onChange={(v) => set({ email: v })} half />
          <Field label="Phone" value={data.phone} onChange={(v) => set({ phone: v })} half />
          <Field label="Location" value={data.location} onChange={(v) => set({ location: v })} />
          <Field label="Link to your CV / resume (Google Drive, etc.)" value={data.resumeUrl} onChange={(v) => set({ resumeUrl: v })} placeholder="https://drive.google.com/…" />
          <PhotoField value={data.photo} onChange={(v) => set({ photo: v })} />
          <Area label="Summary (short intro under your name)" value={data.summary} onChange={(v) => set({ summary: v })} rows={4} />
          <Area label="About (longer text, a few paragraphs)" value={data.about} onChange={(v) => set({ about: v })} rows={8}
            placeholder={"Optional. Blank line = new paragraph.\nWrap words in **double stars** to highlight them in green (Neon Dev template). Your listed skills and project names are highlighted automatically."} />
        </div>
      </Acc>

      <Acc id="links" title="Links (LinkedIn, GitHub…)" count={(data.links || []).length} focus={focus}>
        <ListEditor items={data.links} onChange={(links) => set({ links })} blank={() => ({ label: "", url: "" })} addLabel="Add link"
          title={(l) => l.label}
          render={(l, up) => (<>
            <Field label="Label" value={l.label} onChange={(v) => up({ label: v })} half placeholder="GitHub" />
            <Field label="URL" value={l.url} onChange={(v) => up({ url: v })} half placeholder="https://" />
          </>)} />
      </Acc>

      <Acc id="projects" title="Projects" count={(data.projects || []).length} focus={focus}>
        <ListEditor highlight={hl("projects")} items={data.projects} onChange={(projects) => set({ projects })} addLabel="Add project"
          blank={() => ({ name: "", year: "", tech: [], github: "", live: "", bullets: [] })}
          title={(p) => p.name}
          render={(p, up) => (<>
            <Field label="Project name" value={p.name} onChange={(v) => up({ name: v })} half />
            <Field label="Year" value={p.year} onChange={(v) => up({ year: v })} half placeholder="2025" />
            <Field label="GitHub link" value={p.github} onChange={(v) => up({ github: v })} placeholder="https://github.com/you/project" />
            <Field label="Live demo link" value={p.live} onChange={(v) => up({ live: v })} placeholder="https://your-project.vercel.app" />
            <Tags label="Tech used (comma separated)" value={p.tech} onChange={(v) => up({ tech: v })} />
            <Lines label="What it does (one line per point)" value={p.bullets} onChange={(v) => up({ bullets: v })} rows={4} />
          </>)} />
      </Acc>

      <Acc id="skills" title="Skills" count={(data.skills || []).length} focus={focus}>
        {suggestions.length ? (
          <div className="cf-suggest">
            <p className="cf-muted cf-tight">Mentioned elsewhere in your CV but not in your skills list. Tap to add:</p>
            <ul className="cf-tagrow">{suggestions.map((s) => <li key={s}><button type="button" onClick={() => addSkill(s)}>+ {s}</button></li>)}</ul>
          </div>
        ) : null}
        <ListEditor items={data.skillGroups} addLabel="Add group"
          onChange={(skillGroups) => set({ skillGroups, skills: skillGroups.flatMap((g) => (g.items || []).filter(Boolean)) })}
          blank={() => ({ name: "", items: [] })}
          title={(g) => g.name}
          render={(g, up) => (<>
            <Field label="Group name" value={g.name} onChange={(v) => up({ name: v })} placeholder="e.g. Soft Skills" />
            <Tags label="Skills (comma separated)" value={g.items} onChange={(v) => up({ items: v })} />
          </>)} />
      </Acc>

      <Acc id="experience" title="Experience" count={(data.experience || []).length} focus={focus}>
        <ListEditor highlight={hl("experience")} items={data.experience} onChange={(experience) => set({ experience })} addLabel="Add role"
          blank={() => ({ title: "", company: "", location: "", start: "", end: "", bullets: [] })}
          title={(e) => [e.title, e.company].filter(Boolean).join(" at ")}
          render={(e, up) => (<>
            <Field label="Job title" value={e.title} onChange={(v) => up({ title: v })} half />
            <Field label="Company" value={e.company} onChange={(v) => up({ company: v })} half />
            <Field label="Start" value={e.start} onChange={(v) => up({ start: v })} half placeholder="Jan 2024" />
            <Field label="End" value={e.end} onChange={(v) => up({ end: v })} half placeholder="Present" />
            <Field label="Location" value={e.location} onChange={(v) => up({ location: v })} />
            <Lines label="Bullets (one per line)" value={e.bullets} onChange={(v) => up({ bullets: v })} rows={5} />
          </>)} />
      </Acc>

      <Acc id="education" title="Education" count={(data.education || []).length} focus={focus}>
        <ListEditor highlight={hl("education")} items={data.education} onChange={(education) => set({ education })} addLabel="Add education"
          blank={() => ({ degree: "", institution: "", location: "", start: "", end: "", grade: "" })}
          title={(e) => e.degree || e.institution}
          render={(e, up) => (<>
            <Field label="Degree" value={e.degree} onChange={(v) => up({ degree: v })} />
            <Field label="Institution" value={e.institution} onChange={(v) => up({ institution: v })} />
            <Field label="Location" value={e.location} onChange={(v) => up({ location: v })} placeholder="City, Country" />
            <Field label="Start" value={e.start} onChange={(v) => up({ start: v })} half />
            <Field label="End" value={e.end} onChange={(v) => up({ end: v })} half />
            <Field label="Grade" value={e.grade} onChange={(v) => up({ grade: v })} placeholder="CGPA: 8.4/10" />
          </>)} />
      </Acc>

      <Acc id="training" title="Training" count={(data.training || []).length} focus={focus}>
        <ListEditor highlight={hl("training")} items={data.training} onChange={(training) => set({ training })} addLabel="Add training"
          blank={() => ({ title: "", org: "", start: "", end: "", bullets: [], link: "" })}
          title={(t) => t.title}
          render={(t, up) => (<>
            <Field label="Training name" value={t.title} onChange={(v) => up({ title: v })} />
            <Field label="Organisation" value={t.org} onChange={(v) => up({ org: v })} />
            <Field label="Start" value={t.start} onChange={(v) => up({ start: v })} half />
            <Field label="End" value={t.end} onChange={(v) => up({ end: v })} half />
            <Field label="Certificate link" value={t.link} onChange={(v) => up({ link: v })} placeholder="https://" />
            <Lines label="What you did (one per line)" value={t.bullets} onChange={(v) => up({ bullets: v })} rows={4} />
          </>)} />
      </Acc>

      <Acc id="certifications" title="Certificates" count={certs.length} focus={focus}>
        <ListEditor highlight={hl("certifications")} items={certs} onChange={(certifications) => set({ certifications })} addLabel="Add certificate"
          blank={() => ({ title: "", issuer: "", date: "", link: "" })}
          title={(c) => c.title}
          render={(c, up) => (<>
            <Field label="Certificate name" value={c.title} onChange={(v) => up({ title: v })} />
            <Field label="Issued by" value={c.issuer} onChange={(v) => up({ issuer: v })} half />
            <Field label="Date" value={c.date} onChange={(v) => up({ date: v })} half placeholder="Aug 2025" />
            <Field label="Link to view it" value={c.link} onChange={(v) => up({ link: v })} placeholder="https://drive.google.com/…" />
          </>)} />
      </Acc>

      <Acc id="achievements" title="Achievements" count={(data.achievements || []).length} focus={focus}>
        <Lines label="One per line" value={data.achievements} onChange={(v) => set({ achievements: v })} />
      </Acc>
      <Acc id="learning" title="Currently learning" count={(data.learning || []).length} focus={focus}>
        <Lines label="One per line" value={data.learning} onChange={(v) => set({ learning: v })} />
      </Acc>
      <Acc id="languages" title="Languages" count={(data.languages || []).length} focus={focus}>
        <Tags label="Comma separated" value={data.languages} onChange={(v) => set({ languages: v })} />
      </Acc>
      <Acc id="interests" title="Interests" count={(data.interests || []).length} focus={focus}>
        <Tags label="Comma separated" value={data.interests} onChange={(v) => set({ interests: v })} />
      </Acc>

      <Acc id="custom" title="Your own sections" count={(data.custom || []).length} focus={focus}>
        <ListEditor highlight={customFocus ? (data.custom || []).findIndex((c) => c.id === customFocus) : undefined} items={data.custom} onChange={(custom) => set({ custom })} addLabel="Add section"
          blank={() => ({ id: "c" + Math.random().toString(36).slice(2, 7), title: "", items: [] })}
          title={(c) => c.title}
          render={(c, up) => (<>
            <Field label="Section title" value={c.title} onChange={(v) => up({ title: v })} placeholder="e.g. Volunteering" />
            <Lines label="Items (one per line)" value={c.items} onChange={(v) => up({ items: v })} />
          </>)} />
      </Acc>

      <Acc id="headings" title="Section headings and subtitles" focus={focus}>
        <p className="cf-muted cf-tight">Used by the Neon Dev template. Leave a box empty to use the default (subtitles are empty by default).</p>
        {HEADING_KEYS.map(([k, label]) => {
          const c = (data.copy || {})[k] || {};
          const upd = (field, v) => set({ copy: { ...(data.copy || {}), [k]: { ...c, [field]: v } } });
          return (
            <details className="cf-sub" key={k} open={focus && focus.section === "headings" && k === "summary"}>
              <summary>{label}</summary>
              <div className="cf-grid">
                <Field label="Small label above the heading" value={c.pill} onChange={(v) => upd("pill", v)} />
                <Field label="Heading" value={c.title} onChange={(v) => upd("title", v)} />
                <Field label="Subtitle" value={c.subtitle} onChange={(v) => upd("subtitle", v)} />
              </div>
            </details>
          );
        })}
      </Acc>

      <Acc id="visibility" title="Arrange sections" focus={focus}>
        <p className="cf-muted cf-tight">Drag a section, or use the arrows, to change where it sits on the page. Untick a section to hide it; your data is kept. Your own sections always come after these.</p>
        <ul className="cf-vis cf-order">
          {rows.map((k, i) => (
            <li key={k} draggable className={`${dragKey === k ? "dragging" : ""} ${overKey === k && dragKey !== k ? "over" : ""}`}
              onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", k); setDragKey(k); }}
              onDragOver={(e) => { if (dragKey) { e.preventDefault(); setOverKey(k); } }}
              onDrop={(e) => { e.preventDefault(); if (dragKey) moveTo(dragKey, k); endDrag(); }}
              onDragEnd={endDrag}>
              <span className="cf-grip" aria-hidden="true">⠿</span>
              <label><input type="checkbox" checked={!hidden.includes(k)} onChange={() => toggleSection(k)} /> {SECTION_LABELS[k]}</label>
              <span className="cf-card-tools">
                <button type="button" aria-label={`Move ${SECTION_LABELS[k]} up`} disabled={i === 0} onClick={() => moveTo(k, rows[i - 1])}>↑</button>
                <button type="button" aria-label={`Move ${SECTION_LABELS[k]} down`} disabled={i === rows.length - 1} onClick={() => moveTo(k, rows[i + 1])}>↓</button>
              </span>
            </li>
          ))}
        </ul>
      </Acc>
    </div>
  );
}
