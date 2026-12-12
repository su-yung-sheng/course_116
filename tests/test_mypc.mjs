// 📱 上學期主線「我的手機」：闖關地圖的手機卡（序章、取名字、數值）、我的手機頁（主畫面、設定、App、回憶檔案、貼紙、任務、技能樹）
// 數值照 docs/13 第五、六節核對；進度用 STORE.saveLevel 直接寫（關卡本身由其他測試負責）
import { launch, login, BASE, SHOTS } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const seed = (mod, ids, rec = { stars: 1 }) => page.evaluate(([mod, ids, rec]) => ids.forEach(id => STORE.saveLevel(mod, id, rec)), [mod, ids, rec]);
const L = (p, a, b) => Array.from({ length: b - a + 1 }, (_, i) => p + (a + i));
const card = () => page.textContent('#cap-hub');
const D = () => page.evaluate(() => { const d = CAPSULE.phone(); return { week: d.week, free: Math.round(d.storage.free), ram: Math.round(d.ram.used), crash: d.ram.crash, points: d.points }; });

/* ── 闖關地圖：手機卡 ── */
await page.goto(BASE + '/11601/hub.html'); await login(page, '905', '8', '手機生'); await page.reload();
await page.waitForSelector('#cap-hub');
ok(await page.$('#cap-hub .ph-mini') && (await card()).includes('我的手機') && !(await card()).includes('上學期主線'), '闖關地圖有手機小卡（迷你手機＋數量；2026-12-12 起不放主線劇情）');
ok((await card()).includes('先幫它取個名字') && await page.$('#ph-name') && !(await page.$('.modal')), '第一次來：小卡上可以取名字（故事在「📜 序章」視窗，不自動跳出）');
let d = await D();
ok(d.week === 1 && d.free === 1024 && d.ram === 6656 && d.points === 0, '開學：剩 1,024 MB、RAM 6.5 GB、0 點', JSON.stringify(d));
await page.screenshot({ path: SHOTS + 'mypc_hub_prologue.png' });
await page.fill('#ph-name', '小藍的手機123456');
await page.click('#cap-hub button[type="submit"]');
await page.waitForFunction(() => !document.querySelector('#ph-name'));
ok((await card()).includes('小藍的手機123') && !(await card()).includes('小藍的手機1234'), '取名字 → 卡片換成新名字（8 個字以內）');
ok(await page.evaluate(() => STORE.draft('phone-name')) === '小藍的手機123', '名字存在這位學生的暫存區（不是共用的 localStorage）');

/* ── 2026-12-10 晚：八章主線（docs/24）—— 故事週照新的 WEEKS 算 ── */
/* ── 第 6 週：單元一四個回憶檔案（第 1～3 章） ── */
await seed('digital', ['u1', 'u2', 'u3', 'u4']);
await page.reload(); await page.waitForSelector('#cap-hub');
d = await D();
ok(d.week === 6 && d.free === 764, '第 6 週：四個回憶檔案（約 10 MB）＋聊天 App 自動下載 5 週 → 剩約 764 MB', JSON.stringify(d));
ok((await card()).includes('💾 4') && (await card()).includes('剩 764 MB'), '手機卡：回憶檔案 4、剩 764 MB');
await page.click('#hub-nav [data-pop="ch"]'); await page.waitForSelector('.modal .ch-card.now'); const nowCh = await page.textContent('.modal .ch-card.now'); await page.keyboard.press('Escape');
ok(!(await card()).includes('第 1 章') && nowCh.includes('第 1 章') && nowCh.includes('G1 手機算是電腦嗎？') && nowCh.includes('P1 開機問候'), '手機小卡不列章節；「主線八章」視窗：現在第 1 章（G1、P1 還沒做），列出這一章要做的三條線');

/* ── 第 10 週（第 5 章 手機變卡）：P1～P7、G1～G4，G5 還沒 2⭐ → 開相機記憶體不足 ── */
await seed('python', L('P', 1, 7), { stars: 2, code: 'print("hi")' });
await seed('platform', L('G', 1, 4), { stars: 3 }); await seed('platform', ['G5'], { stars: 1 });
await page.reload(); await page.waitForSelector('#cap-hub');
d = await D();
ok(d.week === 10 && d.crash && d.free === 564 && d.ram === 6656 + 7 * 50 + 1229, '第 10 週：7 個 App 在背景＋開相機 → 記憶體不足；剩約 564 MB', JSON.stringify(d));
ok((await card()).includes('記憶體不足') && (await card()).includes('G5'), '手機卡：警告＋告訴學生哪一關會教');
await seed('platform', ['G5'], { stars: 2 });
d = await D();
ok(!d.crash && d.ram === 6656 + 7 * 50 + 1229 - 1536, 'G5 拿到 2⭐：關掉遊戲 → 不再閃退', JSON.stringify(d));

