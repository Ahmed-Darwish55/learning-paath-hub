# Learning Hub — Design Spec v2 ("Liquid Glass" redesign)

Target: React 19 + Vite, plain CSS, GSAP, hash routing, RTL-first (Arabic) with EN toggle.
Companion file: `src/styles/tokens.css` (all custom properties, glass recipes, stage, focus ring, view-transition CSS). Import it before `app.css`.

Owner's verdict, translated into requirements:

| Verdict | Requirement in this spec |
|---|---|
| "design is bad / not premium" | Glass surface system on the house palette (§1), Cairo display type (§7), premium duotone icons (§3) |
| "drawings are not premium / don't express the explanation" | Illustration kit of real objects — server, rack, disk, cable, cloud, terminal — and a scene brief for every one of the 32 lessons (§4) |
| "no sidebar watching the whole process; header won't scale" | Persistent journey sidebar (§2): ring + 7 steps + courses + lesson tree |
| "dark/light should open like our presentation" | View-transition circle wipe from the toggle button (§1.6) |
| "professional presentation, high visualization, interactive data show" | Lesson page = scene → one-picture → explorer → terminal → quiz (§5.1); Home dashboard (§5.2); Report one-pager with charts (§5.3) |

---

## 1. Design language — Liquid Glass on the house palette

### 1.1 Palette → roles
Raw brand colors are defined once in `tokens.css` (`--green #4D7F71`, `--green-deep #35594f`, `--night #14231f`, `--asphalt #1b2522`, `--gold #B99C16`, `--gold-hi #e3c64a`, `--gray`, `--blue #4E738A`, `--red #A8483D`, `--sand #A39383`). Components only use semantic tokens:

| Role | Light | Dark | Notes |
|---|---|---|---|
| Page bg | `#f6f8f6 → #e9efec` gradient + glows | `#14231f` + glows | the "stage" |
| Text | `#1c2a26` | `#f3f1e8` | |
| Accent text/icon `--accent` | `#35594f` (green-deep, 7.1:1 on white) | `#8fbcae` (7.8:1 on night) | **never** raw `#4D7F71` for text on light (4.0:1 fails at 14px) |
| Accent fill `--accent-fill` | `#4D7F71` | `#4D7F71` | buttons, bars, LEDs "healthy" |
| Gold text `--gold-ink` | `#7a6508` | `#e3c64a` | raw gold `#B99C16` on light is 2.6:1 — fill/stroke only |
| Gold fill | `#B99C16` | `#B99C16`/`#e3c64a` | current step, active element, focus ring |
| Info / Warn / Bad | blue / gold-dark / red derivatives | lighter derivatives | callouts, LEDs |

### 1.2 Glass surfaces — exact CSS (see `tokens.css`, classes `.glass .glass-2 .glass-3 .glass-strong`)
Core recipe (level 1):
```css
.glass{
  position:relative; isolation:isolate;
  background: linear-gradient(var(--glass-tint), transparent 40%), var(--glass-bg); /* light: rgba(255,255,255,.55)  dark: rgba(27,37,34,.46) */
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-sat));             /* 18px/160% light · 22px/140% dark */
  border:1px solid var(--glass-border-out);
  border-radius: var(--r-lg);                                                       /* 20px */
  box-shadow: inset 0 1px 0 var(--glass-hi),   /* 1px inner top highlight = the liquid rim */
              inset 0 -1px 0 var(--glass-lo),
              inset 1px 0 0 rgba(255,255,255,.08),
              var(--shadow-1);
}
.glass::before{ /* specular sheen, top-start corner (mirrors in RTL) */
  content:"";position:absolute;inset:0;border-radius:inherit;z-index:-1;pointer-events:none;
  background: radial-gradient(120% 60% at 0% 0%, rgba(255,255,255,.22), transparent 55%);
}
.glass::after{ /* grain: SVG feTurbulence data-URI, opacity .035 light / .06 dark, mix-blend overlay */ }
```
Elevation levels:

| Level | Class | bg alpha (L/D) | shadow | radius | Use |
|---|---|---|---|---|---|
| 1 | `.glass` | .55 / .46 | `--shadow-1` | 20 | cards, lesson sections, step cards |
| 2 | `.glass-2` | .68 / .62 | `--shadow-2` | 20 | sidebar, topbar, mobile tab bar, sticky rail |
| 3 | `.glass-3` | .80 / .78 | `--shadow-3` | 28 | drawer, popovers, command palette, dialogs |
| strong | `.glass-strong` | .90 / .92, blur 28 | — | 20 | any surface holding paragraphs over a busy scene |

States: `.glass-hover` (translateY(-2px), accent border), `.glass-active` (gold ring glow `--shadow-glow-gold`). Nested glass is auto-flattened (`.glass .glass` loses blur → solid `--glass-solid-2`) to avoid double blur cost.

