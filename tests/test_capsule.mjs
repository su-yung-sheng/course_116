// 💊 下學期主線「雲端時光膠囊」：闖關地圖主線卡（序章、零件槽、封存典禮）、各單元頁的主線橫幅、學習卡印零件
// 進度用 STORE.saveLevel 直接寫（這支只測主線外框，關卡本身由其他測試負責）
import { launch, login, BASE, SHOTS } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
page.on('dialog', d => d.accept());
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const seed = (mod, ids, rec = { stars: 1 }) => page.evaluate(([mod, ids, rec]) => ids.forEach(id => STORE.saveLevel(mod, id, rec)), [mod, ids, rec]);
const L = (p, a, b) => Array.from({ length: b - a + 1 }, (_, i) => p + (a + i));

await page.goto(BASE + '/11602/hub.html'); await login(page, '904', '7', '膠囊生'); await page.reload();
await page.waitForSelector('#cap-hub');
ok(await page.$eval('#cap-hub', e => e.textContent.includes('雲端時光膠囊')), '闖關地圖有主線卡');
ok((await page.$$('#cap-hub .cap-slot')).length === 6, '五個零件槽＋一個加分槽');
ok(await page.$eval('#cap-hub', e => e.textContent.includes('出發') && e.textContent.includes('序章') && !e.textContent.includes('隨身碟')), '第一次來：卡片只放一句＋「出發！」，故事在「📜 序章」視窗（2026-12-12 闖關地圖只放小卡）');
ok(!(await page.$('.modal')), '沒有自動跳出對話框');
await page.screenshot({ path: SHOTS + 'capsule_hub_prologue.png', fullPage: false });
await page.click('#cap-hub [data-cap="go"]');
ok(await page.$eval('#cap-hub', e => e.textContent.includes('下一個零件') && e.textContent.includes('影像晶片')), '按「出發」後顯示下一個零件');
await page.click('#cap-hub [data-cap="prologue"]');
ok(await page.$eval('.modal', e => e.textContent.includes('五個零件槽')), '📜 序章可以重看（對話框）');
ok(await page.$eval('.modal', e => e.textContent.includes('是游標 🖱️') && e.textContent.includes('時時，接下來交給你了') && !e.textContent.includes('{name}')), '序章有上學期游標交棒（全班同一句，docs/21）');
await page.click('.modal [data-close]');

// 單元四：只做一部分 → 橫幅顯示進度；全部完成 → 零件到手
await page.goto(BASE + '/11602/media.html'); await page.waitForSelector('#capsule details');
ok(!(await page.$eval('#capsule details', e => e.open)) && (await page.textContent('#capsule summary')).includes('看這一章要做什麼'), '第一次進單元四：主線橫幅只有一行，寫「看這一章要做什麼」（2026-12-24）');
ok(await page.$eval('#capsule', e => e.textContent.includes('第一部') && e.textContent.includes('0/16')), '橫幅顯示第一部、零件進度 0/16');
await page.screenshot({ path: SHOTS + 'capsule_media_banner.png' });
await seed('media', [...L('M', 1, 4), ...L('A', 1, 6)]);
ok(await page.$eval('#capsule', e => e.textContent.includes('10/16')), '拿到星星後橫幅即時更新 10/16');
await seed('media', L('W', 0, 5), { done: true });
await page.waitForTimeout(400);
ok(await page.$eval('#capsule', e => e.textContent.includes('✅') && e.textContent.includes('存進')), '單元四完成：橫幅換成結尾台詞');
ok(!(await page.$eval('#capsule details', e => e.open)), '剛拿到零件：橫幅不會自己展開（另外有提示）');
await page.reload(); await page.waitForSelector('#capsule details');
ok(!(await page.$eval('#capsule details', e => e.open)), '再來一次就收起來（不佔版面）');

// 網路世界（📡 膠囊上傳之旅，2026-12-11 取代修仙篇）上方也有橫幅
await page.goto(BASE + '/11602/network.html'); await page.waitForSelector('#capsule details');
ok(await page.$eval('#capsule', e => e.textContent.includes('📡 第 1 章') && e.textContent.includes('膠囊出發') && e.textContent.includes('N1 網路的範圍與設備') && e.textContent.includes('D1 大數據與資訊')),
  '單元四做完後，單元五橫幅換成八章：📡 第 1 章 膠囊出發＋這一章的 N1、N2、D1（docs/25）');
ok(!!(await page.$('#app')) && (await page.textContent('.story-head')).includes('膠囊上傳之旅'), '上傳之旅照常載入');
await page.screenshot({ path: SHOTS + 'capsule_network_banner.png' });
await seed('network', L('N', 1, 10));

