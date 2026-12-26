import * as THREE from 'three';
import { RNG, TAU, damp } from '../core/util.js';
import { mergeGeometries, G } from '../core/builder.js';

const R0 = new RNG(5);
const jitter = (g, k) => { const p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join(); if (!m.has(key)) m.set(key, 1 + R0.range(-k, k)); const s = m.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); return g; };
const strand = (l, r) => { const pts = []; let a = R0.next() * TAU, x = 0, z = 0; for (let i = 0; i < 5; i++) { pts.push([x, 0.003 + R0.next() * 0.012, z]); a += R0.range(-1.1, 1.1); x += Math.cos(a) * l / 5; z += Math.sin(a) * l / 5; } return G.tube(pts, r, 9, 3).toNonIndexed(); };
const TYPES = {
  crumb: { geo: () => jitter(new THREE.IcosahedronGeometry(0.009, 0), 0.4), cols: ['#c98f4a', '#a86c30', '#e0b26c', '#8a5626'], y: 0.005, s: [0.6, 1.6] },
  dustball: { geo: () => { const l = []; for (let i = 0; i < 46; i++) { const g = strand(0.05, 0.0005); g.rotateX(R0.next() * TAU); g.rotateZ(R0.next() * TAU); g.translate(0, 0.016, 0); l.push(g); } l.push(jitter(new THREE.IcosahedronGeometry(0.013, 1), 0.35).translate(0, 0.014, 0)); return mergeGeometries(l.map((g) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; })); }, cols: ['#8f8a82', '#7b766f', '#a29c92'], y: 0.002, s: [0.7, 1.5] },
  confetti: { geo: () => { const g = new THREE.PlaneGeometry(0.02, 0.013, 4, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 200) * 0.002); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; }, cols: ['#ff5d73', '#ffd23f', '#3bceac', '#4a8fe7', '#b57bee', '#ff9f43'], y: 0.004, s: [0.7, 1.3], ds: true },
  hair: { geo: () => { const l = []; for (let i = 0; i < 12; i++) l.push(strand(0.07, 0.0007)); return mergeGeometries(l); }, cols: ['#d9cbb4', '#3b3532', '#c98a4c', '#f2ede4', '#8b8178'], y: 0.002, s: [0.7, 1.4] },
  popcorn: { geo: () => { const l = []; for (let i = 0; i < 6; i++) { const g = jitter(new THREE.IcosahedronGeometry(0.007, 1), 0.3); g.translate(R0.range(-1, 1) * 0.007, R0.range(-1, 1) * 0.006, R0.range(-1, 1) * 0.007); l.push(g); } return mergeGeometries(l); }, cols: ['#fff3d0', '#ffe9b0', '#fdf8ea'], y: 0.009, s: [0.8, 1.3] },
  leaf: { geo: () => { const g = G.leaf(0.05, 0.03, 0.4, 0.4); g.translate(0, 0.002, -0.025); return g; }, cols: ['#b5652b', '#d8983e', '#8a4a22', '#a7923d'], y: 0.004, s: [0.7, 1.5], ds: true },
  bolt: { geo: () => { const a = new THREE.CylinderGeometry(0.007, 0.007, 0.005, 6).toNonIndexed(), b = new THREE.CylinderGeometry(0.0034, 0.0034, 0.02, 8).toNonIndexed(); b.translate(0, 0.012, 0); return mergeGeometries([a, b]).rotateZ(1.4); }, cols: ['#b9bdc2', '#8a8e93', '#c8a763'], y: 0.006, s: [0.8, 1.3], metal: 0.9 },
  bean: { geo: () => { const g = new THREE.SphereGeometry(0.006, 10, 8); g.scale(1, 0.62, 1.45); return g; }, cols: ['#4a2a18', '#5e3820', '#38200f'], y: 0.0036, s: [0.8, 1.2] },
  shard: { geo: () => jitter(new THREE.TetrahedronGeometry(0.014, 0), 0.4).scale(1, 0.35, 1.3), cols: ['#cfe3e2', '#e9f4f2', '#a9c7c6'], y: 0.003, s: [0.6, 1.6], metal: 0.1, rough: 0.1 },
};
/** 可被吸走的碎屑（实例化） */
export class Crumbs {
  constructor(root) { this.root = root; this.groups = new Map(); this.total = 0; this.left = 0; this.active = new Set(); this.cache = {}; this.d = new THREE.Object3D(); }
  add(kind, x, y, z, R, extra = {}) { if (!this.groups.has(kind)) this.groups.set(kind, { list: [], mesh: null }); const T = TYPES[kind]; const q = { p: new THREE.Vector3(x, y + T.y, z), ry: R.next() * TAU, rx: kind === 'dustball' ? 0 : R.range(-0.25, 0.25), s: R.range(...T.s) * (extra.s || 1), c: R.pick(extra.cols || T.cols), v: null, on: true, base: y + T.y }; this.groups.get(kind).list.push(q); this.total++; this.left++; return q; }
  finalize() { for (const [kind, g] of this.groups) { if (g.mesh) { this.root.remove(g.mesh); g.mesh.dispose(); } const T = TYPES[kind], geo = (TYPES[kind].cg ||= T.geo()), mat = (T.cm ||= new THREE.MeshStandardMaterial({ roughness: T.rough ?? 0.85, metalness: T.metal || 0, side: T.ds ? 2 : 0 })), cap = g.list.length + 80; const m = (g.mesh = new THREE.InstancedMesh(geo, mat, cap)); m.count = g.list.length; m.castShadow = kind !== 'hair'; m.receiveShadow = true; m.frustumCulled = false; const c = new THREE.Color(); g.list.forEach((q, i) => { this.write(m, i, q); m.setColorAt(i, c.set(q.c)); }); this.root.add(m); } }
  write(m, i, q) { const d = this.d; d.position.copy(q.p); d.rotation.set(q.rx, q.ry, 0); d.scale.setScalar(q.on ? q.s : 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
  /** 运行中追加 */
  spawn(kind, x, y, z, R, extra) { const had = this.groups.get(kind)?.mesh; const q = this.add(kind, x, y, z, R, extra), g = this.groups.get(kind); if (!had || g.list.length > g.mesh.instanceMatrix.count) this.finalize(); else { const i = g.list.length - 1; g.mesh.count = g.list.length; this.write(g.mesh, i, q); g.mesh.setColorAt(i, new THREE.Color(q.c)); g.mesh.instanceMatrix.needsUpdate = g.mesh.instanceColor.needsUpdate = true; } return q; }
  /** 吸尘：head 位置、半径；吸入点 mouth；返回吸进数量 */
  suck(head, r, dt, on, onEat) {
    let n = 0; for (const [, g] of this.groups) { let ch = false; for (let i = 0; i < g.list.length; i++) { const q = g.list[i]; if (!q.on) continue; const d = q.p.distanceTo(head); if (on && d < r) { q.v ||= new THREE.Vector3(); const f = (1 - d / r); q.v.addScaledVector(head.clone().sub(q.p).normalize(), dt * (9 + 50 * f * f)); q.v.x += (-(q.p.z - head.z)) * dt * 12; q.v.z += (q.p.x - head.x) * dt * 12; if (d < 0.055 + r * 0.06) { q.on = false; n++; this.left--; onEat && onEat(q); this.write(g.mesh, i, q); ch = true; continue; } }
      if (q.v) { q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(Math.exp(-6 * dt)); if (!(on && d < r)) q.p.y = damp(q.p.y, q.base, 8, dt); else q.p.y = Math.max(q.base, q.p.y); q.ry += dt * 9; if (q.v.lengthSq() < 0.0004 && !(on && d < r)) { q.v = null; q.p.y = q.base; } this.write(g.mesh, i, q); ch = true; } } if (ch) g.mesh.instanceMatrix.needsUpdate = true; } return n;
  }
  nearest(p) { let b = null, bd = 1e9; for (const [, g] of this.groups) for (const q of g.list) if (q.on) { const d = q.p.distanceTo(p); if (d < bd) { bd = d; b = q; } } return b; }
  clearAll() { for (const [, g] of this.groups) { g.list.forEach((q, i) => { q.on = false; this.write(g.mesh, i, q); }); g.mesh.instanceMatrix.needsUpdate = true; } this.left = 0; }
}
