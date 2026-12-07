import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth";

/** Close a popup (setOpen(false)) on a click outside `ref` or on Escape. */
export function useDismiss(ref, open, setOpen) {
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [ref, open, setOpen]);
}

/** The signed-in user's profile menu: who you are, your portfolios, settings, admin, log out. */
export function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(ref, open, setOpen);
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, []);
  if (!user) return null;
  return (
    <div className="cf-menu" ref={ref}>
      <button type="button" className="cf-avatar" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" title={user.email} onClick={() => setOpen((v) => !v)}>
        {(user.name || user.email)[0].toUpperCase()}
      </button>
      {open ? (
        <div className="cf-menu-pop right" role="menu">
          <div className="cf-menu-user">
            <b>{user.name || "Your account"}</b>
            <span>{user.email}</span>
            {!user.verified ? <span className="cf-menu-warn">Email not verified yet</span> : null}
          </div>
          <a role="menuitem" href="#/dashboard">My portfolios</a>
          <a role="menuitem" href="#/account">Profile and settings</a>
          {user.role === "admin" ? <a role="menuitem" href="#/admin">Admin panel</a> : null}
          <button type="button" role="menuitem" onClick={logout}>Log out</button>
        </div>
      ) : null}
    </div>
  );
}

export function goSection(id) {
  const scroll = () => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
  if (window.location.hash === "" || window.location.hash === "#/") return scroll();
  window.location.hash = "#/";
  setTimeout(scroll, 120);
}

const SECTIONS = [["features", "Features"], ["how", "How it works"], ["templates", "Templates"], ["faq", "FAQ"]];

export function Logo() {
  return <a className="cf-logo" href="#/" aria-label="CareerForge home"><span className="cf-logo-mark">CF</span>CareerForge</a>;
}

export function Banner() {
  const { settings } = useAuth();
  const a = settings.announcement;
  const [closed, setClosed] = useState(false);
  if (!a || !a.active || !a.text || closed) return null;
  return (
    <div className="cf-banner" role="status">
      <span>{a.text}</span>
      <button type="button" aria-label="Dismiss announcement" onClick={() => setClosed(true)}>×</button>
    </div>
  );
}

export function SiteHeader() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, []);
  return (
    <header className="cf-site-head">
      <div className="cf-site-head-in">
        <Logo />
        <nav className={`cf-site-nav ${open ? "open" : ""}`} aria-label="Main">
          {SECTIONS.map(([id, label]) => (
            <button key={id} type="button" className="cf-link" onClick={() => { setOpen(false); goSection(id); }}>{label}</button>
          ))}
          <a href="#/about">About</a>
          <a href="#/contact">Contact</a>
          <div className="cf-site-auth">
            {user ? (
              <>
                <a className="cf-btn small" href="#/dashboard">My portfolios</a>
                <AccountMenu />
              </>
            ) : (
              <>
                <a className="cf-btn small ghost" href="#/login">Log in</a>
                <a className="cf-btn small primary" href="#/signup">Sign up free</a>
              </>
            )}
          </div>
        </nav>
        <button type="button" className="cf-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>☰</button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="cf-foot">
      <div className="cf-foot-in">
        <div className="cf-foot-brand">
          <Logo />
          <p>Turn your CV into a portfolio you can share, score it for recruiters, and find roles that fit. Free.</p>
        </div>
        <div>
          <h4>Product</h4>
          <button type="button" className="cf-link" onClick={() => goSection("features")}>Features</button>
          <button type="button" className="cf-link" onClick={() => goSection("templates")}>Templates</button>
          <button type="button" className="cf-link" onClick={() => goSection("how")}>How it works</button>
          <a href="#/signup">Create account</a>
        </div>
        <div>
          <h4>Company</h4>
          <a href="#/about">About</a>
          <a href="#/contact">Contact us</a>
          <a href="#/faq">FAQ</a>
        </div>
        <div>
          <h4>Legal</h4>
          <a href="#/privacy">Privacy policy</a>
          <a href="#/terms">Terms of use</a>
        </div>
      </div>
      <div className="cf-foot-base">© {new Date().getFullYear()} CareerForge. Built as a B.Tech CSE capstone project.</div>
    </footer>
  );
}

/** Header + page + footer for every normal page (not the editor or a shared portfolio). */
export function Shell({ children, narrow }) {
  return (
    <div className="cf-shell">
      <a className="cf-skip" href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById("main"); if (m) m.focus(); }}>Skip to content</a>
      <Banner />
      <SiteHeader />
      <main id="main" tabIndex={-1} className={narrow ? "cf-narrow" : ""}>{children}</main>
      <SiteFooter />
    </div>
  );
}
