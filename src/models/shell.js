import * as THREE from 'three';
import { Builder, G, boxUV } from '../core/builder.js';
import { M } from '../core/materials.js';
import { canvasTex, skyline } from '../core/textures.js';

export const WALL = { N: { ry: 0 }, S: { ry: Math.PI }, E: { ry: -Math.PI / 2 }, W: { ry: Math.PI / 2 } };
export const wallLen = (R, k) => (k === 'N' || k === 'S' ? R.w : R.d);
/** 墙面坐标 → 世界坐标；a 为从室内看从左到右的距离 */
export function wallPoint(R, k, a, y, off = 0) { const { w, d } = R; if (k === 'N') return new THREE.Vector3(a - w / 2, y, -d / 2 + off); if (k === 'S') return new THREE.Vector3(w / 2 - a, y, d / 2 - off); if (k === 'E') return new THREE.Vector3(w / 2 - off, y, a - d / 2); return new THREE.Vector3(-w / 2 + off, y, d / 2 - a); }

/** 平面脏污面：几何局部 0..W × 0..H 朝 +Z */
export function planeSurf(W, H, holes = [], mat) {
  const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(W, 0), new THREE.Vector2(W, H), new THREE.Vector2(0, H)]);
  for (const h of holes) { const p = new THREE.Path(); if (h.arch) { p.moveTo(h.x, h.y); p.lineTo(h.x, h.y + h.h - h.w / 2); p.absarc(h.x + h.w / 2, h.y + h.h - h.w / 2, h.w / 2, Math.PI, 0, true); p.lineTo(h.x + h.w, h.y); p.closePath(); } else if (h.round) p.absarc(h.x + h.w / 2, h.y + h.h / 2, h.w / 2, 0, Math.PI * 2, true); else { p.moveTo(h.x, h.y); p.lineTo(h.x, h.y + h.h); p.lineTo(h.x + h.w, h.y + h.h); p.lineTo(h.x + h.w, h.y); p.closePath(); } s.holes.push(p); }
  const g = new THREE.ShapeGeometry(s, 24).toNonIndexed(), p = g.attributes.position, uv = new Float32Array(p.count * 2), d = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); d[i * 2] = p.getX(i) / W; d[i * 2 + 1] = p.getY(i) / H; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('dirtUv', new THREE.BufferAttribute(d, 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; return m;
}
/** 窗：frame 组（含窗台、窗套），glass 单独返回 */
export function windowModel(w, h, { style = 'grid', mat = M.paint('#f6f3ec', 0.4), depth = 0.18, cols = 2, rows = 2, sill = true, arch = false } = {}) {
  const b = new Builder('window'), f = 0.055;
  b.box(mat, f, h, depth, f / 2, 0, -depth / 2, { r: 0.004 }); b.box(mat, f, h, depth, w - f / 2, 0, -depth / 2, { r: 0.004 }); b.box(mat, w, f, depth, w / 2, h - f, -depth / 2, { r: 0.004 }); b.box(mat, w, f, depth, w / 2, 0, -depth / 2, { r: 0.004 });
  const t = 0.07; b.box(mat, t, h + t * 2, 0.022, -t / 2, -t, 0.011); b.box(mat, t, h + t * 2, 0.022, w + t / 2, -t, 0.011); b.box(mat, w + t * 2.6, t * 1.25, 0.034, w / 2, h, 0.017); if (sill) b.box(mat, w + t * 3, 0.03, 0.15, w / 2, -0.03, 0.06, { r: 0.01 });
  const z = -depth * 0.55; for (let i = 1; i < cols; i++) b.box(mat, i === cols / 2 ? 0.06 : 0.026, h - f, 0.045, w * i / cols, f / 2, z); for (let i = 1; i < rows; i++) b.box(mat, w - f, 0.026, 0.045, w / 2, h * i / rows, z);
  if (cols % 2 === 0) b.box(M.brass(), 0.014, 0.1, 0.02, w / 2 + 0.05, h * 0.45, z + 0.035);
  const g = new THREE.PlaneGeometry(w - f, h - f).toNonIndexed(); g.translate(w / 2, h / 2, z + 0.008); const glass = new THREE.Mesh(g, M.glass('#dcecee', 0.1)); glass.receiveShadow = false; return { frame: b.build(), glass };
}
export function doorModel(w = 0.86, h = 2.05, { mat = M.paint('#f1ede4', 0.45), knob = M.brass(), glass = false } = {}) {
  const b = new Builder('door'), t = 0.08; b.box(mat, t, h + t, 0.03, -t / 2, 0, 0.012); b.box(mat, t, h + t, 0.03, w + t / 2, 0, 0.012); b.box(mat, w + t * 2, t, 0.03, w / 2, h, 0.012); b.box(mat, w, h, 0.04, w / 2, 0, -0.02, { r: 0.003 });
  const panel = (x, y, pw, ph) => { const s = new THREE.Shape(); s.moveTo(-pw / 2, -ph / 2); s.lineTo(pw / 2, -ph / 2); s.lineTo(pw / 2, ph / 2); s.lineTo(-pw / 2, ph / 2); s.closePath(); const o = new THREE.Path(), q = 0.03; o.moveTo(-pw / 2 + q, -ph / 2 + q); o.lineTo(-pw / 2 + q, ph / 2 - q); o.lineTo(pw / 2 - q, ph / 2 - q); o.lineTo(pw / 2 - q, -ph / 2 + q); o.closePath(); s.holes.push(o); b.add(G.extrude(s, 0.006, 0.004), mat, x, y, 0.0); b.box(mat, pw - 0.12, ph - 0.12, 0.012, x, y - ph / 2 + 0.06, 0.004, { r: 0.005 }); };
  panel(w * 0.28, 0.5, w * 0.36, 0.68); panel(w * 0.72, 0.5, w * 0.36, 0.68); panel(w * 0.28, 1.43, w * 0.36, 0.94); panel(w * 0.72, 1.43, w * 0.36, 0.94);
  b.push(w - 0.07, 0.98, 0); b.lathe(knob, [[0, 0], [0.026, 0], [0.026, 0.006], [0.01, 0.01], [0.009, 0.03], [0.02, 0.036], [0.027, 0.05], [0.022, 0.064], [0, 0.068]], 0, 0, 0, { rx: Math.PI / 2 }); b.pop(); return b.build();
}
/** 沿墙的踢脚线 / 顶角线，skip 为门洞区间 [a0,a1] */
export function trim(len, h, y, prof, mat, skip = []) {
  const b = new Builder('trim'), segs = []; let x = 0; for (const [a, c] of skip.slice().sort((p, q) => p[0] - q[0])) { if (a > x) segs.push([x, a]); x = c; } if (x < len) segs.push([x, len]);
  for (const [a, c] of segs) { const s = new THREE.Shape(prof.map((p) => new THREE.Vector2(p[0], p[1] * h))); const g = G.extrude(s, c - a, 0); b.add(g, mat, c, y, 0, { ry: -Math.PI / 2 }); } return b.build();
}
export const BASE = [[0, 0], [0.016, 0], [0.016, 0.72], [0.012, 0.8], [0.012, 0.9], [0.006, 1], [0, 1]], CROWN = [[0, 0], [0.01, 0], [0.014, 0.2], [0.05, 0.7], [0.075, 0.8], [0.075, 1], [0, 1]];
/** 窗帘：波浪褶 */
export function curtain(w, h, mat, { gather = 0.35, folds = 7, seed = 1 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1, 90, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), amp = 0.026 + v * 0.026, ph = u * folds * 6.283 + Math.sin(u * 5 + seed) * 0.9 + Math.sin(v * 2.2 + seed) * 0.2; p.setXYZ(i, u * w * (1 + v * 0.06) + Math.cos(ph) * amp * 0.3, -v * h, Math.sin(ph) * amp + 0.06); } g.computeVertexNormals(); const m = mat.clone(); m.side = 2; const ms = new THREE.Mesh(g, m); ms.castShadow = ms.receiveShadow = true; return ms;
}
export function curtainPair(w, h, mat, rodMat = M.brass()) { const b = new Builder('curtain'), cw = w * 0.3; b.pipe(rodMat, [[-w * 0.18, h + 0.06, 0.08], [w * 1.18, h + 0.06, 0.08]], 0.012); b.sphere(rodMat, 0.024, -w * 0.19, h + 0.06, 0.08); b.sphere(rodMat, 0.024, w * 1.19, h + 0.06, 0.08); for (let i = 0; i < 9; i++) { b.torus(rodMat, 0.018, 0.003, -w * 0.15 + i * cw / 8.4, h + 0.055, 0.08, { ry: Math.PI / 2, a: 16, b2: 6 }); b.torus(rodMat, 0.018, 0.003, w * 1.15 - i * cw / 8.4, h + 0.055, 0.08, { ry: Math.PI / 2, a: 16, b2: 6 }); } const g = b.build(); const a = curtain(cw, h + 0.32, mat, { seed: 1 }), c = curtain(cw, h + 0.32, mat, { seed: 4 }); a.position.set(-w * 0.16, h + 0.04, 0.02); c.position.set(w * 1.16 - cw, h + 0.04, 0.02); g.add(a, c); return g; }
export function backdrop(kind, w, h, bright = 1.5) { const m = new THREE.MeshBasicMaterial({ map: skyline(kind), fog: false }); m.color.setScalar(bright); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); }