### 1.3 Fallbacks
- `@supports not (backdrop-filter)` → solid `--glass-solid` (#fff / #1b2522), sheen at 50%.
- `prefers-reduced-transparency: reduce` → solid surfaces, no blur, blobs hidden.
- `prefers-contrast: more` → borders go to `currentColor`, line alpha .4.
- Print → white solid, no shadows.

### 1.4 Stage (background)
`<div class="stage" aria-hidden>` fixed, `z-index:0`, under everything; three layered radial glows (green top-end, gold bottom-start, blue centre) + three `.blob` elements (46/40/30 vmax, blur 70px) + `.grain`. GSAP drift (in `AppShell`, once):
```js
gsap.to('.stage .blob.a',{xPercent:-8,yPercent:10,duration:26,yoyo:true,repeat:-1,ease:'sine.inOut'})
gsap.to('.stage .blob.b',{xPercent:10,yPercent:-8,duration:32,yoyo:true,repeat:-1,ease:'sine.inOut'})
gsap.to('.stage .blob.c',{xPercent:-6,yPercent:-6,scale:1.12,duration:22,yoyo:true,repeat:-1,ease:'sine.inOut'})
```
Skip when `prefers-reduced-motion` or `document.hidden`; pause with `visibilitychange`.

### 1.5 Readability rules (non-negotiable)
1. Body text (≥2 lines) sits only on `.glass-2`+ or inside a `.well` (solid inner panel). Headlines/KPIs may sit on `.glass`.
2. Minimum contrast 4.5:1 for text, 3:1 for icons/strokes, measured against the **worst case** of the stage (light: #ffffff·.55 over #4D7F71 glow ≈ #c6d5d0 → text #1c2a26 = 10:1 ✓; dark: #1b2522·.46 over gold glow → ≈ #3a3a2a → #f3f1e8 = 10.5:1 ✓).
3. Never place gold text on green glass or green text on gold glass.
4. Blur radius ≤ 28px; max 6 blurred surfaces visible at once (sidebar, topbar, ≤4 cards in viewport is normal; lists of 30 lesson rows use `.well`, not glass each).
5. Glass never over glass with blur (auto-flattened).
6. Scenes (illustrations) live on `.glass` with a `--illu-shadow` ellipse so objects don't float.

### 1.6 Theme toggle — presentation technique (required)
```js
// ThemeToggle.jsx
export function applyTheme(next, btn){
  const root=document.documentElement, dark=next==='dark'
  const apply=()=>{ root.dataset.theme=next; store.set('theme',next) }
  if(!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches){ apply(); return }
  const r=btn.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2
  const end=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
  root.classList.toggle('to-dark',dark); root.classList.toggle('to-light',!dark)
  const vt=document.startViewTransition(apply)
  vt.ready.then(()=>{
    const small=`circle(0px at ${x}px ${y}px)`, big=`circle(${end}px at ${x}px ${y}px)`
    root.animate({clipPath: dark?[big,small]:[small,big]},
      {duration:750,easing:'cubic-bezier(.4,0,.2,1)',fill:'both',
       pseudoElement: dark?'::view-transition-old(root)':'::view-transition-new(root)'})
  })
  vt.finished.finally(()=>root.classList.remove('to-dark','to-light'))
}
```
CSS (already in tokens.css): `::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}` and `:root.to-dark::view-transition-old(root){z-index:2}`. The sun/moon icon morphs (GSAP rotate 90°, scale .6→1) in the same 750ms. Language toggle uses a plain 260ms crossfade (`startViewTransition` without clip).

---

## 2. Layout — App shell

```
┌────────────────────────────────────────────────────────────────┐
│ stage (fixed)                                                  │
│ ┌──────────┐ ┌───────────────────────────────────────────────┐ │
│ │ SIDEBAR  │ │ TOPBAR (glass-2, sticky, 56px)                 │ │
│ │ glass-2  │ ├───────────────────────────────────────────────┤ │
│ │ sticky   │ │ CONTENT  max 1240, gutter clamp(16,3vw,32)      │ │
│ │ own      │ │   [main column] [sticky right rail ≥1240]      │ │
│ │ scroll   │ │                                                 │ │
│ └──────────┘ └───────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
RTL: sidebar on the RIGHT (inline-start). Implementation uses grid-template-columns + logical props only.
```
Grid: `.shell{display:grid;grid-template-columns:var(--sidebar-cur) minmax(0,1fr);min-height:100dvh}` where `--sidebar-cur` = 300px expanded / 72px rail / 0 on <900.

### 2.1 Sidebar (`<Sidebar/>`, `.glass-2`, z 40)
Sticky: `position:sticky;top:0;height:100dvh;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin`. Padding 16; inner radius 0 (it's an edge panel) but a 1px `--glass-border-out` on its inline-end edge plus the inner highlight.

Vertical structure (expanded 300px):
1. **Brand row** (56px): logo mark (28px duotone "LH" server glyph) + "Learning Hub" (Cairo 700 18px) + collapse button (icon `collapse`, 36px, inline-end).
2. **Journey ring** (card `.well`, 96px ring): overall % centre (Cairo 800 24px), under it "N/32 درس" and streak chip (`streak` icon + days). Click → `#home`.
3. **Step rail** (the 7 steps): vertical rail; each row = 44px min, `grid-template-columns: 28px 1fr auto`.
   - Node (28px): done = green filled circle + check; current = gold ring with pulsing halo (GSAP scale 1→1.25 opacity .6→0, 2s loop); upcoming = hollow `--line-strong`; locked-by-date (start > today) or step-7 locked = hollow + tiny `lock` icon badge, 60% opacity.
   - Rail line between nodes: 2px, green for done segments, dashed `--line` for future.
   - Label: step title (14px/1.3, 2-line clamp) + date range (12px mono muted). Current step shows a 4px gold bar at the row's inline-start.
   - Row click toggles the step open; current step is open by default.
   - **Courses under the open step** (indent 28px): icon (course icon: terminal/network/container/people) + title + mini bar (4px) + "3/32". Status chips: ready → bar; soon → `clock` icon "قريبًا"; session → `user` icon.
   - **Lessons tree** when route is inside that course (indent 56px): sections as collapsible headers (chevron rotates 90°), lessons as 36px rows with 16px check circle (done/current/todo), current lesson highlighted with `.glass-active` well. Auto-scroll current row into view (`scrollIntoView({block:'nearest'})`) on route change. Max height not limited; the sidebar scrolls.
4. **Spacer** (flex 1).
5. **Bottom items** (each 44px): Glossary, Report, Settings; then a two-button row: Lang (pill "EN"/"ع", 44×44 min) + Theme toggle (sun/moon, triggers §1.6).
6. **Storage warning** strip (if `!storageOk`) above bottom items.

Rail mode (72px): only icons, 44×44 hit targets, centred; ring becomes 40px with % only; steps become 7 numbered nodes (done/current/locked styling preserved); hover/focus shows a tooltip (`.glass-3`, z 70) with the label; the lessons tree is hidden (the topbar breadcrumb + "in this lesson" rail cover it). State persisted in store (`sidebar: 'rail'|'full'`). Keyboard: `[` / `]` toggles (document-level, not in inputs).

### 2.2 Topbar (`<Topbar/>`, `.glass-2`, sticky top 0, height 56, z 30)
Content, inline-start → end: menu button (<900 only) · breadcrumbs (`Crumbs`, 14px, chevrons `chevron` icons mirrored in RTL, last crumb bold) · spacer · context slot:
- On lesson: progress segment "درس 7 من 9 · القسم 2" + 120px `Bar` (4px) + `Mark done` button (`check` icon, primary when not done, ghost+green when done).
- On course: "N/32" chip + `Ring` 28px.
- On quiz: score chip.
- Everywhere: search button (`search`) opens command palette (`glass-3`, searches lessons/terms/commands; `Ctrl/⌘+K`).
Topbar is hidden on Home (the dashboard hero carries its own header) only at ≥900; on mobile it's always visible.

### 2.3 Mobile (<900)
- Sidebar becomes a slide-over **drawer** (`.glass-3`, width min(320px, 86vw), from inline-start, z 50) with `.scrim` (z 45, `rgba(20,35,31,.45)` + blur 4px). Opens from topbar menu button or the "Journey" tab. Focus-trapped; Esc closes; `inert` on the shell while open.
- **Bottom tab bar** (`.tabbar`, `.glass-2`, height 64 + safe-area, z 40): 5 tabs — Home, Journey (opens drawer; shows ring 20px with %), Courses, Glossary, Report. Icons 24 + 11px labels; active tab gold icon fill 20% + gold label. Settings lives in the drawer bottom.
- Lesson right rail becomes an inline accordion "في الدرس ده" placed after the hero scene.

### 2.4 Breakpoints & widths
| Range | Sidebar | Content | Lesson grid | Notes |
|---|---|---|---|---|
| 360–599 | drawer + tabbar | gutter 16 | 1 col | KPI tiles 2×2; scenes get `viewBox` crop variant (`compact`) |
| 600–899 | drawer + tabbar | gutter 20 | 1 col | KPI tiles 4 in a row if ≥720 |
| 900–1239 | rail 72 (default) ‑ user may expand to 300 (overlays content? no: pushes, content shrinks) | gutter 24 | 1 col, rail content inlined | |
| ≥1240 | expanded 300 (default) | max 1240 centred, gutter 32 | `minmax(0,1fr) 300px`, rail sticky top 72 | |
Min supported width 360. Below 360 nothing breaks (`min-width:0` everywhere, `overflow-wrap:anywhere` in code blocks, terminal scrolls horizontally).

### 2.5 Z-index plan
stage 0 · content 1 · sticky lesson rail 10 · topbar 30 · sidebar 40 · tabbar 40 · scrim 45 · drawer 50 · toast 60 · tooltip/palette 70 · view-transition 100.

### 2.6 Scroll behaviour
- `html{scroll-padding-top:72px}` (topbar + 16).
- Sidebar: own scroll, `overscroll-behavior:contain`, thin scrollbar that fades in on hover (`scrollbar-color: var(--line-strong) transparent`).
- Route change: `window.scrollTo({top:0})` unless hash has `?s=` (section anchor) → smooth scroll to `#sec-<id>`.
- Lesson rail: `position:sticky; top:72px; max-height:calc(100dvh - 88px); overflow:auto`.
- Topbar gains `--shadow-1` once `scrollY>8` (class `.scrolled`), is never hidden on scroll (no auto-hide; predictability > space).

---

## 3. Icon system

Spec: 24×24 grid, 2px padding (live area 20×20), stroke `1.75`, `stroke-linecap:round`, `stroke-linejoin:round`, `fill:none` by default. **Duotone**: strokes use `currentColor`; a secondary shape (`.ic-fill`) is filled with `var(--icon-accent)` at `opacity:.2`. `--icon-accent` defaults to `--gold-fill` for nav/state icons and `--accent-fill` for concept icons; active nav items switch to gold. Sizes: 16 (inline), 20 (dense rows), 24 (default), 32 (section headers), 48 (hero tiles, stroke scales to 1.5 at 48 via `vector-effect:non-scaling-stroke` off — just use the 24 artwork scaled).

Component: `<Icon name size={24} accent="gold|green|none" title? />` → `<svg viewBox="0 0 24 24" width height aria-hidden={!title} role={title?'img':undefined}>`. Icons are registered in `src/icons/index.js` as `{name: (<g>…</g>)}`. RTL: icons with direction (`chevron`, `external`, `collapse`, `pipe`, `play`) get `[dir=rtl] & {transform:scaleX(-1)}` via class `ic-flip`.

### 3.1 Nav / state icons (26)
| name | drawing |
|---|---|
| home | house: roof chevron + body; door is the fill accent |
| path | three nodes on a winding dashed line, middle node filled |
| courses | two stacked rounded cards offset, top card filled 20% |
| lesson | open book, right page filled |
| quiz | speech bubble with "?" stroke, bubble filled |
| task | clipboard with check, clip filled |
| glossary | book spine with "A/ع" tab, tab filled |
| report | bar chart (3 bars ascending) inside frame, tallest bar filled |
| settings | sliders (3 horizontal lines with knobs), knobs filled |
| sun | circle + 8 rays, disc filled gold |
| moon | crescent, filled 20% |
| lang | globe with "ع/A" ligature, hemisphere filled |
| collapse | panel rect with inner vertical divider + chevron toward divider; `ic-flip` |
| search | magnifier, lens filled |
| copy | two overlapping rounded rects, back one filled |
| check | single checkmark; `check-circle` variant: circle filled 20% + check |
| chevron | single chevron ">" ; `ic-flip` |
| external | square with arrow out of top-end corner; `ic-flip` |
| play | rounded triangle filled 20% + stroke; `ic-flip` |
| flag | pennant on pole, pennant filled |
| clock | circle + hands, upper-right quadrant filled |
| streak | flame, inner flame filled gold |
| warning | rounded triangle + "!" , triangle filled |
| lock | padlock body filled, shackle stroke; `unlock` variant shackle open |
| menu | 3 lines (mobile) |
| close | × |

### 3.2 Concept icons — Linux course (30)
| name | drawing |
|---|---|
| terminal | window rect with 3px title bar line, `>_` prompt, window filled |
| server | two stacked 1U rects, LED dot at start of each (gold filled), vents = 2 short lines at end |
| rack | tall rect frame with 4 horizontal unit lines, top unit filled |
| kernel | hexagon nucleus filled + outer rounded square (the "foundation") |
| shell | nautilus-like spiral? no — a terminal prompt chevron inside a rounded speech bubble (bubble filled) |
| package | box with top flaps, front face filled |
| user | head circle + shoulders arc, head filled |
| group | two users overlapping, back user filled |
| key | ring circle + shaft with 2 teeth, ring filled |
| lock | (shared) |
| disk | HDD: rect, platter circle, small LED; platter filled |
| raid | two disks side by side with a mirror "=" link between, link filled |
| folder | folder with tab, body filled |
| file | page with folded corner, corner triangle filled |
| pipe | `|` glyph as a tube: two rounded rects joined by an S-curve, flow filled |
| cron | clock with a small repeat arrow around 1→4 o'clock, arc filled |
| network | 3 nodes (top 1, bottom 2) with T-link, nodes filled |
| wifi | 3 arcs + dot, dot filled |
| cloud | cloud outline, lower lobe filled |
| router | flat box with 2 antenna lines and 3 port dots, box filled |
| ssh | padlock inside a terminal window (tunnel), lock filled |
| apache | globe with `</>` overlay, hemisphere filled |
| samba | folder with share arrow (↗ out of folder), arrow head filled |
| log | document with 4 lines, last line highlighted (filled bar) |
| cpu | chip square with inner square and 12 pins, inner square filled |
| ram | long module with 4 chips + notch, chips filled |
| firewall | brick wall (offset bricks) with a flame cutout; wall filled |
| dns | signpost: pole + arrow board reading "A"; board filled |
| shutdown | power symbol (arc + line), arc filled |
| permissions | three toggles rwx: three small rects, first two filled |

### 3.3 Reference SVG (the style, 14 icons)
All inside `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">`; the `.ic-fill` path has `fill="var(--icon-accent)" fill-opacity=".2" stroke="none"`.
```svg
<!-- terminal -->
<rect class="ic-fill" x="2.5" y="4.5" width="19" height="15" rx="3"/>
<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M6.5 9.5l3 2.5-3 2.5M12 15h5"/>

<!-- server -->
<rect class="ic-fill" x="3" y="4" width="18" height="7" rx="2"/>
<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/>
<circle cx="7" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="7" cy="16.5" r="1" fill="currentColor" stroke="none"/>
<path d="M15 7.5h3M15 16.5h3"/>

<!-- rack -->
<rect class="ic-fill" x="6" y="3" width="12" height="4.5" rx="1"/>
<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 7.5h14M5 12h14M5 16.5h14M8 5h.01M8 9.75h.01M8 14.25h.01M8 19h.01"/>

<!-- disk (HDD) -->
<circle class="ic-fill" cx="12" cy="12" r="3.5"/>
<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none"/><path d="M18 16h.01"/>

<!-- shield -->
<path class="ic-fill" d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>
<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>

<!-- lock -->
<rect class="ic-fill" x="5" y="11" width="14" height="10" rx="2.5"/>
<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/>

<!-- key -->
<circle class="ic-fill" cx="8" cy="15" r="4"/>
<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l2 2M14 9l2 2"/>

<!-- folder -->
<path class="ic-fill" d="M3 8h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>

<!-- file -->
<path class="ic-fill" d="M14 3v5h5z"/>
<path d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>

<!-- network -->
<rect class="ic-fill" x="9" y="3" width="6" height="5" rx="1"/>
<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/>
<path d="M12 8v4M6 16v-2h12v2"/>

<!-- cloud -->
<path class="ic-fill" d="M6.5 18A3.5 3.5 0 0 1 6 11.04 6 6 0 0 1 17.6 9.2 4.4 4.4 0 0 1 17.5 18z"/>
<path d="M6.5 18A3.5 3.5 0 0 1 6 11.04 6 6 0 0 1 17.6 9.2 4.4 4.4 0 0 1 17.5 18z"/>

<!-- user -->
<circle class="ic-fill" cx="12" cy="8" r="4"/>
<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>

<!-- cpu -->
<rect class="ic-fill" x="10" y="10" width="4" height="4" rx=".5"/>
<rect x="7" y="7" width="10" height="10" rx="2"/><rect x="10" y="10" width="4" height="4" rx=".5"/>
<path d="M9 2v3M12 2v3M15 2v3M9 19v3M12 19v3M15 19v3M2 9h3M2 12h3M2 15h3M19 9h3M19 12h3M19 15h3"/>

<!-- globe (apache base) -->
<path class="ic-fill" d="M12 3a9 9 0 0 1 0 18z"/>
<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="3.5" ry="9"/><path d="M3 12h18"/>

<!-- streak (flame) -->
<path class="ic-fill" d="M12 13c-1.2 1-1.5 2-1.2 3a1.6 1.6 0 0 0 3.1-.3c.1-1.2-.9-1.8-1.9-2.7z"/>
<path d="M12 3c1 3.2 4.5 4.8 4.5 9a4.5 4.5 0 0 1-9 0c0-1.8.8-3 1.6-3.8.3 1.3 1 2 1.6 2.3C10.2 8.2 9.8 5.8 12 3z"/>

<!-- sun / moon -->
<circle class="ic-fill" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="4"/>
<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
<path class="ic-fill" d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>
```

---

## 4. Illustration system — "draw the thing"

### 4.1 Visual rules (decision: **flat-front 2.5D**, not isometric)
Why: labels stay horizontal and legible in Arabic; RTL mirroring is a `scaleX(-1)` on the scene container without breaking perspective; stroke-draw build-ins look clean on orthographic shapes; objects compose on a simple x/y grid; cheaper to author 32 scenes. Depth comes from a **6px extruded top+side face** (lighter top, darker side), soft gradients and a base shadow ellipse.

- Stroke `1.5` `--illu-edge`, rounded joins. Faces: `--illu-body` (front), lighter `linear-gradient(180deg, #fff 0%, --illu-body 100%)` top, `--illu-body-2` side.
- Light from **top-left** in LTR (top-right when mirrored — the gradient flips with the scene, which is correct).
- Base shadow: `<ellipse rx=w*.55 ry=6 fill=var(--illu-shadow) filter=blur(4px)>` under every grounded object.
- Dark areas (drive bays, screens, ports) = `--illu-slot`. Glass panels = `--illu-glass` with the same 1px top highlight as UI glass (visual kinship).
- **Gold** = the active/selected element (LED, highlighted cable, current disk). **Green** = healthy/on/OK. **Red** = danger/failed/dead. **Blue** = network/outside world. **Sand** = humans/paper. Only one gold focus per scene.
- Labels: `<text>` in `--mono` 12px for identifiers (`/dev/sdb1`, `eth0`), `--font` 13px for words; always inside a `.tag` rounded rect (`--glass-solid-2`, r 6) so they survive any background. Bilingual via `p()`.
- Canvas: `viewBox="0 0 640 320"` default (2:1), `compact` variant `0 0 360 300`. Scenes scale to width; min height 180.

### 4.2 Primitives (SVG symbols, `src/illustrations/primitives.jsx`)
| Primitive | Props | Visual |
|---|---|---|
| `Server` | `x y w=120 h=150 variant="tower|1u" state="on|off|busy|danger" label leds=4 bays=3 accent` | tower: front panel, 3 drive bays (slots with tiny handle), power LED, 4 activity LEDs (busy = GSAP blink stagger), vent slits bottom; 1U: 120×28 strip with 2 LEDs + 2 bays |
| `Rack` | `x y units=6 lit=[i] label` | frame with rails, `units` × 1U servers, numbered rail marks, top cable brush |
| `Laptop` | `x y w=110 label screen="prompt|browser|login|blank" accent` | open laptop, screen content variant (prompt text lines, browser bar, login form, dark) |
| `Disk` | `x y w=90 label pct dead partitions=[{label,pct,color}] mounted` | HDD slab with platter window; partitions as colored segments on a strip below; mounted shows a small folder badge |
| `Link` | `from to kind="lan|wan|usb|sata" packets=1 dir="→|←|↔" color dashed label` | path (cubic Bézier, auto-routed H→V→H), packet circles animated along path (GSAP `motionPath`-free: `getPointAtLength`) |
| `Cloud` | `x y w label kind="internet|public"` | cloud with 3 lobes, blue tint |
| `Terminal` | `x y w h lines=[{t, kind:'cmd|out|err'}] typing cursor` | window with 3 dots, mono lines, blinking gold cursor |
| `File` / `Folder` | `x y name open kind perm owner` | page / folder, optional permission chip `rw-r--r--` below |
| `Padlock` / `Key` | `x y locked color` | shackle rotates open on unlock |
| `Shield` | `x y state="ok|warn|bad"` | shield with check / ! / × |
| `Gear` | `x y r spinning` | 8-tooth gear |
| `Person` | `x y name role="user|root|admin" badge` | head+shoulders in a circle, role badge (root = gold crown chip) |
| `Clock` | `x y time running` | face with hands; running = minute hand sweeps |
| `Globe` | `x y r` | meridians, blue |
| `Tag` | `x y text tone` | labeled chip used by all |
| `Arrow` / `Flow` | `from to label` | fat arrow with label |
| `Scene` | `viewBox w h mirror children interactive title desc` | `<figure class="scene glass">` + `<svg>`; children positioned absolutely in SVG coords; `mirror` flips in RTL; exposes `useSceneTimeline()` for build-in |

Component contract:
```jsx
<Scene title={p(L('…','…'))} desc="…" viewBox="0 0 640 320" build="draw|fade|none">
  <Laptop x={40} y={120} label="client" screen="browser"/>
  <Link from={[150,180]} to={[430,180]} kind="lan" packets={2} dir="→" color="blue" label="GET /"/>
  <Server x={430} y={90} state="busy" label="web-01" accent/>
  <Cloud x={520} y={20} w={100} label="Internet"/>
</Scene>
```
Interactive scenes: any primitive accepts `onClick`, `selected`, `tooltip`; `Scene` renders a `<Legend>` row of toggles (`Chip` buttons) under the SVG; state lives in the lesson widget. Every interactive affordance in a scene has a visible equivalent control below it (keyboard/touch).

### 4.3 Per-lesson illustration briefs — Linux course (32)
Format — **Scene**: what is drawn · **Animates**: GSAP · **Interact**: what the learner does. Existing widget keys are kept and re-skinned on top of the new primitives; new scenes get new keys (register in `widgets/index.js`).

**Section 1 — Introduction & installation**
- **l-1-1 Course introduction** (`roadmap` → `journey-strip`). Scene: four milestone islands left→right: Laptop with ISO → Server tower "install" → Terminal "day 1–2" → Rack with Apache/Samba/RAID/SSH badges. Animates: a gold packet walks the connecting Link across the 4 islands on build. Interact: hover/click island shows section name + lessons count + minutes.
- **l-1-2 What is a server?** (`client-server`). Scene: 3 Laptops (clients, sand tags) on the start side, one Server tower (busy) on the end side, Links from each laptop. Animates: request packets (blue) toward server, response packets (gold) back, continuous. Interact: chips File/Web/Mail switch the request label and the server's badge icon (folder/globe/envelope); "laptop as server?" toggle swaps the server for a laptop that turns red (overheating glow, `danger`) with a 🔥-free red Tag "overheats · one NIC · no redundancy".
- **l-1-3 What is Linux?** (`shell-layers` → `os-stack`). Scene: 4 stacked slabs (2.5D) bottom→top: Hardware (cpu/ram/disk icons), Kernel (hexagon), Shell (terminal prompt), You (Person). A Tag on the side "1991 · Linus · Unix-like". Animates: slabs rise in from below (stagger .08), then a command `ls -l` packet drops from You → Shell → Kernel → Hardware and a result bubbles back. Interact: click a slab to highlight (gold) and read its one-liner; a "Windows / macOS / Linux" segmented control changes the kernel label to show "same idea, different kernel".
- **l-1-4 What is Ubuntu?** (`kernel-house`). Scene: concrete foundation slab labeled "Linux kernel"; on top, a house "Debian"; on its side three smaller houses "Ubuntu → Lubuntu/Xubuntu/Kubuntu" as a family tree with Links. Animates: foundation draws first (stroke), houses pop (spring). Interact: click a house → Tag with desktop/RAM note; toggle "Server / Desktop" removes the roof GUI window from the Ubuntu house (server = no GUI) and shows a Terminal screen instead.
- **l-1-5 Download & media** (`bits`). Scene: Cloud "ubuntu.com" → Link (download, packets) → Laptop → Link (usb) → USB stick primitive (small Disk variant) with "ISO" label; beside it a CPU chip tagged 32/64-bit. Animates: download progress bar on the laptop screen fills; USB LED blinks. Interact: segmented "CPU: 32-bit / 64-bit" × "ISO: 32 / 64" → Shield turns ok/bad with the rule text; "Rufus / dd" chip changes the tool tag on the laptop.
- **l-1-6 Installing Ubuntu Server** (`install-flow` + `password`). Scene: Server tower with its screen (Terminal primitive) showing the installer step; a vertical stepper of 9 steps to its side (boot menu → language → keyboard → network eth0/wlan0 → hostname → user → password → partition → finish). Animates: screen content crossfades per step; the chosen NIC (eth0 cable vs wlan0 wifi arcs) glows green. Interact: Next/Prev step; on the password step the `password` strength meter renders live (typing in a masked field, meter uses `Bar` tones); on partition step a Disk shows "guided – use entire disk" segments.

**Section 2 — Day 1: the basics**
- **l-2-1 sudo & root** (`sudo-flow`). Scene: Person "ahmed" at a Terminal → Padlock gate → Person "root" with gold crown chip → Server. Animates: with `sudo`, a 15-minute Clock starts; the gate opens (shackle rotates); command packet passes; gate closes when the clock expires. Interact: toggle "sudo on/off": without sudo the packet bounces back red "Permission denied"; "sudo -k" button resets the clock; "login as root?" shows a Shield bad with the golden rule.
- **l-2-2 Getting around** (`fs-tree`). Scene: a filesystem tree as Folders/Files (/, /etc, /home/ahmed, /var/log, /mnt) with a glowing "you are here" Person marker. Animates: marker slides along the tree when the path changes; a Terminal below types the prompt `ahmed@testserv:~$`. Interact: buttons `cd /etc`, `cd ..`, `cd ~`, `mkdir newdir`, `rm`; the prompt updates; `rm` on a folder shakes red "use rmdir / rm -r".
- **l-2-3 Reading files & shell tips** (`tab-complete`). Scene: Terminal primitive full-width with a ghost "TAB" key cap beside it; a side Folder shows `postinst postrm`. Animates: types `cd pos`, presses TAB (key cap depresses), shows both candidates, types `ti`, TAB completes. Interact: Step through 4 micro-demos (TAB, ↑ history, `&&` chain shown as two linked packets, `"New folder (2)"` quoting with the folder label rendering spaces as visible dots).
- **l-2-4 grep, less, pipe** (`pipe-flow`). Scene: File `/var/log/syslog` (tall document with many lines) → Pipe primitive → filter box `grep error` → Pipe → `less` viewer window. Animates: line packets flow; non-matching lines fade at the filter, matching turn gold and reach the pager. Interact: edit the grep term (input, mono); toggle `-i`; "cat without pager" shows the Terminal overflowing (lines scrolling past the top, red tag "you missed the start").
- **l-2-5 cp, mv, rsync** (`cp-mv`). Scene: two Folders (source/dest) with a File. Animates: `mv` — file slides, source empties; `cp` — file duplicates then slides; `cp -R` — folder copies with children; `rsync -avzP` — a progress Bar on the moving file + a "resumes" tag. Interact: chips for mv/cp/cp -R/rsync; "rename" chip (`mv old new`) morphs the filename.
- **l-2-6 shutdown** (new `shutdown-scene`). Scene: Server tower with LEDs + a Clock + a wall of 3 tiny Terminals (logged-in users). Animates: `-h now` → LEDs fade out one by one, shadow dims; `-r` → LEDs off then on; `+10 "Maintenance"` → Clock counts 10→0 while a broadcast bubble appears on the users' terminals; `-c` cancels (bubble crossed). Interact: four command chips; tooltip explains each flag.
- **l-2-7 Runlevels (bonus)** (`runlevels`). Scene: a 7-position rotary dial (0–6) over a Server; each position shows a Tag (halt, single-user, multi-user, …, reboot). Animates: dial needle rotates (spring) to selected level; at 0 LEDs off; at 1 only one LED; at 6 blink-reset. Interact: click levels; "systemd target" toggle shows the modern names (poweroff, rescue, multi-user, graphical, reboot).
- **l-2-8 sudo, su, sudoers** (`users-groups`). Scene: Person "ahmed" inside a Group ring "sudo"; a File `/etc/sudoers` with the line `%sudo ALL=(ALL:ALL) ALL` highlighted; Person "test1" outside the ring. Animates: ring draws, line highlights gold. Interact: drag/toggle test1 into the sudo group → his sudo packet passes; `su test1` chip swaps the active Person (prompt changes to `test1@testserv`), `exit` swaps back; `visudo` chip shows a Shield ok "syntax checked".
- **l-2-9 Finding help** (new `man-scene`). Scene: Terminal showing `man cat` page skeleton (NAME / SYNOPSIS / DESCRIPTION) beside a Book (glossary icon enlarged). Animates: page sections draw in; `q` key cap closes the page. Interact: pick `man cat` / `man df` / `cat --help`; hover an option (`-h`) to see its meaning highlighted in the page.

**Section 3 — Day 2: system management**
- **l-3-1 Date & time** (new `date-scene`). Scene: Server with a Clock face + a calendar card. Animates: typing `sudo date 031322302015.00` segments light the corresponding Clock/calendar parts (MM→month, DD→day, hh:mm→hands, YYYY→year, .ss). Interact: a masked input with the 12 digits; each field highlights its slot in a decoder strip (reuses `Decoder`). Timezone chip shows "UTC vs local".
- **l-3-2 Users & groups 1** (`passwd-line`). Scene: Persons stacked in a "/home" apartment block (each flat = a Folder); on the side the `/etc/passwd` line as a 7-field decoder strip `test1:x:1001:1001:Test:/home/test1:/bin/bash`. Animates: `adduser` adds a new flat + person (spring), `addgroup` draws a group ring. Interact: click a field; buttons adduser/addgroup; `cat /etc/group` flips the strip to the group format.
- **l-3-3 Users & groups 2** (new `user-lifecycle`). Scene: same block; Person "test1" with a Key (password). Animates: `passwd` swaps the key (old key fades, new gold key); `deluser` removes the person (flat stays if home not purged — tag); `usermod -aG docker` draws a second ring "docker" around the person. Interact: command chips; warning Shield when adding everyone to sudo.
- **l-3-4 apt & dependencies** (`apt-flow`). Scene: Cloud "archive.ubuntu.com" → Link → Server; inside the server a Package "htop" with 3 smaller dependency Packages hanging below it (tree). Animates: `apt-get update` → an index File refreshes (packets from cloud); `install htop` → packages fly in, deps first (stagger), then htop snaps on; `remove` → htop leaves, deps stay greyed (autoremove hint). Interact: chips update/upgrade/install/remove/search; `sources.list` chip opens the file with mirror lines.
- **l-3-5 Basic networking** (`net-config`). Scene: Server with 3 ports: `eth0` (cable to a Router → Cloud), `wlan0` (wifi arcs), `lo` (loop arrow back into itself). Router has a DHCP tag. Animates: `ping google.com` packets travel server → router → cloud and echo back with ms tags; `ifdown eth0` cuts the cable (grey, packets stop); `ifup` restores. Interact: toggle DHCP/static → `/etc/network/interfaces` file content changes live (address/netmask/gateway editable fields reflected on Tags at the port and router); hostname field renames the server tag.
- **l-3-6 Permissions 1: ls -l** (`ls-decoder`). Scene: one File with three Person groups around it — owner, group, others — each with three toggle lamps r/w/x; the `-rwxrw-r--` string as a 10-slot decoder above. Animates: clicking a slot pulses the matching lamp. Interact: click slots to read meaning; "directory" toggle flips the first char to `d` and changes the file to a Folder (x = enter).
- **l-3-7 Permissions 2: chmod/chown** (`chmod-calc`). Scene: the same File with the 3×3 lamp grid plus an octal odometer (three digit wheels). Animates: digit wheels roll (GSAP y-scroll) when lamps toggle; file turns green-tinted when executable; `chown root` swaps the owner Person (gold crown). Interact: lamps ↔ octal input stay in sync; risk Shield flips bad at `777`; chown/chgrp chips.
- **l-3-8 ACLs (bonus)** (new `acl-scene`). Scene: File with the standard 3 lamp groups + an extra "named users" card listing `u:liam:rwx` with its own lamps, and a mask bar above the group+named lamps that visually clips them. Animates: `setfacl -m m::r` lowers the mask bar, dimming w/x lamps under it. Interact: add/remove named users, drag mask level; `getfacl` output updates in a Terminal.
- **l-3-9 Filesystem 1** (`disk-pipeline`). Scene: 5-station assembly line: blank Disk `/dev/sdb` → partition tool (fdisk) → mkfs press stamping "ext4" → Folder `/mnt/sdb` → `df -h` gauge. Animates: disk travels station to station; partition strip appears; filesystem label stamps; folder badge attaches; gauge fills. Interact: Next/Prev; station tooltips show the command; "parted vs fdisk" chip.
- **l-3-10 Filesystem 2: mount/fstab** (`fstab`). Scene: Disk with partition `sdb1` (UUID tag from `blkid`) + Folder `/mnt/sdb`; a Link between them labelled "mount". Animates: `mount` connects the link (click); files written appear on the disk; `umount` disconnects. Interact: the 6-field fstab decoder (existing) under the scene; "reboot" chip replays the boot with the fstab line → link reconnects automatically; a wrong UUID chip shows boot warning Shield.

**Section 4 — Day 3: core features**
- **l-4-1 RAID intro** (`raid`). Scene: 2–4 Disks in a Rack tray with data blocks A1…A4 as colored tiles. Animates: RAID 0 → tiles alternate across disks (striping stream); RAID 1 → tiles duplicate; RAID 10 → both; a size gauge shows usable TB. Interact: level segmented (0/1/10), "fail a disk" (Disk turns red, dead) → Shield ok/bad + lost-tile highlight; disk size select.
- **l-4-2 RAID 1 with mdadm** (new `mdadm-build`). Scene: two Disks `sdb1 sdc1` → a virtual Disk `/dev/md0` (dashed outline) above them → mkfs stamp → Folder → `mdadm.conf` File. Animates: 6-step build: install mdadm (Package), create (dashed md0 becomes solid, sync Bar 0→100%), mkfs stamp, detail (Terminal prints `State : clean`), save to conf (line writes), update-initramfs (Gear spins). Interact: stepper; hover each step for the command; "pull a disk" shows `[U_]` degraded tag.
- **l-4-3 Removing RAID** (new `mdadm-remove`). Scene: same as above, reversed. Animates: umount (folder link cuts) → stop (md0 outline dashes) → remove (md0 fades) → zero-superblock (small "md" tags on each disk get erased with a wipe). Interact: ordered stepper that refuses out-of-order steps (shake + "umount first").
- **l-4-4 Samba** (`samba`). Scene: Server with a Folder `/mnt/sdb` behind a "share window" → LAN Link → Windows Laptop (browser/Explorer screen listing `\\testserv\hello`); `smb.conf` File at the side. Animates: toggling options rewrites the conf line and the laptop screen (share appears/disappears, lock icon for guest off, pencil for writeable). Interact: existing 4 toggles + "smbpasswd -a bob" chip (adds a Key to Person bob); "restart smbd" chip required before changes apply (until clicked, laptop shows old state with a warning tag).
- **l-4-5 cron** (`cron`). Scene: a Clock + a 5-slot cron line decoder above a weekly grid (7×24 heat strip) where matching times light gold; a Gear "cron daemon" spins and fires a packet to a Script File at each match. Animates: grid cells light on expression change; on "play week" the Clock sweeps and fires. Interact: existing expression input + presets; `/etc/cron.daily` folder chip shows the simple-folder route; `sudo crontab` toggle swaps the Person to root.
- **l-4-6 SSH** (`mitm` + new `ssh-tunnel`). Scene: Laptop (PuTTY/terminal) → encrypted tunnel (a tube with Padlock) → Server port 22; a shadow Person "eavesdropper" on the cable with a magnifier. Animates: packets inside the tube are blurred/green (unreadable); without SSH (telnet toggle) the packets are plain text and the eavesdropper's magnifier shows them red. Interact: toggle SSH/telnet; "first connection" shows the host-key fingerprint prompt; `ssh-keygen` + `ssh-copy-id` chips place a Key on the laptop and a lock on the server (password prompt disappears).
- **l-4-7 Apache** (`web-request`). Scene: Laptop browser → Link → Server with Apache (globe icon badge) serving a File `/var/www/html/index.html`; status tag `active (running)`. Animates: request packet, server reads the file (file lifts), response packet carries a mini page to the browser. Interact: edit a one-line HTML input → browser renders it after "restart apache2" chip; `service apache2 stop` chip → red tag, browser shows "unable to connect"; `curl -I` chip shows headers in a Terminal.

### 4.4 Hero briefs
- **Home hero** — replace the Three.js orbit with an SVG **journey map** (keep Three.js only as an optional "ambient" layer off by default; drop the dependency if unused after QA). Scene (viewBox 0 0 960 360): a winding road (cubic path, dashed centre line) across 7 islands, each island = a glass platform holding a tiny landmark: 1 Server tower (Linux/Docker/network), 2 database cylinder + map pin (PostgreSQL/QGIS), 3 cylinder with globe (PostGIS), 4 Rack with globe (GeoServer), 5 dashboard window (Maps & Apps), 6 field tablet + printer, 7 trophy flag (practice case). Done islands green-lit, current island gold with a Person marker standing on it and a pulsing halo, locked islands desaturated with a tiny lock. Animates: road draws (stroke-dashoffset, 1.2s), islands rise with stagger, marker hops to current. Interact: hover/click island → tooltip with dates and courses; click → `#path`. Under it the KPI tiles.
- **Section 1 hero (Intro & install)**: Laptop → USB → Server tower with installer screen; cloud with ISO. Gold = the USB.
- **Section 2 hero (Day 1 basics)**: a big Terminal window with the prompt, a Folder tree ghosted behind, Person at the keyboard; Pipe glyph and a Padlock (sudo) orbiting as badges.
- **Section 3 hero (Day 2 management)**: Server opened like a cutaway: Persons (users) on one shelf, Packages on another, Disk bays below, an eth0 cable to a Router. Gold = the disk being mounted.
- **Section 4 hero (Day 3 services)**: Rack of 4 units labelled RAID / Samba / cron / Apache+SSH; Laptops around it connected by Links with packets; a Clock on the cron unit; Padlock tunnel on SSH.

---

## 5. Visualization & data-show rules

### 5.1 Lesson page (`LessonView`)
Order is fixed; content comes from JSON as today:
1. **Header strip** (not a card): section/lesson chip, minutes, bonus, title (Cairo h1), EN subtitle (mono muted, ltr), actions: Open on Udemy (ghost), Mark done (in topbar on ≥900, here on mobile).
2. **Concept scene** (`.glass`, full width, 2:1, min 220px): the lesson's Scene from §4.3 — this is the first thing after the title, never a text wall.
3. **"The idea in one picture"** (`.glass`, `grid 1fr 1fr` ≥900): a short `lead` (first summary paragraph) + a static **Figure** (one static primitive composition or the decoder strip) with a 1-line caption. If the lesson has `points`, render them here as an **icon list** (concept icon 20px + text) instead of bullets.
4. **Explorer** (the interactive widget(s), `.glass` with `.well` inner panels for text): controls above the canvas, result Callout below.
5. **Commands** → `Terminal` component (§8): mock terminal that types each command and prints a mocked output line (`cmds[i].out` optional field; fallback: the Arabic "why" rendered as a `#` comment). Copy per line, "run all" button replays with typing. Danger rows get red prompt `!` and a Shield tooltip.
6. **Summary & story** (`.glass-strong`, prose): remaining summary paragraphs, instructor story (Callout info), "today at work" (Callout warn), try-it (numbered list with checkboxes persisted in notes).
7. **Notes** (`.glass`, textarea in a `.well`).
8. **Footer nav**: Prev (ghost) · Next (primary, marks done) or Quiz CTA card (`.glass-active`, gold, `quiz` icon 32, "اختبر نفسك · 14 سؤال").

Grid ≥1240: `grid-template-columns:minmax(0,1fr) 300px; gap:24px`. **Right rail** (sticky, `.glass-2`): "في الدرس ده" = section lessons list (16px check circles, current gold), section `Ring` 56px, quiz best score chip, "related terms" (glossary entries whose `lesson` matches) as chips. Below 1240 the rail collapses into an accordion after the scene.

### 5.2 Home as a dashboard (`Home`)
Grid: `grid-template-columns: repeat(12, 1fr); gap: 20px`.
- Row 1 (12 cols): **Journey map hero** (§4.4) with greeting over it (Cairo h1 "أهلًا أحمد، انت في الخطوة 1 من 7"), step title, Resume button (primary, `play` icon).
- Row 2: four **KPI tiles** (3 cols each; 6 cols at <900; 12 at <600):
  - Progress `Ring` 96px with `Count` % inside, "N/32" under.
  - **Days-left gauge**: semicircle arc 0→total path days (50), filled portion = elapsed, needle at today, label big number "34" + "يوم فاضل"; arc tone shifts green→gold→red as days-left/lessons-left ratio drops below 1.
  - **Streak**: flame icon 32 + `Count`; last 7 days as 7 dots (done=green, today=gold ring).
  - **Quiz average**: small 4-bar sparkline (one bar per section, best/total) + %.
- Row 3: **Today's plan** (7 cols): next 5 lessons as rows (`LessonRow`: check circle · title · course · minutes), total minutes chip; "start" button on the first row. **Current step card** (5 cols): step title, courses with `Bar`s and status chips, Task link, "no exam" Callout.
- Row 4: **Step rail horizontal** (12 cols): 7 step cards with number, title, dates; same state styling as sidebar; horizontal scroll with snap on <900.
Empty-state (0 progress): the hero marker stands on island 1 with a speech bubble "ابدأ من هنا".

### 5.3 Report page as a shareable one-pager (`Report`)
A4-ish column (max 820px) of `.glass-strong` cards, print-ready (`@media print` already set); "Copy as Markdown" and "Print / PDF" buttons in the topbar slot. Charts are SVG/CSS only:
1. **Header**: owner, path title, date, overall `Ring` 72, days-left, current step chip.
2. **Progress by section** — horizontal **stacked bars**: one row per section (4 rows for Linux; grouped by course when more courses are ready): done (green) / remaining (line-soft), value label at end `6/9`, section quiz best as a small gold dot on the bar at `best/total` position.
3. **Quiz results** — **bar chart** (not radar: 4 categories is too few for radar and bars read honestly): one bar per section, height = best/total, label `11/14`, attempts count under; empty bars hatched when not taken.
4. **Activity heatmap** — **calendar heatmap** of `done` dates from path start to deadline: 7 rows (days) × weeks columns, cell 12px r 3, 4-step green scale (0, 1, 2–3, 4+ lessons/day), today outlined gold, future cells dotted; week labels on top, step boundaries as thin gold vertical rules; legend "less → more".
5. **Lesson checklist** (compact, two columns ≥600): check circle + title + done date (mono 12).
6. **Task status**: items with checks + Environment card fields (secrets check warning stays).
7. **Notes** (optional, collapsed by default, included in Markdown).
Chart rules: tabular numbers, axis-free where values are labelled directly, colors from semantic tokens only, every chart has a one-sentence text summary for screen readers (`<figcaption class="sr-only">`), and respects reduced motion (bars render final without tween).

### 5.4 Other views
- **PathView**: vertical timeline with the same node language as the sidebar; each step card is `.glass` with a mini hero icon (the island landmark from §4.4 at 48px); buffer week as a dashed card; locked step 7 shows a padlock scene.
- **Courses**: cards `.glass glass-hover` with the section-1 hero at 25% opacity as watermark, provider chip, hours, scope, `Bar`; status chips.
- **CourseView**: course header `.glass` with `Ring` 96, sections as `.glass` groups holding `LessonRow`s in `.well`s; each section header carries its hero icon and the quiz CTA chip.
- **QuizView**: one question per `.glass` card, options are 44px `Chip`s; after answering, the `why` appears in a `.well` with Shield ok/bad icon; score `Ring` in topbar slot; finish card with confetti-free "gold ring burst" (ring scales 1→1.4 opacity 1→0).
- **TaskView**: checklist + Environment card in a two-column `.glass`; preview in a `Terminal`-styled `.well`.
- **Glossary**: search field in topbar slot; result rows in `.well`s inside one `.glass`; term/command toggle as segmented control; each row shows a concept icon (mapped by keyword, default `file`).
- **Settings**: `.glass` cards; theme uses the same `ThemeToggle` (the wipe originates from the segmented button).

---

## 6. Motion (GSAP presets, `src/lib/motion.js`)
All presets check `reduce()` first; when reduced they `set` final values instantly (no tween) and loops don't start.

| Preset | Call | Values |
|---|---|---|
| pageEnter | `pageEnter(el)` | `.from(el.children,{opacity:0,y:16,duration:.5,ease:'power2.out',stagger:.06,clearProps:'all'})` + 1600ms safety revert (keep current pattern) |
| stagger | `staggerIn(nodes,{from?})` | `{opacity:0,y:10,scale:.98,duration:.4,ease:'power2.out',stagger:{each:.05,from}}` |
| sceneBuild | `sceneBuild(svg)` | 1) all `[data-draw]` strokes: `strokeDasharray=len; from strokeDashoffset=len → 0, duration:.9, ease:'power2.inOut', stagger:.08`; 2) `[data-fill]` faces `from opacity 0 → 1, .4, '-=.5'`; 3) `[data-pop]` tags/LEDs `from scale 0 → 1, ease:'back.out(1.6)', .35, stagger .04`. Total ≤ 1.6s. Runs once per mount (IntersectionObserver, threshold .3) |
| packet | `packetTravel(circle,path,{dur:1.4,dir,loop})` | `getTotalLength` + `onUpdate` set `cx,cy` from `getPointAtLength`; ease `'sine.inOut'`; loop with `repeatDelay:.3`; gold or blue; trailing dot (opacity .4) delayed .08s |
| ledBlink | `ledBlink(nodes)` | `to(nodes,{opacity:.25,duration:.18,yoyo:true,repeat:-1,stagger:{each:.12,repeat:-1,yoyo:true},ease:'steps(1)'})` |
| countUp | `countUp(el,to,{suffix,dur:1.1})` | `power2.out`, `Math.round`, tabular nums |
| ringFill | existing `Ring` fromTo dashoffset, `1.2s power3.out` |
| barGrow | `scaleX 0→v` with `transform-origin: inline-start`, `.9s power2.out` |
| themeWipe | §1.6 (Web Animations, 750ms) |
| halo | `to(halo,{scale:1.35,opacity:0,duration:1.8,repeat:-1,ease:'power1.out'})` |
| shake (error) | `fromTo(el,{x:-4},{x:4,duration:.06,repeat:5,yoyo:true,clearProps:'x'})` |
| drawerOpen | `fromTo(drawer,{xPercent: isRTL?100:-100},{xPercent:0,duration:.32,ease:'power3.out'})`, scrim fade .25 |

