// 用法: node tests/multi.mjs <关卡> <前缀> "<js>;shot" ...  每段 js 执行后截图
import puppeteer from 'puppeteer-core';
const [lv, out, ...js] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'], defaultViewport: { width: 640, height: 400 } });
const p = await b.newPage(); p.on('pageerror', async (e) => { console.log('[页面报错]', (e.stack || e.message).slice(0, 700)); if (!p.evaluating) { await b.close(); process.exit(1); } }); p.on('pageerror', (e) => console.log('[pageerror]', e.message)); await p.goto(`http://localhost:5504/lab.html?lv=${lv}`); await p.waitForFunction('window.ready', { timeout: 45000 }); let n = 0; for (const j of js) { console.log(JSON.stringify(await p.evaluate(j))); await p.screenshot({ path: `${out}${n++}.jpg`, type: 'jpeg', quality: 85 }); } await b.close();
