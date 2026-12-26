import * as THREE from 'three';
import { pnoise, pfbm, hash2, clamp, RNG, TAU, smooth } from './util.js';

let aniso = 8;
export const setAniso = (a) => (aniso = a);
const cache = new Map();
const finish = (t, metres, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres[0], 1 / metres[1]); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };

/** fn(u,v,x,y) -> 写入 o.r,g,b(0..1) o.h(高度) o.q(粗糙度倍率)；同时产出颜色、法线、粗糙度贴图 */
function bake(key, size, metres, bump, fn, opt = {}) {
  if (cache.has(key)) return cache.get(key);
  const [W, H] = Array.isArray(size) ? size : [size, size];
  const m = Array.isArray(metres) ? metres : [metres, metres];
  const c = new Uint8Array(W * H * 4), n = new Uint8Array(W * H * 4), r = new Uint8Array(W * H * 4), h = new Float32Array(W * H);
  const o = { r: 1, g: 1, b: 1, h: 0, q: 1 };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    o.r = o.g = o.b = 1; o.h = 0; o.q = 1; fn(x / W, y / H, o, x, y);
    const i = y * W + x; h[i] = o.h;
    c[i * 4] = clamp(o.r) * 255; c[i * 4 + 1] = clamp(o.g) * 255; c[i * 4 + 2] = clamp(o.b) * 255; c[i * 4 + 3] = 255;
    r[i * 4] = 255; r[i * 4 + 1] = clamp(o.q) * 255; r[i * 4 + 2] = 255; r[i * 4 + 3] = 255;
  }
  const sx = bump * W / m[0], sy = bump * H / m[1];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = (h[y * W + (x + 1) % W] - h[y * W + (x + W - 1) % W]) * 0.5 * sx, dy = (h[((y + 1) % H) * W + x] - h[((y + H - 1) % H) * W + x]) * 0.5 * sy;
    const l = 1 / Math.hypot(dx, dy, 1);
    n[i * 4] = (-dx * l * 0.5 + 0.5) * 255; n[i * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255; n[i * 4 + 2] = (l * 0.5 + 0.5) * 255; n[i * 4 + 3] = 255;
  }
  const mk = (d, s) => finish(new THREE.DataTexture(d, W, H), m, s);
  const out = { normalMap: mk(n, false), roughnessMap: mk(r, false) };
  out.map = mk(c, key !== 'foam');
  cache.set(key, out); return out;
}
const mix3 = (o, a, b, t) => { o.r = a[0] + (b[0] - a[0]) * t; o.g = a[1] + (b[1] - a[1]) * t; o.b = a[2] + (b[2] - a[2]) * t; };
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

