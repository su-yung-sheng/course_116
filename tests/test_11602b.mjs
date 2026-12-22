// 116-2 下學期：多媒體專題（概念闖關、看示範、AI 前導關、30 秒廣告工作站）、5016B 守護站 2.0、闖關地圖
import { launch, login, BASE, SHOTS } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
import { priv, passCool } from './harness.mjs';
import { solveLab2 } from './labs2_solver.mjs';

const { browser, context } = await launch();
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('dialog', d => d.accept());
let bad = 0;
const ok = (cond, ...msg) => { if (!cond) bad++; console.log(cond ? '✔' : '✘', ...msg); };

await page.goto(BASE + '/11602/hub.html');
await login(page);

/* ── 多媒體：概念闖關 ─────────────────────── */
await page.goto(BASE + '/11602/media.html');
await page.waitForSelector('#games .lvcard');
const MP = priv('11602/content/media.js'), ML = MP.MEDIA_LEVELS, AL = MP.MEDIA_AI_LEVELS;
// 照正解玩完一組關卡（sort／order／type／build）
async function playRound(rd) {
  if (rd.type === 'sort') for (let k = 0; k < (rd.pick || rd.items.length); k++) {
    const txt = (await page.textContent('.qcard .txt')).trim();
    const hit = rd.items.find(x => x.t === txt);
    await page.click(`.bucket[data-b="${hit.a}"]`); await page.click('#nx');
  }
  else if (rd.type === 'order') { for (const [k, it] of rd.items.entries()) { await page.click(`.order-btn[data-t="${it.t}"]`); await page.waitForFunction(n => document.querySelectorAll('.order-btn.right').length >= n, k + 1); } await page.click('#nx'); }
  else if (rd.type === 'type') for (let k = 0; k < rd.items.length; k++) {
    const txt = (await page.textContent('.qcard .txt')).trim();
    const hit = rd.items.find(x => x.t === txt);
    await page.fill('#ans', hit.a[0]); await page.press('#ans', 'Enter'); await page.click('#nx');
  }
  else if (rd.type === 'build') for (let k = 0; k < Math.min(rd.pick || rd.customers.length, rd.customers.length); k++) {
    await page.waitForSelector('#submit:not([disabled])');
    const app = await page.textContent('body'), cu = rd.customers.find(c => app.includes(c.who));   // 客人出場順序是隨機的
    for (const r of cu.rules) await page.click(`.opt[data-s="${r.pick}"][data-o="${r.is}"]`);
    for (const sl of rd.slots) if (!cu.rules.some(r => r.pick === sl.id)) await page.click(`.opt[data-s="${sl.id}"]`);
    await page.click('#submit'); await page.click('#nx');
  }
  else if (rd.type === 'lab') for (let q = 0; q < (rd.n || 1); q++) {   // 🧪 實驗站：照規則做對
    await solveLab2(page);
    await page.waitForSelector('#nx', { timeout: 8000 }).catch(async () => { throw new Error('🧪 ' + rd.lab + ' 沒過：' + (await page.textContent('#fb'))); });
    await page.click('#nx');
  }
}
// ⭐ 三星三階：基礎（題庫）→ 操作（🧪 實驗站）→ 挑戰（🧪 較難版）
async function playAll(root, levels, tag) {
  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i];
    await page.click(`${root} .lvcard[data-i="${i}"]`); await page.click('.stage[data-s="0"]');
    for (let s = 0; s < 3; s++) {
      if (s > 0) await page.click('#up');
      for (const rd of lv.stages[s].rounds) await playRound(rd);
      await page.waitForSelector('.end-star');
    }
    ok((await page.$eval('.end-star .stars', e => e.getAttribute('aria-label'))).startsWith('3'), tag, lv.id);
    await page.click('#menu');
  }
}
ok(ML.concat(AL).every(l => l.stages && l.stages.length === 3 && l.stages[1].rounds.every(r => r.type === 'lab') && l.stages[2].rounds.every(r => r.hard)), '概念闖關＋AI 前導關十關都是三星三階：操作＝實驗站、挑戰＝較難版');
await playAll('#games', ML, 'media');

