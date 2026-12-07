
# CareerForge

Upload a CV (PDF) and get a portfolio website in one of 19 designs, an ATS readiness score,
and job-role recommendations. Everything runs locally and free: no paid APIs.

```
careerforge_app/
├── backend/     Express API: PDF parsing, ATS, recommendations, accounts, admin, publishing, MongoDB
├── frontend/    React app: landing, login, dashboard, editor, share/publish, admin panel
└── samples/     Two real PDFs to test with
```

## Run it (Windows PowerShell)

**1. Check MongoDB is running**

```powershell
Get-Service -Name MongoDB          # Status should be "Running"
mongod --version
```

If it is stopped: `Start-Service MongoDB` (run PowerShell as Administrator).
If MongoDB is unavailable the API still starts and stores portfolios in memory
(you will see a "Memory only" badge in the app; data is lost on restart).

**2. Start the backend**

```powershell
cd backend
copy .env.example .env             # edit MONGODB_URI if yours is not the default
npm install
npm start                          # → CareerForge API on http://localhost:5000 (storage: mongo)
```

Optional settings live in `backend/.env` (see `.env.example`): `JWT_SECRET`, `ADMIN_EMAILS` (those emails become admins when they
sign up), SMTP for real emails (without it, verification and reset links are **printed in the backend terminal**), and
`VERCEL_TOKEN` for live links. To put everything online see **DEPLOY.md**.

**3. Start the frontend** (new terminal)

```powershell
cd frontend
npm install
npm start                          # → http://localhost:3000
```

Open http://localhost:3000, click **Try a sample CV**, or upload `samples/sample-developer.pdf`.

**Tests** (backend, no database needed): `cd backend; npm test`

## Accounts, sharing and admin

| Area | What it does |
|---|---|
| **Guest flow** | Anyone can upload a CV and see the portfolio. Editing, other templates, downloading, printing, ATS-vs-job-description and publishing ask for a free account. The guest portfolio is attached to the account right after login or sign-up (a one-time claim token kept in the browser; only its hash is stored). |
| **Login** | Email + password (scrypt hashes, signed 7-day tokens), email verification, forgot/reset password, change password, delete account. |
| **Dashboard** | Your portfolios with live-link status, new-from-CV, delete. |
| **Live link** | *Share* tab. **Publish live website** deploys a static copy to Vercel as `name.vercel.app` (needs `VERCEL_TOKEN`, verified email). **Public link** is a simple in-app link `#/p/<id>`. Published pages cannot contain scripts or forms. |
| **Admin panel** (`#/admin`) | Overview charts (30-day sign-ups/portfolios/publishes, template usage, ATS spread), users (search, block, make admin, verify, delete), portfolios (take down live sites, make private, delete), contact-form inbox, site settings (announcement banner, switch templates off, pause sign-ups), audit log. |
| **Pages** | Landing, About, FAQ, Contact, Privacy, Terms, with site header and footer. |

## What it does

| Feature | How it works |
|---|---|
| **CV parsing** | `pdf-parse` extracts text → normalisation (bullets, ligatures, page markers) → section detection by *whole-line* headers → per-section extractors for contact, skills, experience, education, projects, certifications, languages. Skills come from a ~250-entry taxonomy with aliases, and skills used in projects but not listed are added (and flagged). |
| **Templates** | 19 designs on 8 layouts. **Neon Dev** (default) recreates the owner's own portfolio: dark grid background, cyan-to-green gradients, glowing circular photo, typing role line, pill labels over centred headings, icon tiles, numbered project cards, certificate cards (newest first, with a download button for Google Drive links) and contact cards (no form). Its colours were sampled from screenshots of the reference site. The six **Folio** templates (Arsenal, Daylight, Ember, Mint, Mono, Violet) follow a single-page developer-portfolio structure: nav, hero with photo, About, Skills cards, numbered Projects with GitHub / Live demo buttons, Education, Training, Certificates with View buttons, Currently learning, Contact (no form). The 12 earlier templates (Harbor, Quiet, Nocturne, Slab, Studio, Bento, Bento Night, Timeline, Terminal, Corporate, Meridian, Campus) are kept. Responsive via container queries. Accent colour override. |
| **Developer mode** | Toggle above the preview. Empty sections and missing links (project GitHub / live demo, certificate link, photo, resume link) show an "Add…" prompt. Every section gets **+ Add** and **Hide section**; every item gets **Edit** and **Remove**; **+ Add section** creates your own sections or restores hidden ones. Switch it off to see the clean page. Download HTML and Print always output the clean page. |
| **Section text** | Section labels and headings use plain defaults ("Skills & expertise", "Academic background"...). Subtitles are empty by default and editable per section (Content → Section headings and subtitles), as are the logo text, the long About text (`**word**` = green highlight) and the availability badge. |
| **Nothing is invented** | Fields the CV doesn't contain (photo, links, availability badge, resume link, certificate links) stay empty. Skills mentioned elsewhere in the CV but not in the skills list are only *suggested* in the editor; they are never added automatically. |
| **Editor** | Every parsed field is editable (parsing is never perfect). Edits autosave and re-score live. |
| **ATS score** | Five layers: Parsing & contact (20), Keyword & skill match (25), Experience & impact (25), Structure & readability (15), Credibility & consistency (15). Paste a job description to score against it and see missing keywords. |
| **Job recommendations** | 20 role profiles. Roles are ranked by fusing two rankings with Reciprocal Rank Fusion (k=60): weighted skill coverage and TF-IDF cosine similarity. Shows skill gaps, project ideas and search links (LinkedIn, Google Jobs, Indeed). |
| **Storage** | MongoDB through Mongoose, with automatic in-memory fallback. All services use one small store (`backend/src/store`) with the same API for both backends. |

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | `{ ok, storage: "mongo" \| "memory" }` |
| POST | `/api/portfolios` | multipart field `cv` (PDF) **or** JSON `{ text }` → parse + create |
| POST | `/api/sample` | create from the built-in sample CV |
| GET | `/api/portfolios` | list |
| GET | `/api/portfolios/:id` | portfolio + ATS + recommendations |
| PUT | `/api/portfolios/:id` | update `data`, `template`, `accent`, `jd` |
| POST | `/api/portfolios/:id/analyze` | re-score with `{ jd, roleId }` |
| DELETE | `/api/portfolios/:id` | delete |

## Known limits

- **Scanned / image PDFs** have no text to read (no OCR). The app tells you so.
- **Multi-column CV layouts** can interleave text; single-column CVs parse best. Use the Content tab to fix anything.
- **ATS score is an estimate** from transparent rules. Real ATS products are proprietary and differ.
- **Roles** are tech-leaning (engineering, data, design, security, business, marketing). Add more in `backend/src/data/roles.js` and `skills.js`.
- **Job listings** are search links, not a live feed. A live job API would need a key and, usually, a fee.
- Public pages (`#/p/<id>`) only work while your backend is running; for a real public site, use **Download HTML** and host the file (GitHub Pages, Netlify, ...).

## Changes from the original MVP

- Parser rewritten (the old one switched sections on any line containing "tools"/"experience", always used line 1 as the name, and captured no education/projects/links).
- `mongoose` and persistence added (the MVP had none).
- Removed `"type": "module"` from the CRA `package.json` and fixed `charset="utf-utf-8"` in `index.html`.
- Single inline-styled layout replaced by the template system, then extended with the Folio family and developer mode.
- `test_resume.pdf` was not a valid PDF; replaced by two real ones in `samples/`.