Timings: micro 150ms · UI 260ms · reveal 420ms · theme 750ms · scene ≤1600ms · ambient loops 20–32s. Never more than one looping packet animation group per viewport (pause off-screen scenes via IntersectionObserver). Respect `document.hidden`.

---

## 7. Typography, spacing, radii, shadows, focus, targets
**Type** (fonts: Cairo display, IBM Plex Sans Arabic body, IBM Plex Mono code; all Google Fonts; `display=swap`; preload the two WOFF2 used above the fold). Switch justification: Cairo is the house display face from the deck and gives the "presentation" feel in headings and KPIs; Plex Sans Arabic stays for body because it reads better at 16px/1.8 in long Arabic paragraphs and pairs with Plex Mono for commands.

| Token | Size | Use | Font/weight |
|---|---|---|---|
| `--fs-4xl` | 40–60 | hero number, ring % | Cairo 800, tabular |
| `--fs-3xl` | 30–44 | h1 | Cairo 700 |
| `--fs-2xl` | 24–30 | h2 | Cairo 700 |
| `--fs-xl` | 20–24 | h3 / card titles | Cairo 600 |
| `--fs-lg` | 18 | lead | Plex 400 |
| `--fs-md` | 16 | body (lh 1.8) | Plex 400 |
| `--fs-sm` | 14 | meta, chips, rail | Plex 500 |
| `--fs-xs` | 13 | captions, breadcrumbs | Plex 500 |
| `--fs-2xs` | 12 | mono tags, dates | Mono 500 |
English subtitle under Arabic titles: mono 13, muted, `.ltr`. Max prose width 72ch. Headings `text-wrap:balance`.

