// 🔧 系統平臺「手機怎麼了？」外框（方案 B，2026-12-09 取代異世界轉生篇）：只換外框，題目、判斷、計星不變；沒有 RPG 戰鬥
import { launch, login, BASE, SHOTS } from './harness.mjs';
import fs from 'fs'; import vm from 'vm'; fs.mkdirSync(SHOTS, { recursive: true });
let bad = 0;
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
/* 劇本完整性：8 件事都有開場（最多 3 句）、三階要做的事、三句過關台詞、提醒、對回課本、貼紙；沒有對手 */
const src = fs.readFileSync(new URL('../11601/platform-phone.js', import.meta.url), 'utf8');
const c = { window: {} }; vm.createContext(c); vm.runInContext(src, c);
const S = c.window.PF_STORY, ids = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8'];
ok(S.rpg === false && ids.every(id => { const x = S.chapters[id]; return x && x.intro.length >= 1 && x.intro.length <= 3 && x.quests.length === 3 && x.win.length === 3 && x.lose && x.real && x.skill && x.skill.name && !x.foe; }) &&
  S.prologue.length <= 3 && S.epilogue.length <= 3, '劇本：8 件事都有開場（≤3 句）、三階要做的事、過關台詞、提醒、對回課本、貼紙；沒有對手、rpg:false');
const words = { G1: ['電腦', '可攜式', '雲端', '嵌入式'], G2: ['輸入', '控制單元', '算術與邏輯單元', '記憶', '輸出'], G3: ['暫存器', '快取記憶體', '隨機存取記憶體', '輔助記憶體'],
  G4: ['SSD', 'HDD', 'RAM'], G5: ['作業系統', '系統軟體', '應用軟體'], G6: ['磁碟清理', '解除安裝', '防火牆', '工作管理員', '備份'], G7: ['IaaS', 'PaaS', 'SaaS'], G8: ['嵌入式系統', '微控制器'] };
ok(Object.entries(words).every(([id, w]) => { const t = S.chapters[id].real; return w.every(x => t.includes(x)); }), '🔙 對回課本：每件事都用課本名詞');
ok(!/異世界|矽之大陸|魔王|魔導|轉生/.test(JSON.stringify(S)), '台詞裡沒有異世界篇的用語');
ok(ids.map(id => S.chapters[id].skill.name).join() === '平臺識別證,處理器晶片,記憶體,規格比較表,系統管理員徽章,聽診器,雲端通行證,微控制器', '📱 八張手機殼貼紙照 docs/13 第三節');

