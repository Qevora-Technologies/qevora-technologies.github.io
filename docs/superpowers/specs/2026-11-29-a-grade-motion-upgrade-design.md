# A-grade motion upgrade — design

Date: 2026-11-29 · Status: draft for approval

## Intent

Make qevora-tech.vercel.app feel like a top-tier studio site — inspired by
lusion.co (a 3D moment you want to play with) and gsap.com (confident, bold
motion) — **without overdoing it**. The site's audience is still tech-startup
founders deciding whether to hire us; motion must make the site feel premium and
competent, never hide or delay the information they came for.

## Goals

- One signature 3D moment: an interactive hero you want to touch, which hands off
  to the page as you scroll.
- Section motion with gsap.com-level polish: deliberate, choreographed, consistent.
- 2–3 Higgsfield-generated video loops as accents.
- Stay fast — performance budget below is a hard requirement, not a nice-to-have.

## Non-goals

- A full-page persistent WebGL scene (that was approach B — rejected).
- Page transitions / multi-page routing (the site is one page).
- New content, palette or logo changes (still pending from the user, separate work).

## Anti-goals (failure even if it "works")

- Content hidden behind animation: a founder must be able to read every section
  by just scrolling, with no waiting, clicking or scroll-jacking that fights them.
- Custom cursor replacing the system cursor, sound, loading screen that blocks
  content, or scroll-hijacking that changes scroll speed/direction.
- Janky phones. If an effect can't hold ~60 fps on a mid-range Android, it is
  simplified or switched off there.
- Reintroducing React client islands / R3F for the 3D (see the
  qevoratech-deploy-and-pending memory: removed on purpose).

## Constraints

- Stack stays: Astro 7, Tailwind 4, plain three.js (`src/scripts/hero3d.ts`),
  GSAP 3 + ScrollTrigger + SplitText + Lenis (`src/lib/motion.ts`). GSAP plugins
  are all free now; no new animation libraries.
- White background is permanent. Colour tokens in `src/styles/global.css`; use
  tokens, never raw hex.
- `prefers-reduced-motion`: every new effect has a static fallback (the existing
  pattern — check `prefersReducedMotion()` and skip).
- Deploys on push to `main` via Vercel; repo stays public.

### Performance budget (measured on production build, Lighthouse mobile, Moto G-class throttling)

| Metric | Budget |
|---|---|
| LCP | ≤ 2.5 s |
| CLS | ≤ 0.05 |
| TBT | ≤ 200 ms |
| Page JS (gzipped, initial) | ≤ today's figure + 25 KB; three.js stays lazy-loaded on idle |
| Each video loop | ≤ 1.5 MB (desktop), muted, `playsinline`, poster image |
| Lighthouse Performance (mobile) | ≥ 90 |

Measure a baseline **before** any change and record it in the PR.

## Approaches considered

- **A. Signature hero + polished sections** — upgrade the existing hero into an
  interactive scene with a scroll exit; GSAP choreography across sections;
  Higgsfield as small accents. Best impression per KB, lowest risk. **Chosen.**
- **B. Persistent 3D through the whole page** — one WebGL canvas morphing per
  section. Closest to Lusion but heaviest on phones, ~3× the work, easiest to
  overdo. Rejected; only its "hero flies back on scroll" idea is borrowed into A.
- **C. Video-led** — Higgsfield cinematic backgrounds, little 3D. Cheap to build
  but video is the heaviest asset, less interactive, and quality depends on
  generations. Rejected as the main idea; video stays an accent in A.

The user picked **A** (2026-11-29).

## Design

### 1. Hero — interactive 3D (`src/scripts/hero3d.ts`)

Builds on the existing scene (extruded tech logos arcing around the Qevora tile,
colour wave, float, pointer tilt).

- **Cursor/touch interaction:** logos near the pointer get pushed away with a
  spring and settle back (simple per-logo spring, no physics engine). On touch,
  a tap/drag nudges nearby logos; the scene doesn't block vertical page scroll
  (`touch-action: pan-y`).
- **Hover feedback:** the logo under the pointer lights up in its brand colour
  (reuse the colour-wave material logic) — gives the "I want to play with this"
  feel.
- **Scroll exit (borrowed from B):** as the hero scrolls out, a ScrollTrigger
  scrub drives the camera back / logos spreading outward and fading, so the 3D
  "hands off" to Services. Expose a `setProgress(0..1)` from `mount()` and drive
  it from a ScrollTrigger in `index.astro`. Rendering still stops when off-screen.
- **Phones:** keep current lower-poly path; spring interaction on tap only; scroll
  exit simplified to a fade + scale if frame time is poor.

### 2. Intro sequence (`src/pages/index.astro`)

Existing SplitText headline reveal stays and is extended into one short
timeline (≤ 1.6 s total): nav slides in → headline chars → sub/CTAs → 3D fades
up when ready. **Never blocks content**: text is in the HTML and visible to
crawlers and no-JS; no loading screen.

### 3. Section headings (`src/components/SectionHeading.astro`)

- **Label style (user decision, 2026-11-29):** the small all-caps mono eyebrow
  ("SERVICES", "TECH STACK"…) becomes a **normal-case, larger muted label set
  beside the heading** on desktop (label left, title right, top-aligned). On
  mobile it stacks above the title. No `uppercase` anywhere; the hero tagline
  (`index.astro`) gets the same treatment.

  ```
  Tech stack   Proven tools, no experiments
               on your budget
  ```
- Replace the generic `data-reveal` fade on headings with a SplitText line/word
  mask reveal (same language as the hero) triggered on enter, once. Body copy and
  cards keep the lighter fade.

### 4. Services cards (`Services.astro`)

