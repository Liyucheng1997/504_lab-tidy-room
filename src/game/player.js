import * as THREE from 'three';
import { clamp, damp, V } from '../core/util.js';
/** 第一人称移动：圆柱体对有向盒碰撞，支持蹲下、缩小、失重 */
export class Player {
  constructor(cam) { this.cam = cam; this.p = V(); this.v = V(); this.yaw = 0; this.pitch = 0; this.eye = 1.62; this.crouch = 0; this.s = 1; this.ts = 1; this.bob = 0; this.sens = 1; this.zero = false; this.shake = 0; this.step = 0; }
  spawn(st, zero) { this.p.set(st.x, 0, st.z); this.v.set(0, 0, 0); this.yaw = st.yaw; this.pitch = -0.12; this.zero = zero; this.y = zero ? 0.1 : 0; this.s = this.ts = 1; this.crouch = 0; this.vy = 0; }
  look(dx, dy) { this.yaw -= dx * 0.0021 * this.sens; this.pitch = clamp(this.pitch - dy * 0.0021 * this.sens, -1.5, 1.5); }
  collide(w) {
    const r = 0.23 * this.s, h = Math.max(0.05, (this.eye + 0.1) * this.s), y = this.y; const { w: W, d: D, h: H } = w.size; this.p.x = clamp(this.p.x, -W / 2 + r, W / 2 - r); this.p.z = clamp(this.p.z, -D / 2 + r, D / 2 - r);
    for (let it = 0; it < 3; it++) for (const c of w.colliders) { if (c.y0 > y + h || c.y1 < y + 0.03) continue; const dx = this.p.x - c.x, dz = this.p.z - c.z, s = Math.sin(c.ry), k = Math.cos(c.ry), lx = dx * k - dz * s, lz = dx * s + dz * k, qx = clamp(lx, -c.hw, c.hw), qz = clamp(lz, -c.hd, c.hd); let ox = lx - qx, oz = lz - qz, d = Math.hypot(ox, oz); if (d >= r) continue; let nx, nz; if (d > 1e-5) { const m = (r - d) / d; nx = lx + ox * m; nz = lz + oz * m; } else { const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz); if (px < pz) { nx = Math.sign(lx || 1) * (c.hw + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (c.hd + r); } } this.p.x = c.x + nx * k + nz * s; this.p.z = c.z - nx * s + nz * k; }
    void H;
  }
  update(dt, inp, w) {
    this.s = damp(this.s, this.ts, 5, dt); const f = inp.f, r = inp.r, l = Math.hypot(f, r) || 1; const sp = (inp.run ? 3.7 : 2.35) * (this.crouch > 0.5 && !this.zero ? 0.55 : 1) * Math.pow(this.s, 0.55); const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); let tx = (-sy * f + cy * r) / l * sp, tz = (-cy * f - sy * r) / l * sp; if (!f && !r) tx = tz = 0;
    const k = this.zero ? 2.2 : 11; this.v.x = damp(this.v.x, tx, k, dt); this.v.z = damp(this.v.z, tz, k, dt); this.p.x += this.v.x * dt; this.p.z += this.v.z * dt;
    if (this.zero) { const up = (inp.up ? 1 : 0) - (inp.down ? 1 : 0) + (f ? Math.sin(this.pitch) * f : 0); this.vy = damp(this.vy, up * 1.5, 2.4, dt); this.y = clamp(this.y + this.vy * dt, -0.9, w.size.h - this.eye - 0.18); this.crouch = damp(this.crouch, 0, 8, dt); } else { this.vy = (this.vy || 0) - 9.8 * dt; if (inp.up && this.y <= 0.001) this.vy = 2.9 * Math.sqrt(this.s); this.y = Math.max(0, this.y + this.vy * dt); if (this.y === 0) this.vy = 0; this.crouch = damp(this.crouch, inp.down ? 1 : 0, 10, dt); }
    this.eye = 1.62 - this.crouch * 0.95; this.collide(w); const mv = Math.hypot(this.v.x, this.v.z) / Math.pow(this.s, 0.55); let stepped = false; if (!this.zero && this.y === 0) { const o = this.bob; this.bob += mv * dt * 4.1; if (Math.floor(o / Math.PI) !== Math.floor(this.bob / Math.PI) && mv > 0.5) stepped = true; }
    const c = this.cam, sh = this.shake; this.shake = Math.max(0, sh - dt * 1.2); c.rotation.order = 'YXZ'; c.rotation.set(this.pitch + (Math.random() - 0.5) * sh * 0.03, this.yaw + (Math.random() - 0.5) * sh * 0.03, this.zero ? Math.sin(performance.now() * 0.0004) * 0.02 : 0); const amp = this.zero ? 0 : Math.min(mv / 2.4, 1) * 0.017; c.position.set(this.p.x + Math.cos(this.bob) * amp * cy * 0.6 * this.s, this.y + (this.eye + Math.abs(Math.sin(this.bob)) * amp) * this.s, this.p.z - Math.cos(this.bob) * amp * sy * 0.6 * this.s); if (this.zero) c.position.y += Math.sin(performance.now() * 0.0009) * 0.02; const near = this.s < 0.5 ? 0.004 : 0.03; if (c.near !== near) { c.near = near; c.updateProjectionMatrix(); } return stepped;
  }
}
