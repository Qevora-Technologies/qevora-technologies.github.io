/** Tiny spring helpers for pointer-reactive motion (no physics engine needed). */

/** One semi-implicit Euler step of a damped spring pulling `s.x` towards `target`. */
export function stepSpring(s: { x: number; v: number }, target: number, k: number, damping: number, dt: number) {
  const v = s.v + (-k * (s.x - target) - damping * s.v) * dt;
  return { x: s.x + v * dt, v };
}

/** Push strength at `distance` from the pointer: `strength·(1 − d/r)²` inside `radius`, else 0. */
export function repel(distance: number, radius: number, strength: number) {
  if (distance >= radius) return 0;
  const f = 1 - distance / radius;
  return strength * f * f;
}
