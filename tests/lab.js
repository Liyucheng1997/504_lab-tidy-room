// 建模检视台：lab.html?lv=bedroom 或 ?m=models/furniture.js:bed
import * as THREE from 'three';
import { Pipeline } from '../src/core/pipeline.js';
import { World } from '../src/game/world.js';
const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), powerPreference: 'high-performance', preserveDrawingBuffer: true }); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
const pipe = new Pipeline(r); pipe.size(W, H); const cam = new THREE.PerspectiveCamera(60, W / H, 0.03, 80);
const T = {}; let t0 = performance.now(); const mark = (k) => { T[k] = Math.round(performance.now() - t0); t0 = performance.now(); };
const L = (await import(`../src/levels/${q.get('lv') || 'bedroom'}.js`)).default; mark('import'); const w = new World(r, L, { seed: 1, diff: q.get('d') || 'normal' }); await L.build(w); mark('build'); await w.finalize(); mark('finalize'); w.update(0, 0.016);
window.shot = (x, y, z, tx, ty, tz, fov = 65) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); w.cull(cam); pipe.render(w.scene, cam); r.info.autoReset = false; r.info.reset(); r.render(w.scene, cam); return r.info.render.triangles; };
window.W = w; window.THREE = THREE; window.R = r; window.info = () => ({ T, tris: w.tris, tm: w.tm, prog: r.info.programs.length, compile: Math.round(w.compileMs), cat: w.cat, surf: w.surfaces.map((s) => [s.name, s.W, s.H, +s.areaD.toFixed(2), +s.areaG.toFixed(2)]) }); window.ready = true;
