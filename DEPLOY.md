# Putting CareerForge online (free)

You will run **three free services**:

| Part | Where | Free-tier limits |
|---|---|---|
| Database | MongoDB Atlas (M0 cluster) | 512 MB storage |
| Backend (API) | Render "Web Service" | Sleeps after 15 min idle; first request after that takes 30-60 s to wake |
| Frontend (the website) | Vercel | Fine for this app |

Portfolios you publish from the app go to **your Vercel account** as separate static sites
(`name.vercel.app`) using a Vercel access token.

> Vercel's free **Hobby** plan is for non-commercial use. A student project is fine; if you ever
> charge money, move to a paid plan.

---

## 1. MongoDB Atlas

1. Create a free account at mongodb.com/atlas, then **Create** a free **M0** cluster.
2. **Database Access** > add a user (username + password). Keep the password simple (letters and numbers), or URL-encode it.
3. **Network Access** > **Add IP address** > **Allow access from anywhere** (`0.0.0.0/0`). Render's free plan has no fixed IP.
4. **Connect** > **Drivers** > copy the connection string, e.g.
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/careerforge?retryWrites=true&w=majority`
   (add `/careerforge` before the `?` so the database has a name).

## 2. Gmail app password (for verification and reset emails)

Optional. Without it, emails are printed in the backend logs and nobody gets them, so real users could not verify or reset.

1. Google Account > Security > turn on **2-Step Verification**.
2. Google Account > Security > **App passwords** > create one named "CareerForge". Copy the 16 letters.
3. Use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=you@gmail.com`, `SMTP_PASS=<16 letters>`.

Gmail allows about 500 emails a day, which is plenty here.

## 3. Vercel token (for the "Publish live website" button)

1. vercel.com > profile menu > **Account Settings** > **Tokens** > **Create** (scope: your account, no expiry or a long one).
2. If your Vercel account is a **team**, also note the Team ID (Team Settings > General) and set `VERCEL_TEAM_ID`.
3. Keep the token secret. Anyone with it can create and delete sites in your account.

The app refuses to overwrite any existing Vercel project it did not create, so your real
portfolio (e.g. `gunj-portfolio`) is safe. It still needs a token with access to your whole account, so use a
separate Vercel account for CareerForge publishing if you want strict separation.

## 4. Backend on Render

1. Push this repository to GitHub.
2. Render > **New** > **Web Service** > pick the repo.
   - **Root directory:** `backend`
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Instance type:** Free
3. **Environment variables:**

| Name | Value |
|---|---|
| `MONGODB_URI` | the Atlas string from step 1 |
| `JWT_SECRET` | a long random string (e.g. run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `APP_URL` | your frontend address, e.g. `https://careerforge.vercel.app` (no trailing slash) |
| `CLIENT_ORIGIN` | the same frontend address |
| `ADMIN_EMAILS` | your email. This account becomes admin when it signs up |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | from step 2 |
| `VERCEL_TOKEN` (and `VERCEL_TEAM_ID` if a team) | from step 3 |
| `NODE_VERSION` | `20` |

4. Deploy. Open `https://<your-service>.onrender.com/api/health`. It should say `"storage":"mongo"`.

## 5. Frontend on Vercel

1. Vercel > **Add New** > **Project** > the same repo.
   - **Root directory:** `frontend`
   - **Framework preset:** Create React App
   - **Environment variable:** `REACT_APP_API_URL` = `https://<your-service>.onrender.com` (no `/api`, no trailing slash)
2. Deploy. Put the resulting address into `APP_URL` and `CLIENT_ORIGIN` on Render (step 4) and redeploy the backend.

## 6. First run checklist

1. Open the site, upload a CV as a guest, see the portfolio.
2. Sign up with the email you put in `ADMIN_EMAILS`. You should see **Admin panel** in the account menu.
3. Check your inbox for the verification email and click the link.
4. Open your portfolio > **Share** > **Publish live website**. After a few seconds you get a `name.vercel.app` link.

## Things that will confuse you

- **Slow first load:** Render's free service sleeps. The first request after a quiet period takes up to a minute; the app shows a "can't reach the API" message that goes away on retry.
- **Login is lost after redeploy?** Only if `JWT_SECRET` changed. Keep it fixed.
- **"Publishing isn't set up":** `VERCEL_TOKEN` is missing on Render.
- **No emails:** check `SMTP_*`. Gmail needs the *app password*, not your normal password.
- **Atlas "connection refused":** Network Access does not include `0.0.0.0/0`, or the password has special characters that must be URL-encoded.
- **Rate limits and admin lists** are held in server memory, which is fine for one instance (free tier). Use a shared store if you scale to several.
- **Published sites are snapshots.** After editing, press *Update live site*.

## Not verified in the sandbox where this was written

The Vercel deployment calls (`api.vercel.com`), real SMTP delivery and a real MongoDB/Atlas connection could not be run
there (no network), so test steps 3-4 of the checklist yourself on first deploy. The Vercel calls follow the documented
`POST /v13/deployments` API; if Vercel rejects a field, the error message from Vercel is shown in the app.
