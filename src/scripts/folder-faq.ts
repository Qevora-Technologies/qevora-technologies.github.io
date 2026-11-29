/**
 * FAQ as a folder the questions float out of (vanilla port of React Bits' FolderFloat, MIT).
 * Opens when scrolled into view and shows the first answer; choosing a question shows its answer.
 * Once the pills land, a zero-gravity matter-js world (lazy-loaded) lets them drift and be thrown.
 * Reduced motion (and no JS) keep the plain question/answer list.
 */
import { jitter, layoutPills, type PillPos } from '@/lib/folder-layout';
import { prefersReducedMotion } from '@/lib/motion';

const PAD = 28, DRAG_MIN = 4, ZONE_PAD = 8, CHAR = 6.8;

export function mountFolderFaq(section: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {}; // keep the plain list
  const root = section.querySelector<HTMLElement>('.folder-float')!;
  const list = section.querySelector<HTMLElement>('[data-faq-list]')!;
  const stage = section.querySelector<HTMLElement>('[data-faq-stage]')!;
  const answer = section.querySelector<HTMLElement>('[data-faq-answer]')!;
  const answerQ = answer.querySelector<HTMLElement>('[data-q]')!;
  const answerA = answer.querySelector<HTMLElement>('[data-a]')!;
  const trigger = root.querySelector<HTMLButtonElement>('.folder-float__trigger')!;
  const anchor = root.querySelector<HTMLElement>('.folder-float__items')!;
  const pills = [...root.querySelectorAll<HTMLButtonElement>('.folder-float__item')];
  const n = pills.length;

  list.hidden = true;
  stage.hidden = false;
  const ac = new AbortController();
  const signal = ac.signal;

  const narrow = () => window.matchMedia('(max-width: 640px)').matches;
  const spread = () => (narrow() ? Math.min(170, (section.clientWidth - 32) / 2) : 340);
  const lift = 26, tilt = 7, openMs = 520, stagger = 45;
  let pos: PillPos[] = [];
  let open = false;

  const place = () => {
    const sp = spread();
    root.style.setProperty('--ff-spread', `${sp}px`);
    pos = layoutPills(pills.map((p) => p.offsetWidth || PAD + (p.textContent?.trim().length ?? 10) * CHAR), sp, lift, tilt);
    pills.forEach((p, i) => {
      p.style.setProperty('--x', `${pos[i].x.toFixed(1)}px`);
      p.style.setProperty('--y', `${pos[i].y.toFixed(1)}px`);
      p.style.setProperty('--r', `${pos[i].r.toFixed(2)}deg`);
    });
    // reserve room above the folder for the cloud
    const rows = Math.max(...pos.map((p) => -p.y)) + 40;
    stage.style.paddingTop = `${rows}px`;
  };

  // ---- physics (lazy) ----
  type W = { engine: any; bodies: any[]; sizes: { w: number; h: number }[]; raf: number; last: number; t0: number; drag: any; zone: any; M: any };
  const w: W = { engine: null, bodies: [], sizes: [], raf: 0, last: 0, t0: 0, drag: null, zone: null, M: null };
  let liveTimer = 0;

  const stopPhysics = () => {
    clearTimeout(liveTimer);
    cancelAnimationFrame(w.raf);
    if (w.engine) {
      const { Composite, Engine } = w.M;
      Composite.clear(w.engine.world, false, true);
      Engine.clear(w.engine);
      w.engine = null;
    }
    w.bodies = [];
    w.drag = null;
    delete root.dataset.live;
  };

  const startPhysics = async () => {
    if (w.engine || !open) return;
    w.M ??= (await import('matter-js')).default;
    if (!open) return;
    const { Bodies, Body, Composite, Engine } = w.M;
    const engine = Engine.create({ gravity: { x: 0, y: 0 } });
    w.engine = engine;
    w.sizes = pills.map((el) => ({ w: el.offsetWidth, h: el.offsetHeight }));
    const ys = pos.map((p) => p.y);
    const sp = spread();
    const zone = { left: -sp - ZONE_PAD, right: sp + ZONE_PAD, top: Math.min(...ys) - ZONE_PAD, bottom: -lift + Math.max(...w.sizes.map((s) => s.h)) };
    w.zone = zone;
    w.bodies = pills.map((_, i) => {
      const { w: bw, h: bh } = w.sizes[i];
      const b = Bodies.rectangle(pos[i].x, pos[i].y + bh / 2, bw, bh, {
        chamfer: { radius: Math.min(bh / 2 - 1, 16) },
        restitution: 0.55,
        friction: 0,
        frictionAir: 0.08,
        inertia: Infinity,
      });
      b.plugin = { phase: jitter(i) * Math.PI * 2 };
      return b;
    });
    const T = 80;
    const cx = (zone.left + zone.right) / 2, cy = (zone.top + zone.bottom) / 2;
    const ww = zone.right - zone.left + 2 * T, hh = zone.bottom - zone.top + 2 * T;
    Composite.add(engine.world, [
      ...w.bodies,
      Bodies.rectangle(cx, zone.top - T / 2, ww, T, { isStatic: true }),
      Bodies.rectangle(cx, zone.bottom + T / 2, ww, T, { isStatic: true }),
      Bodies.rectangle(zone.left - T / 2, cy, T, hh, { isStatic: true }),
      Bodies.rectangle(zone.right + T / 2, cy, T, hh, { isStatic: true }),
    ]);
    root.dataset.live = '';
    w.last = 0;
    w.t0 = performance.now();
    const tick = (now: number) => {
      if (!w.engine) return;
      const dt = w.last ? Math.min(32, now - w.last) : 16;
      w.last = now;
      const t = (now - w.t0) / 1000;
      const k = 0.5 * 0.00005 * Math.min(1, t / 2);
      w.bodies.forEach((b, i) => {
        if (w.drag?.i === i) return;
        const ph = b.plugin.phase;
        Body.applyForce(b, b.position, { x: Math.sin(t * 0.9 + ph) * k * b.mass, y: Math.cos(t * 1.3 + ph * 1.7) * k * b.mass });
      });
      Engine.update(w.engine, dt);
      w.bodies.forEach((b, i) => {
        pills[i].style.setProperty('--x', `${b.position.x.toFixed(1)}px`);
        pills[i].style.setProperty('--y', `${(b.position.y - w.sizes[i].h / 2).toFixed(1)}px`);
      });
      w.raf = requestAnimationFrame(tick);
    };
    w.raf = requestAnimationFrame(tick);
  };

  const setOpen = (next: boolean) => {
    if (open === next) return;
    open = next;
    trigger.setAttribute('aria-expanded', String(open));
    pills.forEach((p) => {
      p.tabIndex = open ? 0 : -1;
      p.setAttribute('aria-hidden', String(!open));
    });
    if (open) {
      root.dataset.open = '';
      clearTimeout(liveTimer);
      liveTimer = window.setTimeout(startPhysics, openMs + (n - 1) * stagger + 80);
    } else {
      stopPhysics();
      place();
      delete root.dataset.open;
    }
  };

  const pick = (i: number) => {
    pills.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i)));
    pills[i].dataset.pop = '';
    setTimeout(() => delete pills[i].dataset.pop, 320);
    answerQ.textContent = pills[i].dataset.q ?? '';
    answerA.textContent = pills[i].dataset.a ?? '';
    delete answer.dataset.show;
    void answer.offsetWidth; // restart the fade-in
    answer.dataset.show = '';
  };

  // drag / click
  const at = (e: PointerEvent) => {
    const r = anchor.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  pills.forEach((el, i) => {
    el.addEventListener('pointerdown', (e: PointerEvent) => {
      if (!w.engine || e.button !== 0) return;
      const b = w.bodies[i];
      const p = at(e);
      w.drag = { i, id: e.pointerId, dx: b.position.x - p.x, dy: b.position.y - p.y, sx: e.clientX, sy: e.clientY, moved: false };
      el.setPointerCapture(e.pointerId);
    }, { signal });
    el.addEventListener('pointermove', (e: PointerEvent) => {
      const d = w.drag;
      if (!d || d.i !== i || d.id !== e.pointerId) return;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) >= DRAG_MIN) {
        d.moved = true;
        el.dataset.drag = '';
      }
      if (!d.moved) return;
      const { Body } = w.M;
      const b = w.bodies[i];
      const { w: bw, h: bh } = w.sizes[i];
      const z = w.zone;
      const p = at(e);
      const x = Math.min(z.right - bw / 2, Math.max(z.left + bw / 2, p.x + d.dx));
      const y = Math.min(z.bottom - bh / 2, Math.max(z.top + bh / 2, p.y + d.dy));
      Body.setVelocity(b, { x: (x - b.position.x) * 0.6, y: (y - b.position.y) * 0.6 });
      Body.setPosition(b, { x, y });
    }, { signal });
    const up = (e: PointerEvent) => {
      const d = w.drag;
      if (!d || d.i !== i || d.id !== e.pointerId) return;
      w.drag = null;
      delete el.dataset.drag;
      if (!d.moved && e.type === 'pointerup') pick(i);
    };
    el.addEventListener('pointerup', up, { signal });
    el.addEventListener('pointercancel', up, { signal });
    el.addEventListener('click', (e) => {
      if (!w.engine || e.detail === 0) pick(i); // before physics, and keyboard
    }, { signal });
  });
  trigger.addEventListener('click', () => setOpen(!open), { signal });
  root.addEventListener('keydown', (e) => e.key === 'Escape' && open && setOpen(false), { signal });

  place();
  document.fonts?.ready.then(() => !open && place());
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => !open && place()) : null;
  ro?.observe(section);
  // Open when it scrolls into view, and show the first answer.
  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          ([e]) => {
            if (!e.isIntersecting) return;
            setOpen(true);
            pick(0);
            io?.disconnect();
          },
          { threshold: 0.4 },
        )
      : null;
  io?.observe(root);

  return () => {
    ac.abort();
    ro?.disconnect();
    io?.disconnect();
    stopPhysics();
  };
}
