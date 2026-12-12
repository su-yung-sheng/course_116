import { launch, login, BASE, SHOTS, priv } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const { browser, context } = await launch();
const page = await context.newPage();
const errors = []; let bad = 0;
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '✔' : '✘', ...m); };
// 💡 5016B 另外計分（2026-12-10）：每一節說對了＝完成（不顯示星星）；上面有「📋 我的 5016B 成績」；闖關地圖不算總星
page.on('pageerror', e => errors.push(e.message));
await page.goto(BASE + '/11601/hub.html');
await login(page);
await page.goto(BASE + '/11601/5016b.html');
await page.waitForSelector('#sim');
const LA = priv('11601/lab.js').LAB_ANSWERS;
const answers = Object.fromEntries(Object.entries(LA).map(([k, v]) => [k, v.map(x => x.answer)]));
let i = 0;
for (const [sid, ans] of Object.entries(answers)) {
  await page.click(`.tab[data-i="${i}"]`);
  const cards = await page.$$('#checks > .card');
  for (let q = 0; q < ans.length; q++) {
    const c = cards[q];
    if (q === 0 && sid === 'S2') {   // 先答錯一次，再重新預測
      await (await c.$(`.pick[data-k="0"]`)).click();
      await (await c.$('[data-run]')).click();
      await c.waitForSelector('[data-again]');
      console.log('wrong fb:', (await (await c.$('[data-fb]')).textContent()).slice(0, 60));
      await (await c.$('[data-again]')).click();
    }
    await (await c.$(`.pick[data-k="${ans[q]}"]`)).click();
    await (await c.$('[data-run]')).click();
    await c.waitForSelector('[data-fb] .note');
    console.log(sid, q, (await (await c.$('[data-fb]')).textContent()).slice(0, 70).replace(/\s+/g, ' '));
  }
  await page.waitForSelector('#lk-end .note');
  const r = await page.evaluate(id => STORE.level('arduino', id) || {}, sid), end = await page.textContent('#lk-end');
  ok(r.done && !!r.rc && end.includes('完成') && !end.includes('⭐'), sid, '完成 →', end.slice(0, 40), sid === 'S2' ? '（預測錯 1 次也算完成，不扣分）' : '');
  if (sid === 'S2' || sid === 'S1' || sid === 'S3') await page.screenshot({ path: `${SHOTS}5016-${sid}.png`, fullPage: true });
  i++;
}
await page.click('.tab[data-i="4"]');
await page.fill('#p-name', '專注守護燈');
await page.fill('#p-s1', '上課時有人一直靠近門口會分心');
await page.fill('#p-s2', '超音波偵測到有人靠近就亮黃燈');
await page.fill('#p-s3', '把次數上傳雲端找出最常被打擾的時段');
await page.click('#p-make');
await page.waitForSelector('#card-canvas');
await page.screenshot({ path: SHOTS + '5016-S5.png', fullPage: true });
await page.waitForFunction(() => (STORE.level('arduino', 'S5') || {}).done);
ok(true, 'S5 專題成果卡填完整 → 完成');
const tabs = await page.textContent('#tabs');
ok(!tabs.includes('⭐') && (tabs.match(/✅ 完成/g) || []).length === 5, '五節小卡：都顯示 ✅ 完成、不顯示星星', tabs.replace(/\s+/g, ' ').slice(0, 120));
const sc = await page.textContent('#lk-score');
ok(sc.includes('另外計分') && sc.includes('完成 5／5 節') && sc.includes('30／30') && sc.includes('雲端版登入才看得到') && sc.includes('30／100'), '📋 我的 5016B 成績：網站檢核 5／5 節 30 分；本機版看不到老師的評分；合計 30／100', sc.replace(/\s+/g, ' '));
await page.goto(BASE + '/11601/hub.html'); await page.waitForSelector('#hub .card');
const hubTop = await page.textContent('#hub');
const hasCard = await page.$('#ard-open');
await page.evaluate(() => { CONFIG.ARDUINO_OPEN = { from: '2000-01-01', to: '' }; HUB.render(); }); await page.waitForSelector('#ard-open');
const hub = await page.textContent('#ard-open');
ok(!hasCard && !hubTop.includes('5016B 專題') && hub.includes('延伸挑戰開放中') && hub.includes('5 / 5 節') && hubTop.includes('總星數 0 /'), '闖關地圖平常沒有 5016B；開放期間（教師端設定／本機 ARDUINO_OPEN）才出現「💡 延伸挑戰開放中」卡，總星數還是 0', hubTop.match(/總星數[^·]*/) + '');
await page.evaluate(() => { delete CONFIG.ARDUINO_OPEN; });
const B = await page.evaluate(() => (STORE.draft('badges') || ''));
ok(!/first|three/.test(B) && /maker/.test(B), '徽章：5016B 不會拿到「起步」「三星初體驗」（星星類），會拿到「動手做」', B);
console.log('errors', errors);
await browser.close();
if (bad || errors.length) process.exit(1);
