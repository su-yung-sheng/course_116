// 🎨 上學期「我的手機」外觀、稱號、徽章（docs/19 第六節）：
// 桌布跟著進度解鎖、手機殼花點數（點數不夠買不了）、外觀出現在我的手機頁／闖關地圖手機卡／任務頁、
// 點數送給伺服器（換 256 GB 手機要扣掉）、手機版稱號、上學期主線徽章（含越挫越勇）
import { launch, BASE, SHOTS, gas } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const WHO = { cls: '912', seat: '07', name: '外觀生' };
const seedRc = (mod, ids, stars, extra) => page.evaluate(([mod, ids, recs]) => ids.forEach((id, i) => STORE.saveLevel(mod, id, recs[i])), [mod, ids,
  ids.map(id => { const r = gas.ctx.svReceipt({ term: '11601', who: WHO, mod, lv: id }, stars); return Object.assign({ stars, rc: r.rc, ts: r.ts }, extra ? { extra } : {}); })]);
const toast = async re => page.waitForFunction(r => new RegExp(r).test(document.body.textContent), re.source, { timeout: 5000 }).then(() => true, () => false);

await page.goto(BASE + '/11601/hub.html');
await page.evaluate(w => localStorage.setItem('c116-profile', JSON.stringify(w)), WHO);
await page.reload(); await page.waitForSelector('#hub-nav [data-pop="badges"]'); await page.click('#hub-nav [data-pop="badges"]'); await page.waitForSelector('.modal .bdg-list');   // 2026-12-12 起徽章在浮動視窗
ok((await page.textContent('#hub')).includes('📱 手機新主人'), '稱號換成手機版：📱 手機新主人');
ok((await page.textContent('.bdg-list')).includes('越挫越勇') && (await page.textContent('section[aria-label="成就徽章"] .chip')).includes('/ 18'), '成就徽章：9 個通用＋9 個上學期主線 ＝ 18');

/* 桌布：存進 2 個回憶檔案就解鎖「0 與 1」 */
await seedRc('digital', ['u1', 'u2'], 1);
await seedRc('python', ['P1', 'P2', 'P3'], 2);   // 共 8⭐ ＝ 80 點
await page.goto(BASE + '/11601/mypc.html#set'); await page.waitForSelector('#mp-look');
ok(!!(await page.$('[data-wp="bits"]')) && !(await page.$('[data-wp="code"]')) && (await page.textContent('.mp-looks')).includes('裝好 5 個 Python App'), '桌布：0 與 1 已解鎖；程式碼還鎖著（顯示怎麼解鎖）');
await page.click('[data-wp="bits"]'); await page.waitForSelector('.phone.wp-bits');
ok(true, '換桌布 → 模擬手機的螢幕換成「0 與 1」');

/* 手機殼：80 點買一個（50）→ 剩 30，再買就不夠 */
await page.click('[data-cs="ocean"]'); await page.waitForSelector('.phone.cs-ocean');
ok((await page.textContent('.mp-looks + .mp-looks, #mp-view')).includes('🪙 30 點'), '買海藍手機殼（50 點）→ 外框變海藍、點數剩 30');
await page.click('[data-cs="mint"]');
ok(await toast(/點數不夠：要 50 點，你有 30 點/) && !(await page.$('.phone.cs-mint')), '點數不夠 → 買不了，外觀不變');
await page.click('[data-cs="graphite"]'); await page.waitForSelector('.phone.cs-graphite');
await page.click('[data-cs="ocean"]'); await page.waitForSelector('.phone.cs-ocean');
ok((await page.textContent('#mp-view')).includes('🪙 30 點'), '買過的殼可以換來換去，不會再扣點數');
await page.goto(BASE + '/11601/mypc.html#back'); await page.waitForSelector('.mp-back.cs-ocean');
ok(true, '手機背面（貼紙頁）也是海藍色');
await page.screenshot({ path: SHOTS + 'looks_mypc.png', fullPage: true });
await page.goto(BASE + '/11601/hub.html'); await page.waitForSelector('.ph-mini');
ok(!!(await page.$('.ph-mini.wp-bits.cs-ocean')), '闖關地圖的手機卡也換上桌布和手機殼');

/* 任務頁：手機外觀一樣、花掉的點數送給伺服器 */
let last = null; const orig = gas.ctx.SV_ACTIONS.qs; gas.ctx.SV_ACTIONS.qs = r => { last = r; return orig(r); };
await page.goto(BASE + '/11601/quest.html?q=Q2&n=1'); await page.waitForSelector('.q-slot');
ok(!!(await page.$('.q-phone.wp-bits.cs-ocean')) && last && last.cos === 50, '任務頁的手機也換了外觀；開局時把買殼花掉的 50 點送給伺服器', last && last.cos);
gas.ctx.SV_ACTIONS.qs = orig;
const rc = (mod, lv, stars) => { const r = gas.ctx.svReceipt({ term: '11601', who: WHO, mod, lv }, stars); return { mod, lv, stars, rc: r.rc, ts: r.ts }; };
const wallet = [rc('quest', 'Q1-2', 1)].concat(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10'].map(id => rc('python', id, 3)), ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8'].map(id => rc('platform', id, 3)), [rc('digital', 'x1', 3), rc('digital', 'u1', 2)]);   // 600 點
const up = cos => { const r = gas.ctx.SV_ACTIONS.qs({ t: '11601', q: 'Q1', n: 3, who: WHO, wallet, cos }); return r.steps.find(x => x.type === 'decide'); };
const d0 = up(0), d1 = up(100);
ok(d0.points === 600 && d0.canUp && d1.points === 500 && !d1.canUp, '伺服器：600 點可以換 256 GB（2026-12-10 晚起 600 點）；買殼花了 100 點 → 剩 500，換不了', d0.points, d1.points);

/* 徽章：Q2 三次都完成、越挫越勇 */
await page.evaluate(() => { ['Q2-1', 'Q2-2', 'Q2-3'].forEach(id => STORE.saveLevel('quest', id, { stars: 1, extra: id === 'Q2-1' ? { rep: 1 } : {} })); });
await page.goto(BASE + '/11601/hub.html'); await page.waitForSelector('#hub-nav [data-pop="badges"]'); await page.click('#hub-nav [data-pop="badges"]'); await page.waitForSelector('.modal .bdg-list');   // 2026-12-12 起徽章在浮動視窗
const on = await page.$$eval('.bdg.on b', b => b.map(x => x.textContent));
ok(on.includes('倒數工程師') && on.includes('越挫越勇') && !on.includes('照片管家'), '徽章：Q2 三次都完成 →「倒數工程師」；進過修復站還做完 →「越挫越勇」', JSON.stringify(on));
ok(await toast(/獲得徽章：🔢 倒數工程師/), '拿到新徽章跳提示');

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE + '/11601/mypc.html#set'); await page.waitForSelector('#mp-look');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機寬度：外觀設定沒有橫向捲動');
const box = await page.$eval('[data-cs="ocean"]', e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; });
ok(box[0] >= 44 && box[1] >= 44, '📱 外觀按鈕至少 44 px', box.join('×'));

console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
