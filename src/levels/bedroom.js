import * as THREE from 'three';
import { M } from '../core/materials.js';
import * as F from '../models/furniture.js';
import * as P from '../models/props.js';
import { dustTop, grimeBlob } from '../core/dirt.js';

export default {
  id: 'bedroom', name: '周末的小卧室', sub: '熟悉手感的第一间房', star: 1, tools: ['hand', 'vacuum', 'mop', 'sponge', 'squeegee'], par: 420, exposure: 0.85, need: 0, env: 0.95,
  intro: '加了一周的班，房间也跟着乱了一周。先把垃圾捡掉，再吸灰、拖地，最后把窗户擦亮。',
  start: { x: 0.95, z: 1.2, yaw: 0.35 }, cam: { r: 7.2, y: 4.6, a: 0.72, t: [0, 0.7, 0] }, music: 0,
  events: { cat: 3, sprites: 3, shrink: 2, treasure: 2, courier: 2, robot: 2 },
  build(L) {
    const w = 4.6, d = 4.2, h = 2.7;
    L.room({ w, d, h, floor: M.floor('oak'), walls: { all: M.wall('#dfe3dc'), N: M.wall('#8fa79b') }, base: M.paint('#f6f3ec', 0.4), crown: M.paint('#f6f3ec', 0.5), sky: 'day', skyBright: 1.7,
      windows: [{ wall: 'E', a: 1.25, y: 0.85, w: 1.7, h: 1.35, cols: 2, rows: 2, curtain: M.fabric('#e8dcc4', 0.5) }], doors: [{ wall: 'S', a: 0.35 }],
      floorDirt: { dust: 0.75, stains: (s) => { s.spill(0.9, 1.1, 0.2, '#5b3416'); s.ring(0.55, 1.25, 0.045); s.splat(-0.2, 1.45, 0.12, '#7a3b1a'); s.walk([[-1.4, 1.95], [-0.6, 0.9], [0.9, 0.35]], '#6a5438'); s.smear(1.5, -0.2, 0.4, 0.14, '#6b5a3c', 0.5); s.splat(1.75, 1.5, 0.1, '#3d5f8a'); } },
      wallDirt: { N: { stains: (s) => { s.smear(3.7, 1.2, 0.3, 0.1, '#8d8168', 1.2); } }, W: { stains: (s) => { const c = ['#d6483b', '#2f78c4', '#e9a21f', '#3f9a56']; s.crayon(s.arc(1.0, 0.75, 0.16, 0.16), c[2]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; s.crayon([[1.0 + Math.cos(a) * 0.2, 0.75 + Math.sin(a) * 0.2], [1.0 + Math.cos(a) * 0.28, 0.75 + Math.sin(a) * 0.28]], c[2]); } s.crayon([[1.45, 0.42], [1.45, 0.75], [1.65, 0.93], [1.85, 0.75], [1.85, 0.42], [1.45, 0.42]], c[0]); s.crayon([[1.6, 0.42], [1.6, 0.6], [1.7, 0.6], [1.7, 0.42]], c[1]); s.crayon(s.arc(2.1, 0.75, 0.06, 0.06), c[1]); s.crayon([[2.1, 0.69], [2.1, 0.52], [2.03, 0.4]], c[1]); s.crayon([[2.1, 0.52], [2.17, 0.4]], c[1]); s.crayon([[2.0, 0.62], [2.2, 0.62]], c[1]); s.crayon([[1.3, 0.4], [2.3, 0.39]], c[3]); } } },
    });
    L.sun([-0.82, -0.62, 0.28], '#ffe3b8', 14); L.ambient('#dbe8f5', '#c9b08e', 1.3);
    const wood = M.wood('oak');
    L.put(F.ceilLamp(), 0, h, 0, 0, { ceil: true, solid: false }); L.point(0, 2.35, 0, '#ffe2b6', 2.2, { dist: 7 });
    L.put(F.bed({ wood }), -0.95, 0, -1.0, 0, { name: '床', solid: [{ x: 0, z: 0, w: 1.62, d: 2.15, y0: 0.18, y1: 0.75 }], dirt: { dust: 0.6, density: 22 } });
    L.put(F.nightstand(wood), 0.22, 0, -1.84, 0, { name: '床头柜', dirt: { dust: 0.9 } }); const lamp = L.put(F.tableLamp(), 0.15, 0.525, -1.88, 0, { solid: false }); const ll = L.point(0.15, 0.86, -1.85, '#ffc987', 2.4, { dist: 3.4, shadow: false });
    L.interact(lamp, '开关台灯', L.lampToggle(lamp, ll));
    L.put(F.desk({ top: wood }), 1.55, 0, -1.72, 0, { name: '书桌', dirt: { dust: 1, grime: 0.38, freq: 5, colors: ['#6b4a2a', '#3f2a17'], density: 34 } });
    L.put(F.monitor(), 1.5, 0.74, -1.86, 0, { solid: false, name: '显示器', dirt: { dust: (p, n) => (n.z > 0.5 ? 0.75 : n.y > 0.4 ? 1 : 0.2), density: 40 } }); L.put(F.keyboard(), 1.42, 0.74, -1.56, 0, { solid: false }); L.put(F.officeChair(), 1.3, 0, -0.98, 2.6, { name: '转椅', dirt: { dust: 0.6 } });
    L.put(F.bookcase({ seed: 4, gaps: [2], mat: wood }), -2.13, 0, 0.62, Math.PI / 2, { name: '书架', dirt: { dust: 0.95 } });
    L.put(F.wardrobe(), 1.05, 0, 1.78, Math.PI, { name: '衣柜', dirt: { grime: 0.3, freq: 2.4, colors: ['#8b7a5a', '#6a5a3e'] } });
    L.put(F.rug(1.7, 1.15, F.stripeRug(['#efe6d3', '#c4694a', '#3e6570', '#d9a54f'])), 0.35, 0, 0.55, 0.06, { solid: false, name: '地毯', dirt: { dust: (p) => 0.85, density: 34, grime: 0.3, freq: 4, colors: ['#6b4a2a', '#4a3018'] } });
    L.put(F.plant('fig', M.ceramic('#e4ddd0'), 1.0, 2), 2.0, 0, -0.95 + 0.0, 0.5, { name: '琴叶榕', solid: [{ x: 0, z: 0, w: 0.32, d: 0.32 }] });
    L.put(F.guitar(), 0.62, 0, -1.93, 0, { solid: false }).rotation.x = -0.14; L.put(F.laundryBasket(), -0.05, 0, 1.78, 0, { name: '脏衣篮' }); L.put(F.trashBin(), 0.72, 0, -1.55, 0);
    L.onWall(F.frame(0.62, 0.82, F.ART.sea), 'N', 0.95, 1.42); L.onWall(F.frame(0.42, 0.55, F.ART.plant), 'N', 1.62, 1.55); L.onWall(F.frame(0.5, 0.5, F.ART.cat, { mat: M.brass(0.4), mw: 0.02 }), 'W', 3.4, 1.35);
    const sh = L.onWall(((g) => g)(new THREE.Group().add(((b) => b)(shelf(wood)))), 'N', 3.75, 1.45); void sh;
    L.put(F.plant('snake', M.ceramic('#b9694c'), 0.45, 5), 1.7, 1.475, -1.98, 0, { solid: false }); L.put(P.mug('#d98f6a'), 1.98, 0.74, -1.6, 0.6, { solid: false });
    /* 垃圾与归位 */
    L.trash('pizza', 0.85, 0.2, { y: 0.012, ry: 0.5 }); L.trash('can', 1.9, -1.62, { y: 0.74 }); L.trash('paper', 1.12, -1.55, { y: 0.74 }); L.trash('tissue', 0.3, -1.72, { y: 0.525 }); L.scatter(['can', 'paper', 'paper', 'chips', 'cup', 'bottle', 'tissue', 'core', 'wrap', 'banana'], 16);
    L.tidy(P.teddy(), [1.75, 0, 0.75, -2.2, -1.2], [-0.95, 0.63, -1.32, 0.15], '毛绒小熊', { where: '床头' }); L.tidy(P.cushionProp('#d98e4a'), [-0.05, 0, 0.35, 0.8], [-1.5, 0.56, -0.05, 0.5], '抱枕', { where: '床上' });
    L.tidy(P.shoes(), [0.5, 0, 1.35, 1.1], [-1.62, 0, 1.78, Math.PI], '运动鞋', { where: '门边' }); L.tidy(P.clothes('#5b7fa6', 1), [0.55, 0.012, 0.6, 0], [-0.05, 0.42, 1.78, 0], '脏衬衫', { where: '脏衣篮', sfx: 'soft' }); L.tidy(P.clothes('#b8554a', 2), [-0.4, 0.62, -0.5, 1], [-0.05, 0.47, 1.78, 1], '脏外套', { where: '脏衣篮', sfx: 'soft' });
    L.tidy(P.bookFlat('#a34a63', '小王子'), [1.55, 0, -0.3, 0.6], [-2.12, 0.796, 0.45, Math.PI / 2, 0, 0], '《小王子》', { where: '书架' }); L.tidy(P.bookFlat('#2f5d62', '海底'), [-0.5, 0, 1.5, 2], [-2.12, 0.832, 0.47, Math.PI / 2, 0, 0], '《海底两万里》', { where: '书架' }); L.tidy(P.gamepad(), [-0.35, 0, 0.95, 2], [-2.12, 0.8, 0.85, 1.4], '游戏手柄', { where: '书架' });
    L.tidy(F.skateboard(), [0.05, 0, 1.0, 0.4], [1.98, 0.1, 0.15, Math.PI / 2, 0, Math.PI / 2 - 0.12], '滑板', { where: '窗下靠墙' });
    L.crumb('dustball', 22, { rect: [-2.2, -2, 0.1, 0.3] }); L.crumb('dustball', 10); L.crumb('crumb', 90, { x: 0.9, z: 0.5, r: 0.6 }); L.crumb('crumb', 50, { x: 1.5, z: -0.9, r: 0.7 }); L.crumb('hair', 10);
    L.web(-w / 2 + 0.02, h - 0.02, -d / 2 + 0.02, 1, 1, 0.55); L.web(w / 2 - 0.02, h - 0.02, d / 2 - 0.02, -1, -1, 0.5);
    L.secret(P.locket(), -0.2, 0.004, -0.45, 0.6, 'bedroom');
  },
};
import { build } from '../core/builder.js';
const shelf = (wood) => build('搁板', (b) => { b.box(wood, 1.0, 0.025, 0.2, 0, 0, 0.1); for (const x of [-0.4, 0.4]) b.pipe(M.brass(), [[x, -0.12, 0.004], [x, -0.004, 0.004], [x, -0.004, 0.17]], 0.006, { bend: 0.02 }); });
