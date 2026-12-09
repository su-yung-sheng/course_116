// ♿ 跨單元任務的互動畫面（排卡片、短除法、留言、錄音）用 axe-core 掃，一個問題都不能有
import { launch, BASE, gas, priv } from './harness.mjs';
import fs from 'fs';
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url).pathname, 'utf8');
const QS = priv('11601/quest.js').QUESTS;
const { browser, context } = await launch();
const page = await context.newPage();
const WHO = { cls: '908', seat: '3', name: '無障礙' };
await page.goto(BASE + '/11601/hub.html'); await page.evaluate(w => localStorage.setItem('c116-profile', JSON.stringify(w)), WHO); await page.reload();
const seed = (mod, ids, stars) => page.evaluate(([mod, ids, recs]) => ids.forEach((id, i) => STORE.saveLevel(mod, id, recs[i])), [mod, ids, ids.map(id => { const r = gas.ctx.svReceipt({ term: '11601', who: WHO, mod, lv: id }, stars); return { stars, rc: r.rc, ts: r.ts }; })]);
await seed('digital', ['u1', 'u2', 'u3'], 1);
const NM = { Q2: { d: 'days', b: 'bits' }, Q3: { z: 'zh', e: 'en' }, Q4: { r: 'rate', b: 'bits', c: 'ch', s: 'sec' } };
async function clickText(sel, text) { const els = await page.$$(sel); for (const e of els) if ((await e.textContent()).trim() === text) { await e.click(); return; } throw new Error(text); }
let total = 0;
async function scan(tag) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | ')));
  total += r.length; console.log(tag, r.length ? r : 'OK');
}
for (const [q, sel] of [['Q2', '.q-div'], ['Q3', '.q-bubble'], ['Q4', '.q-rec']]) {
  await page.goto(BASE + '/11601/quest.html?q=' + q + '&n=1'); await page.waitForSelector('.q-slot');
  await scan(q + ' order');
  const st = QS[q].visits[0].steps[0];
  for (const a of [1, 2, 3, 4]) for (const c of st.cards.filter(c => c.a === a)) await clickText('.q-pool .pick', c.t);
  await page.click('#q-chk'); await page.waitForSelector(sel); await page.waitForTimeout(300);
  if (q === 'Q2') { await page.click('#q-add'); await page.click('.q-dot[data-i="0"]'); }
  await scan(q + ' hand');
}
await browser.close();
console.log('TOTAL', total); if (total) process.exit(1);
