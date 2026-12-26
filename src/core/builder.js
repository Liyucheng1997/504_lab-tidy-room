import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, pfbm, RNG, clamp, smooth } from './util.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const seedR = new RNG(99);

/** 以米为单位的盒式投影 UV，U 沿最长边 */
export function boxUV(g) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2); g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()).toArray();
  const ox = seedR.next() * 3, oy = seedR.next() * 3, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z), k = ax > ay && ax > az ? 0 : ay > az ? 1 : 2; let u = k === 0 ? 2 : 0, v = k === 1 ? 2 : 1; if (s[v] > s[u]) [u, v] = [v, u];
    for (let j = 0; j < 3; j++) { uv[(i + j) * 2] = p.array[(i + j) * 3 + u] + ox; uv[(i + j) * 2 + 1] = p.array[(i + j) * 3 + v] + oy; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/** 轮廓倒角：在尖角处插入支撑点，让 Lathe 的平滑法线正确 */
export function prof(pts, b = 0.004) {
  const o = []; const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i]; if (i === 0 || i === n - 1) { o.push(p); continue; }
    const a = pts[i - 1], c = pts[i + 1], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const d1 = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1], d2 = [(c[0] - p[0]) / l2, (c[1] - p[1]) / l2];
    if (d1[0] * d2[0] + d1[1] * d2[1] > 0.86) { o.push(p); continue; }
    const q = Math.min(b, l1 * 0.3, l2 * 0.3);
    o.push([p[0] - d1[0] * q * 1.6, p[1] - d1[1] * q * 1.6], [p[0] - d1[0] * q, p[1] - d1[1] * q], [p[0] + d2[0] * q, p[1] + d2[1] * q], [p[0] + d2[0] * q * 1.6, p[1] + d2[1] * q * 1.6]);
  } return o;
}
export const curve2 = (f, n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));

