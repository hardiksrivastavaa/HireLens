# HireLens: JD vs Resume AI Matcher

Upload a Job Description and a Resume; AI checks every JD skill against the resume (with evidence) and the backend computes an explainable **Match Score (0–100)** and **Verdict**. Every comparison is saved to your account.

**Live demo:** <https://hirelens-cjp.vercel.app> · API: <https://hirelens-api-s6bk.onrender.com/api/health>

**Project report:** [Project Report - HireLens.pdf](Documentation/Project%20Report/Project%20Report%20-%20HireLens.pdf) (editable Word files in [Documentation/Project Report](Documentation/Project%20Report)) · Presentation: [PDF](Documentation/Project%20Report/PPT%20-%20HireLens.pdf), [PowerPoint](Documentation/Project%20Report/PPT%20-%20HireLens.pptx) · [Project code](Documentation/Project%20Report/Project%20Code%20-%20HireLens.pdf) · [Viva Q&A](Documentation/Project%20Report/Viva%20Q%26A%20-%20HireLens.pdf) · Team Coders Janta Party (CJP): Ayush Srivastava, Siddhi Singh, Hardik Srivastava

> The API runs on Render's free plan and sleeps after 15 minutes idle, so the first request can take up to ~50 seconds. Open the API link above first to wake it up.