Staggered entrance (cards rise with slight scale, in grid order). Subtle 3D
tilt-towards-pointer on hover for desktop only (GSAP `quickTo`, ≤ 4°). No effect
on touch.

### 5. Process — pinned steps (`Process.astro`)

On desktop (≥ md), pin the section and scrub through the four steps: the line
draws, each step's number fills and its text brightens as it becomes active.
Total pin length ~1.5 viewport heights — short enough not to feel like
scroll-jacking. On mobile, no pin: steps reveal one by one as normal.

### 6. Tech stack globe (`TechStack.astro`) — replaces the marquee rows

User decision (2026-11-29): the three scrolling rows are replaced by an
interactive **globe of all 26 tools** from `src/data/stack.ts`.

```
              Python      React
        Docker    ·   Next.js     Figma
     Git    ·  [ PyTorch ]  ·  Supabase        ← hovered item pops out
        AWS    ·    ↑ cursor    Flutter
           Linux   Node.js   MongoDB
               Kubernetes    Dart
      [ Languages ]  [ Frameworks ]  [ Tools ]
```

- **Build:** DOM + CSS 3D transforms driven by GSAP (not a second WebGL scene):
  real SVG logos + text, crisp at any size, readable by screen readers as a
  list, near-zero JS weight, no second WebGL context competing with the hero.
  Items are placed on a sphere (Fibonacci distribution); each frame projects
  them and sets `transform`/`opacity`/`z-index` so back items are smaller and
  fainter. Logos stay facing the viewer.
- **Each item:** logo with its name underneath.
- **Motion:** slow auto-rotation; the globe turns towards the cursor
  (damped); click-and-drag spins it with inertia.
- **Pop out:** the item under the pointer scales up, switches to its brand
  colour (simple-icons `hex`; AWS uses `#FF9900`) and comes forward; the others
  dim slightly.
- **Filter:** three toggle buttons above the globe — **Languages · Frameworks ·
  Tools** (`aria-pressed`). Selecting one pops out that group (brand colour,
  forward) and dims the rest; selecting it again clears the filter. Groups map
  to the existing `stack` groups (Tools = "Software & tools").
- **Phones / touch:** drag with a finger to spin (horizontal drag only, vertical
  swipes still scroll the page — `touch-action: pan-y`); tap an item to pop it
  out; filter works the same. Smaller sphere radius.
- **Performance:** animation runs only while the section is on screen
  (IntersectionObserver); one rAF loop on GSAP's ticker; transforms only (no
  layout thrash).
- **Reduced motion:** no auto-rotation or inertia; static sphere layout (or a
  wrapped grid) with the filter still working.

### 7. Micro-interactions (site-wide)

- Magnetic primary CTAs ("Get a quote", project form button): button eases a few
  px toward the pointer, desktop only.
- Link/button hover underline and arrow nudges — consistent timings.
- One shared easing/duration scale in `src/lib/motion.ts` (e.g. `ease.out =
  'power3.out'`, durations 0.4 / 0.8 / 1.2) so everything feels like one system.

### 8. Higgsfield video accents

The user generates clips in Higgsfield; we integrate them. 2–3 loops, abstract
and on-brand (white/light, soft tech materials — no fake people, no fake
products, no text in video):

- **Services backdrop** — slow abstract light/glass motion behind the section
  header band.
- **Contact / CTA band** — calm looping texture behind the final call to action.
- (optional) **Why us** accent.

Integration rules: encode to H.264 MP4 + WebM (AV1 or VP9), ≤ 1.5 MB, 5–8 s
seamless loop, ~1280 px wide; `muted loop playsinline preload="none"` with a
poster (AVIF/WebP); start playing via IntersectionObserver and pause off-screen;
on phones / `saveData` / reduced motion, show the poster only. Text over video
must keep ≥ 4.5:1 contrast (add a scrim). Claude provides the Higgsfield prompts;
until clips arrive, sections ship with the poster-style static gradient and the
video slot ready.

## Rollout

Ship in small commits, each verified against the budget:
1. Baseline measurement + shared motion tokens.
2. Hero interaction + scroll exit.
3. Intro, headings, services, process, marquee, micro-interactions.
4. Video slots + posters; real clips when the user sends them.

## Calls made by Claude (user can override)

- Spring-based "push away" instead of a physics engine (no extra library, cheap).
- Process pin desktop-only, ~1.5 viewport heights.
- Video placement in Services and Contact; abstract content only.
- Video encoding/size targets above.
- Hover tilt and magnetic buttons desktop-only.

## Left to the builder

Exact spring constants, easing curves within the shared scale, pin lengths,
poster gradients, and how to structure the ScrollTrigger setup across
components — as long as the budget and anti-goals hold.

## Addendum — 2026-11-29 (user decisions after the lab comparison)

- **Hero:** the 3D tech-logo scene is removed (the globe already shows the stack). It is replaced by
  **particles that assemble the Qevora mark** (three.js `Points`, ~7,000 desktop / ~3,500 phone):
  dots fly in and settle into the logo, the pointer scatters them (tap on touch), scroll breaks the
  logo into dust. Same loading rules as before: a pre-rendered still first; the live scene only on
  idle with a hardware GPU and motion allowed; stops rendering off-screen.
- **Cursor effect:** not now — the user is choosing one separately.
- **FAQ:** becomes a **folder the questions float out of** (vanilla port of React Bits' FolderFloat,
  MIT; matter-js physics lazy-loaded once it opens). Opens when scrolled into view and shows the
  first answer; clicking a question shows its answer below. Without JS or with reduced motion the
  FAQ stays the plain question/answer list.
- Liquid-glass hero option was tried and not chosen.
