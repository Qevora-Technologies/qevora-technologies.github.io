# A-grade Motion Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lusion/gsap.com-inspired motion (interactive hero, tech-stack globe, choreographed sections, video slots) on the QevoraTech one-pager without breaking the performance budget.

**Architecture:** Pure maths (sphere placement, projection, springs) lives in small TS modules unit-tested with Vitest. DOM/WebGL wiring lives in `src/scripts/*` and component `<script>` blocks, verified by `astro check`, build, a browser pass and Lighthouse. All motion goes through `src/lib/motion.ts` (shared tokens + `prefersReducedMotion`).

**Tech Stack:** Astro 7, Tailwind 4, three.js 0.187, GSAP 3.15 (ScrollTrigger, SplitText), Lenis, simple-icons, Vitest (new dev dep).

**Spec:** `docs/superpowers/specs/2026-11-29-a-grade-motion-upgrade-design.md`

## Global Constraints

- White background permanent; use colour tokens from `src/styles/global.css`, never raw hex in components (brand hexes from simple-icons data are the exception — they are data).
- No React/R3F client islands; no new animation libraries (Vitest is test-only).
- Every effect checks `prefersReducedMotion()` and has a static fallback.
- No custom cursor, sound, blocking loader, or scroll-speed changes.
- Hover tilt, magnetic buttons, Process pin: desktop only (`(min-width: 768px) and (pointer: fine)`).
- Budget (Lighthouse mobile, production build): LCP ≤ 2.5 s, CLS ≤ 0.05, TBT ≤ 200 ms, Performance ≥ 90, initial JS ≤ baseline + 25 KB gz; three.js stays lazy on idle.
- Video: ≤ 1.5 MB each, `muted loop playsinline preload="none"`, poster; poster only on phones / `saveData` / reduced motion.
- No `uppercase` labels anywhere.

## Review Focus

1. **Vertical swipe on the globe or hero on a phone** must scroll the page, not get swallowed — `touch-action: pan-y`; check by hand on a 390 px touch viewport.
2. **Resize / orientation change mid-scroll** — ScrollTrigger pins and globe radius must recompute (`ScrollTrigger.refresh` on resize; globe reads container size each layout). Test in Task 6/7 browser pass.
3. **Reduced motion** — page fully readable, globe static with working filter, Process not pinned, no video playback. Check with DevTools emulation in Task 9.
4. **Keyboard users** — filter buttons focusable with `aria-pressed`; globe items in DOM order as a list; focus on an item pops it out like hover (Task 4 test `focusing an item pops it`).
5. **Slow device / WebGL failure** — if `WebGLRenderer` throws, hero shows nothing broken: catch in `index.astro` loader and leave the container empty (Task 5).

---

### Task 1: Baseline, test runner, motion tokens

**Files:**
- Modify: `package.json` (add `vitest` devDependency, `"test": "vitest run"`)
- Modify: `src/lib/motion.ts`
- Create: `src/lib/motion.test.ts`
- Create: `docs/perf/2026-11-29-baseline.md`

**Interfaces:**
- Produces: `motion` = `{ ease: { out: 'power3.out', inOut: 'power3.inOut', expo: 'expo.out' }, dur: { fast: 0.4, base: 0.8, slow: 1.2 } } as const`; `isDesktopPointer(): boolean` (matches `(min-width: 768px) and (pointer: fine)`).

- [ ] **Step 1:** `npm run build && npx astro preview` then run Lighthouse mobile (`npx lighthouse http://localhost:4321 --form-factor=mobile --only-categories=performance --output=json`) 3 times; record median LCP/CLS/TBT/score and gzipped initial JS (sum of `dist/client/_astro/*.js` loaded on first paint, excluding the lazy hero3d chunk) in `docs/perf/2026-11-29-baseline.md`.
- [ ] **Step 2:** Install vitest; write `motion.test.ts`: `expect(motion.dur.base).toBe(0.8)`, `expect(motion.ease.out).toBe('power3.out')`.
- [ ] **Step 3:** `npm test` → FAIL (motion not exported).
- [ ] **Step 4:** Add `motion` and `isDesktopPointer` to `src/lib/motion.ts`; switch `initReveals` to use `motion` tokens.
- [ ] **Step 5:** `npm test` → PASS; `npm run check` → 0 errors.
- [ ] **Step 6:** Commit `chore: perf baseline, vitest and shared motion tokens`.

### Task 2: Section heading label beside title

**Files:**
- Modify: `src/components/SectionHeading.astro`
- Modify: `src/pages/index.astro:19` (hero tagline: drop `uppercase tracking-widest`, `text-base sm:text-lg`)

