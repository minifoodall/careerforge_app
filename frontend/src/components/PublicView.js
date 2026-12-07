import React, { useEffect, useState } from "react";
import Portfolio from "../templates/Portfolio";
import { getPublic, errorMessage } from "../api";
import { prune } from "../utils";

/** Full-page, chrome-free view of one portfolio (what you'd share). */
export default function PublicView({ id }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let live = true;
    getPublic(id)
      .then((r) => live && setState({ doc: r }))
      .catch((e) => live && setState({ error: errorMessage(e) }));
    return () => { live = false; };
  }, [id]);

  if (state.loading) return <div className="cf-center"><p className="cf-muted">Loading portfolio…</p></div>;
  if (state.error) return <div className="cf-center"><h1>Portfolio unavailable</h1><p className="cf-muted">{state.error}</p><a className="cf-btn" href="#/">Home</a></div>;
  const { doc } = state;
  return (
    <div className="cf-public">
      <div className="cf-public-bar cf-hide-print">
        <a href="#/">Made with CareerForge</a>
        <button type="button" onClick={() => window.print()}>Print / Save PDF</button>
      </div>
      <Portfolio data={prune(doc.data)} templateId={doc.template} accent={doc.accent} />
    </div>
  );
}
