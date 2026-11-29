/**
 * Hero scene — thousands of dots fly in and assemble the Qevora mark (plain three.js `Points`).
 *
 * - The pointer scatters nearby dots (a tap does it for a moment on touch); they spring back.
 * - `setProgress(0..1)` (driven by the scroll exit) breaks the logo apart into dust.
 * - Renders only while on screen. The loader (`index.astro`) only mounts this on a hardware GPU
 *   with motion allowed; everyone else keeps the pre-rendered still.
 */
import * as THREE from 'three';
import { filledPixels, homesFromPixels, stepParticles, type ParticleState } from '@/lib/particles';

// The Qevora mark (same shapes as `src/components/Logo.astro`), drawn 10× to sample from.
const MARK_W = 280, MARK_H = 360;
const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 36" width="${MARK_W}" height="${MARK_H}" fill="none">
  <rect x="0" y="2" width="4.5" height="32" rx="2.25" fill="#000"/>
  <circle cx="17" cy="9" r="6" stroke="#000" stroke-width="3.2"/>
  <path d="M18.5 10.5 L22.5 14.5" stroke="#000" stroke-width="3" stroke-linecap="round"/>
  <circle cx="17" cy="27" r="6" stroke="#000" stroke-width="3.2"/>
  <path d="M18.5 28.5 L22.5 32.5" stroke="#000" stroke-width="3" stroke-linecap="round"/></svg>`;
const MARK_SCALE = 0.01; // px → scene units (mark is 3.6 units tall)
const TAP_HOLD_MS = 700;

async function markHomes(count: number) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MARK_SVG);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = MARK_W;
  c.height = MARK_H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const filled = filledPixels(ctx.getImageData(0, 0, MARK_W, MARK_H).data, MARK_W, MARK_H, 2);
  return homesFromPixels(filled, count, MARK_W, MARK_H, MARK_SCALE);
}

const vertexShader = /* glsl */ `
  attribute float size; attribute float shade; varying float vShade; uniform float uScale;
  void main() {
    vShade = shade;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * uScale * (6.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const fragmentShader = /* glsl */ `
  uniform vec3 uInk; uniform vec3 uSoft; uniform float uAlpha; varying float vShade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(mix(uInk, uSoft, vShade * vShade), smoothstep(0.5, 0.2, d) * uAlpha);
  }`;

export type HeroHandle = { destroy(): void; setProgress(p: number): void };

export async function mount(container: HTMLElement): Promise<HeroHandle> {
  const narrow = window.matchMedia('(max-width: 767px)').matches;
  const COUNT = narrow ? 3500 : 7000;
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--color-fg').trim() || '#18181b';

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 2));
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y pinch-zoom';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'The QevoraTech logo, made of particles');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  // Particles start scattered on a wide shell and fly in to their homes on the mark.
  const home = await markHomes(COUNT);
  const pos = new Float32Array(COUNT * 3);
  const dir = new Float32Array(COUNT * 3);
  const size = new Float32Array(COUNT);
  const shade = new Float32Array(COUNT);
  const v = new THREE.Vector3();
  for (let i = 0; i < COUNT; i++) {
    v.randomDirection();
    const r = 5 + Math.random() * 6;
    pos.set([v.x * r, v.y * r, v.z * r * 0.5], i * 3);
    v.randomDirection();
    dir.set([v.x, v.y, v.z * 0.5], i * 3);
    size[i] = 0.6 + Math.random() * 1.4;
    shade[i] = Math.random();
  }
  const state: ParticleState = { pos, vel: new Float32Array(COUNT * 3), home, dir };

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('shade', new THREE.BufferAttribute(shade, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uScale: { value: 1 },
      uAlpha: { value: 1 },
      uInk: { value: new THREE.Color(ink) },
      uSoft: { value: new THREE.Color('#8c8f99') },
    },
    vertexShader,
    fragmentShader,
  });
  const points = new THREE.Points(geo, material);
  scene.add(points);

  // Pointer → point on the z = 0 plane.
  const ndc = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  let pointerOn = false;
  let tapUntil = 0;
  const setPointer = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    return Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (running && e.pointerType === 'mouse') pointerOn = setPointer(e);
  };
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    pointerOn = setPointer(e);
    tapUntil = performance.now() + TAP_HOLD_MS;
  };
  const onLeave = () => (pointerOn = false);

  const layout = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    material.uniforms.uScale.value = h / 100;
  };

  let exit = 0;
  const timer = new THREE.Timer();
  const render = () => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 1 / 30);
    const t = timer.getElapsed();
    if (tapUntil && performance.now() > tapUntil) {
      tapUntil = 0;
      pointerOn = false;
    }
    let pointer: { x: number; y: number } | null = null;
    if (pointerOn) {
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(plane, hit)) pointer = { x: hit.x, y: hit.y };
    }
    stepParticles(state, { pointer, exit, t, dt });
    geo.attributes.position.needsUpdate = true;
    points.rotation.y = Math.sin(t * 0.3) * 0.15 + (pointerOn ? ndc.x * 0.12 : 0);
    material.uniforms.uAlpha.value = 1 - exit * 0.9;
    renderer.render(scene, camera);
  };

  let running = false;
  const start = () => {
    if (running) return;
    running = true;
    timer.update(); // don't jump after a pause
    renderer.setAnimationLoop(render);
  };
  const stop = () => {
    running = false;
    pointerOn = false;
    renderer.setAnimationLoop(null);
  };

  layout();
  const ro = new ResizeObserver(layout);
  ro.observe(container);
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
  io.observe(container);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);

  return {
    setProgress(p: number) {
      exit = Math.max(0, Math.min(1, p));
    },
    destroy() {
      stop();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      geo.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
