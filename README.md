# Learning Hub

مساحة تعلّم تفاعلية لمسار **Solution Engineer onboarding**: ملخصات عربي/إنجليزي لكل درس، رسومات تفاعلية، أسئلة، متابعة تقدّم، وتقرير جاهز للمشاركة.

An interactive, bilingual (AR/EN), dark/light learning hub. Built with **React + Vite + GSAP + Apache ECharts**. All content lives in JSON, so the hub is reusable by any team.

## Run
```bash
npm install
npm run dev      # local
npm run build    # -> dist/ (static, relative paths, works on GitHub Pages)
```

## Structure
```
public/data/            <- ALL editable content (fetched at runtime)
  hub.json              path, steps, dates, list of courses
  ui.json               every UI string in ar/en
  tasks.json            hand-in tasks + environment-card fields
  glossary.json         terms + commands
  courses/<id>.json     one file per course
src/
  lib/       data loader, i18n, router (hash), store (localStorage), progress, secrets check
  components ui primitives (Reveal, Ring, Term, Callout, CopyBtn...), Layout, HeroNetwork (ECharts)
  widgets/   interactive diagrams; registry in widgets/index.js
  views/     Home, Path, Courses, Course, Lesson, Quiz, Task, Glossary, Report, Settings
```

## Add a course
1. Create `public/data/courses/<id>.json`:
```json
{
  "id": "networks", "title": {"ar": "...", "en": "..."}, "lectureUrl": "https://.../lecture/",
  "sections": [{ "id": "s1", "title": {"ar":"","en":""}, "lessons": [{
    "id": "l-1-1", "lec": 123, "min": 8, "title": "English title", "ar": "عنوان عربي",
    "summary": {"ar": ["..."], "en": ["..."]}, "points": {"ar": [], "en": []},
    "cmds": [{"c": "ip a", "ar": "...", "en": "..."}],
    "story": {"ar":"","en":""}, "work": {"ar":"","en":""}, "tryIt": {"ar":"","en":""},
    "widgets": ["ClientServer"]
  }]}],
  "quiz": { "s1": [{ "q": {"ar":"","en":""}, "o": ["A","B"], "a": 0, "why": {"ar":"","en":""} }] }
}
```
2. Add it to `courses` in `hub.json` with `"file": "courses/<id>.json", "status": "ready"`, and list its id in the right step.
3. New visual? Add a component in `src/widgets/` and register its key in `widgets/index.js`.

## Progress & privacy
Progress, notes and quiz scores stay in the browser (`localStorage` key `learningHub.v1`). Export/import from Settings. The task page warns if a password, token or key is typed.

## Deploy to GitHub Pages
`npm run build`, then publish `dist/` (e.g. with the `actions/deploy-pages` workflow). `.nojekyll` is included.

Content note: lesson texts are original summaries written from the course, not transcripts.

## Accounts, team, labs and AI (v3)

Everything works out of the box in **demo mode** (local accounts + seeded colleagues, offline AI answers from the course summaries). To switch on the real backend:

### 1. Supabase (accounts, sync, team dashboard, submissions)
1. Create a free project at supabase.com.
2. SQL Editor → paste and run `supabase/schema.sql`.
3. Project Settings → API → copy **Project URL** and **anon public key**.
4. In Vercel → Project → Settings → Environment Variables add:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon key
5. Redeploy. Sign up in the hub, then make yourself manager:
   `update public.profiles set role = 'manager' where email = 'you@company.com';`

### 2. Claude (study buddy + course generator)
Add in Vercel → Environment Variables:
- `ANTHROPIC_API_KEY` (from console.anthropic.com)
- optional `AI_MODEL` (default `claude-opus-5-5`)
- optional `ALLOWED_ORIGINS` (comma-separated site URLs allowed to call `/api`)

The serverless functions live in `/api` (`health`, `chat`, `generate`). Without a key the buddy falls back to answers built from the summaries.

### Notes
- The Linux lab (`#lab`, tasks in `public/data/labs.json`) is a simulated shell in the browser, not a real VM.
- **Automatic Udemy import** (`#studio`): install the Chrome extension in `extension/` (zip in `public/learning-hub-importer.zip`, rebuild with `npm run ext`). It lists your Udemy courses in the Studio; one click reads every lecture's captions in your own session and the hub writes a lesson with stops and checks per lecture (`/api/lesson`, needs `ANTHROPIC_API_KEY`; without it you get an offline draft). See `extension/README.md`.
- Course Studio's Udemy bookmarklet (manual fallback) reads the course curriculum and captions from your own logged-in Udemy tab; you can always paste a transcript or drop a `.vtt/.srt/.txt` file instead.

### Round 2 features
- **GIS Lab** (`#gis`): a small in-browser spatial SQL engine (`src/lib/gis.js`) over a fictional town, tasks in `public/data/gislabs.json`. Each task has a reference `answer` query; a task passes when the learner's result contains the same rows. It is a teaching subset of PostGIS, not a real database.
- **Skills map** (`#skills`, `src/lib/skills.js`): one skill per course section (lessons 35%, quiz 40%, lab 25%) plus PostGIS from the GIS labs. Also shown per member in the manager dashboard.
- **Ask the screen**: attach or paste a screenshot in the buddy. Needs `ANTHROPIC_API_KEY`; the image is shrunk in the browser and sent to `/api/chat`.
- **Gemini instead of Claude**: set `GEMINI_API_KEY` in Vercel when there is no `ANTHROPIC_API_KEY`. With billing on that key (Google AI Pro/Ultra monthly API credits), Gemini Pro answers and Darwish AI uses real Google Search grounding; on a free key Pro is refused once and the Flash models answer. Backup chain when Gemini is out of quota: `GEMINI_FREE_API_KEY` (a second key from a project without billing) → `GROQ_API_KEY` (gpt-oss-120b) → `OPENROUTER_API_KEY` (`openrouter/free`). Refused models rest for a while instead of being retried on every question. `GEMINI_MODELS`, `GROQ_MODEL`, `OPENROUTER_MODEL` override the models. Claude wins when its key is set.
- **Darwish AI (web answers)**: in "Explain" mode the assistant searches the web. With `ANTHROPIC_API_KEY`, `/api/search` runs Claude with the web search tool and streams searches, sources and the answer (NDJSON). Without it, the browser searches Wikipedia + StackExchange (free) and types out a short answer with sources; if that fails it falls back to your summaries. Quiz mode and screenshots still use `/api/chat`.
- **Voice**: dictation and read-aloud use the browser's Web Speech APIs (best in Chrome); nothing is sent to a server for it.
- **Weekly manager report**: preview, copy, mail or download it from the dashboard. Automatic email every Sunday 06:00 UTC via `vercel.json` cron → `/api/weekly-report`. Set in Vercel: `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` (resend.com), `REPORT_FROM` (a verified sender, e.g. `Hub <hub@yourdomain.com>`), `CRON_SECRET` (any long random string). Without them the function sends nothing.

## Motivation and group study (Dec 2026)
- Points, daily goal, ranks, streak shields, daily quests and badges are computed from saved progress (`src/lib/xp.js`); extra bits live in `state.mo`.
- Live presence, study rooms and duels use Supabase Realtime channels (`src/lib/live.js`); no table needed.
- Mentor messages need the `messages` table: run `supabase/messages.sql` once in the Supabase SQL editor.
