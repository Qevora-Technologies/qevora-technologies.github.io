import { describe, expect, it } from 'vitest';
import { fibonacciSphere, project, rotate } from './globe';

describe('fibonacciSphere', () => {
  const pts = fibonacciSphere(26);
  it('returns n unit vectors', () => {
    expect(pts).toHaveLength(26);
    for (const p of pts) expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(1, 9);
  });
  it('spreads points without clustering', () => {
    let min = Infinity;
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++)
        min = Math.min(min, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y, pts[i].z - pts[j].z));
    expect(min).toBeGreaterThan(0.5);
  });
});

describe('rotate', () => {
  it('turns +z onto +x for a quarter turn about Y', () => {
    const r = rotate({ x: 0, y: 0, z: 1 }, 0, Math.PI / 2);
    expect(r.x).toBeCloseTo(1, 9);
    expect(r.y).toBeCloseTo(0, 9);
    expect(r.z).toBeCloseTo(0, 9);
  });
  it('turns +z onto -y for a quarter turn about X', () => {
    const r = rotate({ x: 0, y: 0, z: 1 }, Math.PI / 2, 0);
    expect(r.y).toBeCloseTo(-1, 9);
    expect(r.z).toBeCloseTo(0, 9);
  });
});

describe('project', () => {
  it('enlarges the front point and marks it fully in front', () => {
    const f = project({ x: 0, y: 0, z: 1 }, 200, 600);
    expect(f.scale).toBeGreaterThan(1);
    expect(f.depth).toBe(1);
  });
  it('shrinks the back point and marks it fully behind', () => {
    const b = project({ x: 0, y: 0, z: -1 }, 200, 600);
    expect(b.scale).toBeLessThan(1);
    expect(b.depth).toBe(0);
  });
  it('scales x/y by radius and perspective', () => {
    const s = project({ x: 1, y: 0, z: 0 }, 200, 600);
    expect(s.x).toBeCloseTo(200, 9);
    expect(s.scale).toBe(1);
  });
});
