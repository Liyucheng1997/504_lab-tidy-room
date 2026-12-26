import { M } from '../core/materials.js';
import * as F from '../models/furniture.js';
import * as K from '../models/kitchen.js';
import * as P from '../models/props.js';
import { radiator } from '../models/living.js';
import { build } from '../core/builder.js';
import { grimeBlob } from '../core/dirt.js';
const shelf = (w) => build('碗架', (b) => { const wd = M.wood('teak'); for (const y of [0, 0.36]) { b.box(wd, w, 0.026, 0.24, 0, y, 0.12, { r: 0.006 }); for (const x of [-1, 1]) b.pipe(M.brass(), [[x * w * 0.38, y - 0.11, 0.004], [x * w * 0.38, y - 0.004, 0.004], [x * w * 0.38, y - 0.004, 0.2]], 0.006, { bend: 0.02 }); } });
export default {
  id: 'kitchen', name: '炸厨房事故现场', sub: '油污很顽固，海绵要多擦几下', star: 2, tools: ['hand', 'vacuum', 'mop', 'sponge', 'squeegee'], par: 480, exposure: 1.25, need: 1, env: 1,
  intro: '第一次照着视频做大餐，锅没糊，厨房糊了。番茄酱在墙上，面粉在地上，油在所有地方。', start: { x: 0.2, z: 1.1, yaw: 0.2 }, cam: { r: 6.9, y: 4.2, a: 0.5, t: [0, 0.8, 0] }, music: 1,
  events: { cat: 2, sprites: 2, bubbles: 3, courier: 3, blackout: 1, robot: 2, treasure: 2 },
  build(L) {
    const w = 4.4, d = 3.6, h = 2.7, tl = M.tile({ n: 8, metres: 1.2, c1: '#f4f1e8', grout: '#c9c3b6', brick: true, aspect: 2 });
    L.room({ w, d, h, floor: M.tile({ n: 4, metres: 1.4, c1: '#efe9dc', c2: '#6f8a84', grout: '#b9b2a4' }), walls: { all: M.wall('#f0e3cd'), N: tl }, base: M.paint('#f6f3ec', 0.4), sky: 'day', skyBright: 1.6,
      windows: [{ wall: 'N', a: 0.55, y: 1.12, w: 1.1, h: 1.1, cols: 2, rows: 2 }], doors: [{ wall: 'S', a: 0.5 }],
      floorDirt: { dust: 0.45, color: '#a39a8c', stains: (s) => { s.splat(0.3, -0.7, 0.26, '#a3271a', 26); s.spill(-0.9, -0.55, 0.26, '#8a5a1e'); s.walk([[0.3, -0.6], [-0.5, 0.5], [-1.0, 1.6]], '#8f2a1c'); s.speckle(-1.3, 0.35, 0.5, '#f7f1e4', 130, 0.03); s.smear(1.2, -0.25, 0.6, 0.18, '#7a5220', 0.4); s.splat(1.5, 1.2, 0.14, '#6b3b16'); s.ring(0.9, 1.35, 0.05); } },
      wallDirt: { N: { hard: 1.25, stains: (s) => { s.drips(2.45, 1.32, 0.16, '#a3271a', 7); s.splat(2.15, 1.18, 0.08, '#b5381f'); s.speckle(2.6, 1.25, 0.4, '#8a5a1e', 90, 0.014); s.drips(3.1, 1.15, 0.07, '#8a5a1e', 4); s.speckle(0.4, 1.15, 0.2, '#6d7d35', 30, 0.012); } }, W: { stains: (s) => { s.splat(1.7, 1.0, 0.13, '#a3271a', 20); s.smear(1.1, 0.9, 0.3, 0.1, '#8a5a1e', 0.8); } }, E: { stains: (s) => s.drips(2.5, 1.3, 0.1, '#8a5a1e', 4) } } });
    L.sun([0.42, -0.62, 0.62], '#ffe6c2', 9); L.ambient('#e0ecf5', '#cdb898', 1.4);
    const cab = M.paint('#5e7d74', 0.42), oil = ['#8a5f22', '#4d3410'];
    L.put(K.counter([{ w: 0.6, type: 'drawer' }, { w: 0.9, type: 'sink' }, { w: 0.6, type: 'dish' }, { w: 0.6, type: 'oven' }, { w: 0.5, type: 'door' }], { mat: cab }), -0.55, 0, -1.5, 0, { name: '橱柜台面', dirt: { grime: 0.5, freq: 3.4, colors: oil, rough: 0.3, hard: 1.25, density: 30, dust: 0.3 } });
    L.put(K.hob(), 0.25, 0.88, -1.49, 0, { solid: false, name: '灶台', dirt: { grime: 0.72, freq: 9, colors: ['#6e4a1a', '#2f1d0a'], rough: 0.3, hard: 1.5, density: 60 } });
    L.onWall(K.hood(), 'N', 2.45, 1.62, { name: '油烟机', dirt: { grime: 0.55, freq: 4, colors: oil, rough: 0.25, hard: 1.3 } }); L.point(0.25, 1.55, -1.35, '#ffe0aa', 1.4, { dist: 2.6 });
    L.onWall(K.wallCabinet(0.8, 0.7, { mat: cab }), 'N', 3.2, 1.5, { name: '吊柜', dirt: { dust: 0.8, grime: 0.3, colors: oil } }); L.onWall(K.utensilRail(0.62), 'N', 3.12, 1.38);
    L.put(K.fridge(), 1.8, 0, -1.42, 0, { name: '冰箱', dirt: { dust: 0.9, grime: 0.3, freq: 4, colors: ['#8a7a58', '#6b5a38'] } });
    L.put(K.kettle(), -0.05, 0.925, -1.35, 0.6, { solid: false }); L.put(K.toaster(), -1.85, 0.88, -1.6, 0.15, { solid: false, name: '面包机', dirt: { dust: 0.8, grime: 0.35, freq: 6, colors: oil } }); L.put(P.knifeBlock(), 0.85, 0.88, -1.62, 0, { solid: false }); L.put(P.bottle('#8a9a3a', 0.24, '油'), 0.66, 0.88, -1.68, 0, { solid: false });
    L.put(F.table({ w: 1.0, round: true, wood: M.wood('teak') }), 1.05, 0, 0.65, 0, { name: '餐桌', dirt: { grime: 0.45, freq: 4, colors: ['#8a4a22', '#5a2a14'], dust: 0.5, density: 36 } }); L.put(F.chair({ wood: M.wood('teak') }), 1.05, 0, 1.38, Math.PI, { name: '餐椅', dirt: { dust: 0.7 } });
    L.put(F.pendant('#c4553b', 0.75), 1.05, h, 0.65, 0, { ceil: true, solid: false }); L.point(1.05, 1.8, 0.65, '#ffd9a0', 3.2, { dist: 5 }); L.put(K.fruitBowl(), 1.25, 0.74, 0.5, 0.4, { solid: false });
    L.onWall(shelf(1.1), 'W', 1.35, 1.35); L.onWall(K.spiceShelf(0.7), 'W', 2.75, 1.45); L.onWall(radiator(0.8), 'W', 1.4, 0, { solid: true }); L.onWall(F.frame(0.5, 0.62, F.ART.shapes, { mat: M.paint('#2f3a38') }), 'E', 2.3, 1.4); L.onWall(build('挂钩', (b) => { b.box(M.wood('teak'), 0.4, 0.05, 0.02, 0, 0, 0.01); for (const x of [-0.12, 0.12]) b.pipe(M.brass(), [[x, 0.02, 0.02], [x, 0.0, 0.05], [x, 0.04, 0.06]], 0.006, { bend: 0.015 }); }), 'E', 3.05, 1.72);
    L.put(F.trashBin(), 1.9, 0, -0.72, 0); L.put(F.plant('fern', M.ceramic('#c4694a'), 0.7, 3), -1.95, 0.0, 1.5, 0, { name: '蕨' });
    L.trash('egg', -0.35, -1.3, { y: 0.88 }); L.trash('tin', 0.75, -1.35, { y: 0.88 }); L.trash('fish', 0.9, 0.75, { y: 0.74 }); L.trash('milk', -1.75, -1.3, { y: 0.88 }); L.trash('shard', -0.2, 0.15); L.trash('shard', 1.7, 0.2); L.scatter(['egg', 'tin', 'milk', 'banana', 'core', 'takeout', 'tissue', 'fish', 'bottle', 'can'], 16);
    L.tidy(P.pan(), [-0.55, 0, 0.75, 0.8], [0.11, 0.928, -1.62, 2.2], '平底锅', { where: '灶台上', sfx: 'metal' }); L.tidy(P.pot(), [1.75, 0, 0.9, 0.4], [0.39, 0.928, -1.38, 0.3], '珐琅锅', { where: '灶台上', sfx: 'metal' });
    const p = L.wp('W', 1.35, 1.376, 0.12), p2 = L.wp('W', 1.35, 1.736, 0.12); L.tidy(P.plateStack(4), [0.75, 0.74, 0.35, 0], [p.x, p.y, p.z + 0.3, 0], '一摞盘子', { where: '墙上碗架', sfx: 'glass' }); L.tidy(P.plate('#f3f1ea', 0.12, '#c9803f'), [-1.0, 0, 0.1, 0], [p.x, p.y, p.z, 0], '大盘子', { where: '墙上碗架', sfx: 'glass' }); L.tidy(P.mug('#d98f6a'), [1.35, 0.74, 0.95, 2], [p2.x, p2.y, p2.z + 0.32, 0.5], '橘色马克杯', { where: '墙上碗架', sfx: 'glass' }); L.tidy(P.mug('#8fb5ad'), [-1.45, 0, 0.9, 1], [p2.x, p2.y, p2.z + 0.12, 0.5], '绿色马克杯', { where: '墙上碗架', sfx: 'glass' });
    const a = L.wp('E', 3.05, 1.68, 0.02); L.tidy(K.apron(), [-0.1, 0.03, 1.15, 0.5, -Math.PI / 2], [a.x, a.y, a.z, -Math.PI / 2], '围裙', { where: '门边挂钩', sfx: 'soft' }); L.tidy(F.chair({ wood: M.wood('teak') }), [0.05, 0.21, 0.55, 0.5, Math.PI / 2], [0.38, 0, 0.4, 1.2], '倒下的椅子', { where: '餐桌旁' });
    L.crumb('crumb', 130, { x: 0.2, z: -0.5, r: 0.9 }); L.crumb('shard', 26, { x: -0.2, z: 0.15, r: 0.35 }); L.crumb('shard', 20, { x: 1.7, z: 0.2, r: 0.3 }); L.crumb('dustball', 12); L.crumb('crumb', 50, { x: 1.05, z: 0.65, r: 0.42, y: 0.74 });
    L.web(-w / 2 + 0.02, h - 0.02, d / 2 - 0.02, 1, -1, 0.5); L.secret(P.oldPhoto(1), 0.32, 0.003, -1.02, 0.4, 'kitchen');
  },
};
