import { launch, login, BASE, SHOTS, gas, lastRun } from './harness.mjs';
import fs from 'fs';
const REVIEW = JSON.parse(fs.readFileSync(new URL('../private/11601/digital/review.json', import.meta.url))); fs.mkdirSync(SHOTS, { recursive: true });
const { browser, context } = await launch();
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(BASE + '/11601/hub.html');
await login(page);
for (const u of ['1', '2']) {
  await page.goto(BASE + `/11601/digital/${u}.html`);
  await page.waitForSelector('#pager .pg-btn');   // 2026-12-12 起課程頁不放單元一的四課小卡
  // 對錯封存在 data-k，測試改從 private/11601/digital/review.json 讀；u=1 先按一個錯的
  const rv = REVIEW[u];
  const btns = await page.$$('button[onclick*="answerReview"]');
  const labels = await page.$$eval('button[onclick*="answerReview"]', bs => bs.map(b => b.textContent.replace(/\s+/g, '')));
  const isOk = i => rv.find(x => x.label.replace(/\s+/g, '') === labels[i]).ok;
  if (u === '1') {
    const w = labels.findIndex((_, i) => !isOk(i));
    await btns[w].click();
    await page.waitForFunction(() => document.getElementById('review-feedback').innerText.startsWith('💡'));
    console.log('wrong hint:', await page.textContent('#review-feedback'));
  }
  for (let i = 0; i < btns.length; i++) if (isOk(i)) await btns[i].click();
  await page.waitForFunction(() => document.getElementById('review-score').innerText.startsWith('3'));
  await page.waitForTimeout(300);
  await page.waitForFunction(k => !!(STORE.level('digital', 'u' + k) || {}).rc, u, { timeout: 8000 }).catch(() => {});
  const rec = await page.evaluate(k => STORE.level('digital', 'u' + k), u);
  console.log('unit', u, 'badge visible:', await page.isVisible('#review-badge'), 'rec:', JSON.stringify(rec));
  const want = u === '1' ? 2 : 3, okRec = rec && rec.stars === want && !!rec.rc && !!rec.ts;
  console.log((okRec ? '  ✔ ' : '  ✘ ') + `1-${u} 快速檢核：伺服器發 ${want}⭐、附收據`); if (!okRec) process.exitCode = 1;
}
/* ── 🧪 實驗任務 → 🔐 認證挑戰：玩實驗只標 🧭；星星要通過伺服器出的認證題（x1～x4，附收據） ── */
const labRec = u => page.evaluate(k => STORE.level('digital', 'x' + k) || {}, u);
const labStars = async u => (await labRec(u)).stars || 0;
let lfail = 0; const lok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) lfail++; };
const cur = () => { const r = lastRun(); return { r, i: r.slots.findIndex((_, k) => !r.got[k]) }; };
const mouse = { cards: 0, ladder: 0, show: 0, ascii: 0, fx: 0, sort: 0 };
const fmtN = n => { const p = String(n).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return p.join('.'); };
async function fxSolve(host, need) {   // 🧩 公式積木：先放 4 張因子卡，再放數字
  const names = ['取樣頻率', '量化的位元組', '通道數', '秒數'], keys = ['hz', 'B', 'ch', 'sec'];
  for (let i = 0; i < 4; i++) { await page.locator(`${host} .xw-fx-card`, { hasText: names[i] }).click(); await page.click(`${host} .xw-fx-slot >> nth=${i}`); }
  for (let i = 0; i < 4; i++) { await page.locator(`${host} .xw-fx-chip`).filter({ hasText: new RegExp('^' + fmtN(need[keys[i]]).replace('.', '\\.') + '$') }).first().click(); await page.click(`${host} .xw-fx-slot >> nth=${i}`); }
}
async function fxSolveVals(host, need) {
  const keys = ['hz', 'B', 'ch', 'sec'];
  for (let i = 0; i < 4; i++) { await page.locator(`${host} .xw-fx-chip`).filter({ hasText: new RegExp('^' + fmtN(need[keys[i]]).replace('.', '\\.') + '$') }).first().click(); await page.click(`${host} .xw-fx-slot >> nth=${i}`); }
}
function fxNeed(t) {
  const m = t.match(/取樣頻率 ([\d.,]+) (k?Hz)、以 (\d+) 位元量化、(雙|單)聲道、錄 (\d+) (秒|分鐘)/);
  return { hz: Math.round(parseFloat(m[1].replace(/,/g, '')) * (m[2] === 'kHz' ? 1000 : 1)), B: +m[3] / 8, ch: m[4] === '雙' ? 2 : 1, sec: +m[5] * (m[6] === '分鐘' ? 60 : 1) };
}
async function asciiSolve(host, bytes) {
  for (let i = 0; i < bytes.length; i++) {
    await page.click(`${host} .xw-asc-row >> nth=${i}`);
    await page.locator(`${host} .xw-asc-cell`, { has: page.locator('.b', { hasText: bytes[i] }) }).click();
  }
}
async function ladderSolve(host, num) {
  const rows = []; for (let a = num; a > 0; a = Math.floor(a / 2)) rows.push(a % 2);
  for (let i = 0; i < rows.length; i++) {
    await page.click(`${host} .xw-btn:not(.ghost)`);
    await page.click(`${host} .xw-lad > div:nth-child(2) > .xw-row:nth-child(${i + 1}) .xw-chip:nth-of-type(${rows[i] + 1})`);
  }
  for (let i = rows.length - 1; i >= 0; i--) await page.click(`${host} .xw-lad > div:nth-child(2) > .xw-row:nth-child(${i + 1}) .xw-chip.pick`);
}
async function certify(k, wrongFirst) {
  await page.click(`.lt-go[data-k="${k}"]`); await page.waitForSelector('.xt-box');
  for (let guard = 0; guard < 12; guard++) {
    const { r, i } = cur(); if (i < 0) break;
    const it = gas.ctx.xItem(r, i);
    if (wrongFirst && guard === 0) {
      if (it.kind === 'choice') await page.click(`.xt-opt:not([data-v="${it.ans}"])`);
      else { await page.fill('#xt-in', '99999'); await page.press('#xt-in', 'Enter'); }
      await page.waitForFunction(() => /❌/.test(document.getElementById('xt-fb').textContent));
      continue;
    }
    if (it.kind === 'choice') await page.click(`.xt-opt[data-v="${it.ans}"]`);
    else if (it.ui === 'cards') {   // 🖱️ 翻權重紙牌（不打字），輸入框要自動填好
      const cs = await page.$$('#xt-ui .xw-card'); for (let b = 0; b < it.ans.length; b++) if (it.ans[b] === '1') await cs[b].click();
      mouse.cards += (await page.inputValue('#xt-in')) === it.ans ? 1 : 0; await page.click('.xt-form button[type=submit]');
    } else if (it.ui === 'sort') {   // 🖱️ 分類箱：點卡片、再點箱子（輸入框藏起來）
      lok(!(await page.isVisible('#xt-in')), '分類題沒有輸入框（只能用滑鼠分）');
      for (let c = 0; c < it.items.length; c++) { await page.locator('#xt-ui .xw-so-tray .xw-so-card', { hasText: it.items[c].t }).click(); await page.click(`#xt-ui .xw-so-bin >> nth=${it.bins.findIndex(b => b.k === it.ans[c])}`); }
      mouse.sort += (await page.inputValue('#xt-in')) === it.ans ? 1 : 0; await page.click('.xt-form button[type=submit]');
    } else if (it.ui === 'formula') {
      await fxSolve('#xt-ui', fxNeed(it.t));
      mouse.fx += (await page.inputValue('#xt-in')) === it.ans ? 1 : 0; await page.click('.xt-form button[type=submit]');
    } else if (it.ui === 'ascii') {   // 🖱️ 點一排位元組、再點 ASCII 表的那一格
      await asciiSolve('#xt-ui', it.bytes);
      mouse.ascii += (await page.inputValue('#xt-in')) === it.ans ? 1 : 0; await page.click('.xt-form button[type=submit]');
    } else if (it.ui === 'ladder') {   // 🖱️ 除法樓梯：÷2 往下走、點餘數，再由下往上點
      await ladderSolve('#xt-ui', it.num);
      mouse.ladder += (await page.inputValue('#xt-in')) === it.num.toString(2) ? 1 : 0; await page.click('.xt-form button[type=submit]');
    } else { if (it.ui === 'show') mouse.show += (await page.$$('#xt-ui .xw-card.up')).length === it.bits.split('').filter(c => c === '1').length ? 1 : 0;
      await page.fill('#xt-in', it.ans); await page.press('#xt-in', 'Enter'); }
    await page.waitForSelector('#xt-next'); await page.click('#xt-next');
    await page.waitForTimeout(150);
  }
  await page.waitForFunction(() => !document.querySelector('.xt-box'), null, { timeout: 8000 }).catch(() => {});
}
await page.goto(BASE + '/11601/digital/1.html'); await page.waitForSelector('#lab-tasks .labtask');
lok((await page.$$('#lab-tasks .labtask')).length === 3 && (await page.$$('#lab-tasks .lt-go')).length === 3, '1-1 顯示三項實驗任務，各有「🔐 認證」');
lok(!(await page.textContent('main')).includes('四大任務') && (await page.textContent('main')).includes('五大單元'), '1-1 沒有「四大任務」，改成指向單元三的五大單元');
lok(!(await page.$('#calc-dec')) && !(await page.$('#decimal-result')), '1-1 拿掉雙向換算計算機、紙牌不顯示總和');
/* 🃏 權重紙牌：用滑鼠翻牌；先故意翻太多 → 只說「太大」不給答案 */
{
  for (const c of await page.$$('#wc-cards .xw-card')) await c.click(); await page.click('text=✔ 檢查');   // 4 張全翻＝15，比 13 大
  const g = await page.textContent('#binary-guidance'); lok(/太大/.test(g) && !/13/.test(g), '紙牌太大 → 只提示「太大了」', g);
  await page.click('text=↺ 全部蓋回去');
  for (let k = 0; k < 3; k++) {
    const t = +(await page.textContent('#target-decimal')), cs = await page.$$('#wc-cards .xw-card'), n = cs.length;
    for (let b = 0; b < n; b++) if (t & (1 << (n - 1 - b))) await cs[b].click();
    await page.click('text=✔ 檢查'); await page.waitForSelector('#level-up-overlay.flex');
    if (k === 0) lok((await page.textContent('#level-up-desc')).includes('8 ＋ 4 ＋ 1 ＝ 13'), '答對 13 → 展開 8＋4＋1＝13（課本 p.10）');
    await page.click('#level-up-btn');
  }
}
await page.waitForTimeout(200);
lok(await labStars(1) === 0 && !!(await page.$('.labtask[data-k="bits"] .lt-seen')), '1-1 翻權重紙牌只標 🧭 玩過了，不給星');
/* 🪜 除法樓梯（練習）：第一題 13；點錯餘數會晃、不能往下；由下往上取 → 1101 */
{
  await page.click('#ladder-box .xw-btn:not(.ghost)');
  await page.click('#ladder-box .xw-lad > div:nth-child(2) > .xw-row:nth-child(1) .xw-chip:nth-of-type(1)');   // 13 餘 0（錯）
  lok(/單數/.test(await page.textContent('#ladder-box .xw-tip')), '樓梯點錯餘數 → 提示單數雙數');
  await page.click('#ladder-box .xw-btn.ghost'); await ladderSolve('#ladder-box', 13);
  lok((await page.textContent('#ladder-result')).includes('(1101)₂'), '樓梯 13 → (1101)₂');
}
/* 🔟 十進位權重（課本 p.10）、📦 儲存單位（課本 p.13） */
{
  for (const [d, i] of [['4', 0], ['7', 1], ['3', 2], ['6', 3]]) { await page.locator('#dec-sort .xw-so-tray .xw-so-card', { hasText: d }).click(); await page.click(`#dec-sort .xw-so-bin >> nth=${i}`); }
  lok((await page.textContent('#dec-fb')).includes('4×10³ ＋ 7×10² ＋ 3×10¹ ＋ 6×10⁰ ＝ 4000 ＋ 700 ＋ 30 ＋ 6 ＝ 4736'), '十進位權重：4736 展開（課本 p.10）');
  await page.click('#unit-tray >> text=KB'); lok(/更小/.test(await page.textContent('#unit-fb')), '儲存單位：先點 KB → 提示還有更小的');
  for (const u of ['bit', 'Byte', 'KB', 'MB', 'GB', 'TB']) await page.click(`#unit-tray button:text-is("${u}")`);
  lok(await page.isVisible('#unit-sum') && (await page.textContent('#unit-ladder')).includes('×1024'), '儲存單位：排好 bit→TB，顯示 ×8、×1024 和換算表（課本 p.13）');
}
await certify('bits');
lok(await labStars(1) === 1 && mouse.cards === 3, '1-1 權重紙牌認證：只用滑鼠翻牌、輸入框自動填好 → 1⭐', JSON.stringify(mouse));
await certify('quiz');
lok(await labStars(1) === 2 && mouse.ladder === 2 && mouse.show === 2, '1-1 雙向換算認證：紙牌讀數字 2 題＋除法樓梯 2 題 → 2⭐', JSON.stringify(mouse));
await certify('bonanza', true);
const b1 = await labRec(1);
lok(b1.stars === 3 && !!b1.rc && !!(b1.extra.xr || {}).bonanza, '1-1 BONANZA 認證（答錯一次換題）→ 三項全過 3⭐、附收據', JSON.stringify({ stars: b1.stars }));
await page.goto(BASE + '/11601/digital/2.html'); await page.waitForSelector('#lab-tasks .labtask');
lok((await page.$$('#lab-tasks .labtask:not(.bonus)')).length === 3 && (await page.$$('#lab-tasks .labtask.bonus')).length === 2, '1-2 核心三項（置物櫃、ASCII、編碼實驗室）＋摩斯兩項加分');
/* 🧱 置物櫃練習：23 用 8 位元 → 00010111 */
{
  const cs = await page.$$('#locker-cards .xw-card'); for (const b of [3, 5, 6, 7]) await cs[b].click();
  await page.click('text=✔ 檢查'); lok((await page.textContent('#locker-fb')).includes('00010111'), '置物櫃：23 → 00010111（補 0）');
  await page.click('text=下一題 ➔'); lok((await page.$$('#locker-cards .xw-card')).length === 16 && (await page.textContent('#locker-num')).trim() === '147', '置物櫃第 2 題：147 用 16 張紙牌（2 個位元組）');
  const c2 = await page.$$('#locker-cards .xw-card'); for (let b = 0; b < 16; b++) if (147 & (1 << (15 - b))) await c2[b].click();
  await page.click('text=✔ 檢查'); lok((await page.textContent('#locker-fb')).includes('0000000010010011'), '置物櫃：147 → 0000000010010011');
}
/* 🔍 ASCII 練習：Hello；點錯格子會提示、不填進去 */
{
  await page.click('#ascii-box .xw-asc-row >> nth=0');
  await page.locator('#ascii-box .xw-asc-cell', { has: page.locator('.b', { hasText: '01000001' }) }).click();
  lok(/不一樣/.test(await page.textContent('#ascii-box .xw-tip')), 'ASCII：點錯格子 → 提示不一樣');
  await asciiSolve('#ascii-box', 'Hello'.split('').map(c => c.charCodeAt(0).toString(2).padStart(8, '0')));
  lok((await page.textContent('#ascii-fb')).includes('Hello'), 'ASCII：查表解開 Hello（課本 p.15）');
}
/* 🔎 動腦時間：名字的 Unicode（課本 p.17） */
await page.fill('#name-in', '王大明'); await page.dispatchEvent('#name-in', 'input');
lok((await page.textContent('#name-out')).replace(/\s+/g, '').includes('Unicode738B') && (await page.textContent('#name-out')).includes('660E'), '名字工具：王大明 → 738B 5927 660E（和課本一樣）');
/* ⌨️ 科技廣角（課本 p.50）：用滑鼠按 ` U 2 6 6 5 Enter → ♥ */
{
  const key = k => page.click(`#uni-keys button:text-is("${k}")`);
  await key('2'); await key('Enter'); lok(/先按 `/.test(await page.textContent('#uni-fb')), '科技廣角：沒先按 ` → 提示');
  for (const k of ['`', 'U', '2', '6', '6', '5', 'Enter']) await key(k);
  lok((await page.textContent('#uni-fb')).includes('打出了 ♥'), '科技廣角：`U2665 → ♥（課本例子）');
}
await certify('ascii');
lok(await labStars(2) === 1 && mouse.ascii === 2, '1-2 ASCII 查表偵探認證：只用滑鼠查表 → 1⭐', JSON.stringify(mouse));
await certify('int');
lok(await labStars(2) === 2, '1-2 正整數置物櫃認證（8／16 位元紙牌）→ 2⭐');
await certify('send', true);
const r2 = await labRec(2);
lok(r2.stars === 2 && !!((r2.extra || {}).xb || {}).send && !!(await page.$('.labtask.bonus.done[data-k="send"]')), '1-2 發報員（加分）→ 拿到 🎖️，本課星數不變');
await page.goto(BASE + '/11601/digital/3.html'); await page.waitForSelector('#lab-tasks .labtask');
await page.evaluate(() => { for (const id of ['range-sampling', 'range-quantize']) for (const v of ['min', 'max']) { const el = document.getElementById(id); el.value = el[v]; el.dispatchEvent(new Event('input')); } });
lok(!!(await page.$('.labtask[data-k="digit"] .lt-seen')) && await labStars(3) === 0, '1-3 取樣、量化都拉到最少和最多 → 🧭，還沒有星');
await certify('digit');
lok(await labStars(3) === 1, '1-3 取樣與量化認證 → 1⭐');
lok(!(await page.$('#audio-calc-slider')), '1-3 拿掉會直接算答案的容量計算機');
/* 🧩 公式積木（練習）：課本動腦時間 1 分鐘、單聲道、44.1kHz、24 位元 */
{
  await page.evaluate(() => switchAudioSubTab('history'));
  await page.locator('#fx-box .xw-fx-card', { hasText: '解析度' }).click(); await page.click('#fx-box .xw-fx-slot >> nth=0');
  lok(/影像/.test(await page.textContent('#fx-box .xw-tip')), '公式積木：放干擾卡（解析度）→ 提示是影像用的');
  const names = ['取樣頻率', '量化的位元組', '通道數', '秒數'];
  for (let i = 0; i < 4; i++) { await page.locator('#fx-box .xw-fx-card', { hasText: names[i] }).click(); await page.click(`#fx-box .xw-fx-slot >> nth=${i}`); }
  await page.locator('#fx-box .xw-fx-chip').filter({ hasText: /^24$/ }).click(); await page.click('#fx-box .xw-fx-slot >> nth=1');
  lok(/÷ 8/.test(await page.textContent('#fx-box .xw-tip')), '公式積木：位元組格放 24 → 提示位元數要 ÷ 8');
  await fxSolveVals('#fx-box', { hz: 44100, B: 3, ch: 1, sec: 60 });
  lok((await page.textContent('#fx-box .xw-fx-out')).includes('7,938,000'), '公式積木：課本例題 → 7,938,000 Byte（課本 p.21）');
}
/* 🧠 動腦時間（課本 p.27）：WAV 和 MP3 哪個比較小 */
await page.evaluate(() => switchAudioSubTab('audacity'));
lok((await page.$$('#audio-sub-audacity .bg-teal-100')).length >= 8, 'Audacity 實作：課本 Step 0～7');
await page.click('#aud-think >> text=WAV 比較小'); lok(/🤔/.test(await page.textContent('#aud-think-fb')), '動腦：選 WAV → 提示');
await page.click('#aud-think >> text=MP3 比較小'); lok(/✅/.test(await page.textContent('#aud-think-fb')), '動腦：選 MP3 → 答對');
await page.evaluate(() => switchAudioSubTab('history'));
await certify('format');
lok(await labStars(3) === 2 && mouse.fx === 1, '1-3 格式與容量認證：容量題用公式積木 → 2⭐', JSON.stringify(mouse));
await page.goto(BASE + '/11601/digital/4.html'); await page.waitForSelector('#lab-tasks .labtask');
/* 🔍 1-4 認識解析度：觀察任務先判斷、再展開解說 */
{
  const hid = () => page.$eval('#res-explain', e => e.hidden), qs = await page.$$('[data-obs-q]');
  lok(qs.length === 3 && await hid(), '1-4 觀察任務：3 題，解說一開始收起來');
  await (await qs[1].$('.pick:not([data-ok])')).click();
  lok((await (await qs[1].$('[data-obs-fb]')).textContent()).includes('🤔') && await hid(), '1-4 觀察任務：答錯給提示、可以再選，解說還不展開');
  for (const q of qs) await (await q.$('.pick[data-ok]')).click();
  lok(!(await hid()) && (await page.textContent('[data-obs-score]')).trim() === '3 / 3', '1-4 觀察任務：3 題都答對 → 展開解說');
}
/* 🔎 放大鏡對決：點陣圖 vs 向量圖（課本 p.28～29） */
{
  await page.fill('#vz-zoom', '6'); await page.dispatchEvent('#vz-zoom', 'input');
  lok(/鋸齒/.test(await page.textContent('#vz-tip')), '放大到 6 倍 → 提示點陣圖出現鋸齒、向量圖平滑');
  const items = await page.$$eval('#vec-sort .xw-so-tray .xw-so-card', bs => bs.map(b => b.textContent));
  const isR = t => /像素|鋸齒/.test(t) && !/沒有/.test(t) || /檔案較大/.test(t);
  const wrong = items.find(isR);
  await page.locator('#vec-sort .xw-so-card', { hasText: wrong }).first().click(); await page.click('#vec-sort .xw-so-bin >> nth=1');
  lok((await page.textContent('#vec-sort .xw-tip')).startsWith('❌'), '分類：放錯箱子 → 提示、不放進去');
  for (const t of items) { await page.locator('#vec-sort .xw-so-tray .xw-so-card', { hasText: t }).first().click(); await page.click(`#vec-sort .xw-so-bin >> nth=${isR(t) ? 0 : 1}`); }
  lok((await page.textContent('#vec-fb')).includes('全部分對'), '分類：6 張說法卡都分對');
}
/* 📏 DPI（課本 p.28～29）、🌗 灰階（課本 p.30） */
{
  await page.click('.dpi-chip >> text=300'); await page.click('.dpi-slot[data-k="w"]');
  lok(/每一英吋切成 300 份/.test(await page.textContent('#dpi-fb')), 'DPI 動腦題：放錯 → 提示每英吋 300 份');
  await page.click('.dpi-chip >> text=1,200'); await page.click('.dpi-slot[data-k="w"]');
  await page.click('.dpi-chip >> text=1,800'); await page.click('.dpi-slot[data-k="h"]');
  lok((await page.textContent('#dpi-fb')).includes('2,160,000'), 'DPI 動腦題：寬 1200、高 1800 → 約兩百萬像素');
  await page.evaluate(() => switchImageSubTab('pixel'));
  await page.click('#gray-btns >> text=3 位元'); lok((await page.textContent('#gray-n')).includes('8 種亮暗'), '灰階：3 位元 → 8 種亮暗');
  const c = await page.$('#gray-canvas'), bb = await c.boundingBox(); await page.mouse.move(bb.x + bb.width * 0.4, bb.y + bb.height * 0.38);
  lok(/存成 [01]{3}$/.test(await page.textContent('#gray-pt')), '灰階：滑鼠指的那一格顯示 3 位元的二進位');
  await page.evaluate(() => switchImageSubTab('intro'));
}
/* 🛠️ 影像處理實作（課本 p.32～48）：16 步打勾 */
{
  await page.evaluate(() => switchImageSubTab('compress'));
  const boxes = await page.$$('#pc-card .pc-step input'); for (const b of boxes) await b.check();
  lok(boxes.length === 16 && (await page.textContent('#pc-count')).includes('16 / 16') && /明信片完成/.test(await page.textContent('#pc-fb')), '影像處理實作：PhotoCap 8 步＋Inkscape 8 步都打勾 → 完成');
  await page.evaluate(() => switchImageSubTab('intro'));
}
await page.evaluate(() => scrollTo(0, 0));
await certify('explorer');
lok(await labStars(4) === 1 && mouse.sort === 1, '1-4 像素探險家認證：點陣圖／向量圖分類（只能用滑鼠）→ 1⭐', JSON.stringify(mouse));
await certify('decode');
lok(await labStars(4) === 2, '1-4 色彩解碼認證 → 2⭐');
/* 第二項認證：伺服器驗過第一項的收據，這一課變 2⭐ */
await certify('compress');
const r4 = await labRec(4);
lok(r4.stars === 3 && !!r4.rc && Object.keys(r4.extra.xr || {}).length === 3, '1-4 第三項認證 → 這一課 3⭐（伺服器驗過前兩項的收據）');
lok(mouse.sort === 2, '1-4 壓縮認證：BMP／JPEG／GIF／PNG 格式選角（只能用滑鼠分）', JSON.stringify(mouse));
/* 舊的「網頁自己發的星星」沒有收據 → 被有收據的成績取代；沒收據的新高分不能沿用舊收據 */
{
  const t = await page.evaluate(() => { STORE.saveLevel('zztest', 't', { stars: 3 }); const a = STORE.saveLevel('zztest', 't', { stars: 1, rc: 'r1', ts: 1 }).record;
    const b = STORE.saveLevel('zztest', 't', { stars: 2 }).record; return [a.stars, a.rc, b.stars, b.rc || null]; });
  lok(t[0] === 1 && t[1] === 'r1' && t[2] === 2 && t[3] === null, '進度：有收據的成績取代沒收據的舊星；沒收據的新高分不沿用舊收據', JSON.stringify(t));
}
await page.screenshot({ path: SHOTS + 'digital-lab.png' });
if (lfail) process.exitCode = 1;

await page.goto(BASE + '/11601/digital/index.html');
await page.waitForSelector('#ucards .ucard');
const prog = await page.$$eval('#ucards .ucard .pg', e => e.map(x => x.textContent.replace(/\s+/g, '')));
console.log('unit cards:', prog);
if (!(prog[0].includes('5/6') && prog[1].includes('5/6') && prog[2].includes('2/6') && prog[3].includes('3/6'))) { console.log('✘ 課程小卡進度不對'); process.exitCode = 1; }
console.log('topbar back:', await page.getAttribute('#topbar .back', 'href'), 'unit color:', await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--unit').trim()));
await page.screenshot({ path: SHOTS + 'digital-index.png' });
await page.goto(BASE + '/11601/hub.html');
await page.waitForTimeout(1200);
{ // 闖關地圖：稱號看「平均完成度」＝各單元完成 % 的平均（5016B 不算）
  const want = await page.evaluate(() => { const M = CONFIG.MODULES.filter(m => m.maxStars); const st = m => m.parts ? m.parts.reduce((a, p) => a + STORE.partStars(p), 0) : STORE.moduleStars(m.id); return Math.floor(M.reduce((a, m) => a + st(m) / m.maxStars, 0) / M.length * 100); });
  const shown = await page.textContent('#avg-pct');
  lok(shown === want + '%' && want > 0, '闖關地圖顯示平均完成度 ' + shown);
  if (lfail) process.exitCode = 1;
}
await page.screenshot({ path: SHOTS + 'hub.png', fullPage: true });
console.log('errors', errors);
await browser.close();