- [ ] **Step 1:** Layout: `<header>` becomes `md:grid md:grid-cols-[minmax(9rem,auto)_1fr] md:gap-x-10`, label `<p>` = `font-display text-lg sm:text-xl text-muted pt-2` (no `uppercase`, no `tracking-widest`, no `font-mono`), title and intro in the right column. `center` variant (FAQ) keeps stacking: label above title, centred.
- [ ] **Step 2:** `grep -rn "uppercase" src` → no matches.
- [ ] **Step 3:** `npm run check`; browser at 1280 px and 390 px: label left of title on desktop, above on mobile; FAQ centred.
- [ ] **Step 4:** Commit `style: section labels beside headings, no all-caps`.

### Task 3: Globe maths (pure, tested)

**Files:**
- Create: `src/lib/globe.ts`
- Create: `src/lib/globe.test.ts`

**Interfaces:**
- Produces:
  - `type Vec3 = { x: number; y: number; z: number }`
  - `fibonacciSphere(n: number): Vec3[]` — unit vectors, evenly spread.
  - `rotate(p: Vec3, rx: number, ry: number): Vec3` — rotate about X then Y (radians).
  - `project(p: Vec3, radius: number, perspective: number): { x: number; y: number; scale: number; depth: number }` — `scale = perspective / (perspective - p.z * radius)`, `depth` = `(p.z + 1) / 2` in 0..1 (1 = front).

- [ ] **Step 1: Tests**
  - `fibonacciSphere(26)` has length 26 and every point has `|p| ≈ 1` (1e-9).
  - Minimum pairwise distance of `fibonacciSphere(26)` > 0.5 (no clustering).
  - `rotate({x:0,y:0,z:1}, 0, Math.PI/2)` ≈ `{x:1,y:0,z:0}`.
  - `project({x:0,y:0,z:1}, 200, 600).scale > 1` and `.depth === 1`; back point `z:-1` → `scale < 1`, `depth === 0`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement (golden-angle Fibonacci: `y = 1 - (2i+1)/n`, `r = sqrt(1-y²)`, `θ = i·π(3-√5)`).
- [ ] **Step 4:** `npm test` → PASS. Commit `feat: globe sphere maths`.

### Task 4: Tech stack globe component

**Files:**
- Modify: `src/data/stack.ts` (StackItem gains `hex: string`; AWS → `'FF9900'`; groups gain `key: 'languages' | 'frameworks' | 'tools'`)
- Modify: `src/components/sections/TechStack.astro` (replace marquee markup/styles/script entirely)
- Create: `src/scripts/globe.ts`
- Create: `src/scripts/globe.test.ts` (Vitest + `happy-dom` environment for this file)

**Interfaces:**
- Consumes: `fibonacciSphere`, `rotate`, `project` (Task 3); `gsap`, `prefersReducedMotion` (motion.ts).
- Produces: `mountGlobe(root: HTMLElement): () => void`. Markup contract it reads:
  - `root` = `[data-globe]`, contains `ul > li[data-globe-item][data-group][style="--brand:#hex"]` each with `<svg>` logo and `<span>` name, tab-focusable (`tabindex="0"`).
  - Filter buttons `button[data-globe-filter="languages|frameworks|tools"]` with `aria-pressed`.
  - Active/popped items get `data-active="true"`; root gets `data-filter="<key>"` when a filter is on.

- [ ] **Step 1: Tests (happy-dom, reduced-motion stubbed true so no rAF)**
  - `clicking a filter sets aria-pressed and activates only that group`: click Languages → its button `aria-pressed="true"`, all `[data-group=languages]` items `data-active="true"`, others not.
  - `clicking the same filter again clears it`: second click → `aria-pressed="false"`, no item active, `root.dataset.filter` undefined.
  - `switching filters deactivates the previous group`.
  - `focusing an item pops it`: `focus` event → that item `data-active="true"`; `blur` clears it (when no filter).
  - Cleanup function removes listeners (click after cleanup changes nothing).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `mountGlobe`:
  - Positions from `fibonacciSphere(items.length)`; radius = `min(root.clientWidth, 560) * 0.42` recomputed via ResizeObserver.
  - Per frame (GSAP ticker, only while IntersectionObserver says visible): auto-spin `ry += 0.12 rad/s`; damp toward pointer offset (`±0.5 rad` Y, `±0.3 rad` X); drag adds velocity with friction 0.92/frame; write `transform: translate3d(x,y,0) scale(s)`, `opacity: 0.35 + 0.65·depth`, `z-index: round(depth·100)` via `gsap.quickSetter`.
  - Pop-out (hover, focus, tap, or filter): CSS on `[data-active=true]` → colour `var(--brand)`, `scale` ×1.35, `z-index` 200; root with any active item dims the rest to `opacity .45`.
  - Pointer drag only on horizontal intent; root CSS `touch-action: pan-y`.
  - Reduced motion: no ticker; render one static frame; filter/focus still work.
