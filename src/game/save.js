const KEY = 'tidy-room-v1';
const DEF = { coins: 0, up: {}, lv: {}, dex: {}, mem: {}, diff: 'normal', set: { sfx: 0.8, music: 0.6, sens: 1, fov: 72, q: 'high', invert: false }, tut: false };
export const save = (() => { let d; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { d = {}; } return { ...structuredClone(DEF), ...d, set: { ...DEF.set, ...(d.set || {}) } }; })();
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 隐私模式下不存档 */ } };
export const stars = () => Object.values(save.lv).reduce((s, l) => s + Object.values(l).reduce((a, q) => a + (q.stars || 0), 0), 0);
export const UPS = [
  { id: 'vac', tool: 'vacuum', name: '强力吸头', desc: '吸尘器更宽，吸力范围更大', cost: [120, 260, 480] }, { id: 'mop', tool: 'mop', name: '超细纤维拖布', desc: '拖把更宽、去污更快', cost: [120, 260, 480] }, { id: 'sponge', tool: 'sponge', name: '魔术海绵', desc: '海绵更大块，对付顽固污渍更省力', cost: [140, 300, 540] },
  { id: 'glass', tool: 'squeegee', name: '专业玻璃刮', desc: '刮条更长，一下顶两下', cost: [90, 200, 380] }, { id: 'wash', tool: 'washer', name: '增压水泵', desc: '水枪水柱更粗，冲得更快', cost: [160, 340, 600] }, { id: 'speed', tool: 'shoe', name: '防滑跑鞋', desc: '走得更快', cost: [100, 220, 400] }, { id: 'reach', tool: 'hand', name: '伸缩机械臂', desc: '够得更远，不用老弯腰', cost: [110, 240, 420] }, { id: 'tank', tool: 'bucket', name: '大容量水桶', desc: '拖把和海绵脏得更慢', cost: [90, 190, 340] },
];
export const lvl = (id) => save.up[id] || 0;
