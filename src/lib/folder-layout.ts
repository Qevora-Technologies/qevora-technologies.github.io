/**
 * Where the FAQ question pills land above the folder (from React Bits' FolderFloat, MIT):
 * packed into centred rows no wider than `2·spread`, rising from the folder, slightly jittered.
 */
export const GAP = 12; // px between pills in a row
export const ROW = 52; // px between rows

export type PillPos = { x: number; y: number; r: number };

/** Deterministic 0..1 per index, so the layout doesn't change between renders. */
export const jitter = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
};

export function layoutPills(widths: number[], spread: number, lift: number, tilt: number): PillPos[] {
  const rows: { items: { i: number; w: number }[]; width: number }[] = [];
  let row: { i: number; w: number }[] = [];
  let width = 0;
  widths.forEach((w, i) => {
    if (row.length && width + GAP + w > spread * 2) {
      rows.push({ items: row, width });
      row = [];
      width = 0;
    }
    row.push({ i, w });
    width += (row.length > 1 ? GAP : 0) + w;
  });
  if (row.length) rows.push({ items: row, width });

  const pos: PillPos[] = [];
  rows.forEach((r, ri) => {
    let x = -r.width / 2;
    const shift = (ri % 2 ? 1 : -1) * Math.min(16, spread * 0.1);
    r.items.forEach(({ i, w }) => {
      const j = jitter(i);
      pos[i] = { x: x + w / 2 + shift + (j - 0.5) * 6, y: -lift - ri * ROW - j * 6, r: tilt * (j * 2 - 1) };
      x += w + GAP;
    });
  });
  return pos;
}
