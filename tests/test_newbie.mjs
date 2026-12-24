// 🔰 新手看得到、找得到（2026-12-24，兩學期）：① 筆電 1366×650 開始作答就看得到答案 ② 主線橫幅只有一行
//    ③ 本週任務、下一步建議寫出關卡名稱 ④ 鎖住的關卡寫出前一關名稱、可以點過去
import { launch, login, BASE } from './harness.mjs';
const { browser, context } = await launch({ viewport: { width: 1366, height: 650 } });
const page = await context.newPage(); let bad = 0; const errors = [];
page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const H = async sel => page.$eval(sel, e => Math.round(e.getBoundingClientRect().height));
await page.goto(BASE + '/11601/hub.html'); await login(page);

for (const [u, name] of [['11601/platform.html', '單元三'], ['11601/python.html', 'Python'], ['11601/digital/1.html', '單元一'], ['11602/media.html', '單元四'], ['11602/network.html', '單元五'], ['11602/data.html', '資料偵探'], ['11602/sheet.html', '試算表'], ['11602/cipher.html', '密碼特務']]) {
  await page.goto(BASE + '/' + u); await page.waitForSelector('#capsule details'); await page.waitForTimeout(200);
  const h = await H('#capsule details'); await page.click('#capsule summary'); const h2 = await H('#capsule details');
  ok(h <= 80 && h2 > h + 60, name + '：橫幅收成一行（' + h + 'px），點了才展開（' + h2 + 'px）');
}
let moved = 0;
const play = async (u, name) => {
  await page.goto(BASE + '/' + u.replace('#', '?n=' + Date.now() + '#')); await page.waitForSelector('#go, .stage'); await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 99999)); await page.evaluate(() => (document.querySelector('#go') || document.querySelector('.stage:not([disabled])')).click());
  await page.waitForSelector('.hud'); await page.waitForSelector('.pick'); await page.waitForTimeout(250);
  const see = () => page.evaluate(() => { const nav = document.querySelector('.ucards-ph.stuck > .ucards'), top = nav ? nav.getBoundingClientRect().bottom : 0, h = document.querySelector('.hud').getBoundingClientRect(), P = [...document.querySelectorAll('.pick')].map(e => e.getBoundingClientRect().bottom); return { hud: h.top >= top - 2, picks: Math.max(...P) <= innerHeight, y: Math.round(h.top) + '/' + Math.round(Math.max(...P)) }; });
  let s = await see(); ok(s.hud && s.picks, name + '：按開始 → 題目和答案都在畫面裡', s.y);
  let nx = null;   // 答對才有「下一題」：❤️ 用完前一直換答案；開局先補滿時間，避免被判「答太快」
  for (let k = 0; k < 14 && !nx; k++) {
    if (await page.$('#cool-box')) { await page.waitForSelector('#cool-ok:not([disabled])', { timeout: 12000 }); await page.click('#cool-ok').catch(() => {}); await page.waitForTimeout(300); nx = await page.$('#nx'); if (nx) break; }   // 🧊 冷靜一下
    const n = await page.$$eval('.pick:not([disabled])', L => L.length); if (!n) { await page.waitForTimeout(400); nx = await page.$('#nx'); if (nx || !(await page.$('.hud'))) break; continue; }
    await page.waitForTimeout(1600); await page.evaluate(k => { const L = document.querySelectorAll('.pick:not([disabled])'); if (L.length) L[k % L.length].click(); }, k); await page.waitForTimeout(500); nx = await page.$('#nx');
  }
  if (!nx) console.log('  （' + name + '：這次沒答對，跳過換題檢查）');
  else { await page.evaluate(() => window.scrollTo(0, 99999)); await nx.click().catch(() => {}); if (!(await page.waitForSelector('.hud ~ * .pick:not([disabled]), .pick:not([disabled])', { timeout: 4000 }).catch(() => null)) || !(await page.$('.hud'))) return console.log('  （' + name + '：❤️ 用完了，跳過換題檢查）'); await page.waitForTimeout(250); s = await see(); ok(s.hud && s.picks, name + '：換下一題 → 一樣看得到', s.y); moved++; }
};
await play('11601/platform.html#G1', 'G1'); await play('11602/media.html#M1', 'M1'); await play('11602/network.html#N1', 'N1');
ok(moved > 0, '換下一題有檢查到（' + moved + ' 關）');

for (const [T, C] of [['11601', 'mypc'], ['11602', 'x']]) {
  await page.goto(BASE + '/' + T + '/hub.html'); await page.waitForSelector('#hub-nav');
  const L = await page.evaluate(async () => {
    const start = new Date(CONFIG.TERM_START + 'T00:00:00'), out = [];
    for (const w of CONFIG.WEEKS) { const d = new Date(start.getTime() + (w.w - 1) * 6048e5 + 864e5); out.push([w.w, d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')]); }
    return out;
  });
  const short = [];
  for (const [w, d] of L) { await page.goto(BASE + '/' + T + '/hub.html?today=' + d); await page.waitForSelector('.wk-i'); for (const t of await page.$$eval('.wk-i b', B => B.map(b => b.textContent.trim()))) if (/^[A-Z]\d+$/.test(t)) short.push(w + ':' + t); }
  ok(L.length > 10 && !short.length, T + '：每一週的本週任務都有寫關卡名稱（' + L.length + ' 週）', short.join(' '));
  ok(!/：[A-Z]\d+$/.test((await page.textContent('.hub-go')).trim()), T + '：下一步建議有寫關卡名稱', await page.textContent('.hub-go'));
}
for (const [u, to] of [['11601/platform.html', 'platform.html#G1'], ['11602/data.html', 'network.html#N1'], ['11602/sheet.html', 'data.html#D2']]) {
  await page.goto(BASE + '/' + u); await page.waitForSelector('.lvcard.locked');
  const a = await page.$eval('.lvcard.locked .lock-go', x => [x.getAttribute('href'), x.textContent]);
  ok(a[0] === to && /^[A-Z]\d+ \S/.test(a[1]), u + '：鎖住的卡片寫「' + a[1].trim() + '」');
}
await page.goto(BASE + '/11601/platform.html'); await page.click('.lvcard.locked .lock-go'); await page.waitForSelector('.stage'); ok(page.url().endsWith('#G1'), '同一頁的前一關：點了直接打開 G1');
await page.goto(BASE + '/11602/data.html'); await page.click('.lvcard.locked .lock-go'); await page.waitForSelector('.stage'); ok(page.url().includes('network.html#N1'), '別頁的前一關：點了直接打開 N1');
console.log('errors', errors); await browser.close(); if (bad || errors.length) process.exit(1);
