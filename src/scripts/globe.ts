/**
 * Tech-stack globe: DOM items placed on a sphere and moved with CSS transforms.
 *
 * - Slow auto-spin, turns towards the pointer, drag (mouse or finger) spins it with inertia.
 * - Hover / focus / tap pops an item out (brand colour via CSS, larger, in front).
 * - Filter buttons (`[data-globe-filter]`) pop out a whole group; clicking again clears it.
 * - Animates only while on screen; reduced motion renders static frames on change only.
 *
 * Markup contract: `root` = `[data-globe]` containing `[data-globe-item][data-group]` elements
 * (absolutely positioned at the centre). Filter buttons live in the same `<section>`.
 */
import { fibonacciSphere, project, rotate } from '@/lib/globe';
import { gsap, prefersReducedMotion } from '@/lib/motion';

const SPIN_SPEED = 0.12; // rad/s
const FOLLOW_Y = 0.5; // max extra turn towards the pointer (rad)
const FOLLOW_X = 0.3;
const FRICTION = 0.92; // per 60fps frame, for drag inertia
const DRAG_RAD_PER_PX = 0.006;
const POP_SCALE = 0.35;

/** Pointer position relative to a box, as -1..1 on each axis (clamped; +y down). */
export function followTarget(clientX: number, clientY: number, r: { left: number; top: number; width: number; height: number }) {
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  return {
    x: clamp(((clientX - r.left) / r.width) * 2 - 1) || 0,
    y: clamp(((clientY - r.top) / r.height) * 2 - 1) || 0,
  };
}

