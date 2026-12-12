// 🏁 上學期課堂挑戰（11601/challenge.html，2026-12-10）：四個題目範圍都能出題、Python 題顯示程式碼、答對加分、答錯鎖住、排名、無障礙
//   正確答案從模擬伺服器偷看（gas：同一個行程），和網頁送去判斷的流程一樣
import { launch, login, BASE, SHOTS, gas, lastRun } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url).pathname, 'utf8');
const { browser, context } = await launch({ viewport: { width: 1366, height: 800 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
page.on('dialog', d => d.accept());
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const norm = s => String(s).replace(/\s+/g, '').toUpperCase();
async function axe() { await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | '))); }
/* 這一題的正確答案（模擬伺服器裡最新的一題） */
function answer() {
  const run = lastRun(), qs = Object.values(run.gq), g = qs[qs.length - 1];
  const it = gas.ctx.svGenItems(g.rd, g.seed)[g.idx];
  return { kind: it.kind || 'input', ans: it.ans };
}
async function reply(team, right) {
  await page.click(`.ch-team[data-i="${team}"]`); await page.waitForSelector('#ch-in, .ch-o');
  const a = answer();
  if (a.kind === 'choice') {
    const v = right ? a.ans : await page.$$eval('.ch-o', (L, ans) => (L.find(b => b.dataset.v !== ans) || {}).dataset.v, a.ans);
    await page.click(`.ch-o[data-v="${v}"]`);
  } else await page.fill('#ch-in', right ? a.ans : a.ans + '9');
  const prev = await page.$eval('#fb', e => e.textContent).catch(() => '');
  await page.click('#ch-judge'); await page.waitForFunction(p => { const f = document.querySelector('#fb'); return f && f.querySelector('.note') && f.textContent !== p; }, prev);
  return page.textContent('#fb');
}

await page.goto(BASE + '/11601/hub.html'); await login(page, '901', '5', '測試生'); await page.goto(BASE + '/11601/hub.html'); await page.waitForSelector('#hub .card');
ok(!(await page.$('a[href="challenge.html"]')) && !(await page.$('#btn-logout')), '學生的闖關地圖沒有「🏁 課堂挑戰」、沒有登出（2026-12-12）');
await page.goto(BASE + '/11601/challenge.html'); await page.waitForSelector('#ch-start');
const topics = await page.$$eval('.ch-topic', L => L.map(x => x.textContent.trim()));
ok(topics.length === 4 && topics[0].includes('單元一') && topics[1].includes('Python') && topics[2].includes('系統平臺') && topics[3].includes('手機'), '四個題目範圍：單元一、Python、系統平臺、跨單元任務', topics.join('｜'));

for (let t = 0; t < 4; t++) {
  if (t) { await page.click('#ch-again'); await page.waitForSelector('#ch-start'); }
  await page.click('.ch-n[data-n="2"]');
  for (const cb of await page.$$('.ch-topic input')) { if (+(await cb.getAttribute('value')) === t) await cb.check(); else await cb.uncheck(); }
  await page.selectOption('#ch-total', '5'); if (t === 1) await page.selectOption('#ch-hard', '1');
  await page.click('#ch-start'); await page.waitForSelector('.ch-card');
  const seen = [];
  for (let q = 0; q < 5; q++) {
    if (q) await page.waitForSelector('.ch-card');
    const txt = (await page.textContent('.ch-card')).replace(/\s+/g, ' ');
    seen.push(txt.slice(0, 40));
    if (t === 1) { ok(!!(await page.$('.ch-card pre.ch-code')), 'Python 題有程式碼框', txt.slice(0, 60)); if (q === 0) { await page.screenshot({ path: SHOTS + 'challenge1-py.png', fullPage: true }); const A = await axe(); ok(!A.length, '♿ Python 題 axe 0', A.join('\n')); } }
    if (q === 0) {
      const fb = await reply(1, false);
      ok(fb.includes('答錯') && await page.$eval('.ch-team[data-i="1"]', b => b.disabled), '答錯：這一組這題鎖住');
    }
    const fb2 = await reply(0, true);
    if (!fb2.includes('答對')) ok(false, '答對判斷', topics[t], txt, fb2);
    await page.click('#ch-next');
  }
  await page.waitForSelector('.ch-rank');
  ok((await page.textContent('.ch-rank li:first-child')).includes('🥇') && (await page.textContent('.ch-rank')).match(/\d+/), topics[t].split('：')[0] + '：5 題都出得來、第 1 組都答對 → 排名', seen.join('｜'));
}
const A = await axe(); ok(!A.length, '♿ 排名畫面 axe 0', A.join('\n'));
console.log('errors', errors);
await browser.close();
if (bad || errors.length) process.exit(1);
