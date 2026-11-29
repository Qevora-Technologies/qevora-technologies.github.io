/** Pure maths for the tech-stack globe: place items on a sphere, spin it, project to the screen. */
export type Vec3 = { x: number; y: number; z: number };

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** `n` evenly spread unit vectors (Fibonacci / golden-angle spiral). */
export function fibonacciSphere(n: number): Vec3[] {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * i + 1) / n;
    const r = Math.sqrt(1 - y * y);
    const theta = i * GOLDEN_ANGLE;
    return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r };
  });
}

/** Rotate about X by `rx`, then about Y by `ry` (radians, right-handed). */
export function rotate(p: Vec3, rx: number, ry: number): Vec3 {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y1 = p.y * cx - p.z * sx;
  const z1 = p.y * sx + p.z * cx;
  const cy = Math.cos(ry), sy = Math.sin(ry);
  return { x: p.x * cy + z1 * sy, y: y1, z: -p.x * sy + z1 * cy };
}

/**
 * Perspective-project a unit-sphere point to screen pixels (origin at the globe centre,
 * +y down like CSS). `depth` is 0 at the back of the sphere and 1 at the front.
 */
export function project(p: Vec3, radius: number, perspective: number) {
  const scale = perspective / (perspective - p.z * radius);
  return { x: p.x * radius * scale, y: -p.y * radius * scale, scale, depth: (p.z + 1) / 2 };
}