/* ── 多媒體：看示範、AI 前導關 ─────────────── */
await page.click('.mtab[data-t="demo"]');
await page.waitForSelector('.move');
const nMoves = (await page.$$('.move')).length;
for (let i = 0; i < nMoves; i++) await page.click(`.move[data-i="${i}"]`);
ok((await page.textContent('#demo')).includes('都找到了') && (await page.$eval('#demo a[target=_blank]', a => a.href)).includes('douyin'), '看示範：手法全部找到、附原作連結', nMoves);
ok((await page.$eval('#demo-play', a => a.href)).includes('drive.google.com') && (await page.textContent('#demo')).includes('第 46 條'), '看示範：學校雲端硬碟觀看按鈕＋著作權說明');
await page.screenshot({ path: SHOTS + 'media-demo.png', fullPage: true });
await page.click('#tab-pager .next');

await page.waitForSelector('#ai-games .lvcard');
ok((await page.$$('#ai-games .lvcard')).length === 6 && (await page.textContent('#ai')).includes('Day of AI') && (await page.$$('#ai .rule')).length === 5, 'AI 前導關：6 關＋五守則＋教材出處');
// 先答錯一題：A1 第一回合把「計算機」丟進「有用 AI」
await page.click('#ai-games .lvcard[data-i="0"]'); await page.click('.stage[data-s="0"]');
{ const txt = (await page.textContent('.qcard .txt')).trim(); const hit = AL[0].stages[0].rounds[0].items.find(x => x.t === txt);
  await page.click(`.bucket[data-b="${hit.a === 'ai' ? 'rule' : 'ai'}"]`); await page.waitForSelector('#fb .note');
  ok(!(await page.textContent('#fb')).includes(hit.why), 'AI 關卡答錯不公布正解'); }
await page.click('#quit').catch(() => {}); await page.goto(BASE + '/11602/media.html#ai'); await page.waitForSelector('#ai-games .lvcard');
await playAll('#ai-games', AL, 'AI 素養');
await page.screenshot({ path: SHOTS + 'media-ai.png', fullPage: true });
ok(await page.evaluate(() => ['A1','A2','A3','A4','A5','A6'].every(id => (STORE.level('media', id) || {}).stars === 3)), 'AI 素養六關都記錄 3 星');
await page.click('.mtab[data-t="games"]'); await page.waitForSelector('#games .lvcard');
ok((await page.$$('#games .lvcard')).length === 4 && !(await page.$('#ai-games .lvcard')), '切回概念闖關：只掛一組遊戲');
await page.click('.mtab[data-t="ai"]'); await page.waitForSelector('#ai-games .lvcard');
await page.screenshot({ path: SHOTS + 'media-ai.png', fullPage: true });

/* 🎬 廣告工作站 W0～W5：2026-12-22 起和 ad_studio/ 共用同一份程式，完整流程在 tests/test_adstudio.mjs */
await page.click('#tab-pager .next'); await page.waitForSelector('#w0-name');
ok((await page.$$('.wsteps .step')).length === 6, 'AI 前導關的「下一部分」→ 廣告工作站 W0～W5');
await page.evaluate(() => ['W0', 'W1', 'W2', 'W3', 'W4', 'W5'].forEach(id => STORE.saveLevel('media', id, { done: true })));
ok(await page.evaluate(() => STORE.moduleDone('media')) === 16, 'media 模組 16 / 16 完成（含 W0）');

