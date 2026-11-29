import { describe, expect, it } from 'vitest';
import { ROW, layoutPills } from './folder-layout';

describe('layoutPills', () => {
  it('returns one position per pill', () => expect(layoutPills([100, 100, 100], 200, 26, 7)).toHaveLength(3));

  it('packs pills into rows no wider than the spread', () => {
    // spread 150 → rows up to 300px: [140,140] fit together, the third wraps
    const p = layoutPills([140, 140, 140], 150, 26, 0);
    expect(Math.round(p[0].y + 26)).toBeGreaterThan(-7); // first row sits just above the folder
    expect(p[2].y).toBeLessThan(p[0].y - ROW / 2); // wrapped row is higher up
  });

  it('keeps every pill above the folder', () => {
    for (const p of layoutPills([200, 90, 310, 120, 260], 340, 26, 7)) expect(p.y).toBeLessThan(-20);
  });

  it('keeps tilt within ±tilt degrees', () => {
    for (const p of layoutPills([100, 100, 100, 100], 340, 26, 7)) expect(Math.abs(p.r)).toBeLessThanOrEqual(7);
  });

  it('centres each row around x = 0', () => {
    const p = layoutPills([100], 340, 26, 0);
    expect(Math.abs(p[0].x)).toBeLessThan(40);
  });
});