**Spacing**: 4/8/12/16/20/24/32/40/48/64/96 (`--sp-1..11`). Card padding 20 (24 ≥900). Section gap 24. Grid gap 20.
**Radii**: 6 (chips inner, code), 10 (buttons, inputs), 14 (wells), 20 (cards/glass), 28 (drawer, glass-3), 36 (hero), full (pills).
**Shadows**: `--shadow-1/2/3` (elevation), `--shadow-glow-gold/green` (active/healthy rings). Dark mode shadows are deeper and glows brighter.
**Focus ring**: 3px `--gold-hi` outline, 2px offset, plus a bg-colored box-shadow halo so it's visible on glass and on green buttons; `.focus-inset` for rows inside scrollers.
**Targets**: every interactive element ≥44×44 (`--target`); icon buttons 44 with 24 icon; dense lesson rows 36px tall but full-width (≥44 effective with padding on mobile); chips `min-height:44` on touch, 36 on pointer (`@media (pointer:fine)`).
**Buttons**: primary = `--accent-fill` bg, `--accent-contrast` text, gold focus; secondary = glass chip with accent text; ghost = text only; danger = `--red`. Hover: translateY(-1px) + shadow-1; active: scale .98.

---

## 8. Component inventory & mapping

| Old | New | Props / notes |
|---|---|---|
| `Layout` | `AppShell` | `{route, store, theme, children}`; renders `Stage`, `Sidebar`, `Topbar`, `main`, `TabBar`, `Drawer`, `Toast` host |
| — | `Stage` | none; mounts blobs + GSAP drift |
| — | `Sidebar` | `{data, store, route, mode:'full'|'rail', onToggle}`; children: `JourneyRing`, `StepRail`, `CourseList`, `LessonTree`, `SideFooter` |
| — | `Topbar` | `{crumbs, slot, onMenu}`; `slot` is a React node per view |
| — | `TabBar` | `{route, progress, onJourney}` (mobile) |
| — | `Drawer` | `{open, onClose, children}`; focus trap, inert, Esc |
| `Crumbs` | `Crumbs` | `{items:[{label,href}]}`; `chevron` icons, flips in RTL |
| `.card` | `GlassCard` | `{level:1|2|3|'strong', hover, active, as, className}` |
| — | `Well` | solid inner panel for text/code |
| `Fig` | `Scene` | `{title, desc, viewBox, build:'draw'|'fade'|'none', mirror, legend, children}` |
| — | Illustration primitives | `Server, Rack, Laptop, Disk, Link, Cloud, Terminal (svg), File, Folder, Padlock, Key, Shield, Gear, Person, Clock, Globe, Tag, Arrow` (§4.2) |
| `Term` | `Terminal` | `{cmds:[{c,ar,en,danger,out?}], typing=true, title='ahmed@testserv', copyAll}` ; mock typing 28ms/char, output line fades in; `prefers-reduced-motion` → instant |
| `Callout` | `Callout` | `{kind:'info'|'ok'|'warn'|'bad', title, icon?, children}`; icon defaults by kind (info/check-circle/warning/shield) |
| `Ring` | `Ring` | `{value, size=92, stroke=9, label, tone='accent'|'gold'}`; gradient stroke (`--accent-fill`→`--green-soft`), track `--line-soft`, glow when 1.0 |
| `Bar` | `Bar` | `{value, tone, height=6, marker?}` (marker = quiz dot) |
| `Count` | `Count` | unchanged + `tabular` |
| `.pill` | `Chip` | `{tone:'neutral'|'ok'|'gold'|'info'|'bad', icon, pressed, onClick, size}`; glass pill |
| — | `Icon` | `{name, size, accent, title}` (§3) |
| — | `IconList` | `{items:[{icon,text}]}` for key points |
| — | `LessonRow` | `{lesson, course, done, current, href, meta}` |
| — | `StepNode` | `{n, state:'done'|'current'|'todo'|'locked', size}` shared by sidebar/path/home |
| — | `Gauge` | `{value, max, label, tone}` semicircle (days left) |
| — | `Heatmap` | `{dates:{[date]:n}, from, to, markers}` |
| — | `StackedBar` | `{segments:[{v,tone}], total, label, dot?}` |
| — | `BarChart` | `{bars:[{label,v,max,sub}]}` |
| — | `JourneyMap` | `{steps, current, progress, onPick}` (home hero) |
| — | `ThemeToggle`, `LangToggle` | `{theme, onChange}`; toggle button is the wipe origin |
| — | `CommandPalette` | `{data}`; `Ctrl+K`, searches lessons, terms, commands |
| `toast`, `CopyBtn`, `Rich`, `Reveal` | keep | `Reveal` wraps `pageEnter` |

