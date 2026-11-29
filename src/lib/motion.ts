import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Desktop with a precise pointer — gates hover-only effects (tilt, magnetic, pins). */
export const isDesktopPointer = () => window.matchMedia('(min-width: 768px) and (pointer: fine)').matches;

/** One easing/duration scale so every animation on the site feels like the same system. */
export const motion = {
  ease: { out: 'power3.out', inOut: 'power3.inOut', expo: 'expo.out' },
  dur: { fast: 0.4, base: 0.8, slow: 1.2 },
} as const;

/** Lenis smooth scroll driven by GSAP's ticker so ScrollTrigger stays in sync. */
export function initSmoothScroll() {
  if (prefersReducedMotion()) return null;
  const lenis = new Lenis({ lerp: 0.1, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export { gsap, ScrollTrigger, SplitText };

/** Fade/slide in any element marked `data-reveal` as it scrolls into view. */
export function initReveals() {
  if (prefersReducedMotion()) return;
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) =>
      gsap.from(els, { y: 32, opacity: 0, duration: motion.dur.base, stagger: 0.08, ease: motion.ease.out, clearProps: 'all' }),
  });
}
