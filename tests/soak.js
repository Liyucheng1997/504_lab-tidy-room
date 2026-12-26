/** 在游戏页内跑：逐个触发本关所有奇遇，走成功路线和不理会路线 */
window.soak = async (i, diff) => {
  const g = window.__g; g.R.next = Math.random; const out = []; if (g.sel !== i || !g.w || g.w.lvi !== i) await g.select(i); await g.begin(i); await until(() => g.state === 'play'); g.tut = -1; g.ui.tip(null); g.ev.next = 1e9; const st = g.ev.stop.bind(g.ev); g.ev.stop = () => { st(); g.ev.next = 1e9; }; g.noRender = true;
  const L0 = g.w.lights.map((l) => l.intensity), e0 = g.w.scene.environmentIntensity; const ids = Object.keys(g.def.events), P = 'POINT';
  for (const id of ids) for (const mode of ['do', 'ignore']) {
    g.ev.used.delete(id); const c0 = g.coins, w0 = g.wins; const E = window.__EV[id]; if (E.can && !E.can(g)) { out.push(id + ':不可用'); continue; }
    try { g.ev.start(id); run(1.5, 1 / 20); if (mode === 'do') { for (let k = 0; k < 12 && g.ev.cur; k++) { g.targets.filter((q) => q.on).forEach((q) => q.hit()); if (!g.ev.cur) break; g.w.inter.filter((q) => q.on && q.fn && /摸|抓|抱|包裹|挖|拍|招呼|说/.test(q.label)).forEach((q) => { if (g.ev.cur) q.fn(); }); if (g.asking) g.key('Digit1'); if (id === 'shrink' && k < 11) { const s = g.w.scene.children.filter((m) => m.isMesh && m.visible && Math.abs(m.scale.x - 0.02) < 1e-4); if (s[0]) { g.pl.p.x = s[0].position.x; g.pl.p.z = s[0].position.z; } } run(1, 1 / 15); } } run(80, 1 / 10); } catch (e) { out.push(id + ' 出错 ' + e.message + (e.stack || '').split('\n')[1]); if (g.ev.cur) try { g.ev.stop(); } catch { g.ev.cur = null; } }
    if (g.ev.cur) out.push(id + ' 没有结束'); if (mode === 'do' && g.wins === w0) out.push(id + ' 成功路线没有判定成功'); if (mode === 'do') out.push(`${id} +${g.coins - c0}`);
  }
  g.noRender = false; g.w.lights.forEach((l, k) => { if (Math.abs(l.intensity - L0[k]) > 4 && l !== g.w.sunL) out.push('灯没复原 ' + k + ' ' + L0[k] + '→' + l.intensity); }); if (Math.abs(g.w.scene.environmentIntensity - e0) > 0.01) out.push('环境光没复原'); if (g.pl.ts !== 1 || g.mult !== 1) out.push('玩家状态没复原'); void P; return out;
};
