# CvSU Entrance Exam Companion

A private, full-stack, AI-powered entrance-examination preparation platform built for **Chen** and **Yoni** targeting the Cavite State University (CvSU) — Don Severino de las Alas Main Campus (Indang, Cavite).

> Planned by Henrich G. Angeles

---

## Implemented Features

- **Private Two-User Authentication & RLS (`Chen` & `Yoni`)**: Supabase Auth with username/email sign-in, forced first-login password change, private PostgreSQL tables enforced by Row Level Security, and private `study-uploads` Storage bucket.
- **Personalized Dashboard & Performance Reports**: Real-time metrics computed strictly from persisted database records (study hours, accuracy, streak in `Asia/Manila`, readiness breakdown, 7-day duration chart, category accuracy bars, print/PDF & CSV export).
- **Automated 31-Day Study Calendar (`Dec 5, 2026 – Jan 4, 2027`, `Asia/Manila`)**: All 5 phases and 31 days from the Master Intelligence Guide, weekly & 31-day views, missed-day detection, recovery tasks that preserve the original schedule, configurable cycle dates, and browser notification reminders.
- **7 Learning Modules & Exam-Day Checklist**: Numerical, Verbal, Abstract, Spatial, Mechanical, Perceptual Speed/Clerical, and General Science/Info safety net with worked examples, embedded study strategies, and persistent readiness checklist.
- **Quizzes, Mistake Notebook & CvSU 5-Minute Mock Simulator**: Parametric + curated question generators across all 7 domains (including SVG figure series, cube nets, gear trains, and 80–100 item Clerical `S/D` drills), strict 5-minute per-section timers with 4-minute + 1-minute sweep warning, zero backtracking, and answer-sheet preview.
- **FSRS Spaced Repetition Flashcards**: Manual & AI-generated cards with `Again` / `Hard` / `Good` / `Easy` scheduling, shuffle, due-only vs. full-deck mode, and bookmarks.
- **AI Study Coach, Presentation Generator, AI Notebook & Note Scanner**: Server-side Groq + Gemini failover layer (circuit breaker, 429 `Retry-After`, exponential backoff with jitter), source-grounded Q&A, multimodal Gemini OCR for handwritten/printed notes (retaining original images privately), and slide export.
- **Save What You Learn, Reflections, Study Timer & Shared Study Space**: Personal learning archive, 6-prompt reflection log, visibility-aware active study timer, and explicit opt-in partner sharing.
- **PWA Support**: Web app manifest, SVG icons, service worker caching static shell assets cleanly without caching private API responses or secrets.

---

## Local Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```

3. **Apply Supabase database schema & curriculum seed**:
   Run both SQL files in order via the Supabase SQL Editor or the automated script:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_seed_curriculum.sql`
   Or via CLI/script:
   ```bash
   SUPABASE_ACCESS_TOKEN=... SUPABASE_PROJECT_REF=... node scripts/setup-supabase.mjs
   ```

4. **Provision Chen & Yoni accounts securely (server-side)**:
   Set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (plus optional `CHEN_EMAIL`, `CHEN_INITIAL_PASSWORD`, `YONI_EMAIL`, `YONI_INITIAL_PASSWORD`), then run:
   ```bash
   node scripts/provision-users.mjs
   ```
   Both accounts default to `must_change_password = true` so each user sets their private password on first login.

5. **Run development server**:
   ```bash
   npm run dev
   ```

---

## Testing & Verification

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

---

## Vercel Deployment Instructions

1. Connect this GitHub repository to Vercel (or deploy via Vercel CLI).
2. Add all server-side and public environment variables from `.env.example` in **Vercel Project Settings → Environment Variables** (`GEMINI_API_KEY`, `GROQ_API_KEY_1..4`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_PRIMARY_PROVIDER`, `AI_FALLBACK_PROVIDER`, `APP_TIMEZONE`).
3. Do **not** add `SUPABASE_ACCESS_TOKEN` or `VERCEL_TOKEN` to application runtime variables.
4. Deploy with `next build`.

---

## Troubleshooting & Current Limitations

- **Supabase Free-Tier 2-Project Limit**: If your Supabase organization/account already has 2 active free projects, pause or delete an unused project before provisioning a new project via the Supabase Management API.
- **Offline PWA Scope**: Static app shell assets work offline; database persistence, Supabase Auth, and Groq/Gemini AI calls require network connectivity.
- **Mock Exam Timer**: Section timers sync via `sectionStartedAt` timestamps stored in browser state and persisted to `exam_sections`; server-authoritative clock enforcement can be strengthened further if strict proctor-grade anti-tampering is desired.
