import axios from "axios";

export const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
const http = axios.create({ baseURL: API_URL + "/api", timeout: 60000 });

// Browser storage can be blocked (private mode): never let it crash the app.
const ls = {
  get: (k) => { try { return window.localStorage.getItem(k); } catch (_) { return null; } },
  set: (k, v) => { try { window.localStorage.setItem(k, v); } catch (_) { /* ignore */ } },
  del: (k) => { try { window.localStorage.removeItem(k); } catch (_) { /* ignore */ } },
};
const TOKEN = "cf.token";
const claimKey = (id) => `cf.claim.${id}`;

export const getToken = () => ls.get(TOKEN);
export const setToken = (t) => (t ? ls.set(TOKEN, t) : ls.del(TOKEN));
export const getClaim = (id) => ls.get(claimKey(id));
export const setClaim = (id, t) => (t ? ls.set(claimKey(id), t) : ls.del(claimKey(id)));
/** Portfolios made before logging in: [{id, claim}] waiting to be claimed. */
export const pendingClaims = () => {
  const out = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("cf.claim.")) out.push({ id: k.slice(9), claim: window.localStorage.getItem(k) });
    }
  } catch (_) { /* ignore */ }
  return out;
};

http.interceptors.request.use((cfg) => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  const m = /\/portfolios\/([a-f0-9]{10})/.exec(cfg.url || "");
  const claim = m && getClaim(m[1]);
  if (claim) cfg.headers["x-claim-token"] = claim;
  return cfg;
});

/** Turn any axios failure into a readable message. */
export function errorMessage(err) {
  if (err && err.response && err.response.data && err.response.data.error) return err.response.data.error;
  if (err && err.code === "ERR_NETWORK") return `Can't reach the CareerForge API at ${API_URL}. Is the backend running? (If it is hosted on Render's free plan, wait about a minute for it to wake up and retry.)`;
  return (err && err.message) || "Something went wrong.";
}
export const isAuthError = (err) => !!(err && err.response && err.response.status === 401);

const get = (u, params) => http.get(u, { params }).then((r) => r.data);
const post = (u, b) => http.post(u, b).then((r) => r.data);
const put = (u, b) => http.put(u, b).then((r) => r.data);
const patch = (u, b) => http.patch(u, b).then((r) => r.data);
const del = (u, b) => http.delete(u, { data: b }).then((r) => r.data);

export const health = () => get("/health");
export const getSettings = () => get("/settings");
export const sendContact = (b) => post("/contact", b);

// portfolios
export const listPortfolios = () => get("/portfolios");
export const getPortfolio = (id, role) => get(`/portfolios/${id}`, role ? { role } : {});
export const getPublic = (id) => get(`/public/${id}`);
const remember = (r) => { if (r.claimToken) setClaim(r.portfolio.id, r.claimToken); return r; };
export const uploadCv = (file) => {
  const fd = new FormData();
  fd.append("cv", file);
  return http.post("/portfolios", fd).then((r) => remember(r.data));
};
export const pasteCv = (text) => post("/portfolios", { text }).then(remember);
export const createSample = () => post("/sample").then(remember);
export const savePortfolio = (id, p) => put(`/portfolios/${id}`, p);
export const analyze = (id, b) => post(`/portfolios/${id}/analyze`, b);
export const deletePortfolio = (id) => del(`/portfolios/${id}`);
export const claimPortfolio = (id) => post(`/portfolios/${id}/claim`, {}).then((r) => { setClaim(id, null); return r; });
export const setPublicLink = (id, isPublic) => put(`/portfolios/${id}/public`, { isPublic });
export const publishSite = (id, siteName, html) => post(`/portfolios/${id}/publish`, { siteName, html });
export const unpublishSite = (id) => del(`/portfolios/${id}/publish`);

// accounts
export const signup = (b) => post("/auth/signup", b);
export const login = (b) => post("/auth/login", b);
export const me = () => get("/auth/me");
export const verifyEmail = (token) => post("/auth/verify", { token });
export const resendVerification = () => post("/auth/resend-verification", {});
export const forgot = (email) => post("/auth/forgot", { email });
export const resetPassword = (token, password) => post("/auth/reset", { token, password });
export const updateProfile = (name) => put("/auth/profile", { name });
export const changePassword = (current, next) => put("/auth/password", { current, next });
export const deleteAccount = (password) => del("/auth/account", { password });

// admin
export const adminStats = () => get("/admin/stats");
export const adminUsers = (p) => get("/admin/users", p);
export const adminUpdateUser = (id, b) => patch(`/admin/users/${id}`, b);
export const adminDeleteUser = (id) => del(`/admin/users/${id}`);
export const adminPortfolios = (p) => get("/admin/portfolios", p);
export const adminUnpublish = (id) => post(`/admin/portfolios/${id}/unpublish`, {});
export const adminMakePrivate = (id) => post(`/admin/portfolios/${id}/private`, {});
export const adminDeletePortfolio = (id) => del(`/admin/portfolios/${id}`);
export const adminMessages = (p) => get("/admin/messages", p);
export const adminReadMessage = (id, read) => patch(`/admin/messages/${id}`, { read });
export const adminDeleteMessage = (id) => del(`/admin/messages/${id}`);
export const adminSaveSettings = (b) => put("/admin/settings", b);
export const adminAudit = (p) => get("/admin/audit", p);