const WOOD = {
  oak: ['#d8b283', '#b98a58'], pine: ['#ecd0a2', '#d3a86f'], walnut: ['#7d5638', '#4e321f'], cherry: ['#a4603c', '#74391f'],
  dark: ['#4f382a', '#2b1c14'], grey: ['#a79d90', '#7f766b'], white: ['#f3efe8', '#e3dcd1'], teak: ['#b57b46', '#885428'], birch: ['#ead9bd', '#d6bd97'],
};
/** 家具木纹：纹理沿 U 方向 */
export function wood(sp = 'oak') {
  const [a, b] = WOOD[sp].map(hex);
  return bake('wood' + sp, [1024, 512], [1.6, 0.8], 0.0007, (u, v, o) => {
    const w = pnoise(u * 3, v * 3, 3, 3, 5) * 0.5 + pnoise(u * 2, v * 6, 2, 6, 9) * 0.35;
    const rings = 0.5 + 0.5 * Math.sin((v * 9 + w * 2.4) * TAU);
    const fine = pfbm(u * 6, v * 120, 6, 120, 2, 3), pore = Math.max(0, pnoise(u * 26, v * 220, 26, 220, 4) - 0.28);
    const t = clamp(rings * 0.55 + fine * 0.7 + 0.18 + w * 0.2);
    mix3(o, a, b, t); const d = 1 - pore * 0.5; o.r *= d; o.g *= d; o.b *= d;
    o.h = fine * 0.6 - pore * 1.6 - rings * 0.3; o.q = 0.86 + t * 0.14;
  });
}
/** 地板：长条错缝或人字拼 */
export function floorWood(sp = 'oak', style = 'plank') {
  const [a, b] = WOOD[sp].map(hex);
  if (style === 'parquet') return bake('parq' + sp, 1024, 1.2, 0.0016, (u, v, o) => {
    const N = 4, bx = Math.floor(u * N), by = Math.floor(v * N), hor = (bx + by) % 2 === 0; let lu = u * N - bx, lv = v * N - by; if (!hor) [lu, lv] = [lv, lu];
    const S = 5, s = Math.floor(lv * S), f = lv * S - s, id = hash2(bx * 7 + s, by * 13 + (hor ? 3 : 0));
    const g = pfbm(lu * 3 + id * 40, (lv * 40 + id * 90), 256, 256, 3, 2), t = clamp(0.32 + g * 0.8 + (id - 0.5) * 0.75);
    mix3(o, a, b, t); const e = Math.min(f, 1 - f) / S, e2 = Math.min(lu, 1 - lu), gap = smooth(0.0, 0.012, Math.min(e, e2)); const k = 0.35 + 0.65 * gap; o.r *= k; o.g *= k; o.b *= k;
    o.h = gap * 1.2 + g * 0.18; o.q = 0.75 + 0.25 * t;
  });
  return bake('plank' + sp, 1024, 1.92, 0.0018, (u, v, o) => {
    const N = 12, r = Math.floor(v * N), f = v * N - r, off = hash2(r, 5), L = 2, uu = u * L + off, k0 = Math.floor(uu), lu = uu - k0, id = hash2(r * 3 + 1, ((k0 % L) + L) % L + 11);
    const w = pnoise(lu * 2 + id * 50, f * 1.6 + id * 77), rings = 0.5 + 0.5 * Math.sin((f * 2.2 + w * 1.8 + id * 9) * TAU);
    const g = pfbm(u * 8, v * 160, 8, 160, 3, 2), t = clamp(0.22 + rings * 0.32 + g * 0.7 + (id - 0.5) * 0.7);
    mix3(o, a, b, t); const e = Math.min(f, 1 - f) / N * 1.92, e2 = Math.min(lu, 1 - lu) / L * 1.92, gap = smooth(0.0006, 0.004, Math.min(e, e2)), k = 0.35 + 0.65 * gap;
    o.r *= k; o.g *= k; o.b *= k; o.h = gap * 1.1 + g * 0.22; o.q = 0.78 + t * 0.22;
  });
}
/** 瓷砖：灰度乘色；可棋盘 */
export function tile({ n = 4, metres = 1.2, c1 = '#ffffff', c2 = null, grout = '#b9b4aa', gap = 0.004, brick = false, aspect = 1, key = '' } = {}) {
  const A = hex(c1), B = hex(c2 || c1), G = hex(grout);
  return bake('tile' + [n, metres, c1, c2, grout, gap, brick, aspect, key], 1024, metres, 0.0032, (u, v, o) => {
    const ny = n * aspect, r = Math.floor(v * ny), fv = v * ny - r, uu = u * n + (brick && r % 2 ? 0.5 : 0), c = Math.floor(uu), fu = uu - c, id = hash2(((c % n) + n) % n, r, 3);
    const ex = Math.min(fu, 1 - fu) * metres / n, ey = Math.min(fv, 1 - fv) * metres / ny, e = Math.min(ex, ey);
    const m = smooth(gap * 0.5, gap * 0.5 + 0.0016, e), bev = smooth(gap * 0.5, gap * 0.5 + 0.006, e);
    const cc = c2 && (((c % n) + n) % n + r) % 2 ? B : A, sh = 1 - (id - 0.5) * 0.05 + pfbm(u * 6, v * 6, 6, 6, 3) * 0.035;
    o.r = (G[0] * (1 - m) + cc[0] * m) * sh; o.g = (G[1] * (1 - m) + cc[1] * m) * sh; o.b = (G[2] * (1 - m) + cc[2] * m) * sh;
    o.h = bev * 1.1 + pnoise(u * 5, v * 5, 5, 5) * 0.15; o.q = m > 0.5 ? 0.24 + id * 0.05 : 1;
  });
}
/** 花砖：摩洛哥风四瓣纹样 */
export function patternTile(c1 = '#f2ede1', c2 = '#33566b', c3 = '#c9803f') {
  const A = hex(c1), B = hex(c2), C = hex(c3), G = hex('#a9a296');
  return bake('ptile' + c1 + c2 + c3, 1024, 0.8, 0.003, (u, v, o) => {
    const n = 4, c = Math.floor(u * n), r = Math.floor(v * n), fu = u * n - c - 0.5, fv = v * n - r - 0.5, e = (0.5 - Math.max(Math.abs(fu), Math.abs(fv))) * 0.2;
    const d = Math.hypot(fu, fv), a = Math.atan2(fv, fu), petal = d - 0.33 * Math.abs(Math.cos(a * 2)) - 0.05, corner = Math.hypot(Math.abs(fu) - 0.5, Math.abs(fv) - 0.5);
    let k = A; if (petal < 0) k = B; if (petal < -0.07) k = A; if (d < 0.09) k = C; if (corner < 0.3) k = B; if (corner < 0.24) k = A; if (corner < 0.16) k = C;
    const m = smooth(0.0015, 0.003, e), sh = 1 + pfbm(u * 8, v * 8, 8, 8, 3) * 0.1;
    o.r = (G[0] * (1 - m) + k[0] * m) * sh; o.g = (G[1] * (1 - m) + k[1] * m) * sh; o.b = (G[2] * (1 - m) + k[2] * m) * sh; o.h = m; o.q = m > 0.5 ? 0.45 : 1;
  });
}
export const fabric = () => bake('fabric', 512, 0.16, 0.0006, (u, v, o) => {
  const n = 48, a = Math.sin(u * n * TAU), b = Math.sin(v * n * TAU), over = Math.sin(u * n * Math.PI) * Math.sin(v * n * Math.PI) > 0; const h = over ? 0.6 + 0.4 * Math.abs(a) : 0.6 + 0.4 * Math.abs(b);
  const s = pfbm(u * 12, v * 12, 12, 12, 3) * 0.22, k = 0.8 + h * 0.18 + s; o.r = o.g = o.b = k; o.h = h + s; o.q = 1;
});
export const knit = () => bake('knit', 512, 0.12, 0.0022, (u, v, o) => {
  const n = 12, x = u * n, c = Math.floor(x), f = x - c - 0.5, y = v * n * 1.3333 + Math.abs(f) * 1.4, g = y - Math.floor(y) - 0.5; const h = Math.sqrt(Math.max(0, 1 - 4 * g * g)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(f) * 4 - 1, 2) * 0.8));
  const k = 0.55 + h * 0.45 + pnoise(u * 90, v * 90, 90) * 0.06; o.r = o.g = o.b = k; o.h = h; o.q = 1;
});
export const leather = () => bake('leather', 512, 0.35, 0.0012, (u, v, o) => {
  const c = cell(u * 26, v * 26, 26), w = pfbm(u * 5, v * 5, 5, 5, 4), k = 0.84 + c * 0.24 + w * 0.2; o.r = o.g = o.b = k; o.h = smooth(0, 0.35, c) * 0.8 + w * 0.6; o.q = 0.75 + 0.25 * (1 - c);
});
function cell(x, y, p, s = 0) { // Voronoi F2-F1
  const xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = ((xi + i) % p + p) % p, cy = ((yi + j) % p + p) % p, dx = xi + i + hash2(cx, cy, s) - x, dy = yi + j + hash2(cx, cy, s + 1) - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return Math.sqrt(b) - Math.sqrt(a);
}
export const plaster = () => bake('plaster', 512, 1.6, 0.0016, (u, v, o) => { const a = pfbm(u * 24, v * 24, 24, 24, 4), b = pfbm(u * 3, v * 3, 3, 3, 3, 9), k = 0.965 + a * 0.05 + b * 0.05; o.r = o.g = o.b = k; o.h = a; o.q = 0.92 + a * 0.08; });
export const brushed = () => bake('brushed', 512, 0.5, 0.00012, (u, v, o) => { const a = pfbm(u * 3, v * 200, 3, 200, 2), k = 0.94 + a * 0.12; o.r = o.g = o.b = k; o.h = a; o.q = 0.8 + a * 0.5; });
export const concrete = (key = 'concrete', base = '#9a9791') => { const B = hex(base); return bake(key + base, 1024, 3, 0.004, (u, v, o) => { const a = pfbm(u * 5, v * 5, 5, 5, 5), f = pfbm(u * 60, v * 60, 60, 60, 2, 4), c = cell(u * 4 + a * 0.35, v * 4 + pfbm(u * 5, v * 5, 5, 5, 4, 40) * 0.35, 4, 2), crack = 1 - smooth(0.002, 0.012, c), cm = crack * smooth(0.0, 0.2, pnoise(u * 4, v * 4, 4, 4, 70)); const k = 1 + a * 0.32 + f * 0.12 - cm * 0.45; o.r = B[0] * k; o.g = B[1] * k; o.b = B[2] * k; o.h = f * 0.3 + a * 0.2 - cm * 0.6; o.q = 0.8 + a * 0.3; }); };
export const brick = (c1 = '#a8573d', c2 = '#7e3c2a', grout = '#c1b5a4') => { const A = hex(c1), B = hex(c2), G = hex(grout); return bake('brick' + c1 + c2, 1024, [1.04, 1.04], 0.008, (u, v, o) => {
  const nx = 4, ny = 13, r = Math.floor(v * ny), fv = v * ny - r, w = pfbm(u * 20, v * 20, 20, 20, 3) * 0.05, uu = u * nx + (r % 2 ? 0.5 : 0), c = Math.floor(uu), fu = uu - c, id = hash2(((c % nx) + nx) % nx, r, 8), e = Math.min(Math.min(fu, 1 - fu) * 0.26, Math.min(fv, 1 - fv) * 0.08) + w * 0.04;
  const m = smooth(0.004, 0.009, e), n = pfbm(u * 30, v * 30, 30, 30, 4, 3), t = clamp(id + n * 0.5), s = 1 + n * 0.35; o.r = G[0] * (1 - m) * s + (A[0] + (B[0] - A[0]) * t) * m * s; o.g = G[1] * (1 - m) * s + (A[1] + (B[1] - A[1]) * t) * m * s; o.b = G[2] * (1 - m) * s + (A[2] + (B[2] - A[2]) * t) * m * s; o.h = m * 0.9 + n * 0.35; o.q = 0.95;
}); };
export const marble = (base = '#f1efec', vein = '#9b9a9c') => { const A = hex(base), B = hex(vein); return bake('marble' + base + vein, 1024, 1.6, 0.0001, (u, v, o) => { const w = pfbm(u * 3, v * 3, 3, 3, 5), l = 1 - Math.abs(pnoise(u * 2 + w * 1.4, v * 3 + w * 1.4, 2, 3, 21)) * 2, m = Math.pow(clamp(l), 14) * 0.7 + Math.pow(clamp(1 - Math.abs(w) * 3), 9) * 0.22; mix3(o, A, B, clamp(m + w * 0.12)); o.h = 0; o.q = 0.9; }); };
export const terrazzo = (base = '#ece7de') => { const B = hex(base), cols = ['#c98f6b', '#6f7f86', '#d9c39a', '#a9a49b', '#3f4a50', '#b9614d'].map(hex); return bake('terr' + base, 1024, 1.2, 0.0004, (u, v, o) => { const n = 22, x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); let best = 9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = (xi + i + n) % n, cy = (yi + j + n) % n, dx = xi + i + hash2(cx, cy, 5) - x, dy = yi + j + hash2(cx, cy, 6) - y, a = hash2(cx, cy, 9) * 6, d = Math.hypot((dx * Math.cos(a) + dy * Math.sin(a)) * 1.5, -dx * Math.sin(a) + dy * Math.cos(a)) / (0.12 + hash2(cx, cy, 7) * 0.4); if (d < best) { best = d; id = hash2(cx, cy, 8); } } const m = 1 - smooth(0.9, 1, best + pnoise(u * 90, v * 90, 90) * 0.25), c = cols[Math.floor(id * 5.99)]; mix3(o, B, c, m); o.h = 0; o.q = 0.7; }); };
export const cardboard = () => bake('cardboard', 512, 0.6, 0.0005, (u, v, o) => { const a = Math.sin(u * 90 * TAU) * 0.5, b = pfbm(u * 30, v * 30, 30, 30, 3); o.r = 0.76 + a * 0.012 + b * 0.07; o.g = 0.6 + a * 0.012 + b * 0.07; o.b = 0.42 + b * 0.06; o.h = a * 0.3 + b * 0.4; o.q = 0.95; });
export const paper = () => bake('paper', 256, 0.5, 0.0004, (u, v, o) => { const b = pfbm(u * 20, v * 20, 20, 20, 3); o.r = o.g = o.b = 0.96 + b * 0.05; o.h = b; o.q = 1; });
export const rubber = () => bake('rubber', 256, 0.2, 0.0004, (u, v, o) => { const b = pnoise(u * 60, v * 60, 60); o.r = o.g = o.b = 0.95 + b * 0.08; o.h = b; o.q = 0.9 + b * 0.1; });
export const carbonPanel = () => bake('panel', 512, 0.8, 0.0009, (u, v, o) => { const n = 4, fu = u * n % 1, fv = v * n % 1, e = Math.min(fu, 1 - fu, fv, 1 - fv), m = smooth(0.008, 0.022, e), g = pfbm(u * 20, v * 20, 20, 20, 3); const dx = Math.min(fu, 1 - fu) - 0.07, dy = Math.min(fv, 1 - fv) - 0.07, s = smooth(0.018, 0.012, Math.hypot(dx, dy)); o.r = o.g = o.b = 0.92 * (0.7 + 0.3 * m) + g * 0.06 - s * 0.3; o.h = m - s; o.q = 0.8 + g * 0.3; });