export function mountGlobe(root: HTMLElement): () => void {
  const reduced = prefersReducedMotion();
  const scope = root.closest('section') ?? document;
  const items = [...root.querySelectorAll<HTMLElement>('[data-globe-item]')];
  const filters = [...scope.querySelectorAll<HTMLButtonElement>('[data-globe-filter]')];
  const base = fibonacciSphere(items.length);
  const pop = items.map(() => 0); // eased 0..1 per item

  let radius = 0;
  let spin = 0; // auto-spin + drag angle (Y)
  let followX = 0, followY = 0; // current pointer-follow offsets
  let targetX = 0, targetY = 0; // pointer-follow targets
  let velocity = 0; // rad/s from drag
  let dragging: { id: number; x: number; t: number; moved: number } | null = null;
  let hovered: HTMLElement | null = null;
  let pointerFocus = false; // focus caused by a mouse/touch press — don't treat it as keyboard focus
  let filter: string | null = null;
  let running = false;

  const isActive = (el: HTMLElement) => el === hovered || (filter !== null && el.dataset.group === filter);

  const render = (snap = false) => {
    const anyActive = hovered !== null || filter !== null;
    const perspective = radius * 4;
    items.forEach((el, i) => {
      const active = isActive(el);
      pop[i] = snap ? Number(active) : pop[i] + (Number(active) - pop[i]) * 0.18;
      const p = project(rotate(base[i], followX, spin + followY), radius, perspective);
      const s = p.scale * (1 + POP_SCALE * pop[i]);
      const dim = anyActive && !active ? 0.3 : 1;
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
      el.style.opacity = String(Math.max(0.12, (0.35 + 0.65 * p.depth) * dim + 0.5 * pop[i]).toFixed(3));
      el.style.zIndex = String(Math.round(p.depth * 100) + (active ? 200 : 0));
    });
  };

  const sync = () => {
    items.forEach((el) => (isActive(el) ? (el.dataset.active = 'true') : delete el.dataset.active));
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.globeFilter === filter)));
    if (filter) root.dataset.filter = filter;
    else delete root.dataset.filter;
    if (!running) render(true);
  };

  const tick = (_time: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (!dragging) {
      velocity *= Math.pow(FRICTION, dt * 60);
      spin += (SPIN_SPEED + velocity) * dt;
    }
    const k = 1 - Math.exp(-3 * dt);
    followX += (targetX - followX) * k;
    followY += (targetY - followY) * k;
    render();
  };

  const start = () => {
    if (running || reduced) return;
    running = true;
    gsap.ticker.add(tick);
  };
  const stop = () => {
    running = false;
    gsap.ticker.remove(tick);
  };

  const layout = () => {
    radius = Math.min(root.clientWidth, 560) * 0.4;
    if (!running) render(true);
  };

  // ---- events ----
  const itemFrom = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>('[data-globe-item]') ?? null;

  const onFilter = (e: Event) => {
    const key = (e.currentTarget as HTMLButtonElement).dataset.globeFilter ?? null;
    filter = filter === key ? null : key;
    sync();
  };
  const onOver = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || dragging) return;
    hovered = itemFrom(e);
    sync();
  };
  const onLeave = () => {
    targetX = targetY = 0;
    if (hovered && (pointerFocus || document.activeElement !== hovered)) {
      hovered = null;
      sync();
    }
  };
  const onFocusIn = (e: FocusEvent) => {
    if (pointerFocus) return; // a press focuses the item too; only keyboard focus pops it
    hovered = itemFrom(e);
    sync();
  };
  const onKeyDown = () => (pointerFocus = false);
  const onFocusOut = () => {
    hovered = null;
    sync();
  };
  const onDown = (e: PointerEvent) => {
    pointerFocus = true;
    dragging = { id: e.pointerId, x: e.clientX, t: e.timeStamp, moved: 0 };
    velocity = 0;
  };
  const onMove = (e: PointerEvent) => {
    if (!running && !dragging) return; // off-screen (or reduced motion): nothing to follow
    if (running && e.pointerType === 'mouse' && !dragging) {
      const r = root.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      const t = inside ? followTarget(e.clientX, e.clientY, r) : { x: 0, y: 0 }; // only near the globe
      targetY = t.x * FOLLOW_Y;
      targetX = t.y * FOLLOW_X;
    }
    if (!dragging || e.pointerId !== dragging.id) return;
    const dx = e.clientX - dragging.x;
    const dt = Math.max((e.timeStamp - dragging.t) / 1000, 1 / 120);
    spin += dx * DRAG_RAD_PER_PX;
    velocity = (dx * DRAG_RAD_PER_PX) / dt - SPIN_SPEED;
    dragging.moved += Math.abs(dx);
    dragging.x = e.clientX;
    dragging.t = e.timeStamp;
    if (reduced) render(true);
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const wasTap = dragging.moved < 6;
    dragging = null;
    if (e.pointerType === 'mouse') {
      // Hover follows whatever is under the mouse now (not the item the drag started on).
      hovered = root.contains(e.target as Node) ? itemFrom(e) : null;
      sync();
    } else if (wasTap) {
      const item = itemFrom(e);
      hovered = item && item !== hovered ? item : null; // tap toggles
      sync();
    }
  };
  const onCancel = () => {
    dragging = null; // browser took over (vertical scroll)
  };

  filters.forEach((b) => b.addEventListener('click', onFilter));
  root.addEventListener('pointerover', onOver);
  root.addEventListener('pointerleave', onLeave);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  root.addEventListener('pointerdown', onDown);
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(layout) : null;
  ro?.observe(root);
  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()))
      : null;
  io?.observe(root);
  root.dataset.live = 'true'; // switches CSS from the no-JS list to sphere positioning
  layout();
  sync();

  return () => {
    stop();
    ro?.disconnect();
    io?.disconnect();
    filters.forEach((b) => b.removeEventListener('click', onFilter));
    root.removeEventListener('pointerover', onOver);
    root.removeEventListener('pointerleave', onLeave);
    root.removeEventListener('focusin', onFocusIn);
    root.removeEventListener('focusout', onFocusOut);
    root.removeEventListener('pointerdown', onDown);
    document.removeEventListener('keydown', onKeyDown);
    delete root.dataset.live;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
}
