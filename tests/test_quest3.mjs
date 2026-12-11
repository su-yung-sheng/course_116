// 🧩 跨單元任務的補救與串接（docs/18、19、20）：單元頁主線橫幅、🔒 先完成的連結、⏪ 還沒完成、補做模式、
// 修復站第 2 次的示範、第 3 次記成卡住、✍️ 填空版（演算法半節、重做補滿）、教師端「任務進度」工作表
import { launch, BASE, SHOTS, gas, priv } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const QS = priv('11601/quest.js').QUESTS;
const stepOf = (q, n, id) => QS[q].visits.find(v => v.n === n).steps.find(s => s.id === id);
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const WHO = { cls: '909', seat: '21', name: '補救生' };
const seedRc = (mod, ids, stars) => page.evaluate(([mod, ids, recs]) => ids.forEach((id, i) => STORE.saveLevel(mod, id, recs[i])), [mod, ids,
  ids.map(id => { const r = gas.ctx.svReceipt({ term: '11601', who: WHO, mod, lv: id }, stars); return { stars, rc: r.rc, ts: r.ts }; })]);
async function waitFb(re, t) { await page.waitForFunction(r => new RegExp(r).test(document.querySelector('#q-fb')?.textContent || ''), re.source, { timeout: t || 20000 }); }
async function clickText(sel, text) { const els = await page.$$(sel); for (const e of els) if ((await e.textContent()).trim() === text) { await e.click(); return true; } throw new Error('找不到 ' + text); }
const NM = { d: 'days', b: 'bits' }, tok = t => t.replace(/\{(\w+)\}/g, (_, k) => NM[k]);
async function solveOrder(st) { for (const a of [...new Set(st.cards.map(c => c.a).filter(Boolean))].sort((x, y) => x - y)) for (const c of st.cards.filter(c => c.a === a)) await clickText('.q-pool .pick', tok(c.t)); await page.click('#q-chk'); }
async function wrongOrder(st) { const w = st.cards.find(c => !c.a), rest = st.cards.filter(c => c.a && c.a !== 1).slice(0, st.cards.filter(c => c.a).length - 1); await clickText('.q-pool .pick', tok(w.t)); for (const c of rest) await clickText('.q-pool .pick', tok(c.t)); await page.click('#q-chk'); await waitFb(/格不對|修好了/); }

/* ── 教師端試算表、補做模式的日期（伺服器在這個行程裡模擬，直接改它的設定）── */
const book = gas.ctx.SpreadsheetApp.create('紀錄');
gas.ctx.PropertiesService.getScriptProperties().setProperty('LOG_SHEET_ID', book.getId());
const sheet = () => { const sh = gas.ctx.SpreadsheetApp.openById(book.getId()).getSheetByName('任務進度'); return sh ? sh.getDataRange().getValues() : []; };
const rowOf = lv => sheet().find(r => r[2] === WHO.cls && String(r[3]) === WHO.seat && r[5] === lv);

await page.goto(BASE + '/11601/hub.html');
await page.evaluate(w => localStorage.setItem('c116-profile', JSON.stringify(w)), WHO);

/* ── 單元頁的主線橫幅 ── */
await page.goto(BASE + '/11601/digital/2.html'); await page.waitForSelector('#capsule details', { timeout: 15000 });
let b = await page.textContent('#capsule');
ok(b.includes('主線第 1 章') && b.includes('新手機開機') && b.includes('這一章要做') && b.includes('回憶檔案 0／4') && b.includes('Q3 畢業留言牆') && b.includes('🔒 先完成'), '單元一 1-2：主線橫幅（現在第 1 章、這一章要做、回憶檔案 0／4、Q3 第 1 次還鎖著）');
ok(await page.$eval('#capsule a[href*="digital/2.html"]', a => !!a).catch(() => false), '🔒 先完成：1-2 快速檢核 可以直接點');
await seedRc('digital', ['u2'], 1);
await page.waitForFunction(() => /回憶檔案 1／4/.test(document.querySelector('#capsule').textContent), null, { timeout: 5000 });
b = await page.textContent('#capsule');
ok(b.includes('有任務可以做') && b.includes('去做 →'), '拿到 1-2 的 ⭐ → 橫幅即時更新：回憶檔案 1／4、Q3 第 1 次可以做了');
await page.waitForFunction(() => /存進手機/.test(document.body.textContent), null, { timeout: 5000 }).then(() => ok(true, '跳出「💾 存進手機」提示'), () => ok(false, '跳出「💾 存進手機」提示'));
await page.screenshot({ path: SHOTS + 'quest3_banner_digital.png' });
for (const [u, key, re] of [['python.html', 'app', /主線第 \d 章[\s\S]*App/], ['platform.html', 'sticker', /手機殼貼紙/]]) {   // 5016B 2026-12-10 移出主線：沒有橫幅（下面另外檢查）
  await page.goto(BASE + '/11601/' + u); await page.waitForSelector('#capsule details', { timeout: 15000 });
  const t = await page.textContent('#capsule');
  ok(re.test(t) && (u !== 'platform.html' || !(await page.$('#capsule .cap-story'))), '主線橫幅：' + u + (u === 'platform.html' ? '（已經有手機外框，不重複台詞）' : ''));
}

