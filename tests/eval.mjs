// 用法: node tests/eval.mjs <关卡> "<js 表达式>"（在检视台页面里执行）
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'], defaultViewport: { width: 640, height: 400 } });
const p = await b.newPage(); p.on('pageerror', async (e) => { console.log('[页面报错]', (e.stack || e.message).slice(0, 700)); if (!p.evaluating) { await b.close(); process.exit(1); } }); p.on('pageerror', (e) => console.log('[pageerror]', e.message));
try { await p.goto(`http://localhost:5504/lab.html?lv=${process.argv[2]}`); await p.waitForFunction('window.ready', { timeout: 45000 }); console.log(JSON.stringify(await p.evaluate(process.argv[3]), null, 1)); } catch (e) { console.log(e.message); } await b.close();
