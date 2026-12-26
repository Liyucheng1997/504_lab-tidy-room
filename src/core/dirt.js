import * as THREE from 'three';
import { dirtMaterial } from './materials.js';
import { clamp, fbm3, col } from './util.js';

const WHITE = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();

/** 自动展开：每个零件按主轴方向投影成小岛并装箱，写入 dirtUv */
function atlas(geos, density, max = 1024) {
  const isl = new Map(), pad = 3;
  geos.forEach((g, gi) => {
    const p = g.attributes.position.array, part = g.attributes.part ? g.attributes.part.array : null, n = g.attributes.position.count; const key = new Array(n / 3);
    for (let t = 0; t < n / 3; t++) {
      const o = t * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, ax = Math.abs(cx), ay = Math.abs(cy), az = Math.abs(cz);
      const ax3 = ax > ay && ax > az ? 0 : ay > az ? 1 : 2, sg = [cx, cy, cz][ax3] > 0 ? 1 : 0, k = (part ? part[t * 3] : gi) * 6 + ax3 * 2 + sg, a = ax3 === 0 ? 2 : 0, b = ax3 === 1 ? 2 : 1;
      let I = isl.get(k); if (!I) isl.set(k, (I = { a, b, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 })); for (let j = 0; j < 3; j++) { const q = o + j * 3; I.x0 = Math.min(I.x0, p[q + a]); I.x1 = Math.max(I.x1, p[q + a]); I.y0 = Math.min(I.y0, p[q + b]); I.y1 = Math.max(I.y1, p[q + b]); } key[t] = I;
    } g.userData.isl = key;
  });
  const L = [...isl.values()]; let d = density;
  for (let tries = 0; ; tries++) {
    let area = 0; for (const I of L) { I.w = Math.max(1, Math.ceil((I.x1 - I.x0) * d)) + pad * 2; I.h = Math.max(1, Math.ceil((I.y1 - I.y0) * d)) + pad * 2; area += I.w * I.h; }
    let W = 32; const mw = Math.max(...L.map((I) => I.w)); while (W < mw || W * W < area * 1.1) W *= 2; if (W > max && tries < 12) { d *= 0.8; continue; }
    L.sort((p, q) => q.h - p.h); let x = 0, y = 0, rh = 0; for (const I of L) { if (x + I.w > W) { x = 0; y += rh; rh = 0; } I.px = x; I.py = y; x += I.w; rh = Math.max(rh, I.h); } const H = Math.ceil((y + rh) / 4) * 4;
    if (H > max * 2 && tries < 12) { d *= 0.8; continue; }
    for (const g of geos) { const p = g.attributes.position.array, n = g.attributes.position.count, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const I = g.userData.isl[(i / 3) | 0]; uv[i * 2] = (I.px + pad + (p[i * 3 + I.a] - I.x0) * d) / W; uv[i * 2 + 1] = (I.py + pad + (p[i * 3 + I.b] - I.y0) * d) / H; } g.setAttribute('dirtUv', new THREE.BufferAttribute(uv, 2)); delete g.userData.isl; }
    return { W, H };
  }
}

