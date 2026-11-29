import { describe, expect, it } from 'vitest';
import { filledPixels, homesFromPixels, stepParticles } from './particles';

// 4×2 RGBA image: only pixels (1,0) and (2,1) are opaque.
const img = new Uint8ClampedArray(4 * 2 * 4);
img[(0 * 4 + 1) * 4 + 3] = 255;
img[(1 * 4 + 2) * 4 + 3] = 255;

describe('filledPixels', () => {
  it('returns x,y pairs of opaque pixels', () => expect(filledPixels(img, 4, 2, 1)).toEqual([1, 0, 2, 1]));
  it('skips by step', () => expect(filledPixels(img, 4, 2, 2)).toEqual([]));
});

describe('homesFromPixels', () => {
  it('centres the shape and scales pixels to units, +y up', () => {
    const rand = () => 0; // always pick the first pixel, no jitter
    const h = homesFromPixels([1, 0, 2, 1], 2, 4, 2, 0.5, rand);
    expect(h).toHaveLength(6);
    expect(h[0]).toBeCloseTo((1 - 2) * 0.5); // x: (px - w/2)·scale
    expect(h[1]).toBeCloseTo(-(0 - 1) * 0.5); // y: -(py - h/2)·scale
  });
});

const one = () => ({
  pos: new Float32Array([1, 0, 0]),
  vel: new Float32Array(3),
  home: new Float32Array([0, 0, 0]),
  dir: new Float32Array([1, 0, 0]),
});
const params = { pointer: null as { x: number; y: number } | null, exit: 0, t: 0, dt: 1 / 60 };

describe('stepParticles', () => {
  it('pulls a particle towards its home', () => {
    const s = one();
    stepParticles(s, params);
    expect(s.pos[0]).toBeLessThan(1);
  });
  it('settles at home', () => {
    const s = one();
    for (let i = 0; i < 240; i++) stepParticles(s, { ...params, t: i / 60 });
    expect(Math.abs(s.pos[0])).toBeLessThan(0.05);
  });
  it('the pointer pushes a nearby particle away', () => {
    const s = one();
    s.pos[0] = 0.2;
    s.home[0] = 0.2;
    stepParticles(s, { ...params, pointer: { x: 0, y: 0 } });
    expect(s.pos[0]).toBeGreaterThan(0.2);
  });
  it('exit moves homes outward along each particle direction', () => {
    const s = one();
    s.pos[0] = 0;
    for (let i = 0; i < 240; i++) stepParticles(s, { ...params, exit: 1, t: i / 60 });
    expect(s.pos[0]).toBeGreaterThan(5);
  });
});