/* ── 5016B 守護站 2.0 ─────────────────────── */
await page.goto(BASE + '/11602/5016b.html');
await page.waitForSelector('#sim');
const LA = priv('11602/lab.js').LAB_ANSWERS;
const answers = ['S1', 'S2', 'S3', 'S4'].map(k => LA[k].map(x => x.answer));
for (let i = 0; i < 4; i++) {
  await page.click(`.tab[data-i="${i}"]`);
  const cards = await page.$$('#checks > .card');
  for (let q = 0; q < answers[i].length; q++) {
    await (await cards[q].$(`.pick[data-k="${answers[i][q]}"]`)).click();
    await (await cards[q].$('[data-run]')).click();
    await cards[q].waitForSelector('[data-fb] .note');
    const fb = await (await cards[q].$('[data-fb]')).textContent();
    ok(fb.includes('預測正確'), `5016B S${i + 1}-${q + 1}`, fb.slice(0, 50).replace(/\s+/g, ' '));
  }
  if (i === 1 || i === 2) await page.screenshot({ path: SHOTS + `5016b2-S${i + 1}.png`, fullPage: true });
}
await page.click('.tab[data-i="4"]');
await page.fill('#p-name', '安靜守護燈');
await page.fill('#p-ip', '192.168.1.300');
await page.fill('#p-s1', '上課有人一直靠近門口會分心');
await page.fill('#p-s2', '用 Wi-Fi 上傳並以 https 加密');
await page.fill('#p-s3', '加上統計圖找出最吵的時段');
await page.click('#p-make');
ok((await page.textContent('#p-err')).includes('私有'), 'S5 擋下不合法的 IP');
await page.fill('#p-ip', '172.32.0.5'); await page.click('#p-make');
ok((await page.textContent('#p-err')).includes('私有'), 'S5 擋下 172.32（公有）');
await page.fill('#p-ip', '192.168.1.10'); await page.click('#p-make');
await page.waitForSelector('#card-canvas');
await page.screenshot({ path: SHOTS + '5016b2-S5.png', fullPage: true });
ok(await page.evaluate(() => STORE.moduleDone('arduino')) === 5, '5016B 五節完成');

/* ── 闖關地圖 ─────────────────────────────── */
await page.goto(BASE + '/11602/hub.html');
await page.waitForTimeout(1200);
await page.screenshot({ path: SHOTS + 'hub-11602.png', fullPage: true });
// 2026-12-12 起闖關地圖不放單元卡（舊的單元路線）：改檢查 config.js 各單元的網址都在
ok(!(await page.$('#hub a.card')) && !(await page.$('#hub-nav [data-pop="units"]')), '闖關地圖沒有單元卡、沒有「全部單元」');
const cards = await page.evaluate(() => CONFIG.MODULES.map(m => m.href));
console.log('  hub cards:', cards.join(', '));
for (const href of cards) {
  const r = await page.request.get(BASE + '/11602/' + href);
  ok(r.ok(), 'link', href);
}
// 單元六：闖關地圖只有一張卡，進去後是三張課程小卡；各部分頁面上方也有同一組小卡
ok(cards.includes('unit6.html') && !cards.includes('data.html') && !cards.includes('sheet.html') && !cards.includes('cipher.html'), 'config：單元六包成一個模組（unit6.html，備課用）');
await page.goto(BASE + '/11602/unit6.html'); await page.waitForSelector('#ucards .ucard');
const parts = await page.$$eval('#ucards .ucard', as => as.map(a => a.getAttribute('href')));
ok(parts.join() === 'data.html,sheet.html,cipher.html', '單元六首頁：三張課程小卡', parts.join());
await page.screenshot({ path: SHOTS + 'unit6.png', fullPage: true });
await page.goto(BASE + '/11602/sheet.html'); await page.waitForSelector('#topbar .back');
ok(!(await page.$('#ucards .ucard')) && (await page.getAttribute('#topbar .back', 'href')) === 'hub.html', '試算表頁：不放單元六小卡、返回闖關地圖（2026-12-12 照章節走）');
console.log('errors', errors);
ok(errors.length === 0, '沒有頁面錯誤');
await browser.close();
process.exit(bad ? 1 : 0);