export class DirtSurface {
  /**
   * meshes: 已放置到世界的网格（几何需非索引）。
   * opt: { name, kind:'floor'|'solid'|'glass', density, planar:{W,H}(已有 dirtUv), dust(p,n)->0..1, grime(p,n)->0..1, stamp:CanvasTexture, colors:[a,b], dustColor, rough, hard }
   */
  constructor(meshes, opt) {
    this.name = opt.name || '表面'; this.kind = opt.kind || 'solid'; this.hard = opt.hard || 1; this.opt = opt; this.meshes = meshes; this.done = { dust: true, grime: true }; this.flashT = -1; this.wetActive = false;
    const geos = meshes.map((m) => { if (m.geometry.index) m.geometry = m.geometry.toNonIndexed(); return m.geometry; });
    const { W, H } = opt.planar || atlas(geos, opt.density || 30); this.W = W; this.H = H;
    this.data = new Uint8Array(W * H * 4); this.pos = new Float32Array(W * H * 3); this.nrm = new Float32Array(W * H * 3); this.cov = new Uint8Array(W * H);
    this.raster(); this.fill(opt); this.compact();
    this.tex = new THREE.DataTexture(this.data, W, H); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    this.u = { tDirt: { value: this.tex }, tStamp: { value: opt.stamp || WHITE }, tBakeAO: { value: WHITE }, uDust: { value: col(opt.dustColor || '#877f74') }, uGrA: { value: col((opt.colors || ['#5a4526'])[0]) }, uGrB: { value: col((opt.colors || ['#5a4526', '#2e2413'])[1] || opt.colors[0]) }, uCov: { value: this.kind === 'glass' ? 0.62 : 0.9 }, uGrR: { value: opt.rough ?? 0.7 }, uWetMode: { value: this.kind === 'floor' || opt.wash ? 1 : 0 }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) } };
    const mc = new Map(); for (const m of meshes) { if (!mc.has(m.material)) mc.set(m.material, dirtMaterial(m.material, this.u, !!opt.stamp)); m.material = mc.get(m.material); if (this.kind === 'glass') m.material.depthWrite = false; m.userData.surf = this; }
    this.refresh();
  }
  raster() {
    const { W, H, pos, nrm, cov } = this;
    for (const m of this.meshes) {
      m.updateWorldMatrix(true, false); _nm.getNormalMatrix(m.matrixWorld); const g = m.geometry, p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.dirtUv.array, P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], N = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < p.count; i += 3) {
        const x0 = uv[i * 2] * W - 0.5, y0 = uv[i * 2 + 1] * H - 0.5, x1 = uv[i * 2 + 2] * W - 0.5, y1 = uv[i * 2 + 3] * H - 0.5, x2 = uv[i * 2 + 4] * W - 0.5, y2 = uv[i * 2 + 5] * H - 0.5, den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
        for (let k = 0; k < 3; k++) { P[k].fromBufferAttribute(p, i + k).applyMatrix4(m.matrixWorld); N[k].fromBufferAttribute(nn, i + k).applyMatrix3(_nm).normalize(); }
        const ax = Math.max(0, Math.floor(Math.min(x0, x1, x2))), bx = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2))), ay = Math.max(0, Math.floor(Math.min(y0, y1, y2))), by = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
        for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
          let a, b, c; if (Math.abs(den) < 1e-9) { a = 1; b = c = 0; } else { a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / den; b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / den; c = 1 - a - b; }
          const inside = a >= -0.001 && b >= -0.001 && c >= -0.001, j = y * W + x; if (!inside && (cov[j] || Math.min(a, b, c) < -0.6)) continue; if (inside && cov[j] === 2) continue; if (!inside) { a = clamp(a); b = clamp(b); c = clamp(c); const s = a + b + c; a /= s; b /= s; c /= s; }
          cov[j] = inside ? 2 : 1; const q = j * 3; pos[q] = P[0].x * a + P[1].x * b + P[2].x * c; pos[q + 1] = P[0].y * a + P[1].y * b + P[2].y * c; pos[q + 2] = P[0].z * a + P[1].z * b + P[2].z * c; nrm[q] = N[0].x * a + N[1].x * b + N[2].x * c; nrm[q + 1] = N[0].y * a + N[1].y * b + N[2].y * c; nrm[q + 2] = N[0].z * a + N[1].z * b + N[2].z * c;
        }
      }
    }
    for (let it = 0; it < 2; it++) { const add = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = y * W + x; if (cov[j]) continue; const s = x > 0 && cov[j - 1] ? j - 1 : x < W - 1 && cov[j + 1] ? j + 1 : y > 0 && cov[j - W] ? j - W : y < H - 1 && cov[j + W] ? j + W : -1; if (s >= 0) add.push(j, s); } for (let i = 0; i < add.length; i += 2) { const j = add[i], s = add[i + 1]; cov[j] = 1; for (let q = 0; q < 3; q++) { pos[j * 3 + q] = pos[s * 3 + q]; nrm[j * 3 + q] = nrm[s * 3 + q]; } } }
  }
  fill(o) {
    const { W, H, data, pos, nrm, cov } = this; let st = null;
    if (o.stamp) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.translate(0, H); g.scale(1, -1); g.drawImage(o.stamp.image, 0, 0, W, H); st = g.getImageData(0, 0, W, H).data; }
    this.stw = st ? new Float32Array(W * H) : null;
    for (let j = 0; j < W * H; j++) {
      if (!cov[j]) continue; _v.fromArray(pos, j * 3); _n.fromArray(nrm, j * 3).normalize();
      if (o.dust) data[j * 4] = clamp(o.dust(_v, _n)) * 255;
      if (st) { const a = st[j * 4 + 3] / 255; this.stw[j] = a > 0.12 ? a : 0; data[j * 4 + 1] = 255; } else if (o.grime) data[j * 4 + 1] = clamp(o.grime(_v, _n)) * 255;
      if (data[j * 4] < 12) data[j * 4] = 0; if (data[j * 4 + 1] < 12) data[j * 4 + 1] = 0;
    }
  }
  /** 按 0.4m 网格分桶，擦除时只遍历附近 */
  compact() {
    const { W, H, cov, pos } = this, S = 0.4, bk = new Map();
    for (let j = 0; j < W * H; j++) { if (!cov[j]) continue; const k = (Math.floor(pos[j * 3] / S) + 512) * 1048576 + (Math.floor(pos[j * 3 + 1] / S) + 512) * 1024 + Math.floor(pos[j * 3 + 2] / S) + 512; let b = bk.get(k); if (!b) bk.set(k, (b = [])); b.push(j); }
    this.cells = [...bk.values()].map((l) => { const c = new THREE.Vector3(); l.forEach((j) => { c.x += pos[j * 3]; c.y += pos[j * 3 + 1]; c.z += pos[j * 3 + 2]; }); c.divideScalar(l.length); let r = 0; l.forEach((j) => { r = Math.max(r, Math.hypot(pos[j * 3] - c.x, pos[j * 3 + 1] - c.y, pos[j * 3 + 2] - c.z)); }); return { l: Int32Array.from(l), c, r, wet: false }; });
    this.box = new THREE.Box3(); for (const c of this.cells) this.box.expandByPoint(c.c.clone().addScalar(c.r)).expandByPoint(c.c.clone().addScalar(-c.r));
  }
  sums() { const { data, cov, stw } = this; let d = 0, g = 0; for (let j = 0; j < cov.length; j++) if (cov[j] === 2) { d += data[j * 4]; g += stw ? stw[j] * data[j * 4 + 1] : data[j * 4 + 1]; } return [d / 255, g / 255]; }
  /** 以当前量作为初始值 */
  refresh() { [this.d0, this.g0] = this.sums(); this.d = this.d0; this.g = this.g0; const den = (this.opt.density || 30) ** 2; this.areaD = this.d0 / den; this.areaG = this.g0 / den; this.done.dust = this.d0 < 6; this.done.grime = this.g0 < 6; if (this.done.dust) this.d0 = this.d = 0; if (this.done.grime) this.g0 = this.g = 0; }
  /**
   * brush: { p, n, r } 圆刷；或 { p, n, t(宽方向单位向量), hw, hl } 矩形刷；ch: 0 灰尘 1 污渍；amt 0..1；wet 留下的水痕/泡沫
   * 返回本次擦掉的量
   */
  erase(b, ch, amt, wet = 0) {
    const { data, pos, nrm, cov, stw } = this, p = b.p, R = b.r || Math.hypot(b.hw, b.hl); let got = 0, hit = false; const A = amt * 255 / (ch === 1 ? this.hard : 1);
    if (this.box.distanceToPoint(p) > R) return 0; const t = b.t, n = b.n, bx = t ? _v.crossVectors(n, t) : null, cx = bx ? bx.x : 0, cy = bx ? bx.y : 0, cz = bx ? bx.z : 0;
    for (const c of this.cells) {
      if (c.c.distanceTo(p) > c.r + R) continue; const l = c.l;
      for (let i = 0; i < l.length; i++) {
        const j = l[i], dx = pos[j * 3] - p.x, dy = pos[j * 3 + 1] - p.y, dz = pos[j * 3 + 2] - p.z; let f;
        if (n && nrm[j * 3] * n.x + nrm[j * 3 + 1] * n.y + nrm[j * 3 + 2] * n.z < -0.25) continue;
        if (t) { const a = Math.abs(dx * t.x + dy * t.y + dz * t.z) / b.hw, q = Math.abs(dx * cx + dy * cy + dz * cz) / b.hl, w = Math.abs(dx * n.x + dy * n.y + dz * n.z); if (a > 1 || q > 1 || w > 0.16) continue; f = Math.min(1, (1 - Math.max(a * a * a * a, q * q * q)) * 3); }
        else { const d = Math.sqrt(dx * dx + dy * dy + dz * dz) / R; if (d > 1) continue; f = Math.min(1, (1 - d) * 2.2); }
        hit = true; const k = j * 4 + ch, o = data[k]; if (o) { let v = o - A * f; if (v < 16) v = 0; data[k] = v; if (cov[j] === 2) got += (o - v) * (ch === 1 && stw ? stw[j] : 1); }
        if (wet) { const w = wet * 255 * f; if (w > data[j * 4 + 2]) data[j * 4 + 2] = w; }
      }
      if (hit && wet) { c.wet = true; this.wetActive = true; }
    }
    if (hit) { this.dirtyTex = true; got /= 255; if (ch === 0) this.d = Math.max(0, this.d - got); else this.g = Math.max(0, this.g - got); } return got;
  }
  /** 增加脏污（猫爪印、奇遇） */
  soil(p, r, ch, amt) { let add = 0; for (const c of this.cells) { if (c.c.distanceTo(p) > c.r + r) continue; for (const j of c.l) { const d = Math.hypot(this.pos[j * 3] - p.x, this.pos[j * 3 + 1] - p.y, this.pos[j * 3 + 2] - p.z) / r; if (d > 1) continue; const k = j * 4 + ch, o = this.data[k], v = Math.max(o, amt * 255 * Math.min(1, (1 - d) * 2)); this.data[k] = v; if (this.cov[j] === 2) add += (v - o) / 255; } } if (ch === 0) { this.d += add; this.d0 = Math.max(this.d0, this.d); if (this.d > 6) this.done.dust = false; } this.dirtyTex = true; }
  /** 在高清污渍图上追加内容（爪印等）：先把已擦掉的部分烧进画布，再重置遮罩 */
  repaint(st, fn) {
    const { W, H, data, cov } = this, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) im.data[((H - 1 - y) * W + x) * 4 + 3] = data[(y * W + x) * 4 + 1]; g.putImageData(im, 0, 0);
    const q = st.g; q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(c, 0, 0, st.c.width, st.c.height); q.restore(); fn(st); this.opt.stamp.needsUpdate = true;
    g.clearRect(0, 0, W, H); g.save(); g.translate(0, H); g.scale(1, -1); g.drawImage(st.c, 0, 0, W, H); g.restore(); const a = g.getImageData(0, 0, W, H).data; let s = 0; for (let j = 0; j < W * H; j++) { if (!cov[j]) continue; const v = a[j * 4 + 3] / 255; this.stw[j] = v > 0.12 ? v : 0; data[j * 4 + 1] = 255; if (cov[j] === 2) s += this.stw[j]; } this.g = s; this.g0 = Math.max(this.g0, s); this.areaG = this.g0 / (this.opt.density || 30) ** 2; if (s > 6) this.done.grime = false; this.dirtyTex = true;
  }
  /** 够不着的地方不算脏：test(p,n) 返回能否从某个站位看到并够到 */
  access(test) {
    const { W, H, cov, data, pos, nrm, stw } = this, S = 3; for (let by = 0; by < H; by += S) for (let bx = 0; bx < W; bx += S) { let r = -1, any = false; for (let y = by; y < Math.min(H, by + S); y++) for (let x = bx; x < Math.min(W, bx + S); x++) { const j = y * W + x; if (cov[j] === 2 && (data[j * 4] || (data[j * 4 + 1] && (!stw || stw[j])))) { any = true; r = j; } } if (!any) continue; _v.fromArray(pos, r * 3); _n.fromArray(nrm, r * 3); if (test(_v, _n)) continue; for (let y = by; y < Math.min(H, by + S); y++) for (let x = bx; x < Math.min(W, bx + S); x++) { const j = y * W + x; data[j * 4] = 0; data[j * 4 + 1] = 0; } } this.refresh(); this.tex.needsUpdate = true;
  }
  left(ch) { return ch ? (this.g0 ? this.g / this.g0 : 0) : (this.d0 ? this.d / this.d0 : 0); }
  clear(ch, at) { for (let j = 0; j < this.cov.length; j++) this.data[j * 4 + ch] = 0; if (ch) { this.g = 0; this.done.grime = true; } else { this.d = 0; this.done.dust = true; } this.dirtyTex = true; if (at) { this.u.uFlash.value.set(at.x, at.y, at.z, 0.01); this.flashT = 0; } }
  update(dt) {
    if (this.flashT >= 0) { this.flashT += dt; this.u.uFlash.value.w = 0.01 + this.flashT * 5; if (this.flashT > 1.6) { this.flashT = -1; this.u.uFlash.value.w = 0; } }
    if (this.wetActive) { this.wt = (this.wt || 0) + dt; if (this.wt > 0.1) { const s = Math.max(1, Math.round(this.wt * (this.u.uWetMode.value ? 22 : 75))); this.wt = 0; let any = false; for (const c of this.cells) { if (!c.wet) continue; let w = false; for (const j of c.l) { const k = j * 4 + 2, v = this.data[k]; if (v) { this.data[k] = v > s ? v - s : 0; w = true; } } c.wet = w; any = any || w; } this.wetActive = any; this.dirtyTex = true; } }
    if (this.dirtyTex) { this.tex.needsUpdate = true; this.dirtyTex = false; }
  }
  /** 烘焙低分辨率环境遮蔽，cast(origin,dir,far)->距离或 -1 */
  bakeAO(cast, rays, step = 5, far = 1.1) {
    step = Math.max(step, Math.ceil(Math.sqrt(this.W * this.H / 5200))); const { W, H, cov, pos, nrm } = this, w = Math.ceil(W / step), h = Math.ceil(H / step), out = new Uint8Array(w * h * 4), val = new Float32Array(w * h).fill(-1), o = new THREE.Vector3(), d = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let j = -1; const mx = Math.min(W - 1, x * step + (step >> 1)), my = Math.min(H - 1, y * step + (step >> 1)); for (let r = 0; r <= step && j < 0; r++) for (let q = -r; q <= r && j < 0; q++) for (const [xx, yy] of [[mx + q, my - r], [mx + q, my + r], [mx - r, my + q], [mx + r, my + q]]) if (xx >= 0 && yy >= 0 && xx < W && yy < H && cov[yy * W + xx]) { j = yy * W + xx; break; } if (j < 0) continue;
      _n.fromArray(nrm, j * 3).normalize(); o.fromArray(pos, j * 3).addScaledVector(_n, 0.012); t.set(Math.abs(_n.x) > 0.8 ? 0 : 1, Math.abs(_n.x) > 0.8 ? 1 : 0, 0).cross(_n).normalize(); b.crossVectors(_n, t); let s = 0; const a0 = 0.3;
      for (let i = 0; i < rays; i++) { const u = (i + 0.5) / rays, r = Math.sqrt(u), z = Math.sqrt(1 - u), a = a0 + i * 2.399963; d.copy(t).multiplyScalar(r * Math.cos(a)).addScaledVector(b, r * Math.sin(a)).addScaledVector(_n, z); const hd = cast(o, d, far); if (hd >= 0) s += 1 - hd / far; } val[y * w + x] = 1 - s / rays;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let yy = -1; yy < 2; yy++) for (let xx = -1; xx < 2; xx++) { const X = x + xx, Y = y + yy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const v = val[Y * w + X]; if (v < 0) continue; const k = xx || yy ? 1 : 3; s += v * k; c += k; } const v = c ? Math.pow(s / c, 1.35) * 255 : 255; const i = (y * w + x) * 4; out[i] = out[i + 1] = out[i + 2] = v; out[i + 3] = 255; }
    const tx = new THREE.DataTexture(out, w, h); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; this.u.tBakeAO.value = tx;
  }
  dispose() { this.tex.dispose(); if (this.u.tBakeAO.value !== WHITE) this.u.tBakeAO.value.dispose(); if (this.opt.stamp) this.opt.stamp.dispose(); this.meshes.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); }
}

/** 常用灰尘分布：朝上的面积灰，带噪声 */
export const dustTop = (amt = 1, freq = 2.2) => (p, n) => (n.y > 0.35 ? n.y * amt * (0.55 + 0.75 * fbm3(p.x * freq, p.y * freq, p.z * freq)) : 0);
export const dustAll = (amt = 0.8, freq = 2.2) => (p, n) => amt * (n.y > 0.35 ? 1 : 0.6) * clamp(0.35 + 1.0 * fbm3(p.x * freq + 9, p.y * freq, p.z * freq));
/** 团块污渍：cover 覆盖率 0..1 */
export const grimeBlob = (cover = 0.4, freq = 3, seed = 0) => (p) => clamp((fbm3(p.x * freq + seed * 7.3, p.y * freq + seed, p.z * freq, 4) - (1 - cover) * 0.72 - 0.08) * 6);
/** 从底部往上蔓延的污垢 */
export const grimeLow = (h = 0.5, seed = 0) => (p) => clamp((h - p.y) / h * 1.6 + (fbm3(p.x * 4 + seed, p.y * 4, p.z * 4, 4) - 0.55) * 2.6);
