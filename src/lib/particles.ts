/** Pure maths for the hero particles: sample a shape from pixels, then spring dots to it. */

/** x,y pairs of pixels with alpha > 128, every `step` pixels. */
export function filledPixels(rgba: Uint8ClampedArray, w: number, h: number, step: number) {
  const out: number[] = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (rgba[(y * w + x) * 4 + 3] > 128) out.push(x, y);
  return out;
}

/**
 * `count` home positions picked from `filled` pixels, centred on the image and scaled to
 * scene units (+y up), with a little jitter so dots don't sit on a grid.
 */
export function homesFromPixels(filled: number[], count: number, w: number, h: number, scale: number, rand = Math.random) {
  const out = new Float32Array(count * 3);
  const n = filled.length / 2;
  for (let i = 0; i < count; i++) {
    const k = Math.floor(rand() * n) * 2;
    out[i * 3] = (filled[k] + rand() * 2 - w / 2) * scale;
    out[i * 3 + 1] = -(filled[k + 1] + rand() * 2 - h / 2) * scale;
    out[i * 3 + 2] = (rand() - 0.5) * 25 * scale;
  }
  return out;
}

export type ParticleState = { pos: Float32Array; vel: Float32Array; home: Float32Array; dir: Float32Array };
export type StepParams = { pointer: { x: number; y: number } | null; exit: number; t: number; dt: number };

const PULL = 18; // spring towards home
const DAMP = 0.9; // velocity kept per step
const REPEL_R2 = 1.2; // pointer reach (squared, scene units)
const REPEL = 90;
const EXIT_SPREAD = 9; // how far homes move out on scroll exit
const WOBBLE = 0.015;

/** Advance every particle one step: spring home (+ idle wobble, + exit spread), pushed by the pointer. */
export function stepParticles(s: ParticleState, { pointer, exit, t, dt }: StepParams) {
  const { pos, vel, home, dir } = s;
  const spread = exit * EXIT_SPREAD;
  const px = pointer?.x ?? 1e9, py = pointer?.y ?? 1e9;
  for (let j = 0, i = 0; j < pos.length; j += 3, i++) {
    const hx = home[j] + dir[j] * spread + Math.sin(t * 0.8 + i) * WOBBLE;
    const hy = home[j + 1] + dir[j + 1] * spread + Math.cos(t * 0.7 + i * 1.3) * WOBBLE;
    const hz = home[j + 2] + dir[j + 2] * spread;
    let ax = (hx - pos[j]) * PULL, ay = (hy - pos[j + 1]) * PULL, az = (hz - pos[j + 2]) * PULL;
    const dx = pos[j] - px, dy = pos[j + 1] - py, d2 = dx * dx + dy * dy;
    if (d2 < REPEL_R2) {
      const f = (REPEL_R2 - d2) * REPEL;
      ax += dx * f;
      ay += dy * f;
      az += f * 0.1;
    }
    vel[j] = (vel[j] + ax * dt) * DAMP;
    vel[j + 1] = (vel[j + 1] + ay * dt) * DAMP;
    vel[j + 2] = (vel[j + 2] + az * dt) * DAMP;
    pos[j] += vel[j] * dt;
    pos[j + 1] += vel[j + 1] * dt;
    pos[j + 2] += vel[j + 2] * dt;
  }
}
