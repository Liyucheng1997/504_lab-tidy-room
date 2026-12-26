import { M } from '../core/materials.js';
import * as F from '../models/furniture.js';
import * as BA from '../models/bath.js';
import * as P from '../models/props.js';
import { build } from '../core/builder.js';
import { grimeBlob, grimeLow } from '../core/dirt.js';
import { clamp } from '../core/util.js';
import * as THREE from 'three';
export default {
  id: 'bathroom', name: '泛黄的浴室', sub: '霉斑、水垢，还有一面看不清的镜子', star: 2, tools: ['hand', 'vacuum', 'mop', 'sponge', 'squeegee'], par: 480, exposure: 0.72, need: 3, env: 1.05,
  intro: '租客搬走了，留下一屋子水垢和霉斑。听说把镜子擦干净，会看到有意思的东西。', start: { x: 0.2, z: 1.05, yaw: 0.35 }, cam: { r: 6.0, y: 4.0, a: 0.62, t: [0, 0.7, 0] }, music: 2,
  events: { bubbles: 5, sprites: 1, mirror: 3, treasure: 2, cat: 1, shrink: 2 },
  build(L) {
    const w = 3.6, d = 3.1, h = 2.6, t = M.tile({ n: 8, metres: 1.2, c1: '#e6efe9', grout: '#b7beb6' }), mold = ['#5c6138', '#2f3a22'], lime = ['#c2a869', '#8a7440'];
    L.room({ w, d, h, floor: M.ptile('#efe9dc', '#35607a', '#c9803f'), walls: { all: t }, base: false, sky: 'day', skyBright: 1.6, ceiling: M.wall('#f4f4ee'),
      windows: [{ wall: 'N', a: 0.55, y: 1.35, w: 0.95, h: 0.85, cols: 2, rows: 1 }], doors: [{ wall: 'S', a: 0.45, mat: M.paint('#e7eee9', 0.45) }],
      floorDirt: { dust: 0.35, stains: (s) => { s.spill(-0.2, 0.2, 0.3, '#8c7a3e', 0.7); s.mold(1.4, -1.1, 0.4, 120); s.mold(-1.5, -0.5, 0.25, 60); s.walk([[-0.7, 1.3], [0.1, 0.4], [0.9, -0.2]], '#6a5c3a', 0.33); s.spill(1.15, 0.7, 0.2, '#7e6a2c'); s.ring(-0.9, 0.75, 0.06, '#7e6a2c'); s.splat(0.5, 0.95, 0.13, '#2f8f7a'); } },
      wallDirt: { N: { hard: 1.2, stains: (s) => { s.mold(3.35, 0.5, 0.5, 170); s.mold(0.25, 2.35, 0.35, 110); s.mold(2.2, 0.9, 0.2, 60); s.drips(2.75, 1.0, 0.1, '#a98f4c', 6); } }, E: { hard: 1.2, stains: (s) => { s.mold(0.35, 0.6, 0.55, 190); s.mold(0.5, 2.3, 0.35, 100); s.drips(1.8, 0.9, 0.08, '#a98f4c', 5); } }, W: { stains: (s) => { s.drips(1.1, 1.05, 0.1, '#a98f4c', 6); s.mold(2.9, 0.4, 0.3, 90); s.splat(1.45, 0.95, 0.06, '#3aa0a8'); } }, S: { stains: (s) => { s.mold(3.35, 0.3, 0.3, 80); s.smear(1.9, 1.1, 0.3, 0.1, '#8c7a3e', 1.2); } } } });
    L.sun([0.35, -0.72, 0.6], '#fff0d8', 12); L.ambient('#e8f3f6', '#cbbd9e', 1.7); L.put(F.ceilLamp(0.2, '#fff8ea'), 0.2, h, 0.2, 0, { ceil: true, solid: false }); L.point(0.2, 2.25, 0.2, '#fff0d8', 3, { dist: 5 });
    L.put(BA.tub(), -0.88, 0, -1.02, 0, { name: '猫脚浴缸', solid: [{ x: 0, z: 0, w: 1.6, d: 0.76, y0: 0.13, y1: 0.6 }], dirt: { grime: (p, n) => clamp(grimeBlob(0.5, 4, 3)(p) + (p.y < 0.34 && p.y > 0.15 && n.y > 0.1 ? 0.8 : 0)), colors: lime, rough: 0.45, hard: 1.2, density: 30 } });
    const sg = BA.showerGlass(0.95, 1.95); sg.frame.add(sg.glass); L.put(sg.frame, 0.83, 0, -0.5, 0, { solid: [{ x: 0.47, z: 0, w: 0.98, d: 0.04, y1: 2 }], name: '淋浴隔断' }); L.glass(sg.glass, '淋浴玻璃', { cover: 0.78, freq: 7, colors: ['#d2c79f', '#a89a6a'] }); L.onWall(BA.showerSet(), 'N', 3.1, 0, { name: '花洒', solid: false, dirt: { grime: 0.4, freq: 9, colors: lime, density: 40 } });
    L.put(BA.toilet(), 1.44, 0, 0.32, -Math.PI / 2, { name: '马桶', dirt: { grime: (p, n) => clamp(grimeBlob(0.45, 6, 5)(p) + grimeLow(0.12, 2)(p)), colors: ['#a88b3e', '#6e5820'], rough: 0.4, hard: 1.3, density: 34 } }); L.onWall(BA.tpHolder(), 'E', 1.32, 0.72);
    L.put(BA.vanity(0.95), -1.53, 0, 0.42, Math.PI / 2, { name: '洗手台', dirt: { grime: 0.42, freq: 5, colors: lime, rough: 0.5, dust: 0.4, density: 34 } }); const mr = BA.roundMirror(0.38), g = new THREE.Group(); g.add(mr.frame, mr.mirror); L.onWall(g, 'W', d / 2 - 0.42, 1.18); L.mirror = L.glass(mr.mirror, '圆镜', { cover: 0.85, freq: 6 }); L.mirrorPos = L.wp('W', d / 2 - 0.42, 1.56, 0.05);
    for (const s of [-1, 1]) { L.onWall(build('壁灯', (b) => { b.cyl(M.brass(), 0.045, 0.045, 0.015, 0, 0, 0, { rx: Math.PI / 2 }); b.pipe(M.brass(), [[0, 0, 0.01], [0, 0, 0.08], [0, 0.05, 0.08]], 0.007, { bend: 0.02 }); b.sphere(M.glow('#fff0d4', 2.2), 0.05, 0, 0.1, 0.08); }), 'W', d / 2 - 0.42 + s * 0.52, 1.5); }
    L.put(BA.washer(), 1.48, 0, 1.17, -Math.PI / 2, { name: '洗衣机', dirt: { dust: 0.9, grime: 0.35, freq: 4, colors: ['#8c8468', '#5e583e'] } }); L.onWall(BA.towelRack(0.6), 'S', 1.55, 1.35); L.put(BA.bathMat(), -0.75, 0, -0.25, 0, { solid: false, name: '地垫', dirt: { dust: 0.7, grime: 0.35, freq: 6, colors: mold } }); L.put(BA.stool3(), 0.32, 0, -1.18, 0, { name: '小凳' });
    L.put(F.plant('monstera', M.ceramic('#e4ddd0'), 0.62, 4), -1.5, 0, 1.28, 0.5, { name: '龟背竹' }); L.put(F.trashBin(), 0.98, 0, 0.82, 0).scale.setScalar(0.72); L.onWall(build('壁龛', (b) => { for (const y of [0, 0.28]) b.box(M.marble('#f1efec', '#9b9a9c'), 0.5, 0.02, 0.14, 0, y, 0.07, { r: 0.004 }); }), 'E', 0.5, 1.15); L.put(P.towelFold('#d98f6a'), 1.44, 0.852, 1.2, Math.PI / 2, { solid: false });
    L.trash('tissue', -1.45, 0.72, { y: 0.79 }); L.trash('bottle', -0.6, -1.0, { y: 0.19 }); L.scatter(['tissue', 'tissue', 'paper', 'bottle', 'wrap', 'cup', 'news'], 12);
    const e = L.wp('E', 0.5, 1.17, 0.07), e2 = L.wp('E', 0.5, 1.45, 0.07); L.tidy(P.duck(), [0.5, 0, 0.35, 1], [-1.62, 0.592, -1.02, 1.2], '小黄鸭', { where: '浴缸边', sfx: 'duck' }); L.tidy(P.toothCup(), [-0.3, 0, 0.85, 0], [-1.62, 0.79, 0.77, 0.3], '牙刷杯', { where: '洗手台', sfx: 'glass' }); L.tidy(P.bottle('#e6b9a0', 0.18, '洗'), [-0.15, 0.032, -0.35, 1, Math.PI / 2], [e.x, e.y, e.z - 0.1, -Math.PI / 2], '洗发水', { where: '淋浴壁架' }); L.tidy(P.bottle('#8fb8a8', 0.2, '护'), [1.25, 0.032, -0.15, 2, Math.PI / 2], [e.x, e.y, e.z + 0.02, -Math.PI / 2], '护发素', { where: '淋浴壁架' }); L.tidy(P.bottle('#d9cfa8', 0.16, '沐'), [-1.0, 0.032, 0.2, 0.4, Math.PI / 2], [e2.x, e2.y, e2.z, -Math.PI / 2], '沐浴露', { where: '淋浴壁架' });
    L.tidy(P.towelFold('#7fa6a3'), [0.55, 0, 1.15, 0.8], [0.32, 0.43, -1.18, 0.3], '毛巾', { where: '小凳上', sfx: 'soft' }); L.tidy(P.clothes('#c9b7d6', 3), [0.1, 0, 0.0, 0], [1.44, 0.95, 1.2, 1], '脏睡衣', { where: '洗衣机上', sfx: 'soft' });
    L.crumb('hair', 40, { x: 1.2, z: -1.0, r: 0.6 }); L.crumb('hair', 26); L.crumb('dustball', 14); L.web(w / 2 - 0.02, h - 0.02, d / 2 - 0.02, -1, -1, 0.45); L.secret(P.locket(), -0.95, 0.182, -1.05, 0.5, 'bathroom');
  },
};
