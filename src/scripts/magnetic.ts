/**
 * Magnetic buttons: elements marked `data-magnetic` ease a few pixels towards the pointer
 * and settle back when it leaves. Desktop pointers only; off for reduced motion.
 */
import { gsap, isDesktopPointer, motion, prefersReducedMotion } from '@/lib/motion';

const PULL = 0.3; // fraction of the pointer offset
const MAX = 8; // px

export function initMagnetic(selector = '[data-magnetic]') {
  if (!isDesktopPointer() || prefersReducedMotion()) return;
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: motion.dur.fast, ease: motion.ease.out });
    const y = gsap.quickTo(el, 'y', { duration: motion.dur.fast, ease: motion.ease.out });
    const clamp = gsap.utils.clamp(-MAX, MAX);
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x(clamp((e.clientX - (r.left + r.width / 2)) * PULL));
      y(clamp((e.clientY - (r.top + r.height / 2)) * PULL));
    });
    el.addEventListener('pointerleave', () => {
      x(0);
      y(0);
    });
  });
}
