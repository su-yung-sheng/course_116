// 🎲 上學期課堂挑戰的出題器（server/62_gen_11601.js ＋ 55_xtask.js 的單元一出題器）：不用瀏覽器，直接打模擬的驗證伺服器
//   每個出題器各出 300 題（一般＋挑戰）：題型只有 input／choice、題目裡沒有答案欄位、伺服器算的答案判對、錯的答案判錯、選擇題的答案在選項裡
//   再走一次網頁的流程：start（free）→ gen（kinds input、choice）→ gq 送正確答案 → ok、有解說
import { createGas } from '../tools/gas-mock.mjs';
import fs from 'fs';
const gas = createGas(), G = gas.ctx.CARDGAME.gens;
let bad = 0;
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '✔' : '✘', ...m); };
const norm = s => String(s == null ? '' : s).replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\s+/g, '').toUpperCase();

/* 11601/challenge.html 列出的出題器（從頁面讀，頁面和測試不會對不上） */
const page = fs.readFileSync(new URL('../11601/challenge.html', import.meta.url), 'utf8');
const names = [...new Set([...page.matchAll(/gen: '(\w+)'/g)].map(m => m[1]))];
ok(names.length >= 25, '課堂挑戰頁列了 ' + names.length + ' 個出題器', names.join(' '));

let seed = 1;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (const g of names) {
  if (!G[g]) { ok(false, g, '伺服器沒有這個出題器'); continue; }
  let n = 0, fails = [];
  for (let k = 0; k < 300; k++) {
    gas.ctx.CARDGAME.rand = rand;
    let items; try { items = G[g]({ n: 1, hard: k % 2 === 1 }); } finally { gas.ctx.CARDGAME.rand = null; }
    const it = items[0]; n++;
    const kind = it.kind || 'input';
    if (!['input', 'choice'].includes(kind)) { fails.push('題型 ' + kind); continue; }
    if (it.ans == null) { fails.push('沒有 ans'); continue; }
    if (typeof it.check !== 'function' || !it.why || !it.t) { fails.push('缺 check／why／t'); continue; }
    const right = kind === 'input' ? norm(it.ans) : it.ans;
    if (!it.check(right)) fails.push('正確答案判錯：' + it.t + ' → ' + it.ans);
    const wrong = kind === 'choice' ? (it.options.find(o => o.id !== it.ans) || {}).id : norm(String(it.ans) + '9');
    if (wrong != null && it.check(wrong)) fails.push('錯的答案判對：' + it.t + ' → ' + wrong);
    if (kind === 'choice' && !it.options.some(o => o.id === it.ans)) fails.push('答案不在選項裡：' + it.ans);
    if (/NaN|undefined/.test(it.t + (it.sub || '') + (it.html || '') + it.why + it.ans)) fails.push('出現 NaN／undefined：' + it.t + ' ' + (it.html || ''));
  }
  ok(!fails.length, g, n + ' 題', fails.slice(0, 3).join('｜'));
}

/* 網頁流程：題目裡看不到答案 */
const call = (a, d) => gas.call(a, { t: '11601', ...d });
const st = call('start', { free: true, mod: 'challenge' });
ok(!!st.run, '開課堂挑戰局（free）');
let flowBad = [];
for (const g of names) {
  const r = call('gen', { run: st.run, gen: g, hard: false, tool: null, one: true, kinds: ['input', 'choice'] });
  if (!r.qs || !r.qs[0]) { flowBad.push(g + '：' + JSON.stringify(r)); continue; }
  const q = r.qs[0];
  if ('ans' in q || 'check' in q || 'why' in q) flowBad.push(g + '：題目裡有答案欄位');
  const run = gas.run(st.run), gq = run.gq[q.q], it = gas.ctx.svGenItems(gq.rd, gq.seed)[gq.idx];
  const v = (it.kind || 'input') === 'input' ? norm(it.ans) : it.ans;
  const a = call('gq', { run: st.run, q: q.q, v });
  if (!a.ok || !a.why) flowBad.push(g + '：送正確答案沒過 ' + JSON.stringify(a));
}
ok(!flowBad.length, '每個出題器：出題 → 網頁拿到的題目沒有答案 → 送正確答案判對、有解說', flowBad.slice(0, 3).join('｜'));

if (bad) process.exit(1);
