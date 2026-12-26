import * as THREE from 'three';
import { clamp } from './util.js';
/* 有向距离场 + Surface Nets，用来做有机造型 */
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const sph = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
export const cap = (x, y, z, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); };
export const rbox = (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };

export function sdfMesh(f, min, max, cell, colorFn) {
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1, ny = Math.ceil((max[1] - min[1]) / cell) + 1, nz = Math.ceil((max[2] - min[2]) / cell) + 1;
  const v = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  const vi = new Int32Array(nx * ny * nz).fill(-1), pos = [], ix = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = 0; for (let q = 0; q < 8; q++) { c[q] = v[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) s |= 1 << q; }
    if (s === 0 || s === 255) continue; let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    vi[id(i, j, k)] = pos.length / 3; pos.push(min[0] + (i + x / n) * cell, min[1] + (j + y / n) * cell, min[2] + (k + z / n) * cell);
  }
  const quad = (a, b, c2, d, flip) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; flip ? ix.push(a, c2, b, b, c2, d) : ix.push(a, b, c2, b, d, c2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = v[id(i, j, k)] < 0;
    if (a !== v[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j - 1, k)], vi[id(i, j, k)], !a);
    if (a !== v[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], a);
    if (a !== v[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i - 1, j, k)], vi[id(i, j, k)], !a);
  }
  const g = new THREE.BufferGeometry(), n = pos.length / 3, nr = new Float32Array(n * 3), e = cell * 0.5;
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, d) || 1; nr[i * 3] = a / l; nr[i * 3 + 1] = b / l; nr[i * 3 + 2] = d / l; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setIndex(ix);
  if (colorFn) { const co = new Float32Array(n * 3), t = new THREE.Color(); for (let i = 0; i < n; i++) { t.set(colorFn(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2])); co[i * 3] = t.r; co[i * 3 + 1] = t.g; co[i * 3 + 2] = t.b; } g.setAttribute('color', new THREE.BufferAttribute(co, 3)); }
  return g;
}
/** 按骨段距离自动蒙皮。bones: [{name,parent,a,b}] 坐标为绑定姿势 */
export function autoSkin(geo, bones, sharp = 4) {
  const p = geo.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = bones.map((b, k) => [k, 1 / Math.pow(Math.max(cap(x, y, z, b.a, b.b, b.r || 0) + 0.02, 0.004), sharp)]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((q, e) => q + e[1], 0); w.forEach((e, k) => { si[i * 4 + k] = e[0]; sw[i * 4 + k] = e[1] / s; }); }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const B = {}, list = bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; B[b.name] = o; return o; });
  bones.forEach((b, i) => { const pa = bones.find((q) => q.name === b.parent); list[i].position.set(b.a[0] - (pa ? pa.a[0] : 0), b.a[1] - (pa ? pa.a[1] : 0), b.a[2] - (pa ? pa.a[2] : 0)); if (pa) B[b.parent].add(list[i]); });
  const root = list[0]; root.updateMatrixWorld(true); return { root, bones: B, skeleton: new THREE.Skeleton(list) };
}