export const G = {
  box(w, h, d, r = 0.008, seg = 2) { r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); return r < 0.0008 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, seg, r); },
  lathe(pts, seg = 40, bevel = 0.004, phi = TAU) { return new THREE.LatheGeometry(prof(pts, bevel).map((p) => new THREE.Vector2(Math.max(p[0], 0), p[1])), seg, 0, phi); },
  cyl(rt, rb, h, seg = 28, bevel = 0.004) { return G.lathe([[0, 0], [rb, 0], [rt, h], [0, h]], seg, bevel); },
  tube(points, r = 0.01, seg = 40, rs = 10, closed = false, tension = 0.5) { const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', tension); return new THREE.TubeGeometry(c, seg, r, rs, closed); },
  /** 折线管：直线段 + 圆角 */
  pipe(points, r = 0.01, bend = 0.04, rs = 10) {
    const P = points.map((p) => new THREE.Vector3(...p)), path = new THREE.CurvePath(); let prev = P[0];
    for (let i = 1; i < P.length - 1; i++) { const d1 = P[i].clone().sub(P[i - 1]), d2 = P[i + 1].clone().sub(P[i]), b = Math.min(bend, d1.length() * 0.49, d2.length() * 0.49), a = P[i].clone().addScaledVector(d1.normalize(), -b), c = P[i].clone().addScaledVector(d2.normalize(), b); if (prev.distanceTo(a) > 1e-4) path.add(new THREE.LineCurve3(prev, a)); path.add(new THREE.QuadraticBezierCurve3(a, P[i], c)); prev = c; }
    path.add(new THREE.LineCurve3(prev, P[P.length - 1])); return new THREE.TubeGeometry(path, P.length * 14, r, rs, false);
  },
  sphere(r, seg = 28) { return new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)); },
  torus(R, r, a = 40, b = 12, arc = TAU) { return new THREE.TorusGeometry(R, r, b, a, arc); },
  extrude(shape, depth, bevel = 0.004, seg = 14, bs = 2) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: bs, curveSegments: seg }); return toCreasedNormals(g, 0.6); },
  poly(pts, depth, bevel = 0.004) { return G.extrude(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), depth, bevel); },
  smoothBox(w, h, d, sx, sy, sz, f) { let g = new THREE.BoxGeometry(2, 2, 2, sx, sy, sz); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const o = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, o[0] * w / 2, o[1] * h / 2, o[2] * d / 2); } g.computeVertexNormals(); return g; },
  /** 抱枕 */
  pillow(w, h, d, seed = 1) { return G.smoothBox(w, h, d, 18, 4, 18, (x, y, z) => { const e = Math.sqrt(Math.max(0, 1 - x ** 4)) * Math.sqrt(Math.max(0, 1 - z ** 4)), pin = 1 - 0.07 * (1 - x * x) * z * z, pin2 = 1 - 0.07 * (1 - z * z) * x * x; const n = pfbm(x * 1.7 + seed * 3.1, z * 1.7 + seed, 256, 256, 3, seed); return [x * pin2, y * (0.05 + 0.95 * Math.pow(e, 0.7)) * (1 + n * 0.35), z * pin]; }); },
  /** 坐垫：圆角 + 鼓起 */
  cushion(w, h, d, puff = 0.22, round = 0.14, seed = 1) { const R = Math.min(round, h / 2.1); return G.smoothBox(w, h, d, 24, 8, 24, (x, y, z) => { let px = x * w / 2, py = y * h / 2, pz = z * d / 2; const ix = clamp(px, -w / 2 + R, w / 2 - R), iy = clamp(py, -h / 2 + R, h / 2 - R), iz = clamp(pz, -d / 2 + R, d / 2 - R), dx = px - ix, dy = py - iy, dz = pz - iz, l = Math.hypot(dx, dy, dz) || 1, k = R / l; if (l > 1e-5 && (dx || dy || dz)) { px = ix + dx * Math.min(k, 1.0); py = iy + dy * Math.min(k, 1); pz = iz + dz * Math.min(k, 1); } const b = (1 - x * x) * (1 - z * z); py += Math.sign(y) * Math.abs(y) * puff * h * b * (1 + pfbm(x * 2 + seed * 5, z * 2, 256, 256, 3, seed) * 0.8); return [px / (w / 2), py / (h / 2), pz / (d / 2)]; }); },
  /** 垂褶织物：平铺在 halfX×halfZ 的台面上，边缘下垂 */
  drape({ w, d, hx, hz, drop = 0.3, thick = 0.03, wr = 0.02, seed = 1, seg = 70, flare = 0.03, r = 0.05 }) {
    w = Math.min(w, 2 * (hx + r * 0.57 + drop)); const g = new THREE.PlaneGeometry(1, 1, seg, seg), p = g.attributes.position;
    const fold = (s, h) => { const a = Math.abs(s); if (a <= h) return [s, 0, 0]; const o = a - h, q = r * Math.PI / 2; if (o < q) { const t = o / r; return [Math.sign(s) * (h + Math.sin(t) * r), -(1 - Math.cos(t)) * r, t / (Math.PI / 2)]; } return [Math.sign(s) * (h + r), -r - (o - q), 1]; };
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * w, v = p.getY(i) * d, [x, y1, k1] = fold(u, hx), [z, y2, k2] = fold(v, hz); let y = Math.max(y1 + y2, -drop); const dn = Math.min(1, -y / drop);
      const n = pfbm(u * 2.1 + seed * 7, v * 2.1, 256, 256, 4, seed), rd = 1 - Math.abs(pfbm(u * 1.6 + n * 0.8 + seed, v * 1.6, 256, 256, 3, seed + 3)) * 3; const top = 1 - Math.max(k1, k2);
      y += top * (n * wr * 1.4 + Math.max(0, rd) * wr) + thick; const wave = Math.sin((k1 > k2 ? v : u) * 17 + n * 8) * flare * dn + n * flare * dn;
      p.setXYZ(i, x + (k1 > 0 ? Math.sign(u) * (wave + dn * flare * 0.6) : 0), y, z + (k2 > 0 ? Math.sign(v) * (wave + dn * flare * 0.6) : 0));
    }
    g.computeVertexNormals(); const nn = g.attributes.normal; let up = 0; for (let i = 0; i < nn.count; i++) up += nn.getY(i); if (up < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); } return g;
  },
  /** 揉皱的软布堆 */
  heap(w, h, d, seed = 1, seg = 34) { const g = new THREE.PlaneGeometry(2, 2, seg, seg), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getY(i); const m = Math.max(Math.abs(x), Math.abs(z)), l = Math.hypot(x, z) || 1; x *= m / l; z *= m / l; const a = Math.atan2(z, x), rr = 1 + 0.26 * pfbm(Math.cos(a) * 1.2 + seed * 9, Math.sin(a) * 1.2, 256, 256, 3, seed), n = pfbm(x * 1.2 + seed * 3, z * 1.2, 256, 256, 2, seed), rd = 1 - Math.abs(pfbm(x * 0.9 + n * 1.6 + z * 0.5, z * 1.7 - x * 0.6 + seed, 256, 256, 2, seed + 5)) * 3.6; const e = Math.sqrt(Math.max(0, 1 - m ** 3)); p.setXYZ(i, x * w / 2 * rr, h * e * (0.5 + 0.5 * Math.pow(Math.max(0, rd), 1.6) + n * 0.7), z * d / 2 * rr); } const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); return g; },
  /** 弯曲叶片：沿 +Z 伸出，bend 为下垂 */
  leaf(len, wid, bend = 0.5, fold = 0.25, shape = (t) => Math.sin(Math.PI * Math.pow(t, 0.75)), seg = 9) { const pos = [], ix = []; let y = 0, z = 0, a = 0.5; const dl = len / seg; for (let i = 0; i <= seg; i++) { const t = i / seg, w = wid / 2 * Math.max(0.001, shape(t)); for (const s of [-1, -0.5, 0, 0.5, 1]) pos.push(s * w, y + Math.abs(s) * w * fold, z); a -= bend * 2.2 / seg; y += Math.sin(a) * dl; z += Math.cos(a) * dl; } for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) { const q = i * 5 + j; ix.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; },
};

