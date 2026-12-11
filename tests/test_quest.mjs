// 🧩 跨單元任務 Q1（三次來回）：前置上鎖、每一步由伺服器判斷、扣 ❤️、修復站、Python 測試、處理 300 張、做決定、收據與「我的手機」數值
// 正解從 private/11601/quest.js 讀（公開網站沒有）；收據用模擬伺服器簽（和真的伺服器同一套）
import { launch, login, BASE, SHOTS, gas, lastRun, priv } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const Q = priv('11601/quest.js').QUESTS.Q1, V = n => Q.visits.find(v => v.n === n), stepOf = (n, id) => V(n).steps.find(s => s.id === id);
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const WHO = { cls: '906', seat: '09', name: '任務生' };
/* 伺服器簽的收據（模擬「之前已經過關」） */
const seedRc = (mod, ids, stars) => page.evaluate(([mod, ids, recs]) => ids.forEach((id, i) => STORE.saveLevel(mod, id, recs[i])), [mod, ids,
  ids.map(id => { const r = gas.ctx.svReceipt({ term: '11601', who: WHO, mod, lv: id }, stars); return { stars, rc: r.rc, ts: r.ts }; })]);
const mbOf = p => p[0] * p[1] * p[2] / 8 / 1048576;
const hearts = async () => (await page.textContent('#q-hearts')).split('❤️').length - 1;
const fbText = async () => (await page.textContent('#q-fb')) || '';
async function waitFb(re) { await page.waitForFunction(r => new RegExp(r).test(document.querySelector('#q-fb')?.textContent || ''), re.source, { timeout: 20000 }); }
async function clickText(sel, text) { const els = await page.$$(sel); for (const e of els) if ((await e.textContent()).trim() === text) { await e.click(); return true; } throw new Error('找不到 ' + text); }
const go = async (n) => { await page.goto(BASE + '/11601/quest.html?q=Q1&n=' + n); await page.waitForSelector('#q-main'); };

await page.goto(BASE + '/11601/hub.html');
await page.evaluate(w => localStorage.setItem('c116-profile', JSON.stringify(w)), WHO);
await page.reload();

/* ── 前置還沒過：上鎖 ── */
await go(1);
ok((await page.textContent('#q-main')).includes('還沒開放') && (await page.textContent('#q-main')).includes('1-4'), '🔒 1-4 還沒拿到 ⭐ → 第 1 次上鎖，說要先完成什麼');
await page.evaluate(() => STORE.saveLevel('digital', 'u4', { stars: 1 }));   // 沒有收據：網頁打開了，但伺服器不出題
await go(1); await page.waitForSelector('#q-main .note');
ok((await page.textContent('#q-main')).includes('伺服器說前面的還沒完成'), '沒有收據（自己改本機紀錄）→ 伺服器不出題');