File layout: `src/components/shell/{AppShell,Sidebar,Topbar,TabBar,Drawer,Stage}.jsx`, `src/components/ui/{GlassCard,Well,Chip,Callout,Ring,Bar,Gauge,Count,Terminal,LessonRow,StepNode,Icon}.jsx`, `src/components/charts/{Heatmap,StackedBar,BarChart}.jsx`, `src/illustrations/{Scene,primitives,heroes}.jsx`, `src/icons/index.js`, `src/lib/motion.js`, `src/styles/{tokens,shell,components,lesson,charts}.css`.

---

## 9. Implementation order & QA

### 9.1 Order (app stays shippable after every step)
1. **Tokens + fonts**: add `tokens.css` import before `app.css`; add Cairo to the Google Fonts link; map old variables (`--surface`, `--accent`, `--gold-soft`, …) to the new semantic ones at the bottom of `app.css` so nothing breaks. Add `Stage`. Verify both themes.
2. **ThemeToggle** with the view-transition wipe (§1.6) + `to-dark/to-light` classes. Keep old header for now.
3. **Icon** component + the 26 nav icons; swap unicode glyphs (☀ ☾ ✓ ›) for icons.
4. **AppShell + Sidebar + Topbar + TabBar/Drawer** replacing `Layout`; routes untouched. Ship with rail/full persistence and mobile drawer. Delete the old `.top/.nav` CSS.
5. **UI kit**: `GlassCard`, `Well`, `Chip`, `Callout`, `Ring`, `Bar`, `LessonRow`, `StepNode`; restyle Home/Courses/CourseView/Path/Quiz/Task/Glossary/Settings onto them (content unchanged).
6. **Terminal** (typing mock) replacing `Term`; add optional `out` to lesson JSON progressively (not required).
7. **Illustration primitives + Scene + motion presets**; build the 4 section heroes and the Home `JourneyMap`; remove `HeroNetwork` (and the `three` dependency) once the map is approved.
8. **Lesson page layout** (§5.1) with placeholder scene = section hero; then re-skin the 26 existing widgets onto primitives, one section at a time (s1 → s4); then add the 6 new scenes (shutdown, man, date, user-lifecycle, acl, mdadm-build/remove, ssh-tunnel).
9. **Dashboard KPIs** (Gauge, streak dots, quiz sparkline) and **Report** charts (StackedBar, BarChart, Heatmap) + print.
10. **Command palette**, tooltips, polish; final QA pass; remove compatibility variable aliases.

