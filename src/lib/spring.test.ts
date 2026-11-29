import { describe, expect, it } from 'vitest';
import { repel, stepSpring } from './spring';

describe('stepSpring', () => {
  it('settles at the target within two seconds', () => {
    let s = { x: 1, v: 0 };
    for (let i = 0; i < 120; i++) s = stepSpring(s, 0, 120, 14, 1 / 60);
    expect(Math.abs(s.x)).toBeLessThan(0.01);
  });
  it('moves toward the target on the first step', () => {
    const s = stepSpring({ x: 1, v: 0 }, 0, 120, 14, 1 / 60);
    expect(s.x).toBeLessThan(1);
    expect(s.v).toBeLessThan(0);
  });
});

describe('repel', () => {
  it('is full strength at the pointer', () => expect(repel(0, 1, 2)).toBe(2));
  it('is zero at and beyond the radius', () => {
    expect(repel(1, 1, 2)).toBe(0);
    expect(repel(3, 1, 2)).toBe(0);
  });
  it('falls off quadratically', () => expect(repel(0.5, 1, 2)).toBe(0.5));
});