await page.goto(BASE + '/11601/5016b.html'); await page.waitForSelector('#topbar .title', { timeout: 15000 });
ok(!(await page.$('#capsule')) && !(await page.evaluate(() => !!window.CAPSULE)), '5016B 頁：移出主線，沒有主線橫幅（2026-12-10）');

/* ── 🔒 先完成的連結 ── */
await page.goto(BASE + '/11601/quest.html?q=Q3&n=2'); await page.waitForSelector('#q-main ul');
const lock = await page.$$eval('#q-main ul a', a => a.map(x => x.getAttribute('href') + ' ' + x.parentNode.textContent));
ok(lock.some(x => x.startsWith('quest.html?q=Q3&n=1')) && lock.some(x => x.startsWith('python.html#P3') && x.includes('現在 0⭐，要 2⭐')), '上鎖畫面：每個前置都能點過去，顯示現在幾⭐、要幾⭐', JSON.stringify(lock));

/* ── ⏪ 還沒完成（闖關地圖）── */
await page.goto(BASE + '/11601/hub.html?today=2027-10-11');   // 第 7 週（2026-12-10 晚八章主線：Q2-1 第 2 週、Q3-1 第 4 週、Q4-1 第 6 週） await page.waitForSelector('.cap-late', { timeout: 15000 });
const late = await page.$$eval('.cap-late-list li', l => l.map(x => x.textContent));
ok(late.length === 3 && late[0].includes('Q2') && late[0].includes('⏪ 補做') && late[2].includes('Q4') && !late[2].includes('⏪ 補做'), '闖關地圖（第 7 週）：⏪ 還沒完成列出 Q2、Q3、Q4 第 1 次；晚兩週以上的標 ⏪ 補做', JSON.stringify(late));
await page.screenshot({ path: SHOTS + 'quest3_late.png', fullPage: true });

/* ── 補做模式＋修復站第 2 次示範＋第 3 次卡住 ── */
gas.ctx.SV_ANS.quest.termStart = '2026-09-01';   // 讓「今天」變成很晚的週次
await seedRc('digital', ['u1'], 1);
const dec = stepOf('Q2', 1, 'dec');
async function startQ21() { await page.goto(BASE + '/11601/quest.html?q=Q2&n=1'); await page.waitForSelector('.q-slot'); }
async function toRepair() { for (let i = 0; i < 3; i++) await wrongOrder(dec); }
await startQ21();
ok((await page.textContent('#q-main')).includes('補做模式'), '晚了很多週：開局顯示「⏪ 補做模式」');
await toRepair();
ok((await page.textContent('#q-rep')).includes('修復站') && !(await page.$('#q-demo-btn')), '第 1 次進修復站：還沒有示範按鈕');
await solveOrder(dec); await waitFb(/修好了/); await page.click('#q-re'); await page.waitForSelector('.q-slot');
await toRepair();
ok(!!(await page.$('#q-demo-btn')), '同一步第 2 次進修復站 → 出現「👀 看一次示範」');
await page.click('#q-demo-btn'); await page.waitForSelector('.q-demo');
const demo = await page.textContent('.q-demo');
ok(demo.includes('第 1 格：' + dec.cards.find(c => c.a === 1).t) && !demo.includes('第 3 格'), '示範：前一半的格子（第 1、2 格），後面自己想');
await page.screenshot({ path: SHOTS + 'quest3_demo.png' });
await solveOrder(dec); await waitFb(/修好了/); await page.click('#q-re'); await page.waitForSelector('.q-slot');
await toRepair();
let row = rowOf('Q2-1');
ok(row && row[8] === '① 拆解' && +row[9] === 3 && +row[10] === 1 && row[12] === '是' && row[6] === '進行中', '教師端「任務進度」：卡住的步驟 ① 拆解、修復站 3 次、看示範 1 次、補做模式', JSON.stringify(row));
const sum = gas.ctx.SpreadsheetApp.openById(book.getId()).getSheetByName('任務卡住統計').getDataRange().getValues();
ok(String(sum[0][0]).includes('QUERY'), '「任務卡住統計」有統計公式');
await solveOrder(dec); await waitFb(/修好了/); await page.click('#q-re'); await page.waitForSelector('.q-slot');
await solveOrder(dec); await page.waitForSelector('.q-div');
ok((await page.textContent('#q-body')).includes('第 1 ／ 1 天'), '補做模式：② 只要換 1 天');
const day = parseInt(await page.textContent('.q-day'));
const rows = []; let x = day; while (x > 0) { rows.push([Math.floor(x / 2), x % 2]); x = Math.floor(x / 2); }
for (let i = 0; i < rows.length; i++) { if (i) await page.click('#q-add'); await page.fill(`.q-qi[data-i="${i}"]`, String(rows[i][0])); await page.click(`.q-ri[data-i="${i}"]`); if (rows[i][1]) await page.click(`.q-ri[data-i="${i}"]`); }
const bits = day.toString(2).padStart(8, '0'); for (let i = 0; i < 8; i++) if (bits[i] === '1') await page.click(`.q-dot[data-i="${i}"]`);
await page.click('#q-ok'); await page.waitForSelector('#q-nx', { timeout: 8000 }); await page.click('#q-nx');
const pat = stepOf('Q2', 1, 'pat');
for (let k = 0; k < pat.qs.length; k++) {
  await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('（' + (k + 1) + '／'), k, { timeout: 8000 });
  for (const o of pat.qs[k].o) if (o[1] === 1) await clickText('.q-opts .pick', o[0]);
  await page.click('#q-chk'); await page.waitForFunction(() => /note ok/.test(document.querySelector('#q-fb')?.innerHTML || ''), null, { timeout: 8000 });
}
await page.waitForSelector('.q-bk', { timeout: 8000 });
const abs = stepOf('Q2', 1, 'abs'), items = await page.$$eval('.q-bk-row .it', e => e.map(x => x.textContent));
for (let i = 0; i < items.length; i++) await page.click(`.q-bk .pick[data-i="${i}"][data-b="${abs.items.find(x => x[0] === items[i])[1]}"]`);
await page.click('#q-chk'); await page.waitForSelector('#q-nm-d', { timeout: 8000 });
await page.fill('#q-nm-d', 'days'); await page.fill('#q-nm-b', 'bits'); await page.click('#q-chk'); await page.waitForSelector('#q-nx'); await page.click('#q-nx');
await page.waitForFunction(() => /這一次完成了/.test(document.querySelector('#q-main').textContent), null, { timeout: 10000 });
const r1 = await page.evaluate(() => STORE.level('quest', 'Q2-1'));
row = rowOf('Q2-1');
ok(r1.extra.makeup === 1 && r1.extra.rep === 1 && r1.extra.hand.length === 1 && row[6] === '完成' && row[7] === '全部完成', '補做模式完成：1⭐、收據記補做、手算 1 題；任務進度「完成」');