### 9.2 QA checklist
- [ ] 360px: no horizontal scroll on Home, Lesson (terminal scrolls internally), Report; KPI tiles 2×2; drawer opens/closes, focus trapped, Esc works, scrim click closes.
- [ ] 600 / 900 / 1240 breakpoints: sidebar rail ↔ full, lesson rail inline ↔ sticky; topbar slot never wraps (truncate crumbs with ellipsis from the start).
- [ ] RTL and LTR: sidebar on the correct side, chevrons/collapse/external/play mirrored, scenes mirrored only when `mirror` is set (packets flow correctly in both), code/terminal always LTR, numbers tabular.
- [ ] Dark and light: every text on glass ≥4.5:1 over the brightest glow (check topbar over gold glow in light; sidebar over green glow in dark); gold text never on light raw backgrounds; LEDs/illustration edges ≥3:1.
- [ ] Theme wipe from sidebar button, from tabbar/drawer, from Settings; no flash; works with `startViewTransition` absent (instant switch); respects reduced motion.
- [ ] `prefers-reduced-transparency` and `@supports not (backdrop-filter)` → solid surfaces, still premium (sheen remains).
- [ ] Keyboard: Tab order follows visual order (sidebar → topbar → content → rail); gold focus ring visible on glass, on green buttons, in terminal; `[`/`]` collapse, `Ctrl+K` palette, Esc closes palette/drawer; all scene interactions reachable through the controls under the SVG; `aria-pressed` on toggles, `aria-current="page"` on active nav, `role="img"` + `aria-label` on scenes and rings, `sr-only` figcaptions on charts.
- [ ] Touch: all controls ≥44px; chips 44 on coarse pointers; no hover-only information (tooltips also on focus and tap).
- [ ] Motion: scenes animate once on enter, loops pause off-screen and when tab hidden; reduced motion = final state immediately; no layout shift from font swap (size-adjust or matching fallback metrics).
- [ ] Performance: ≤6 blurred surfaces in viewport, no nested blur, blobs on `transform` only; Lighthouse CLS < 0.05 on Lesson; `three` removed from bundle.
- [ ] Print Report: one page at A4 in both languages, charts legible in grayscale.
- [ ] Storage-off banner still shows; progress import/export unchanged; hash routes unchanged (`#lesson-linux-l-2-3` etc.).