- [ ] **Step 4:** Astro markup: SectionHeading kept; filter row (`Languages · Frameworks · Tools`) above globe; globe container `aspect-square max-w-[560px] mx-auto`; `<script>` calls `mountGlobe` on each `[data-globe]`.
- [ ] **Step 5:** `npm test` → PASS; `npm run check` → 0 errors.
- [ ] **Step 6:** Browser pass, desktop + 390 px touch emulation: spins, follows cursor, drag inertia, hover pops in brand colour, filter toggles, vertical swipe scrolls page, resize keeps it centred.
- [ ] **Step 7:** Commit `feat: interactive tech stack globe with group filter`.

### Task 5: Hero spring interaction + hover colour

**Files:**
- Create: `src/lib/spring.ts`, `src/lib/spring.test.ts`
- Modify: `src/scripts/hero3d.ts`
- Modify: `src/pages/index.astro` (loader `try/catch` around `mount`)

**Interfaces:**
- Produces: `stepSpring(s: { x: number; v: number }, target: number, k: number, damping: number, dt: number): { x: number; v: number }` (semi-implicit Euler); `repel(distance: number, radius: number, strength: number): number` → `strength·(1 - d/r)²` for `d < r`, else 0.
- `mount(container)` return type changes to `{ destroy(): void; setProgress(p: number): void }` (setProgress body in Task 6; no-op here).

- [ ] **Step 1: Tests:** spring from `x=1,v=0` toward 0 with `k=120, damping=14`, 120 steps of `1/60` → `|x| < 0.01`; `repel(0, 1, 2) === 2`; `repel(1, 1, 2) === 0`; `repel(0.5,1,2) === 0.5`.
- [ ] **Step 2:** `npm test` → FAIL; implement; PASS.
- [ ] **Step 3:** In hero3d: raycast pointer onto z=0 plane each frame; per logo, push offset away from pointer by `repel(dist, 1.6, 0.6)` and spring back (`k=120, damping=14`); logo nearest the pointer within 1.2 units gets wave intensity forced to 1 (brand colour). Touch: `pointerdown` sets pointer for 600 ms then releases. Canvas `touch-action: pan-y`. Update aria-label unchanged.
- [ ] **Step 4:** Loader in index.astro: `try { handle = mount(host) } catch { host.remove() }`.
- [ ] **Step 5:** `npm run check`; browser: logos dodge cursor and settle, hovered logo turns brand colour, tap works on touch emulation, no console errors.
- [ ] **Step 6:** Commit `feat: hero logos react to cursor and touch`.

### Task 6: Hero scroll exit + intro timeline

**Files:**
- Modify: `src/scripts/hero3d.ts` (`setProgress`)
- Modify: `src/pages/index.astro` (intro timeline + ScrollTrigger)
- Modify: `src/components/sections/Navbar.astro` (add `data-intro` hook only)

**Interfaces:**
- Consumes: `mount()` handle from Task 5; `motion` tokens.

- [ ] **Step 1:** `setProgress(p)` (0..1, clamped): camera z `9 → 13`, logos spread `×(1 + 0.6p)`, root opacity via material `opacity` (transparent) `1 → 0`, render one frame if loop is stopped. LITE: skip spread, only fade+scale.
- [ ] **Step 2:** index.astro: ScrollTrigger `{ trigger: hero section, start: 'top top', end: 'bottom top', scrub: true, onUpdate: s => handle?.setProgress(s.progress) }`, created after mount resolves.
- [ ] **Step 3:** Intro timeline ≤ 1.6 s: `[data-intro]` nav `y:-20, opacity:0` → headline chars (existing) → `.hero-sub, .hero-cta`. Text stays in HTML; nothing hidden before JS (use `gsap.from` only after script runs; no CSS that hides content initially).
- [ ] **Step 4:** Browser: scroll down from top → scene recedes and fades smoothly into Services; scroll back up restores; reload mid-page works; resize then scroll still correct. Lighthouse spot check: CLS ≤ 0.05.
- [ ] **Step 5:** Commit `feat: hero scroll exit and intro sequence`.

### Task 7: Section choreography — headings, services, process

**Files:**
- Modify: `src/components/SectionHeading.astro` (script: SplitText line mask reveal)
- Modify: `src/components/sections/Services.astro`
- Modify: `src/components/sections/Process.astro`

**Interfaces:**
- Consumes: `motion`, `isDesktopPointer`, `prefersReducedMotion`.
- `data-heading-reveal` attribute on heading `<h2>` replaces `data-reveal` on the header.

