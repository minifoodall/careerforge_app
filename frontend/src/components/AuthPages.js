import React, { useEffect, useState } from "react";
import { Shell } from "./Layout";
import { useAuth } from "../auth";
import * as api from "../api";

const PW_HINT = "At least 8 characters, with a letter and a number.";

/** Login / sign-up form. Used on the pages and inside the "create an account" pop-up. */
export function AuthForm({ initial = "signup", onDone }) {
  const { login, signup, settings } = useAuth();
  const [mode, setMode] = useState(initial);
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const claimed = mode === "signup" ? await signup(f) : await login(f);
      onDone && onDone(claimed);
    } catch (err) {
      setError(api.errorMessage(err));
      setBusy(false);
    }
  };
  return (
    <form className="cf-form" onSubmit={submit} noValidate>
      {mode === "signup" ? (
        <label>Your name<input autoComplete="name" value={f.name} onChange={set("name")} required /></label>
      ) : null}
      <label>Email<input type="email" autoComplete="email" value={f.email} onChange={set("email")} required /></label>
      <label>Password
        <input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={f.password} onChange={set("password")} required />
        {mode === "signup" ? <small className="cf-muted">{PW_HINT}</small> : null}
      </label>
      {mode === "signup" && !settings.allowSignups ? <div className="cf-alert warn">New sign-ups are paused right now.</div> : null}
      {error ? <div className="cf-alert" role="alert">{error}</div> : null}
      <button className="cf-btn primary" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create free account" : "Log in"}</button>
      <p className="cf-muted cf-form-alt">
        {mode === "signup" ? <>Already have an account? <button type="button" className="cf-link" onClick={() => setMode("login")}>Log in</button></>
          : <>New here? <button type="button" className="cf-link" onClick={() => setMode("signup")}>Create an account</button> · <a href="#/forgot">Forgot password?</a></>}
      </p>
    </form>
  );
}

function Card({ title, sub, children }) {
  return (
    <Shell narrow>
      <div className="cf-auth-card">
        <h1>{title}</h1>
        {sub ? <p className="cf-muted">{sub}</p> : null}
        {children}
      </div>
    </Shell>
  );
}

export function LoginPage({ mode }) {
  const { user } = useAuth();
  useEffect(() => { if (user) window.location.hash = "#/dashboard"; }, [user]);
  return (
    <Card title={mode === "signup" ? "Create your free account" : "Welcome back"} sub={mode === "signup" ? "Save your portfolios, change templates, download and publish a live link." : "Log in to open your portfolios."}>
      <AuthForm key={mode} initial={mode} onDone={() => { window.location.hash = "#/dashboard"; }} />
    </Card>
  );
}

export function ForgotPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({});
  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true });
    try { await api.forgot(email); setState({ sent: true }); } catch (err) { setState({ error: api.errorMessage(err) }); }
  };
  return (
    <Card title="Reset your password" sub="Enter your email and we'll send you a link.">
      {state.sent ? <div className="cf-alert ok">If an account exists for {email}, a reset link is on its way. It works for one hour.</div> : (
        <form className="cf-form" onSubmit={submit}>
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          {state.error ? <div className="cf-alert">{state.error}</div> : null}
          <button className="cf-btn primary" disabled={state.busy}>Send reset link</button>
        </form>
      )}
      <p className="cf-muted cf-form-alt"><a href="#/login">Back to log in</a></p>
    </Card>
  );
}

export function ResetPage({ token }) {
  const [pw, setPw] = useState("");
  const [state, setState] = useState({});
  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true });
    try { await api.resetPassword(token, pw); setState({ done: true }); } catch (err) { setState({ error: api.errorMessage(err) }); }
  };
  return (
    <Card title="Choose a new password">
      {state.done ? <div className="cf-alert ok">Password changed. <a href="#/login">Log in</a></div> : (
        <form className="cf-form" onSubmit={submit}>
          <label>New password<input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required /><small className="cf-muted">{PW_HINT}</small></label>
          {state.error ? <div className="cf-alert">{state.error}</div> : null}
          <button className="cf-btn primary" disabled={state.busy}>Save password</button>
        </form>
      )}
    </Card>
  );
}

export function VerifyPage({ token }) {
  const { setUser } = useAuth();
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    api.verifyEmail(token)
      .then((r) => { setState({ ok: true }); setUser((u) => (u && u.id === r.user.id ? r.user : u)); })
      .catch((e) => setState({ error: api.errorMessage(e) }));
  }, [token, setUser]);
  return (
    <Card title="Email verification">
      {state.loading ? <p className="cf-muted"><span className="cf-spin" /> Checking…</p> : null}
      {state.ok ? <div className="cf-alert ok">Your email is verified. You can now publish live links. <a href="#/dashboard">Go to my portfolios</a></div> : null}
      {state.error ? <div className="cf-alert">{state.error}</div> : null}
    </Card>
  );
}

/** Pop-up shown when a guest tries to save, download, change template or publish. */
export function AuthGate({ reason, onClose, onDone }) {
  return (
    <div className="cf-modal-back" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cf-modal" role="dialog" aria-modal="true" aria-labelledby="gate-title">
        <button type="button" className="cf-modal-x" aria-label="Close" onClick={onClose}>×</button>
        <h2 id="gate-title">Create a free account to continue</h2>
        <p className="cf-muted">{reason || "Your portfolio is ready. Sign up or log in to edit, change templates, download it and get a shareable live link."} Everything is free, and this portfolio will be saved to your account.</p>
        <AuthForm onDone={onDone} />
      </div>
    </div>
  );
}
