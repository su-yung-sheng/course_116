// 📡 網路世界「膠囊上傳之旅」（2026-12-11 取代科技修仙篇）：只換外框與用語，題目、判斷、計星不變；和上學期「手機怎麼了？」一樣沒有 RPG 戰鬥
import { launch, login, BASE, SHOTS, priv, gas } from './harness.mjs';
import fs from 'fs'; import vm from 'vm'; fs.mkdirSync(SHOTS, { recursive: true });
let bad = 0;
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
/* 劇本完整性 */
const src = fs.readFileSync(new URL('../11602/network-capsule.js', import.meta.url), 'utf8');
const c = { window: {} }; vm.createContext(c); vm.runInContext(src, c);
const S = c.window.NET_STORY, ids = ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10'];
ok(S.rpg === false && S.guide.name === '時時' && ids.every(id => { const x = S.chapters[id]; return x && x.intro.length >= 1 && x.intro.length <= 3 && x.quests.length === 3 && x.win.length === 3 && x.lose && x.real && x.skill && x.skill.name && !x.foe; }) && S.prologue.length <= 3 && S.epilogue.length,
  '劇本：時時帶路、10 站都有開場（最多 3 句）、三階要做的事、過關台詞、提醒、對回課本、郵戳；沒有雷劫對手');
const words = { N1: ['區域網路', '廣域網路', '數據機', '路由器', '交換器'], N2: ['光纖', '雙絞線', '同軸電纜'], N3: ['封包', 'TCP', 'IP'], N4: ['IPv4', '公有', '私有'], N5: ['IPv6', '128', '::'],
  N6: ['網域名稱', 'DNS', '主機名稱', '機構名稱', '類別名稱', '地區名稱'], N7: ['SMTP', 'POP3', 'https'], N8: ['藍牙', 'Wi‑Fi', '行動網路', '5G'], N9: ['bps', 'Byte', '頻寬'], N10: ['條碼', 'QR code', 'NFC', 'RFID'] };
ok(Object.entries(words).every(([id, w]) => { const t = S.chapters[id].intro.join('') + S.chapters[id].real; return w.every(x => t.includes(x)); }), '每一站的開場和「🔙 對回課本」都用課本名詞');
ok(!/天網|修仙|雷劫|功法|渡劫|飛升|陣靈|靈石|真元/.test(JSON.stringify(S)), '台詞裡沒有修仙篇的用語');
ok(S.chapters.N5.ch.includes('選修') && S.prologue.join('').includes('選修'), 'N5 標「選修」，序章也說明');
const NET = priv('11602/content/network.js').NET_LEVELS;
ok(NET.every(l => ids.includes(l.id)) && !/"a"\s*:|why:/.test(src), '劇本裡沒有答案，關卡 id 一一對應');