- [ ] **Step 1:** Headings: `SplitText.create(h2, { type: 'lines', mask: 'lines' })`, `from { yPercent: 100, duration: motion.dur.slow, ease: motion.ease.expo, stagger: 0.08 }`, ScrollTrigger `start: 'top 85%', once: true`. Label + intro fade after. Re-split on resize via SplitText `autoSplit`.
- [ ] **Step 2:** Services: cards `from { y: 40, scale: 0.97, opacity: 0, stagger: 0.07 }` via `ScrollTrigger.batch`; desktop tilt with `gsap.quickTo` on `rotationX/rotationY` max 4°, `transformPerspective: 800`, reset on leave.
- [ ] **Step 3:** Process: `gsap.matchMedia()` — `(min-width: 768px)`: pin `#process`, `end: '+=150%'`, scrub timeline: line `scaleX 0→1`, each step's number circle fills (`bg-fg text-bg`) and text goes `opacity .35 → 1` in sequence. Mobile: steps keep `data-reveal`. Reduced motion: nothing pinned.
- [ ] **Step 4:** Browser 1280 px + 390 px + reduced-motion emulation: headings reveal once, cards stagger, tilt desktop only, Process pins ~1.5 screens on desktop only, all text readable with reduced motion.
- [ ] **Step 5:** Commit `feat: heading reveals, service cards and pinned process`.

### Task 8: Magnetic CTAs + consistent hovers

**Files:**
- Create: `src/scripts/magnetic.ts`
- Modify: `src/layouts/Base.astro` (init), `src/pages/index.astro`, `src/components/sections/Contact.astro`, `src/components/sections/Navbar.astro` (add `data-magnetic` to primary CTAs and project-form buttons)

**Interfaces:**
- Produces: `initMagnetic(selector = '[data-magnetic]'): void` — desktop pointer only; element moves `0.3 × offset` toward pointer, max 8 px, `quickTo` duration `motion.dur.fast`, eases back on leave.

- [ ] **Step 1:** Implement; skip when `!isDesktopPointer() || prefersReducedMotion()`.
- [ ] **Step 2:** Browser: buttons pull slightly and return; no effect in touch emulation; focus ring still visible.
- [ ] **Step 3:** Commit `feat: magnetic primary buttons`.

### Task 9: Video slots (Higgsfield-ready) + prompts

**Files:**
- Create: `src/components/VideoAccent.astro`
- Create: `src/scripts/video-accent.ts`
- Create: `public/media/README.md` (encoding commands)
- Create: `docs/higgsfield-prompts.md`
- Modify: `src/components/sections/Services.astro`, `src/components/sections/Contact.astro` (header band backdrop)

**Interfaces:**
- `VideoAccent` props: `{ mp4?: string; webm?: string; poster?: string; class?: string }`. With no `mp4`, renders a token-based soft gradient placeholder (`from-surface via-bg to-surface`) — the shipped state until clips arrive.
- `initVideoAccents()`: plays `video[data-accent]` when ≥ 25 % visible, pauses otherwise; never plays when `(max-width: 767px)`, `navigator.connection?.saveData`, or reduced motion (poster stays).

- [ ] **Step 1:** Component + script; scrim layer guarantees text contrast ≥ 4.5:1.
- [ ] **Step 2:** `public/media/README.md`: ffmpeg commands → `-c:v libx264 -crf 28 -preset slow -an -movflags +faststart -vf scale=1280:-2` and `-c:v libvpx-vp9 -crf 38 -b:v 0 -an`, poster `-frames:v 1` → AVIF/WebP; check each file ≤ 1.5 MB.
- [ ] **Step 3:** `docs/higgsfield-prompts.md`: 2 prompts (Services: slow abstract frosted-glass/light ribbons on white, 6 s seamless loop, no text/people/products; Contact: calm soft-gradient light drift, same rules) + optional Why-us.
- [ ] **Step 4:** `npm run check`; browser: placeholders render, no layout shift, text readable.
- [ ] **Step 5:** Commit `feat: video accent slots ready for Higgsfield clips`.

### Task 10: Budget verification + deploy

**Files:**
- Create: `docs/perf/2026-11-29-after.md`

- [ ] **Step 1:** `npm test && npm run build` → all pass, 0 check errors.
- [ ] **Step 2:** Lighthouse mobile ×3 on preview (same command as Task 1); record medians and initial JS vs baseline. Must meet every Global Constraints budget line; if not, fix (likely suspects: SplitText on many headings, globe ticker, hero chunk timing) before continuing.
- [ ] **Step 3:** Reduced-motion and keyboard pass (Review Focus 3 and 4).
- [ ] **Step 4:** Commit `docs: perf after motion upgrade`; ask the user before `git push` (push deploys to production).
