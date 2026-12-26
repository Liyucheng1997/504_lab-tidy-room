import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;

export class RNG {
  constructor(seed = 1) { this.s = (seed >>> 0) || 1; }
  next() { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(a) { return a[Math.floor(this.next() * a.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}

const P = new Uint8Array(512);
{ const r = new RNG(7331), p = [...Array(256).keys()], q = r.shuffle(p); for (let i = 0; i < 512; i++) P[i] = q[i & 255]; }
const GX = [1, -1, 1, -1, 1.414, -1.414, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1.414, -1.414];
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** 可平铺 Perlin 噪声，px / py 为周期，返回约 -1..1 */
export function pnoise(x, y, px = 256, py = px, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
  const h = (a, b, dx, dy) => { const g = P[P[(a + seed) & 255] + (b & 255)] & 7; return GX[g] * dx + GY[g] * dy; };
  const u = fade(xf), v = fade(yf);
  const a = h(x0, y0, xf, yf), b = h(x1, y0, xf - 1, yf), c = h(x0, y1, xf, yf - 1), d = h(x1, y1, xf - 1, yf - 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
export function pfbm(x, y, px, py, oct = 4, seed = 0) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * pnoise(x * f, y * f, px * f, py * f, seed + i * 17); a *= 0.5; f *= 2; } return s; }
export function hash2(x, y, s = 0) { return P[(P[(x + s * 31) & 255] + y) & 255] / 255; }
/** 3D 值噪声 0..1 */
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const h = (a, b, c) => P[P[P[a & 255] + (b & 255)] + (c & 255)] / 255;
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h(xi, yi, zi), h(xi + 1, yi, zi), u), L(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), L(L(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), L(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}
export const fbm3 = (x, y, z, o = 3) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); t += a; a *= 0.5; x *= 2.03; y *= 2.03; z *= 2.03; } return s / t; };
export const col = (c) => new THREE.Color(c);
/** 三维缓动集合 */
export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3), inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2),
};