/* ── 第 1 次 ── */
await seedRc('digital', ['u4'], 1);
await go(1); await page.waitForSelector('.q-slot');
ok((await page.textContent('.q-say')).includes('群組裡傳來') && await hearts() === 3, '第 1 次開局：游標開場、3 顆 ❤️');
const dec = stepOf(1, 'dec');
// 先排錯一次（把用不到的卡放第 1 格）→ 扣 ❤️
await clickText('.q-pool .pick', dec.cards.find(c => !c.a).t);
for (const a of [2, 3, 4]) await clickText('.q-pool .pick', dec.cards.find(c => c.a === a).t);
await page.click('#q-chk'); await waitFb(/格不對/);
ok(await hearts() === 2 && (await page.$('.q-slot.bad')) && (await page.$$('.q-slot.filled')).length === 0, '① 拆解排錯（第 1 格）→ 扣 1 顆 ❤️、標出哪一格、從那一格重排');
for (const a of [1, 2, 3, 4]) await clickText('.q-pool .pick', dec.cards.find(c => c.a === a).t);
await page.click('#q-chk');
await page.waitForSelector('.q-photo');
ok(true, '① 拆解排對 → 進到 ② 手動做');
// ② 三張照片：先答錯一次（換一張照片），再全部答對
const p0 = await page.$$eval('.q-kv dd', d => d.map(x => parseInt(x.textContent)));
await page.fill('#q-in', '1'); await page.click('#q-ok'); await waitFb(/換一張/);
const p1 = await page.$$eval('.q-kv dd', d => d.map(x => parseInt(x.textContent)));
ok(await hearts() === 1 && String(p0) !== String(p1) && (await page.textContent('#q-body')).includes('Byte'), '② 算錯 → 扣 ❤️、換一張照片、給第一層提示');
for (let i = 0; i < 3; i++) {
  await page.waitForSelector('#q-in');
  const p = await page.$$eval('.q-kv dd', d => d.map(x => parseInt(x.textContent)));
  const bits = (await page.textContent('.q-kv')).includes('灰階') ? 8 : 24;
  await page.fill('#q-in', mbOf([p[0], p[1], bits]).toFixed(1)); await page.click('#q-ok'); await waitFb(/答對了/);
  if (i < 2) await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('第 ' + (k + 2) + ' ／'), i, { timeout: 5000 });
}
await page.waitForSelector('.q-cmp');
const rows = await page.$$eval('.q-cmp tbody tr', r => r.map(x => x.textContent));
ok(rows.length === 3 && rows.some(r => r.includes('❓')), '② 看懂壓縮：三張的公式大小，最大那張相簿大小是 ❓');
const big = lastRun().items.cur.sort((a, b) => mbOf(b) - mbOf(a))[0];
await page.fill('#q-in', (mbOf(big) / 10).toFixed(2)); await page.click('#q-ok');
await page.waitForSelector('#q-nx', { timeout: 8000 });
ok((await page.textContent('#q-body')).includes('300 張大約要'), '算出壓縮後大小 → 顯示「你算 3 張花了多久」');
await page.click('#q-nx');
// ③ 找規律
const pat = stepOf(1, 'pat');
for (let k = 0; k < pat.qs.length; k++) {
  await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('（' + (k + 1) + '／'), k, { timeout: 8000 });
  for (const o of pat.qs[k].o) if (o[1]) await clickText('.q-opts .pick', o[0]);
  await page.click('#q-chk'); await waitFb(/對|樣式/);
}
await page.waitForSelector('.q-bk', { timeout: 8000 });
ok(true, '③ 找規律三小題 → 進到 ④ 抽象化');
// ④ 分三籃：先全部丟「用不到」→ 扣心（修復站）
const abs = stepOf(1, 'abs');
const rowsN = (await page.$$('.q-bk-row')).length;
for (let i = 0; i < rowsN; i++) await page.click(`.q-bk .pick[data-i="${i}"][data-b="none"]`);
await page.click('#q-chk'); await waitFb(/分錯/);
ok(await hearts() === 0 && (await page.textContent('#q-rep')).includes('修復站'), '❤️ 用完 → 進 🩹 修復站（不再扣心）');
const items = await page.$$eval('.q-bk-row .it', e => e.map(x => x.textContent));
for (let i = 0; i < items.length; i++) await page.click(`.q-bk .pick[data-i="${i}"][data-b="${abs.items.find(x => x[0] === items[i])[1]}"]`);
await page.click('#q-chk'); await waitFb(/修好了/);
ok(await page.$('#q-re'), '🩹 修復站：把卡住的那一步做完 → 這一局結束，按「重新開始」');
await page.click('#q-re'); await page.waitForSelector('.q-slot');
ok(await hearts() === 3, '重新開始：❤️ 回到 3 顆');
/* 用解題器把第 1 次一路做完 */
async function solveOrder(st) { for (const a of [...new Set(st.cards.map(c => c.a).filter(Boolean))].sort()) for (const c of st.cards.filter(c => c.a === a)) await clickText('.q-pool .pick', c.t.replace('{w}', 'width').replace('{h}', 'height').replace('{b}', 'bits')); await page.click('#q-chk'); }
await solveOrder(dec);
for (let i = 0; i < 3; i++) {
  await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('第 ' + (k + 1) + ' ／'), i, { timeout: 8000 });
  const p = await page.$$eval('.q-kv dd', d => d.map(x => parseInt(x.textContent))), bits = (await page.textContent('.q-kv')).includes('灰階') ? 8 : 24;
  await page.fill('#q-in', mbOf([p[0], p[1], bits]).toFixed(1)); await page.click('#q-ok'); await waitFb(/答對了/);
}
await page.waitForSelector('.q-cmp');
const big2 = lastRun().items.cur.sort((a, b) => mbOf(b) - mbOf(a))[0];
await page.fill('#q-in', (mbOf(big2) / 10).toFixed(2)); await page.click('#q-ok'); await page.waitForSelector('#q-nx', { timeout: 8000 }); await page.click('#q-nx');
for (let k = 0; k < pat.qs.length; k++) {
  await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('（' + (k + 1) + '／'), k, { timeout: 8000 });
  for (const o of pat.qs[k].o) if (o[1]) await clickText('.q-opts .pick', o[0]);
  await page.click('#q-chk'); await waitFb(/對|樣式/);
}
await page.waitForSelector('.q-bk', { timeout: 8000 });
const items2 = await page.$$eval('.q-bk-row .it', e => e.map(x => x.textContent));
for (let i = 0; i < items2.length; i++) await page.click(`.q-bk .pick[data-i="${i}"][data-b="${abs.items.find(x => x[0] === items2[i])[1]}"]`);
await page.click('#q-chk'); await page.waitForSelector('#q-nm-w', { timeout: 8000 });
// 變數名稱：寫錯只提醒、不扣心
const h0 = await hearts();
await page.fill('#q-nm-w', '1abc'); await page.fill('#q-nm-h', 'height'); await page.fill('#q-nm-b', 'bits'); await page.click('#q-chk'); await waitFb(/數字開頭/);
ok(await hearts() === h0, '④ 變數名稱寫錯（數字開頭）→ 只提醒、不扣心');
await page.fill('#q-nm-w', 'w'); await page.fill('#q-nm-h', 'h'); await page.fill('#q-nm-b', 'b'); await page.click('#q-chk');
await page.waitForSelector('.q-formula'); ok((await page.textContent('.q-formula')).includes('w × h × b'), '取好名字 → 公式用學生自己的變數名稱');
await page.click('#q-nx'); await page.waitForSelector('.note.ok');
let r1 = await page.evaluate(() => STORE.level('quest', 'Q1-1'));
ok(r1 && r1.stars === 1 && r1.rc && r1.extra.tree.dec === 1 && r1.extra.tree.pat === 1 && r1.extra.tree.abs === 1 && r1.extra.names.w === 'w' && r1.extra.photos.length === 3, '第 1 次完成：1⭐＋收據、技能樹拆解／樣式辨識／抽象化各 1 節、存下手算的照片和變數名稱');
await page.screenshot({ path: SHOTS + 'quest_q1_1_done.png', fullPage: true });