/* ── ✍️ 填空版 ── */
gas.ctx.SV_ANS.quest.termStart = '2027-08-30';
await seedRc('python', ['P9'], 2);
await page.goto(BASE + '/11601/quest.html?q=Q2&n=2'); await page.waitForSelector('.q-slot');
await solveOrder(stepOf('Q2', 2, 'blocks')); await page.waitForSelector('#q-ed', { timeout: 8000 });
await page.click('#q-test'); await page.waitForSelector('#q-fill', { timeout: 90000 });
ok((await page.$$('#q-res tbody tr')).length === 6, '第 2 次的測資：手算過的 1 天再補到 3 天＋3 組隱藏');
await page.click('#q-fill'); await page.waitForFunction(() => /____/.test(document.querySelector('#q-ed').value), null, { timeout: 8000 });
const sk = await page.inputValue('#q-ed');
ok(sk.includes('days = int(input(') && (sk.split('\n').filter(l => !l.startsWith('#')).join('\n').match(/____/g) || []).length === 3, '填空版：用自己的變數名稱、3 個空格');
await page.fill('#q-ed', sk.replace('count < ____', 'count < 8').replace('+ ____', '+ bits').replace('days ____ 2', 'days // 2'));
await page.click('#q-test'); await page.waitForSelector('#q-nx', { timeout: 90000 }); await page.click('#q-nx');
await page.waitForSelector('#q-go'); await page.click('#q-go'); await page.waitForSelector('#q-nx', { timeout: 120000 }); await page.click('#q-nx');
await page.waitForFunction(() => /這一次完成了/.test(document.querySelector('#q-main').textContent), null, { timeout: 10000 });
let r2 = await page.evaluate(() => STORE.level('quest', 'Q2-2'));
ok(r2.extra.fill === 1 && r2.extra.tree.alg === 0.5 && (await page.textContent('#q-main')).includes('填空版過關') && rowOf('Q2-2')[11] === '用過', '用填空版過關：1⭐、演算法只長半節、任務進度記「用過」');
await page.goto(BASE + '/11601/quest.html?q=Q2&n=2'); await page.click('#again'); await page.waitForSelector('.q-slot');
await solveOrder(stepOf('Q2', 2, 'blocks')); await page.waitForSelector('#q-ed', { timeout: 8000 });
await page.fill('#q-ed', "days = int(input('?'))\nbits = ''\ncount = 0\nwhile count < 8:\n    bits = str(days % 2) + bits\n    days = days // 2\n    count += 1\nprint(bits)\n");
await page.click('#q-test'); await page.waitForSelector('#q-nx', { timeout: 90000 }); await page.click('#q-nx');
await page.waitForSelector('#q-go'); await page.click('#q-go'); await page.waitForSelector('#q-nx', { timeout: 120000 }); await page.click('#q-nx');
await page.waitForFunction(() => /這一次完成了/.test(document.querySelector('#q-main').textContent), null, { timeout: 10000 });
r2 = await page.evaluate(() => STORE.level('quest', 'Q2-2'));
ok(r2.extra.tree.alg === 1 && !r2.extra.fill, '用完整版重做 → 演算法補滿 1 節');

console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