const { browser, context } = await launch();
const page = await context.newPage(); const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(BASE + '/11601/hub.html'); await login(page);
await page.evaluate(() => STORE.login('901', '41', '測試生'));
await page.goto(BASE + '/11601/platform.html'); await page.waitForSelector('.story-head');
const head = await page.textContent('.story-head');
ok(await page.$eval('.story-head .story-talk', d => d.open) && head.includes('手機怎麼了') && head.includes('游標') && head.includes('你的手機'), '第一次進來：游標的開場自動展開（沒取名字就叫「你的手機」）');
ok(!(await page.$('.rpg-wait')) && !(await page.$('.rpg-next')), '對話一次全部顯示（沒有「▶ 繼續」）');
ok(!(await page.$eval('body', b => b.classList.contains('isekai'))) && !(await page.$('link[href*="isekai"]')), '沒有載入異世界篇的頁面風格');
ok((await page.$$('.story-card')).length === 8 && (await page.$$('.story-card.on')).length === 0 && head.includes('📱 手機殼貼紙 0 / 8'), '📱 手機殼貼紙 0 / 8');
ok((await page.textContent('.lvcard[data-i="0"]')).includes('第 1 章・手機算是電腦嗎？') && (await page.textContent('.lvcard[data-i="0"]')).includes('第 1 關　平臺分類局'), '關卡卡片：主線第 N 章＋原本的關卡名稱');
/* 2026-12-10 晚（docs/24）：單元三跟著主線八章依序開放 */
ok(await page.$eval('.lvcard[data-i="1"]', b => b.classList.contains('locked')) && (await page.textContent('.lvcard[data-i="1"]')).includes('第 2 章：先完成 G1 手機算是電腦嗎？（0／1⭐）') && (await page.textContent('.lvcard[data-i="2"]')).includes('1-2 快速檢核'), '依序開放：G2 要先完成 G1；G3 要 G2＋1-2 快速檢核（跨單元的前置）');
await page.screenshot({ path: SHOTS + 'pf-phone-menu.png', fullPage: true });
await page.click('.lvcard[data-i="0"]'); await page.waitForSelector('.stage');
const learn = await page.textContent('#app');
ok(learn.includes('冷氣遙控器') && learn.includes('概念小卡') && learn.includes('🔧 要做的事：'), '進入事件 1：游標的開場＋概念小卡＋三階要做的事');
await page.click('.story-talk summary');
ok(await page.evaluate(() => localStorage.getItem('story-platform-ch')) === '0', '收起對話 → 記住（下一件預設收起）');
/* 作答畫面：沒有戰鬥、方向鍵不攔截 */
await page.click('.stage[data-s="0"]'); await page.waitForSelector('.hud'); await page.waitForTimeout(400);
ok(!(await page.$('.rpg-enc')) && !(await page.$('#rpg-foe')) && (await page.textContent('#quit')).includes('離開') && (await page.textContent('#peek')).includes('小卡'), '作答畫面沒有 RPG 戰鬥（沒有對手、HP、撤退）');
await page.keyboard.press('ArrowRight');
ok(!(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('pick'))), '方向鍵不攔截（沒有 RPG 游標操作）');
/* 三階全過（直接記星，模擬伺服器發星）→ 貼上貼紙 */
await page.evaluate(() => STORE.saveLevel('platform', 'G1', { stars: 3 }));
await page.goto(BASE + '/11601/platform.html'); await page.reload(); await page.waitForSelector('.story-head');
ok((await page.$$('.story-card.on')).length === 1 && (await page.textContent('.story-card.on')).includes('平臺識別證'), '事件 1 3⭐ → 貼紙「🏷️ 平臺識別證」貼上');
ok(!(await page.$eval('.story-head .story-talk', d => d.open)), '已經有星星 → 開場預設收起');
await page.evaluate(() => ['G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8'].forEach(id => STORE.saveLevel('platform', id, { stars: 3 })));
await page.reload(); await page.waitForSelector('.story-head');
const all = await page.textContent('.story-head');
ok(all.includes('手機維修師') && all.includes('尾聲') && all.includes('5016B'), '集滿 8 張 → 小標「🔧 手機維修師」，可以重看尾聲（接 5016B）');
/* 手機名字：只存在本機；名字裡的符號不會變成網頁標籤 */
await page.evaluate(() => STORE.draft('phone-name', '小藍<b>'));
await page.reload(); await page.waitForSelector('.story-head');
ok((await page.textContent('.story-head')).includes('「小藍<b>」') && (await page.textContent('.story-head .kicker')).includes('小藍<b>') && !(await page.textContent('.story-head')).includes('&lt;') && !(await page.$('.story-head .story-lines b b')), '取了名字 → 開場改叫「小藍<b>」（符號照原樣顯示）');
await page.screenshot({ path: SHOTS + 'pf-phone-all.png', fullPage: true });
/* 其他單元沒有故事外框 */
await page.goto(BASE + '/11602/data.html'); await page.waitForSelector('.lvcard');
ok(!(await page.$('.story-head')) && !(await page.$('.story-ch')), '資料偵探（同一個引擎）沒有故事外框');
/* 📱 手機寬度 */
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE + '/11601/platform.html'); await page.reload(); await page.waitForSelector('.story-head');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機寬度：選單沒有橫向捲動');
await page.evaluate(() => STORE.saveLevel('digital', 'u2', { stars: 1 }));   // G3 的前置（G2＋1-2 快速檢核）
await page.goto(BASE + '/11601/platform.html#G3'); await page.reload(); await page.waitForSelector('.stage');
await page.click('.stage[data-s="0"]'); await page.waitForSelector('.hud'); await page.waitForTimeout(400);
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機寬度：作答畫面沒有橫向捲動');
await page.screenshot({ path: SHOTS + 'pf-phone-mobile.png' });
console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