/* ── 第 2 次 ── */
await go(2);
ok((await page.textContent('#q-main')).includes('還沒開放') && (await page.textContent('#q-main')).includes('P3 →（現在 0⭐，要 2⭐）'), '🔒 P3 還沒 2⭐ → 第 2 次上鎖');
await seedRc('python', ['P3'], 2);
await go(2); await page.waitForSelector('.q-slot');
const blk = stepOf(2, 'blocks');
ok((await page.textContent('.q-pool')).includes('變數 w 設為'), '⑤ 排積木：積木上是自己取的變數名稱');
for (const a of [1, 2, 3]) for (const c of blk.cards.filter(c => c.a === a)) await clickText('.q-pool .pick', c.t.replace(/\{w\}/g, 'w').replace(/\{h\}/g, 'h').replace(/\{b\}/g, 'b'));
await page.click('#q-chk'); await page.waitForSelector('#q-ed', { timeout: 8000 });
ok((await page.inputValue('#q-ed')).includes('w = int(input('), '⑤ 寫 Python：起始程式用自己的變數名稱');
// 先送一個少 ÷ 1024 的程式
await page.fill('#q-ed', 'w = int(input("寬"))\nh = int(input("高"))\nb = int(input("位元"))\nprint(w * h * b / 8 / 1024)\n');
await page.click('#q-test'); await page.waitForSelector('#q-res table', { timeout: 60000 });
ok((await page.textContent('#q-res')).includes('✘ 不通過') && (await fbText()).includes('還有測資沒過'), '⑥ 測試：算錯（少 ÷ 1024）→ 對照表標出不通過');
await page.fill('#q-ed', 'w = int(input("寬"))\nh = int(input("高"))\nb = int(input("位元"))\nprint(w * h * b / 8 / 1024 / 1024)\n');
await page.click('#q-test'); await page.waitForSelector('#q-nx', { timeout: 60000 });
ok((await page.textContent('#q-res')).includes('隱藏測資') && (await fbText()).includes('Byte'), '⑥ 測試全過（含隱藏測資）→ App 裝好，顯示程式只有幾 Byte');
await page.click('#q-nx'); await page.waitForSelector('#q-go');
await page.click('#q-go'); await page.waitForSelector('#q-nx', { timeout: 120000 });
ok((await page.textContent('#q-bres')).includes('存不下') && (await page.textContent('#q-bbt')).includes('300 ／ 300'), '⑦ 用自己的程式處理 300 張 → 壓縮後還是存不下');
await page.click('#q-nx'); await page.waitForSelector('.note.ok');
const r2 = await page.evaluate(() => STORE.level('quest', 'Q1-2'));
ok(r2 && r2.stars === 1 && r2.code && r2.code.includes('1024 / 1024') && r2.extra.tree.alg === 1 && r2.extra.tree.dbg === 0.5, '第 2 次完成：1⭐、存下自己的程式（App）、技能樹演算法 1 節＋除錯半節');