- **Backend:** Node.js 20+, Express 4, MongoDB (Mongoose), Gemini (`gemini-3.5-flash`), Cloudinary, [Clerk](https://clerk.com) for sign-up and sign-in
- **Frontend:** React 19, Vite 7, Tailwind CSS 4, React Router 7

> The AI never sets the score. Gemini returns a status per skill (matched / similar / partial / missing) plus experience and qualification facts; `Backend/src/utils/scoreCalculator.js` turns those into the score with fixed weights.

---

## 1. Prerequisites

- Node.js **20.19 or newer** (`node -v`)
- A free **MongoDB Atlas** cluster
- A **Gemini API key** (Google AI Studio)
- A free **Cloudinary** account
- A free **Clerk** account (handles sign-up, sign-in and sessions)

## 2. Get the keys

### MongoDB Atlas
1. Sign in at <https://cloud.mongodb.com> and create a free **M0** cluster.
2. **Database Access** → add a database user with a password.
3. **Network Access** → add your IP (or `0.0.0.0/0` for a demo).
4. **Connect → Drivers** → copy the connection string, put in your password and add a database name, e.g.
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/hirelens?retryWrites=true&w=majority`

### Gemini API key
1. Go to <https://aistudio.google.com/apikey> and click **Create API key**.
2. Copy the key into `GEMINI_API_KEY`.

### Cloudinary
1. Sign in at <https://cloudinary.com> → **Dashboard** (or **Settings → API Keys**).
2. Copy **Cloud name**, **API Key** and **API Secret**.
3. Raw (PDF/DOCX) delivery must be allowed for the **View resume / View JD** links: in **Settings → Security**, make sure *"Allow delivery of PDF and ZIP files"* is enabled.

### Clerk
1. Sign in at <https://dashboard.clerk.com> and open (or create) your application.
2. **Configure → API keys** → copy the **Publishable key** and the **Secret key**.
   Or, from each of `Backend` and `Frontend`: `npx -y clerk@latest auth login`, `npx -y clerk@latest link`, then `npx -y clerk@latest env pull`.
3. The Secret key goes only in `Backend/.env`. Never put it in the frontend.

## 3. Run the backend

```bash
cd Backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

Fill in `Backend/.env`:

| Variable | Example |
|---|---|
| `PORT` | `5000` |
| `NODE_ENV` | `development` |
| `MONGO_URI` | your Atlas connection string |
| `CLERK_PUBLISHABLE_KEY` | from Clerk (`pk_test_...`) |
| `CLERK_SECRET_KEY` | from Clerk (`sk_test_...`), backend only |
| `CLERK_WEBHOOK_SIGNING_SECRET` | from the Clerk webhook (`whsec_...`), optional locally; see "Account deletion" below |
| `CLIENT_URL` | `http://localhost:5173` |
| `GEMINI_API_KEY` | from Google AI Studio |
| `GEMINI_MODEL` | `gemini-3.5-flash` (optional; the PRD's `gemini-2.5-flash` is closed to new API keys) |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.5-flash-lite` (optional; used for retries when the main model is busy or slow) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from Cloudinary |

```bash
npm run dev      # http://localhost:5000  (health check: /api/health)
npm test         # unit tests (score calculator + input validation)
npm run lint     # ESLint 9
```

## 4. Run the frontend

```bash
cd Frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api, VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
npm run dev               # http://localhost:5173
npm run build             # production build in dist/
```

## 5. Score calculation

| Part | Weight | Rule |
|---|---|---|
| Skills | 60% | matched = 1, similar = 0.75, partial = 0.5, missing = 0. Required ×2, preferred ×1. earned ÷ maximum × 100 |
| Experience | 25% | no requirement 100 · inside range 100 · ≤1 yr short 70 · >1 yr short 30 · >2 yrs over max 85 |
| Qualification | 15% | meets / not required 100 · related 60 · does not meet 20 |

`Score = round(0.60 × Skills + 0.25 × Experience + 0.15 × Qualification)`, then capped at **65** if 1 required skill is missing, **45** if 2 or more are missing.
Verdict: **75–100 Strong** (green) · **50–74 Average** (amber) · **0–49 Weak** (red).

## 6. API

All responses are `{ success: true, ...data }` or `{ success: false, message }`.

Sign-up, sign-in and sign-out happen in Clerk on the frontend. Every API call sends the Clerk session token as `Authorization: Bearer <token>`; `clerkMiddleware()` verifies it and `protect` loads the matching HireLens user (created on first sign-in, or linked by verified email to an account from before Clerk).

| Method | Route | Login | Purpose |
|---|---|---|---|
| GET | `/api/auth/me` | Yes | Current user (creates the user record on first call) |
| POST | `/api/webhooks/clerk` | Clerk signature | Clerk webhooks (`user.deleted`) |
| POST | `/api/comparisons` | Yes | Multipart: `jdFile`, `jdText` or `jdFromId` (a saved JD), plus `resumeFile` or `resumeFromId` (a saved resume). Either side, or both, can be a saved one. |
| GET | `/api/comparisons` | Yes | `search`, `verdict` (all/strong/average/weak), `minScore`, `maxScore`, `sort` (newest/score_desc/score_asc), `page`, `limit` |
| GET | `/api/comparisons/stats` | Yes | Totals, average, verdict counts, saved resume and JD counts, 5 most recent |
| GET | `/api/comparisons/saved?kind=jd\|resume` | Yes | JDs or resumes from earlier comparisons, each listed once, with use count, best score and file link (used by the Resumes and Job descriptions pages) |
| GET | `/api/comparisons/:id` | Yes | One comparison (another user's → 404) |
| DELETE | `/api/comparisons/:id` | Yes | Delete record + Cloudinary files |

Rate limit: 10 comparisons per user per 15 min. Clerk protects sign-in and sign-up itself.

## 7. Project structure

```
Backend/
  server.js, app.js, eslint.config.js, .env.example
  src/config/        db.js, cloudinary.js
  src/models/        User.js, Comparison.js
  src/controllers/   authController.js, comparisonController.js
  src/routes/        authRoutes.js, comparisonRoutes.js
  src/middleware/    authMiddleware.js, uploadMiddleware.js, errorMiddleware.js, rateLimiter.js
  src/services/ai/   matchService.js, matchPrompt.js, responseSchema.js
  src/utils/         scoreCalculator.js, errorHandler.js, fileText.js, validators.js
  test/              scoreCalculator.test.js, validation.test.js
Frontend/
  index.html, vite.config.js, vercel.json, .env.example
  src/main.jsx, App.jsx, routes/Routes.jsx
  src/api/           axios.js, authApi.js, comparisonApi.js
  src/context/       AuthContext.jsx (wraps Clerk), ClerkWithRouter.jsx
  src/pages/         Home, Login, Register (Clerk forms), Dashboard, NewComparison, ComparisonResult, History, HowScoresWork, NotFound
  src/components/    Sidebar, Topbar, AppLayout, AuthLayout, FileDropzone, ScoreRing, SkillChip,
                     VerdictBadge, StatCard, ConfirmDialog, EmptyState, ComparisonList
  src/hooks/         useDebounce.js, useDocumentTitle.js
  src/utils/         format.js, pdfReport.js
  src/styles/        index.css (Tailwind import + theme)
```

## 8. Manual demo checklist

1. Sign up (Clerk sends an email code) → lands on the Dashboard (empty state).
2. New Comparison → upload a JD (or paste ≥ 200 chars) and a resume → **Compare**.
3. Result page: score ring, verdict, sub-score bars, skill chips (hover for evidence), cards, summary, suggestions.
4. View resume / View JD open the Cloudinary file; Download report saves a PDF.
5. History: search by name or job title, filter by verdict and score range, sort, paginate.
6. Delete a comparison → confirm → it disappears from History.
7. Try a non-resume file (e.g. a recipe PDF) → "This doesn't look like a resume".
8. Run the same JD + resume 3 times → scores should be within ±5 points.

### Account deletion

Deleting an account in Clerk (profile menu → **Manage account → Security → Delete account**) also deletes the HireLens user, all their comparisons and the uploaded files in Cloudinary:

- **Deployed:** in the Clerk Dashboard → **Webhooks → Add endpoint**, use `https://<your-backend>/api/webhooks/clerk`, subscribe to `user.deleted`, and copy the **Signing secret** into `CLERK_WEBHOOK_SIGNING_SECRET`. Requests without a valid Clerk signature are rejected.
- **Locally:** Clerk cannot reach `localhost`, so as a fallback the backend finishes the deletion the next time someone signs up with that email.

## 9. Deploy

The live demo runs on:

| Part | Host | URL |
|---|---|---|
| Frontend | Vercel | <https://hirelens-cjp.vercel.app> |
| Backend | Render (free) | <https://hirelens-api-s6bk.onrender.com> |
| Auth | Clerk (development instance) | Webhook `user.deleted` → `https://hirelens-api-s6bk.onrender.com/api/webhooks/clerk` |

Every push to `main` redeploys both.

**SEO and link previews:** `Frontend/index.html` holds the meta, Open Graph and Twitter tags (link previews do not run JavaScript, so they must be in plain HTML). The share image is `Frontend/public/og-image.png` (1200×630); `robots.txt`, `sitemap.xml` and `site.webmanifest` are in `Frontend/public`. They use the live address `https://hirelens-cjp.vercel.app`; change it there if you deploy elsewhere. To deploy your own copy:

- **MongoDB Atlas:** Network Access → allow `0.0.0.0/0` (Render's free plan has no fixed IP).
- **Backend on Render:** Web Service, root `Backend`, build `npm install`, start `npm start`. Set all `.env` variables, with `NODE_ENV=production` and `CLIENT_URL` = your Vercel URL (Clerk only accepts tokens issued for that origin).
- **Frontend on Vercel:** root `Frontend`, framework Vite, env `VITE_API_URL=https://<your-render-app>.onrender.com/api` and `VITE_CLERK_PUBLISHABLE_KEY`. `vercel.json` already rewrites all routes to `index.html`. `VITE_` values are public and built into the site (set them as *Config*, not *Secret*); redeploy after changing them.
- **Clerk webhook:** Webhooks → Add Endpoint → `https://<your-render-app>.onrender.com/api/webhooks/clerk`, event `user.deleted`; put its signing secret in `CLERK_WEBHOOK_SIGNING_SECRET` on Render.
- For production, create Clerk production keys (`npx -y clerk@latest deploy`) for a domain you own and use those instead of the `_test_` keys.
