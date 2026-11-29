/**
 * Plays `video[data-accent]` only while ≥ 25 % on screen, pauses otherwise.
 * Never plays on phones, with Save-Data on, or for reduced motion — the poster stays.
 */
import { prefersReducedMotion } from '@/lib/motion';

export function initVideoAccents() {
  const videos = document.querySelectorAll<HTMLVideoElement>('video[data-accent]');
  if (!videos.length) return;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (window.matchMedia('(max-width: 767px)').matches || saveData || prefersReducedMotion()) return;

  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) v.play().catch(() => {}); // autoplay can still be refused — poster stays
        else v.pause();
      }),
    { threshold: 0.25 },
  );
  videos.forEach((v) => io.observe(v));
}