/* ── 第 3 次 ── */
await seedRc('platform', ['G3'], 1);
await go(3);
ok((await page.textContent('#q-main')).includes('還沒開放'), '🔒 G4 還沒 ⭐ → 第 3 次上鎖');
await seedRc('platform', ['G4'], 2); await seedRc('python', ['P1', 'P2', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10'], 3); await seedRc('platform', ['G1', 'G2', 'G5', 'G6', 'G7', 'G8'], 3); await seedRc('digital', ['x1', 'x2', 'x3', 'x4'], 3);   // 換手機 2026-12-10 晚起要 600 點
await go(3); await page.waitForSelector('#q-plan');
ok((await page.textContent('#q-body')).includes('花 600 點換手機'), 'G4 ⭐⭐＋點數夠（伺服器驗收據算的）→ 可以選換手機');
await page.click('#q-plan .pick[data-k="0"]');
await page.click('#q-app'); await page.waitForFunction(() => /一張（沒壓縮）/.test(document.querySelector('#q-appout').textContent), null, { timeout: 30000 });
ok((await page.textContent('#q-appout')).includes('34.88'), '📷 用自己的 App 算一張（原始檔 34.88 MB）');
await page.fill('#q-in', String(Math.round(mbOf([4032, 3024, 24]) * 300))); await page.click('#q-ok'); await waitFb(/還不行/);
ok((await fbText()).includes('存不下') && await hearts() === 2, '原始檔、不換手機、MB 算對 → 「存不下」、扣 ❤️');
await page.click('#q-plan .pick[data-k="3"]');
await page.fill('#q-in', (mbOf([1280, 720, 24]) * 30).toFixed(1)); await page.click('#q-ok'); await waitFb(/還不行/);
ok((await fbText()).includes('不夠清楚'), '1280 × 720 → 「不夠清楚」');
await page.click('#q-plan .pick[data-k="2"]');
await page.fill('#q-in', '178'); await page.click('#q-ok'); await page.waitForSelector('#q-why', { timeout: 8000 });
await page.fill('#q-why', '太短'); await page.click('#q-ok'); await waitFb(/再多寫一點/);
await page.fill('#q-why', '1080p 壓縮放得下又夠清楚，也不用花點數換手機'); await page.click('#q-ok'); await page.waitForSelector('.note.ok');
const r3 = await page.evaluate(() => STORE.level('quest', 'Q1-3'));
ok(r3 && r3.stars === 1 && Math.abs(r3.extra.store - 178) < 0.5 && !r3.extra.gb && r3.extra.reason.includes('1080p'), '第 3 次完成：1⭐、方案 1080p 壓縮 178 MB、理由存進收據');
const D = await page.evaluate(() => { const d = CAPSULE.phone(); return { tree: d.tree.map(t => t.n), photos: d.storage.cats.find(c => c.id === 'photos').add.map(a => a.t).join('|'), q: d.quests.filter(x => x.ok).length, apps: d.apps.filter(a => a.ok && a.p.quest).length }; });
ok(D.q === 3 && D.apps === 1 && D.photos.includes('班遊照片') && String(D.tree) === '1,1,1,1,1', '「我的手機」：任務 3 / 12、照片大小計算機裝好、相簿多了班遊照片、技能樹五枝各 1 節', JSON.stringify(D));
await page.screenshot({ path: SHOTS + 'quest_q1_3_done.png', fullPage: true });

/* 換手機的方案：點數、容量 */
await go(3); await page.waitForSelector('#q-again'.replace('q-again', 'again'));
await page.click('#again'); await page.waitForSelector('#q-plan');
await page.click('#q-plan .pick[data-k="0"]'); await page.click('#q-up');
await page.fill('#q-in', String(Math.round(mbOf([4032, 3024, 24]) * 300))); await page.click('#q-ok'); await waitFb(/取捨/);
ok((await fbText()).includes('取捨'), '換 256 GB 手機＋原始檔 → 放得下（畫質、空間、預算的取捨）');

/* 總表、我的手機的任務分頁 */
await page.goto(BASE + '/11601/quest.html'); await page.waitForSelector('.qv-list');
ok((await page.$$('a.qv.ok')).length === 3 && !(await page.textContent('#quest')).includes('建置中') && (await page.$$('.qv.lock')).length >= 8, '任務總表：Q1 三次都完成，其他三條都做好了（前置還沒完成的上鎖）');
await page.goto(BASE + '/11601/mypc.html#quest'); await page.waitForSelector('.mp-v');
ok((await page.textContent('#mp-view')).includes('進入任務'), '我的手機 → 任務分頁可以進入 Q1');
/* 手機寬度 */
await page.setViewportSize({ width: 390, height: 844 });
for (const u of ['/11601/quest.html', '/11601/quest.html?q=Q1&n=1', '/11601/quest.html?q=Q1&n=3']) { await page.goto(BASE + u); await page.waitForTimeout(600); ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機寬度沒有橫向捲動', u); }
console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
