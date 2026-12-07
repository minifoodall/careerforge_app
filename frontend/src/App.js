import React, { useEffect, useState } from "react";
import Home from "./components/Home";
import Workspace from "./components/Workspace";
import PublicView from "./components/PublicView";
import { LoginPage, ForgotPage, ResetPage, VerifyPage } from "./components/AuthPages";
import { Dashboard, Account } from "./components/Dashboard";
import { About, Privacy, Terms, FaqPage, Contact } from "./components/Pages";
import Admin from "./components/Admin";
import { AuthProvider } from "./auth";
import { parseRoute } from "./utils";

class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="cf-center">
        <h1>Something broke on this page</h1>
        <p className="cf-muted">{String(this.state.error.message || this.state.error)}</p>
        <a className="cf-btn" href="#/" onClick={() => this.setState({ error: null })}>Back to home</a>
      </div>
    );
  }
}

function Page({ route }) {
  switch (route.name) {
    case "edit": return <Workspace key={route.id} id={route.id} />;
    case "public": return <PublicView key={route.id} id={route.id} />;
    case "login": return <LoginPage mode="login" />;
    case "signup": return <LoginPage mode="signup" />;
    case "forgot": return <ForgotPage />;
    case "reset": return <ResetPage token={route.token} />;
    case "verify": return <VerifyPage token={route.token} />;
    case "dashboard": return <Dashboard />;
    case "account": return <Account />;
    case "admin": return <Admin tab={route.tab} />;
    case "about": return <About />;
    case "privacy": return <Privacy />;
    case "terms": return <Terms />;
    case "faq": return <FaqPage />;
    case "contact": return <Contact />;
    default: return <Home />;
  }
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => { setHash(window.location.hash); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const route = parseRoute(hash);
  return (
    <AuthProvider>
      <ErrorBoundary key={hash}><Page route={route} /></ErrorBoundary>
    </AuthProvider>
  );
}
