// 📖 上學期八章主線（docs/24，2026-12-10 晚）：系統平臺是主軸、Python 是工具
//   闖關地圖手機卡顯示「現在第幾章、這一章的三條線」、本週任務每一關各自連結、下一步建議照章節、
//   Python 每關「📱 手機的問題」小卡（2⭐ 後游標說一句）、我的手機頁八章表、單元三依序開放、axe
import { launch, login, BASE, SHOTS } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url).pathname, 'utf8');
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
async function axe() { await page.waitForTimeout(600); await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | '))); }
const seed = (mod, ids, stars) => page.evaluate(([m, L, s]) => L.forEach(id => STORE.saveLevel(m, id, { stars: s })), [mod, ids, stars]);

await page.goto(BASE + '/11601/hub.html'); await login(page, '901', '7', '主線生');
await page.evaluate(() => { STORE.draft('cap-seen-prologue', '1'); STORE.draft('phone-name', '小綠'); });

/* ── 第 1 章 ── */
await page.goto(BASE + '/11601/hub.html?today=2027-08-31'); await page.waitForSelector('#cap-hub');
// 2026-12-12 起闖關地圖只放目前要完成的任務：主線八章、全部單元（含 5016B）在路線列的浮動視窗
const chNow = async () => { await page.click('[data-pop="ch"]'); await page.waitForSelector('.modal .ch-card.now'); const t = await page.textContent('.modal .ch-card.now'); await page.keyboard.press('Escape'); await page.waitForTimeout(150); return t; };
ok(!(await page.$('#hub > #ch-map')) && !(await page.$('#hub a.card[href="5016b.html"]')) && !(await page.$eval('#cap-hub', e => e.textContent)).includes('第 1 章'), '闖關地圖本身沒有主線八章、5016B 卡；手機小卡不列章節');
let card = await chNow();
ok(card.includes('第 1 章') && card.includes('新手機開機') && card.includes('G1 手機算是電腦嗎？') && card.includes('1-1 快速檢核') && card.includes('P1 開機問候') && card.includes('Q2 畢業倒數小工具'), '主線八章視窗：目前第 1 章「新手機開機」的三條線（單元三、單元一、Python）＋任務', card.replace(/\s+/g, ' ').slice(0, 200));
const wk = await page.$$eval('.wk a.wk-i', a => a.map(x => x.getAttribute('href') + ' ' + x.textContent.trim()));
ok(wk.some(x => x.startsWith('platform.html#G1')) && wk.some(x => x.startsWith('digital/1.html')), '📅 第 1 週：每一關各自連到自己的頁面（G1 → 單元三、1-1 → 單元一）', JSON.stringify(wk));
ok((await page.textContent('#hub')).includes('下一步建議：第 1 章「新手機開機」：📱 G1'), '下一步建議照章節（不是照單元）');
let A = await axe(); ok(!A.length, '♿ 闖關地圖 axe 0', A.join('\n'));
await page.screenshot({ path: SHOTS + 'arcs_hub_ch1.png', fullPage: true });

/* ── 做完第 1 章 → 第 2 章 ── */
await seed('platform', ['G1'], 1); await seed('digital', ['x1', 'u1'], 1); await seed('python', ['P1'], 2); await seed('quest', ['Q2-1'], 1);
await page.reload(); await page.waitForSelector('#cap-hub');
card = await chNow();
ok(card.includes('第 2 章') && card.includes('資料怎麼進出手機') && card.includes('G2 跟著資料走一趟') && card.includes('P2') && card.includes('P3'), '第 1 章都做完 → 主線八章視窗的「目前在這裡」換成第 2 章', card.replace(/\s+/g, ' ').slice(0, 200));

/* ── Python：手機的問題 ── */
await page.goto(BASE + '/11601/python.html#P1'); await page.waitForSelector('.py-phone', { timeout: 20000 });
let note = await page.textContent('.py-phone');
ok(note.includes('📱 手機的問題（主線第 1 章') && note.includes('輸出單元') && note.includes('「小綠開機會說話了！」'), 'Python P1：手機的問題（第 1 章、輸出單元）；已經 2⭐ → 游標說「小綠開機會說話了！」', note);
await page.goto(BASE + '/11601/python.html#P2'); await page.reload(); await page.waitForSelector('.py-phone', { timeout: 20000 });
note = await page.textContent('.py-phone');
ok(note.includes('主線第 2 章') && note.includes('輸入單元') && !note.includes('🖱️'), 'Python P2：還沒 2⭐ → 只有手機的問題，沒有游標的話', note);
const ban = await page.textContent('#capsule');
ok(ban.includes('主線第 2 章') && ban.includes('這一章要做'), 'Python 頁的主線橫幅：現在第 2 章、這一章要做');
A = await axe(); ok(!A.length, '♿ Python 頁（手機的問題）axe 0', A.join('\n'));
await page.screenshot({ path: SHOTS + 'arcs_python.png' });

/* ── 單元三依序開放 ── */
await page.goto(BASE + '/11601/platform.html'); await page.waitForSelector('.lvcard');
ok(!(await page.$eval('.lvcard[data-i="1"]', b => b.classList.contains('locked'))) && await page.$eval('.lvcard[data-i="2"]', b => b.classList.contains('locked')) && (await page.textContent('.lvcard[data-i="2"]')).includes('第 3 章：先完成 G2 跟著資料走一趟（0／1⭐） →、1-2 快速檢核（0／1⭐） →'), '單元三：G1 有 ⭐ → G2 開了；G3 還要 G2＋1-2 快速檢核');
ok((await page.textContent('#app')).includes('跟著主線八章依序開放'), '單元三選單：說明「跟著主線八章依序開放」');
A = await axe(); ok(!A.length, '♿ 單元三選單（有上鎖的關）axe 0', A.join('\n'));

/* ── 我的手機頁：八章表 ── */
await page.goto(BASE + '/11601/mypc.html'); await page.waitForSelector('.mp-tbl');
const rows = await page.$$eval('.mp-tbl tr', r => r.slice(1).map(x => x.textContent));
ok(rows.length === 8 && rows[0].includes('✅') && rows[1].includes('資料怎麼進出手機') && (await page.$$('.mp-tbl tr.now')).length === 1, '我的手機頁：主線八章表（第 1 章 ✅、現在第 2 章標出來）', JSON.stringify(rows.slice(0, 2)));
A = await axe(); ok(!A.length, '♿ 我的手機頁 axe 0', A.join('\n'));
await page.screenshot({ path: SHOTS + 'arcs_mypc.png', fullPage: true });

console.log('errors', errors);
await browser.close();
if (bad || errors.length) process.exit(1);