/* ── 第 14 週：Python 十關都 2⭐、G8 開始（彩排 4K 影片 170 MB） ── */
await seed('python', L('P', 8, 10), { stars: 2, code: 'print("hi")' }); await seed('platform', ['G8'], { stars: 1 });
await page.reload(); await page.waitForSelector('#cap-hub');
d = await D();
ok(d.week === 14 && d.free === 194 && d.ram === 6656 - 1536 + 10 * 50 + 1229, '第 14 週：10 個 App、彩排 4K 影片 → 剩約 194 MB', JSON.stringify(d));
ok((await card()).includes('📦 10') && (await card()).includes('📱 4'), '手機卡：App 10、手機殼貼紙 4（G1～G4 三階全過）');
await page.screenshot({ path: SHOTS + 'mypc_hub_card.png' });

/* ── 我的手機頁 ── */
await page.click('#cap-hub .ph-mini'); await page.waitForSelector('.phone');
ok(page.url().includes('/11601/mypc.html') && (await page.textContent('#topbar')).includes('小藍的手機123'), '點迷你手機 → 我的手機頁（標題是手機名字）');
ok((await page.$$('.mp-home .mp-ic:not(.sys)')).length === 14 && (await page.$$('.mp-home .mp-ic.ghost')).length === 4, '主畫面：14 個 App 位置（10 個裝好、4 個任務 App 還沒裝）');
await page.click('.mp-ic[data-tab="set"]');
const set = await page.textContent('#mp-view');
ok(set.includes('聊天 App 每週自動下載') && set.includes('彩排錄的 4K 影片') && set.includes('校歌.wav') && set.includes('1024'), '⚙️ 設定 → 儲存空間：每一類多了什麼都列出來');
ok(set.includes('作業系統') && set.includes('系統軟體，不能關') && !set.includes('🎮 遊戲') && set.includes('相機'), '⚙️ 設定 → RAM：遊戲已經關掉、相機在跑');
await page.fill('#mp-name', '藍藍'); await page.click('#mp-rename button');
ok((await page.textContent('#topbar')).includes('藍藍'), '⚙️ 關於本機：改名字');
await page.click('.mp-tab[data-tab="files"]');
ok((await page.textContent('#mp-view')).includes('7,056,000 Byte') && (await page.textContent('#mp-view')).includes('沒壓縮'), '💾 回憶檔案：大小怎麼算、照片為什麼比公式小');
await page.click('.mp-tab[data-tab="apps"]');
ok((await page.textContent('#mp-view')).includes('程式只有 11 Byte') && (await page.textContent('#mp-view')).includes('程式很小，資料很大'), '📦 App：顯示自己程式的真實大小');
await page.click('.mp-tab[data-tab="back"]');
ok((await page.$$('.mp-stk:not(.off)')).length === 4, '📱 手機殼貼紙：4 張貼上');
await page.click('.mp-tab[data-tab="quest"]');
const q = await page.textContent('#mp-view');
ok((q.match(/🔓 可以做了/g) || []).length === 4 && q.includes('🔒 先完成：Q3 第 1 次完成') && (q.match(/進入任務/g) || []).length >= 4 && !q.includes('建置中'), '🧩 任務：四條任務第 1 次都開了（前置是單元一），第 2 次要先做完第 1 次（docs/18）；四條都可以進入');
await page.click('.mp-tab[data-tab="tree"]');
ok((await page.$$('.mp-dots')).length === 5, '🌳 技能樹：五個分支');
await page.screenshot({ path: SHOTS + 'mypc_page.png', fullPage: true });
await page.goto(BASE + '/11601/mypc.html#set'); await page.waitForSelector('.phone');
ok(await page.$eval('.mp-tab[data-tab="set"]', b => b.getAttribute('aria-selected') === 'true'), '網址 #set 直接打開設定');

/* 單元三的開場用同一個名字 */
await page.goto(BASE + '/11601/platform.html'); await page.waitForSelector('.story-head');
ok((await page.textContent('.story-head')).includes('「藍藍」'), '單元三「手機怎麼了？」開場叫的是同一個名字');

/* 任務頁（Q1 正式版，tests/test_quest.mjs 負責細節） */
await page.goto(BASE + '/11601/quest.html'); await page.waitForSelector('.qv-list');
ok((await page.$$('a.qv')).length >= 1, '任務總表打得開（Q1 第 1 次可以進入）');

/* 📱 手機寬度 */
await page.setViewportSize({ width: 390, height: 844 });
for (const u of ['/11601/hub.html', '/11601/mypc.html', '/11601/mypc.html#set', '/11601/mypc.html#quest']) {
  await page.goto(BASE + u); await page.reload(); await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機寬度沒有橫向捲動', u);
}
await page.screenshot({ path: SHOTS + 'mypc_mobile.png', fullPage: true });
console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
