import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as api from "./api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const DEFAULT_SETTINGS = { announcement: { text: "", active: false }, disabledTemplates: [], allowSignups: true };

/** Holds the logged-in user and the site settings (banner, disabled templates) for the whole app. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
    if (!api.getToken()) return setUser(null);
    api.me().then((r) => setUser(r.user)).catch((e) => {
      if (api.isAuthError(e) || (e.response && e.response.status === 403)) api.setToken(null);
      setUser(null);
    });
  }, []);

  /** After logging in, portfolios made as a guest on this browser become the user's. Returns the ids moved. */
  const claimGuestWork = useCallback(async () => {
    const claimed = [];
    for (const { id } of api.pendingClaims()) {
      try { await api.claimPortfolio(id); claimed.push(id); } catch (_) { api.setClaim(id, null); }
    }
    return claimed;
  }, []);

  const finish = useCallback(async (r) => {
    api.setToken(r.token);
    setUser(r.user);
    return claimGuestWork();
  }, [claimGuestWork]);

  const value = useMemo(() => ({
    user, settings, loading: user === undefined,
    login: async (b) => finish(await api.login(b)),
    signup: async (b) => finish(await api.signup(b)),
    logout: () => { api.setToken(null); setUser(null); window.location.hash = "#/"; },
    setUser,
    refreshSettings: () => api.getSettings().then(setSettings),
  }), [user, settings, finish]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