// 單元六三個部分
for (const [pg, mod, ids, name] of [['unit6', null, null, '📡 第 1 章'], ['data', 'data', L('D', 1, 4), '資料索引卡'], ['sheet', 'sheet', L('T', 1, 5), '全班統計表'], ['cipher', 'cipher', L('K', 1, 6), '膠囊密碼鎖']]) {
  await page.goto(BASE + '/11602/' + pg + '.html'); await page.waitForSelector('#capsule details');
  ok(await page.$eval('#capsule', (e, n) => e.textContent.includes(n), name), pg + '.html 有主線橫幅（' + name + '）');
  if (mod) await seed(mod, ids);
}
await page.goto(BASE + '/11602/review.html'); await page.waitForSelector('#capsule details');
ok(await page.$eval('#capsule', e => e.textContent.includes('封存封條')), '總複習：封存前總檢查（加分收藏）');

// 回闖關地圖：五個零件 → 封存典禮
await page.goto(BASE + '/11602/hub.html'); await page.waitForSelector('#cap-hub');
ok(await page.$eval('#cap-hub .chip', e => e.textContent.includes('5 / 5')), '零件 5 / 5');
ok((await page.$$('#cap-hub .cap-slot.on')).length === 5, '五個零件槽都亮（加分槽還沒）');
ok(!!(await page.$('#cap-hub [data-cap="seal"]')), '出現「舉行封存典禮」');
await page.click('#cap-hub [data-cap="seal"]');
ok(await page.$eval('.modal', e => e.textContent.includes('2031') && e.textContent.includes('畢業快樂') && e.textContent.includes('三年後見')), '封存典禮台詞（2031 年打開、游標呼應）');
await page.click('.modal [data-close]');
ok(!!(await page.$('#cap-hub [data-cap="finale"]')), '之後可以重看封存典禮');
await page.screenshot({ path: SHOTS + 'capsule_hub_sealed.png' });

// 🏅 主線徽章能判斷零件（2026-12-10，shared/capsule.js 的 badgeOk；下學期劇本之後加 badges 就能用）
const bdg = await page.evaluate(() => {
  const keep = CAPSULE_STORY.badges;
  CAPSULE_STORY.badges = [
    { id: 't-film', ic: '🎞️', t: '影像晶片', need: '', test: ['part', 'film'] },
    { id: 't-two', ic: '📡', t: '兩個零件', need: '', test: ['parts', ['film', 'net']] },
    { id: 't-all', ic: '💊', t: '全部', need: '', test: ['parts', 'all'] },
    { id: 't-cnt', ic: '🔢', t: '至少 3 個', need: '', test: ['count', 3] },
    { id: 't-seal', ic: '🏷️', t: '封條', need: '', test: ['part', 'seal'] },
    { id: 't-lv', ic: '🎬', t: 'W0', need: '', test: ['levels', 'media', ['W0']] }];
  const r = CAPSULE.badges().map(b => b.id + ':' + b.ok());
  CAPSULE_STORY.badges = keep;
  return r.join(' ');
});
ok(bdg === 't-film:true t-two:true t-all:true t-cnt:true t-seal:false t-lv:true', '主線徽章可以判斷零件：單一零件、幾個零件、全部（封存）、至少幾個、加分收藏、指定關卡', bdg);

// 學習卡：單元四印上零件（2026-12-12 起學習卡在路線列的浮動視窗）
await page.click('[data-pop="lc"]'); await page.waitForSelector('.modal #lc-mod');
await page.selectOption('#lc-mod', '0');
await page.fill('#lc-a', '我學會用三句話規劃一支三十秒的廣告影片');
await page.fill('#lc-b', '我還想知道專業剪輯師怎麼決定每一鏡的長度');
await page.click('#lc-make'); await page.waitForSelector('#lc-canvas');
const png = await page.$eval('#lc-canvas', c => c.toDataURL('image/png'));
fs.writeFileSync(SHOTS + 'capsule_learncard.png', Buffer.from(png.split(',')[1], 'base64'));
ok(png.length > 20000, '學習卡畫得出來（含膠囊零件）');

// 上學期用自己的主線（2026-12-09 起是「📱 我的手機」，tests/test_mypc.mjs 負責），不會出現膠囊
await page.goto(BASE + '/11601/hub.html'); await page.waitForSelector('#hub .card');
ok(await page.$('#cap-hub.ph-card') && !(await page.textContent('#cap-hub')).includes('時光膠囊'), '上學期闖關地圖是「我的手機」，不是膠囊');

// 手機寬度：主線卡不橫向捲動
const m = await context.newPage(); await m.setViewportSize({ width: 375, height: 800 });
for (const u of ['/11602/hub.html', '/11602/media.html', '/11602/network.html']) {
  await m.goto(BASE + u); await m.waitForSelector(u.includes('hub') ? '#cap-hub' : '#capsule details');
  ok(await m.evaluate(() => document.documentElement.scrollWidth <= 376), '手機 ' + u + ' 沒有橫向捲動');
}
await m.screenshot({ path: SHOTS + 'capsule_mobile_network.png', fullPage: false });
await m.goto(BASE + '/11602/hub.html'); await m.waitForSelector('#cap-hub'); await (await m.$('#cap-hub')).screenshot({ path: SHOTS + 'capsule_mobile_hub.png' });

ok(!errors.length, 'errors', errors);
await browser.close();
console.log(bad ? '✘ ' + bad + ' 項失敗' : '✔ 全部通過');
process.exit(bad ? 1 : 0);