let partId = 1;
/** 建模器：按材质收集零件，合并成少量网格。y 参数为零件底部高度 */
export class Builder {
  constructor(name = '') { this.name = name; this.parts = new Map(); this.stack = [new THREE.Matrix4()]; this.extra = []; this.noShadow = new Set(); }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); return this; }
  pop() { this.stack.pop(); return this; }
  add(geo, mat, x = 0, y = 0, z = 0, o = {}) {
    if (o.uv !== 'keep') geo = boxUV(geo); else if (geo.index) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
    if (!mat.vertexColors) geo.deleteAttribute('color');
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e); const s = o.s ?? 1; Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s);
    geo.applyMatrix4(_m.compose(_p.set(x, y, z), _q, _s)); geo.applyMatrix4(this.stack[this.stack.length - 1]);
    const id = new Float32Array(geo.attributes.position.count).fill(partId++); geo.setAttribute('part', new THREE.BufferAttribute(id, 1));
    if (!this.parts.has(mat)) this.parts.set(mat, []); this.parts.get(mat).push(geo); return this;
  }
  box(mat, w, h, d, x = 0, y = 0, z = 0, o = {}) { return this.add(G.box(w, h, d, o.r ?? 0.006, o.seg ?? 2), mat, x, y + h / 2, z, o); }
  cyl(mat, rt, rb, h, x = 0, y = 0, z = 0, o = {}) { return this.add(G.cyl(rt, rb, h, o.seg ?? 28, o.b ?? 0.004), mat, x, y, z, o); }
  lathe(mat, pts, x = 0, y = 0, z = 0, o = {}) { if (o.flip) pts = pts.slice().reverse(); return this.add(G.lathe(pts, o.seg ?? 40, o.b ?? 0.004, o.phi), mat, x, y, z, o); }
  sphere(mat, r, x = 0, y = 0, z = 0, o = {}) { return this.add(G.sphere(r, o.seg ?? 24), mat, x, y, z, o); }
  tube(mat, pts, r, o = {}) { return this.add(G.tube(pts, r, o.seg ?? 32, o.rs ?? 10, o.closed), mat, o.x || 0, o.y || 0, o.z || 0, o); }
  pipe(mat, pts, r, o = {}) { return this.add(G.pipe(pts, r, o.bend ?? 0.04, o.rs ?? 12), mat, o.x || 0, o.y || 0, o.z || 0, o); }
  torus(mat, R, r, x = 0, y = 0, z = 0, o = {}) { return this.add(G.torus(R, r, o.a ?? 40, o.b2 ?? 12, o.arc), mat, x, y, z, o); }
  /** 贴图面片（面向 +Z），UV 0..1 */
  plane(mat, w, h, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.PlaneGeometry(w, h, o.sx || 1, o.sy || 1), mat, x, y, z, { ...o, uv: 'keep' }); }
  obj(o3, x = 0, y = 0, z = 0, ry = 0) { o3.position.set(x, y, z); o3.rotation.y += ry; this.extra.push(o3); return this; }
  build() {
    const g = new THREE.Group(); g.name = this.name;
    for (const [mat, list] of this.parts) { const geo = list.length > 1 ? mergeGeometries(list) : list[0]; if (!geo) throw new Error('merge failed ' + this.name + ' ' + mat.name); const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.transparent; m.receiveShadow = true; g.add(m); }
    this.extra.forEach((e) => g.add(e)); return g;
  }
}
export const build = (name, f) => { const b = new Builder(name); f(b); return b.build(); };
export { mergeGeometries, mergeVertices, toCreasedNormals };