/** 泡沫：到最近泡心的距离 */
export const foamTex = () => bake('foam', 256, 1, 0, (u, v, o) => { const n = 12, x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); let d = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = (xi + i + n) % n, cy = (yi + j + n) % n; d = Math.min(d, Math.hypot(xi + i + hash2(cx, cy, 2) - x, yi + j + hash2(cx, cy, 3) - y)); } o.r = o.g = o.b = d; }, {}).map;
/** 画布贴图：draw(ctx,w,h) */
export function canvasTex(w, h, draw, key, srgb = true) {
  if (key && cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (key) cache.set(key, t); return t;
}
export const softDot = () => canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, 'softdot');

/** 窗外景色 */
export function skyline(kind = 'day') {
  return canvasTex(2048, 1024, (g, w, h) => {
    const R = new RNG(kind.length * 77 + 5);
    const grd = (stops) => { const l = g.createLinearGradient(0, 0, 0, h * 0.75); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); g.fillStyle = l; g.fillRect(0, 0, w, h); };
    const cloud = (x, y, s, c) => { for (let i = 0; i < 26; i++) { const cx = x + R.range(-1, 1) * s * 1.7, cy = y + R.range(-0.35, 0.3) * s * 0.7, r = s * R.range(0.25, 0.6), q = g.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(cx - r, cy - r, r * 2, r * 2); } };
    const hill = (y, amp, c, f, s) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + pfbm(x / w * f, s, 256, 256, 4) * amp); g.lineTo(w, h); g.fill(); };
    const town = (y, c, lit, mn, mx, night) => { let x = -20; while (x < w) { const bw = R.range(50, 130), bh = R.range(mn, mx); g.fillStyle = c; g.fillRect(x, y - bh, bw, h); for (let yy = y - bh + 12; yy < h; yy += 20) for (let xx = x + 8; xx < x + bw - 12; xx += 16) if (R.chance(night ? 0.4 : 0.85)) { g.fillStyle = night ? R.pick(lit) : lit[0]; g.fillRect(xx, yy, 8, 11); } x += bw + R.range(-4, 14); } };
    if (kind === 'day') { grd(['#5fa3e0', '#a9d3f2', '#e7f3fa']); for (let i = 0; i < 9; i++) cloud(R.range(0, w), R.range(60, 420), R.range(60, 150), 'rgba(255,255,255,.5)'); hill(600, 160, '#a7c4cf', 5, 1); hill(680, 150, '#86ab98', 6, 4); town(840, '#d9d2c4', ['rgba(110,140,160,.55)'], 60, 220); hill(830, 110, '#5f8d55', 9, 8); for (let i = 0; i < 240; i++) { const x = R.range(0, w), y = R.range(830, 1024), r = R.range(18, 50); g.fillStyle = `hsl(${R.range(90, 125)} ${R.range(28, 45)}% ${R.range(24, 42)}%)`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
    if (kind === 'dusk') { grd(['#3a3f74', '#8f5f8f', '#ef9a6c', '#ffd9a0']); for (let i = 0; i < 8; i++) cloud(R.range(0, w), R.range(200, 520), R.range(60, 130), 'rgba(255,170,130,.35)'); town(860, '#4c4668', ['#ffd58a', '#ffe9b8', '#ffb765'], 120, 420, true); town(960, '#2e2b48', ['#ffd58a', '#ffe9b8', '#9fd0ff'], 120, 360, true); }
    if (kind === 'storm') { grd(['#0e141d', '#1d2835', '#33414c']); for (let i = 0; i < 26; i++) cloud(R.range(0, w), R.range(0, 480), R.range(90, 220), 'rgba(70,84,98,.25)'); hill(700, 200, '#141b20', 7, 3); for (let i = 0; i < 40; i++) { const x = R.range(0, w), b = 1000, t = R.range(500, 800); g.fillStyle = '#0a0e11'; g.beginPath(); g.moveTo(x - 40, b); g.lineTo(x, t); g.lineTo(x + 40, b); g.fill(); } }
    if (kind === 'street') { grd(['#9ec6df', '#dcebf0', '#f6efe2']); for (let i = 0; i < 6; i++) cloud(R.range(0, w), R.range(60, 320), R.range(60, 120), 'rgba(255,255,255,.5)'); let x = 0; const cs = ['#d8a488', '#e2c9a0', '#9fb4a8', '#c98f7a', '#b9c0c9', '#e7dccb']; while (x < w) { const bw = R.range(170, 270), t = R.range(260, 430); g.fillStyle = R.pick(cs); g.fillRect(x, t, bw, h); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, t, bw, 14); for (let yy = t + 40; yy < 700; yy += 100) for (let xx = x + 24; xx < x + bw - 44; xx += 66) { g.fillStyle = '#f4efe6'; g.fillRect(xx - 4, yy - 4, 40, 66); g.fillStyle = '#6f8b9a'; g.fillRect(xx, yy, 32, 58); } g.fillStyle = R.pick(['#8a3b34', '#355e58', '#c98b32', '#3d5277']); g.fillRect(x + 8, 730, bw - 16, 34); g.fillStyle = '#40474c'; g.fillRect(x + 20, 764, bw - 40, 150); x += bw; } g.fillStyle = '#b8b4ac'; g.fillRect(0, 910, w, 114); for (let i = 0; i < 9; i++) { const tx = R.range(0, w); g.fillStyle = '#5d4a3a'; g.fillRect(tx - 6, 640, 12, 280); for (let k = 0; k < 24; k++) { g.fillStyle = `hsl(${R.range(80, 118)} 34% ${R.range(30, 46)}%)`; g.beginPath(); g.arc(tx + R.range(-70, 70), R.range(520, 690), R.range(22, 44), 0, TAU); g.fill(); } } }
    if (kind === 'earth') { g.fillStyle = '#010207'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,255,255,${R.range(0.15, 1)})`; const s = R.range(0.5, 2.2); g.fillRect(R.range(0, w), R.range(0, h), s, s); } }
    // 远景虚化
    if (kind !== 'earth') { g.filter = 'blur(3px)'; g.drawImage(g.canvas, 0, 0); g.filter = 'none'; }
  }, 'sky' + kind);
}
export function earthTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, n = pfbm(u * 6, v * 3, 6, 256, 6, 12) + 0.02, lat = Math.abs(v - 0.5) * 2, c = pfbm(u * 8 + n, v * 8, 8, 256, 6, 50); let r, gg, b;
      if (n > 0.06) { const t = smooth(0.06, 0.3, n); r = 60 + t * 110; gg = 105 + t * 40; b = 55 + t * 30; } else { const t = smooth(-0.4, 0.06, n); r = 8 + t * 22; gg = 38 + t * 70; b = 95 + t * 75; }
      const ice = smooth(0.78, 0.9, lat + n * 0.2); r += (240 - r) * ice; gg += (245 - gg) * ice; b += (250 - b) * ice; const k = smooth(0.02, 0.32, c) * 0.85; r += (250 - r) * k; gg += (250 - gg) * k; b += (252 - b) * k;
      const i = (y * w + x) * 4; im.data[i] = r; im.data[i + 1] = gg; im.data[i + 2] = b; im.data[i + 3] = 255;
    } g.putImageData(im, 0, 0);
  }, 'earth');
}
