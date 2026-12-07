import React, { useState } from "react";
import { Shell } from "./Layout";
import { sendContact, errorMessage } from "../api";
import { TEMPLATES } from "../templates";

export const FAQS = [
  ["Is CareerForge really free?", "Yes. Creating portfolios, all templates, the ATS score, job suggestions, downloads and live links are free. There are no payments in the app."],
  ["Which CV files work?", "PDFs with selectable text (up to 8 MB), or you can paste the text. Scanned images need to be run through OCR first."],
  ["Do I need an account?", "You can upload a CV and see your portfolio without one. To edit, change templates, download or publish, you create a free account and the portfolio is saved to it."],
  ["How does the live link work?", "Publishing deploys your portfolio as its own static website on Vercel at a name you choose (for example your-name.vercel.app). You can also switch on a simple in-app link that shows the page inside CareerForge."],
  ["Can I change what the CV parser got wrong?", "Yes. Every section can be edited, hidden or removed, and you can add your own sections. Missing data such as GitHub or live project links shows as an empty prompt instead of being guessed."],
  ["What is the ATS score?", "A 0-100 estimate of how readable and relevant your CV is to applicant-tracking software: structure, contact details, skills, impact and, optionally, match to a job description. It is a guide, not a guarantee."],
  ["Who can see my data?", "Only you, unless you switch on a public link or publish a site. Admins can see account and portfolio details for support and moderation. See the privacy policy."],
  ["How do I delete everything?", "Account page > Delete account. That removes your profile, all portfolios and any published sites."],
];

function Doc({ title, children }) {
  return <Shell narrow><article className="cf-doc"><h1>{title}</h1>{children}</article></Shell>;
}

export function About() {
  return (
    <Doc title="About CareerForge">
      <p>CareerForge turns a CV into a polished portfolio website in a few seconds, scores it the way recruiter software might, and suggests roles that fit your skills.</p>
      <p>It was built as a B.Tech Computer Science capstone project, from the PDF parser and ranking algorithms to the templates, accounts and admin tools, and it is free to use.</p>
      <h2>What is inside</h2>
      <ul>
        <li><b>CV parser</b>: reads sections, dates, skills, links and projects from your PDF.</li>
        <li><b>{TEMPLATES.length} portfolio templates</b> with live previews, accent colours and developer mode for editing in place.</li>
        <li><b>ATS scoring</b> in five layers, optionally against a job description.</li>
        <li><b>Job recommender</b> using TF-IDF similarity merged with skill matching by Reciprocal Rank Fusion.</li>
        <li><b>Publishing</b> to a live Vercel link you can put on your CV.</li>
      </ul>
      <p>Questions or ideas? <a href="#/contact">Contact us</a>.</p>
    </Doc>
  );
}

export function Privacy() {
  return (
    <Doc title="Privacy policy">
      <p className="cf-muted">Plain-language summary for this project. Last updated {new Date().toLocaleDateString()}.</p>
      <h2>What we store</h2>
      <ul>
        <li>Your account: name, email and a salted hash of your password (never the password).</li>
        <li>Your portfolios: the text extracted from your CV and any edits you make, plus the template you chose. The uploaded PDF file itself is not kept.</li>
        <li>Messages you send through the contact form, and an activity log of important actions (sign-up, publish, delete) for security.</li>
      </ul>
      <h2>Who can see it</h2>
      <p>Only you, unless you switch on a public link or publish a site: then anyone with the link can see that portfolio, including the contact details you put in it. Administrators can view accounts and portfolios for support and moderation.</p>
      <h2>Publishing</h2>
      <p>When you publish, the portfolio page is sent to Vercel and hosted there at the address you chose. You can take it down at any time from the Share tab or by deleting the portfolio.</p>
      <h2>Your choices</h2>
      <p>You can edit or delete any portfolio, and delete your whole account (which removes all your portfolios and sites) from the Account page.</p>
      <h2>Cookies</h2>
      <p>We use your browser's local storage to keep you logged in. There are no advertising or tracking cookies.</p>
    </Doc>
  );
}

export function Terms() {
  return (
    <Doc title="Terms of use">
      <ul>
        <li>CareerForge is free and provided as is, without guarantees of availability or of any hiring outcome. The ATS score and job suggestions are estimates.</li>
        <li>You must own, or have the right to use, the content you upload. Do not upload other people's private information.</li>
        <li>Published pages must be honest portfolios. Phishing, impersonation, adult or illegal content, and spam are not allowed, and may be removed by an administrator without notice.</li>
        <li>You are responsible for your account and password.</li>
        <li>We may pause sign-ups, remove templates or delete content that breaks these terms.</li>
        <li>You can delete your account and all your data at any time.</li>
      </ul>
    </Doc>
  );
}

export function FaqPage() {
  return <Doc title="Frequently asked questions"><FaqList /></Doc>;
}

export function FaqList() {
  const [open, setOpen] = useState(0);
  return (
    <div className="cf-faq">
      {FAQS.map(([q, a], i) => (
        <div key={q} className={`cf-faq-item ${open === i ? "open" : ""}`}>
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<span aria-hidden="true">{open === i ? "−" : "+"}</span></button>
          {open === i ? <p>{a}</p> : null}
        </div>
      ))}
    </div>
  );
}

export function Contact() {
  const [f, setF] = useState({ name: "", email: "", subject: "", message: "" });
  const [state, setState] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true });
    try { await sendContact(f); setState({ sent: true }); } catch (err) { setState({ error: errorMessage(err) }); }
  };
  return (
    <Doc title="Contact us">
      <p className="cf-muted">Found a bug, want a feature, or need help? Send a message and we'll read it.</p>
      {state.sent ? <div className="cf-alert ok">Thanks, your message was sent.</div> : (
        <form className="cf-form" onSubmit={submit}>
          <label>Name<input value={f.name} onChange={set("name")} required /></label>
          <label>Email<input type="email" value={f.email} onChange={set("email")} required /></label>
          <label>Subject<input value={f.subject} onChange={set("subject")} /></label>
          <label>Message<textarea rows={6} value={f.message} onChange={set("message")} required /></label>
          {state.error ? <div className="cf-alert" role="alert">{state.error}</div> : null}
          <button className="cf-btn primary" disabled={state.busy}>{state.busy ? "Sending…" : "Send message"}</button>
        </form>
      )}
    </Doc>
  );
}
