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