const { browser, context } = await launch();
const page = await context.newPage(); const errors = [];
page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
await page.goto(BASE + '/11602/hub.html'); await login(page);
await page.evaluate(() => STORE.login('902', '41', '上傳生'));
await page.goto(BASE + '/11602/network.html'); await page.waitForSelector('.story-head');
const head = await page.textContent('.story-head');
ok(head.includes('膠囊上傳之旅') && head.includes('時時') && head.includes('📮 上傳郵戳 0 / 10') && await page.$eval('.story-head .story-talk', d => d.open), '選單：膠囊上傳之旅、時時的開場自動展開、📮 上傳郵戳 0 / 10');
ok(!(await page.$('.rpg-wait')) && !(await page.$('.story-realms')) && !(await page.$eval('body', b => b.classList.contains('xianxia'))) && !(await page.$('link[href*="xianxia"]')), '對話一次全部顯示、沒有境界條、沒有載入修仙篇的頁面風格');
ok(await page.$eval('.story-talk', e => getComputedStyle(e).borderTopColor) === 'rgb(103, 232, 249)', '時時的開場框是主線青色（游標才是淡紫）');
ok((await page.textContent('.lvcard[data-i="0"]')).includes('第 1 站・教室的網路') && (await page.textContent('.lvcard[data-i="4"]')).includes('第 5 站（選修）'), '關卡卡片：第 N 站＋這一站；第 5 站標選修');
ok((await page.textContent('#capsule')).includes('第二部'), '主線橫幅：第二部（單元四還沒做完時）');
ok((await page.textContent('#app')).includes('0 / 27') && (await page.textContent('#app')).includes('選修 N5 不算'), '這一頁總星數 0 / 27（選修 N5 不算）');
await page.screenshot({ path: SHOTS + 'net-cap-menu.png', fullPage: true });
await page.click('.lvcard[data-i="0"]'); await page.waitForSelector('.stage');
ok((await page.textContent('#app')).includes('📡 這一站要做的事：'), '概念小卡：三階都是「📡 這一站要做的事」');
ok(await page.$$eval('#app .story-talk', L => L.length > 0 && L.every(e => getComputedStyle(e).borderTopColor === 'rgb(103, 232, 249)')) && (await page.textContent('#app')).includes('區域網路'), '進到第 1 站：時時的開場（青色框）＋概念小卡');
await page.click('.stage[data-s="0"]'); await page.waitForSelector('.qcard');
ok(!(await page.$('.rpg-enc')) && !(await page.$('#rpg-foe')) && (await page.textContent('#peek')).includes('小卡'), '作答畫面沒有 RPG 戰鬥（沒有對手、HP），可以叫出小卡');
await page.screenshot({ path: SHOTS + 'net-cap-play.png' });
/* 全部上傳完 → 小標、尾聲 */
await page.evaluate(() => ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10'].forEach(id => STORE.saveLevel('network', id, { stars: 3 })));
await page.goto(BASE + '/11602/network.html'); await page.reload(); await page.waitForSelector('.story-head');
const h2 = await page.textContent('.story-head');
ok(h2.includes('雲端上傳員') && h2.includes('尾聲') && (await page.$$('.story-card.on')).length === 10, '十站都蓋郵戳 → 小標「📡 雲端上傳員」，可以重看尾聲');
ok((await page.textContent('#app')).includes('27 / 27'), '十關都 3⭐：這一頁總星數 27 / 27（N5 的星不算）');
/* 💔 倒下後沒修復：重新整理也要先進修復站；修復完還在休息 → 倒數畫面（引擎共用機制） */
{
  const who = await page.evaluate(() => STORE.me()), key = gas.ctx.svDownKey('11602', who, 'network', 'N2', 0);
  gas.ctx.svPut(key, { n: 1, need: true, r: 0, at: Date.now() - 20000 });
  await page.goto(BASE + '/11602/network.html#N2'); await page.reload(); await page.waitForSelector('.stage');
  await page.click('.stage[data-s="0"]'); await page.waitForSelector('#repair-go');
  ok((await page.textContent('#app')).includes('還沒去修復站'), '倒下後重新整理再挑戰 → 直接到修復站');
  await page.click('#repair-go'); await page.waitForSelector('.repair-chip');
  const rd2 = NET.find(l => l.id === 'N2').stages[0].rounds[0];
  for (let k = 0; k < 2; k++) {
    await page.waitForSelector('.qcard .txt'); const t2 = (await page.textContent('.qcard .txt')).trim(), it2 = rd2.items.find(x => x.t === t2);
    await page.click(`.bucket[data-b="${it2.a}"]`); await page.waitForSelector('#nx'); await page.click('#nx');
  }
  await page.waitForSelector('#retry');
  ok(gas.ctx.svGet(key).need === false, '修復站做完 → 伺服器記下已修復');
  const f = gas.ctx.svGet(key); f.n = 3; f.until = Date.now() + 120000; gas.ctx.svPut(key, f);
  await page.click('#retry'); await page.waitForSelector('#rest-n');
  ok((await page.textContent('#app')).includes('連續倒下 3 次') && await page.$eval('#rest-go', b => b.disabled), '連續倒下 3 次、還在休息 → 倒數畫面，「重新挑戰」先不能按');
  gas.ctx.svPut(key, { n: 0 });
}
/* 系統平臺（上學期「手機怎麼了？」）用自己的用語 */
await context.addInitScript(() => { if (!window.HUB) window.HUB = { openAll: () => true }; });
await page.goto(BASE + '/11601/platform.html'); await page.waitForSelector('.story-head');
ok((await page.textContent('.story-head')).includes('手機怎麼了') && (await page.textContent('.story-head')).includes('📱 手機殼貼紙') && !(await page.textContent('.story-head')).includes('郵戳'), '系統平臺用自己的用語（手機殼貼紙），不受網路世界影響');
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE + '/11602/network.html#N4'); await page.reload(); await page.waitForSelector('.stage');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機：概念小卡沒有橫向捲動');
await page.click('.stage[data-s="0"]'); await page.waitForSelector('.qcard');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機：作答畫面沒有橫向捲動');
await page.goto(BASE + '/11602/network.html'); await page.waitForSelector('.story-head');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機：選單沒有橫向捲動');
await page.screenshot({ path: SHOTS + 'net-cap-menu-m.png', fullPage: true });
console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
