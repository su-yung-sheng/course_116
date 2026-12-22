// 🔐 驗證伺服器（server/，用 tools/gas-mock.mjs 模擬 Apps Script）：不經過網頁，直接用「作弊的方式」打伺服器
//    確認：跳過題目拿不到星、❤️ 扣完就結束、題目資料裡沒有答案、收據簽章對得上、亂送資料不會當掉
import crypto from 'crypto'; import { fileURLToPath } from 'url';
import { createGas } from '../tools/gas-mock.mjs';
import fs from 'fs'; import vm from 'vm';
const priv = rel => { const c = { window: {} }; c.window.window = c.window; vm.createContext(c); vm.runInContext(fs.readFileSync(new URL('../private/' + rel, import.meta.url), 'utf8'), c); return c.window; };   // 不用瀏覽器：不經過 harness
const gas = createGas(), A = gas.ctx.SV_ANS;
let bad = 0;
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '✔' : '✘', ...m); };
const call = (a, d) => gas.call(a, { t: '11602', ...d });

// 找一關第 1 階全部是 sort 的關卡
const NET = priv('11602/content/network.js').NET_LEVELS;
const lv = NET.find(l => l.stages[0].rounds.every(r => r.type === 'sort'));
const rounds = lv.stages[0].rounds;

/* 1. 開局就結算 → incomplete */
let s = call('start', { lv: lv.id, st: 0, who: { cls: '901', seat: '01', name: '測' } });
ok(s.run && s.hearts === 3 && s.sizes.length === rounds.length, '開局：拿到 run、3 顆 ❤️、每回合題數', s.sizes.join(','));
ok(call('fin', { run: s.run }).err === 'incomplete', '沒作答就結算 → incomplete（拿不到星）');

/* 2. 同一題重複答對不能灌題數：必須答對「不同」的題 */
const r0 = rounds[0], it0 = r0.items[0];
for (let k = 0; k < 5; k++) call('ans', { run: s.run, r: 0, i: 0, v: it0.a });
ok(call('fin', { run: s.run }).err === 'incomplete', '同一張卡答對 5 次 → 還是 incomplete');

/* 3. 亂猜：答錯扣心，3 次就 dead，之後什麼都不能做 */
const wrong = r0.buckets.find(b => b.id !== it0.a).id;
let r = call('ans', { run: s.run, r: 0, i: 0, v: wrong }); ok(r.ok === false && r.hearts === 2 && !('why' in r), '答錯 → 扣一顆 ❤️、不給解說');
call('ans', { run: s.run, r: 0, i: 0, v: wrong }); r = call('ans', { run: s.run, r: 0, i: 0, v: wrong });
ok(r.dead === true && r.hearts === 0, '答錯 3 次 → ❤️ 用完');
ok(call('ans', { run: s.run, r: 0, i: 1, v: 'x' }).err === 'dead' && call('fin', { run: s.run }).err === 'dead', '❤️ 用完之後：不能再答、不能結算');

/* 3b. 💔 倒下之後：沒做完修復站就不能再開正式的一局（重新整理也一樣）；修復站做完才可以 */
{
  const W1 = { cls: '901', seat: '01', name: '測' };
  const g1 = call('start', { lv: lv.id, st: 0, who: W1 });
  ok(g1.err === 'need-repair' && g1.r === 0 && g1.n === 1, '倒下後直接重開 → need-repair（告訴網頁卡在第幾回合、第幾次倒下）', JSON.stringify(g1));
  const p = call('start', { lv: lv.id, st: 0, who: W1, practice: true, focus: 0 });
  ok(!!p.run, '修復站（practice）可以開');
  for (let i = 0; i < p.sizes[0]; i++) call('ans', { run: p.run, r: 0, i, v: r0.items[i].a });
  ok(call('fin', { run: p.run }).practice === true && !!call('start', { lv: lv.id, st: 0, who: W1 }).run, '修復站做完 → 可以重新挑戰');
}

/* 4. 正常過關 → 星數＝第幾階，收據簽章對得上；同一局不能結算兩次 */
s = call('start', { lv: lv.id, st: 0, who: { cls: '901', seat: '01', name: '測' } });
rounds.forEach((rd, ri) => { const need = s.sizes[ri]; for (let i = 0; i < need; i++) call('ans', { run: s.run, r: ri, i, v: rd.items[i].a }); });
const f = call('fin', { run: s.run });
ok(f.ok && f.stars === 1 && f.rc, '全部答對 → 第 1 階 1 顆星＋收據');
const secret = gas.ctx.PropertiesService.getScriptProperties().getProperty('SECRET');
const body = ['11602', '901', '01', '測', '', lv.id, 1, f.ts].join('|');
const sig = crypto.createHmac('sha256', secret).update(body).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
ok(sig === f.rc, '收據＝HMAC(學期|班|號|姓名|單元|關卡|星|時間)：老師可以驗證');
ok(call('fin', { run: s.run }).err === 'done', '同一局不能結算第二次');

/* 5. 🎲 出題器：網頁拿到的題目裡沒有 check／why／答案 */
const genLv = NET.find(l => l.stages[1].rounds.some(r => r.type === 'gen'));
s = call('start', { lv: genLv.id, st: 1 });
const gi = genLv.stages[1].rounds.findIndex(r => r.type === 'gen');
const g = call('gen', { run: s.run, r: gi });
ok(g.qs.length > 0 && g.qs.every(q => q.q && !('check' in q) && !('why' in q) && !('hint' in q) && !('answer' in q)), '🎲 題目只有畫面資料（沒有 check、why、提示）', Object.keys(g.qs[0]).join(','));
ok(g.qs.every(q => !q.items || q.items.every(x => Object.keys(x).every(k => k === 't' || k === 'icon'))), '🎲 依序點的題目：選項沒有 id（id 會洩漏順序）');
r = call('gq', { run: s.run, q: g.qs[0].q, v: '___' }); ok(r.ok === false && r.hearts === 2, '🎲 答錯 → 伺服器扣心');
ok(call('gq', { run: s.run, q: 'nope', v: '1' }).err === 'bad-q', '🎲 亂編題號 → 拒絕');

/* 6. 🧪 實驗站：藏起來的資訊不在 pub 裡 */
const hidden = { flipbook: 'order', timeline: 'want', pcDoctor: 'keys', dlSim: 'best', packetSim: 'lost', fiveUnits: 'steps', cloudPizza: 'svc', embedded: 'v', trainer: 'truth', blackBox: 'ms' };
for (const [name, key] of Object.entries(hidden)) {
  const m = gas.ctx.SV.labs[name].make(true, false), pubTxt = JSON.stringify(m.pub);
  ok(!(key in m.pub) && !pubTxt.includes('"' + key + '"'), '🧪 ' + name + '：pub 沒有「' + key + '」');
}
// A2 近鄰距離相同時先出現的照片優先。種子 94 在舊版洗牌後會無解。
{
  const ctx = createGas().ctx;
  vm.runInContext('let seed = 94; Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);', ctx);
  const lab = ctx.SV.labs.trainer, { pub, sec } = lab.make(true);
  let solved = false, skippedBig = false;
  for (let mask = 1; mask < (1 << pub.pool.length); mask++) {
    const chosen = pub.pool.map((_, i) => i).filter(i => mask & (1 << i));
    if (chosen.length > pub.max || !lab.check(sec, { chosen }).ok) continue;
    solved = true;
    if (!chosen.some(i => pub.pool[i].big)) skippedBig = true;
  }
  ok(solved && !skippedBig, 'A2 挑戰題依畫面順序有解，且需選大型貓');
}
const pd = gas.ctx.SV.labs.pcDoctor.make(true, false);
ok(!JSON.stringify(pd.pub).match(/"need"|"sys"|"hang"/), '🧪 pcDoctor：畫面資料不帶「要用／系統程式／當掉」標記');

/* 7. 亂送資料：不當掉，只回錯誤代碼 */
ok(JSON.parse(gas.post('not json')).err === 'bad-json', '亂送 → bad-json');
ok(gas.call('nope').err === 'no-action', '不存在的動作 → no-action');
ok(call('ans', { run: 'fake', r: 0, i: 0, v: 'a' }).err === 'run-expired', '假的 run → run-expired');
ok(gas.call('start', { t: '99999', lv: 'X' }).err === 'no-term', '不存在的學期 → no-term');
ok(call('start', { comp: [{ src: '11602/' + lv.id + '/0/0', pick: 99 }] }).sizes[0] <= rounds[0].items.length, '總複習組局：題數有上限');
ok(call('start', { comp: [{ gen: 'nope' }] }).err === 'bad-comp', '總複習組局：不存在的出題器 → 拒絕');

/* 8. Python：預期輸出、隱藏測資只在伺服器；只送輸出上來 */
const py = gas.call('py', { t: '11601', lv: 'P1' });
ok(py.run && py.tests.length > 0 && py.tests.every(t => !('checks' in t)), '🐍 評分測資：只有輸入，沒有預期輸出');
const pg = gas.call('pyg', { run: py.run, outs: py.tests.map(() => ({ events: [['out', '亂打']] })), feats: {} });
ok(pg.stars === 0 && !pg.rc, '🐍 輸出亂打 → 0 星、沒有收據');
ok(gas.call('pyg', { run: py.run, outs: [] }).err === 'bad-answer', '🐍 少送測資結果 → 拒絕');

/* 8b. 5016B：星星看「預測錯幾次」，由伺服器算 */
{
  const LA = priv('11601/lab.js').LAB_ANSWERS, S1 = LA.S1, c1 = (a, d) => gas.call(a, { t: '11601', ...d });
  const k = c1('lks', { sid: 'S1', who: { cls: '901', seat: '01', name: '測' } });
  ok(k.run && k.n === S1.length, '🔬 5016B 開局：一節一局', k.n + ' 題');
  ok(c1('lkf', { run: k.run }).err === 'incomplete', '🔬 還沒全部說對就結算 → 拒絕');
  const wrongV = String((S1[0].answer + 1) % 3);
  let r = c1('lk', { run: k.run, i: 0, v: wrongV }); ok(r.ok === false && r.wrong === 1 && !('why' in r), '🔬 預測錯 → 記一次、不給解說');
  S1.forEach((q, i) => c1('lk', { run: k.run, i, v: String(q.answer) }));
  const f = c1('lkf', { run: k.run }); ok(f.stars === 2 && f.rc, '🔬 錯 1 次 → 2⭐＋收據');
  ok(c1('lkf', { run: k.run }).err === 'done' && c1('lk', { run: k.run, i: 0, v: '0' }).err === 'done', '🔬 結算過的局不能再用');
  const k2 = c1('lks', { sid: 'S1' }); S1.forEach((q, i) => c1('lk', { run: k2.run, i, v: String(q.answer) }));
  ok(c1('lkf', { run: k2.run }).stars === 3, '🔬 一次都沒錯 → 3⭐');
  ok(c1('lkp', { sid: 'S5', v: { 'p-name': 'x', 'p-s1': '短' } }).ok === false, '🏆 S5 成果卡沒填完整 → 不給星');
  ok(c1('lkp', { sid: 'S5', v: { 'p-name': '守護燈', 'p-in': '超音波', 'p-num': '50', 'p-s1': '上課有人靠近門口', 'p-s2': '偵測到就亮黃燈提醒', 'p-s3': '把次數上傳雲端' } }).stars === 3, '🏆 S5 成果卡填完整 → 3⭐');
  ok(c1('lkp', { sid: 'S1', v: {} }).err === 'bad-item' && c1('lks', { sid: 'S5' }).err === 'bad-item', '🔬 有檢核的節不能走專題的路、專題節沒有檢核局');
}

/* 8c. 📮 老師回報（pylab）：寫進試算表、擋亂送、擋灌爆 */
{
  const c1 = (a, d) => gas.call(a, { t: '11601', ...d });
  ok(c1('fb', { lv: 'P1', kind: 'task', msg: '=HYPERLINK("x")題目看不懂', who: '王老師', code: 'print(1)' }).ok, '📮 回報送出 → ok');
  const rows = gas.sheet(), last = rows[rows.length - 1];
  ok(rows[0][0] === '時間' && last[2].startsWith('P1') && last[4].startsWith("'="), '📮 自動建立試算表與標題列；開頭是 = 的內容不會變成公式');
  ok(c1('fb', { lv: 'ZZ', msg: '不存在的關卡' }).err === 'bad-item' && c1('fb', { lv: 'P1', msg: 'a' }).err === 'bad-answer', '📮 不存在的關卡、太短的說明 → 拒絕');
  let n = 0; for (let i = 0; i < 70; i++) if (c1('fb', { lv: 'P1', msg: '灌爆測試 ' + i }).err === 'too-many') n++;
  ok(n > 0, '📮 每小時最多 60 則（擋灌爆）', '被擋 ' + n + ' 則');
}

/* 8d. 🔑 pylab 學生版進度碼：伺服器端鎖關、改不了、換人用不了、只增不減 */
{
  const c1 = (a, d) => gas.call(a, { t: '11601', ...d }), S = gas.ctx;
  const me = { cls: '801', seat: '07', name: '林小華' }, w = { cls: '801', seat: '7' };
  const z = c1('py', { lv: 'P2', mod: 'pylab', who: me, pc: '' });
  ok(z.err === 'locked' && !!c1('py', { lv: 'P1', mod: 'pylab', who: me, pc: '' }).run, '🔑 沒有進度碼：只能做第 1 關，第 2 關 → locked');
  ok(c1('py', { lv: 'P1', mod: 'pylab', who: { cls: '801' } }).err === 'bad-who', '🔑 學生版一定要有班級座號');
  const pc1 = S.plMake('11601', w, [2, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  ok(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(pc1), '🔑 進度碼 12 碼：' + pc1);
  ok(!!c1('py', { lv: 'P2', mod: 'pylab', who: me, pc: pc1 }).run && c1('py', { lv: 'P3', mod: 'pylab', who: me, pc: pc1 }).err === 'locked', '🔑 P1 2⭐ 的進度碼 → 開 P2、P3 還鎖著');
  const forged = S.plPack([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]) + pc1.replace(/-/g, '').slice(4);
  ok(c1('py', { lv: 'P10', mod: 'pylab', who: me, pc: forged }).err === 'bad-code' && c1('pcv', { who: me, pc: forged }).err === 'bad-code', '🔑 自己改前 4 碼（星數）→ 簽章對不上');
  ok(c1('pcv', { who: { cls: '801', seat: '8' }, pc: pc1 }).err === 'bad-code', '🔑 同學的進度碼拿來用（座號不同）→ 對不上');
  const v = c1('pcv', { who: { cls: '801', seat: '007', name: '改名了' }, pc: pc1.toLowerCase().replace(/0/g, 'o') });
  ok(v.ok && v.total === 2 && v.stars[0] === 2 && v.pc === pc1, '🔑 驗證：座號前面的 0、姓名、大小寫、O 和 0 都不影響');
  const r = c1('py', { lv: 'P1', mod: 'pylab', who: me, pc: pc1 }), g = c1('pyg', { run: r.run, outs: r.tests.map(() => ({ events: [['out', '亂打']] })), feats: {} });
  ok(g.stars === 0 && g.pstars[0] === 2 && c1('pcv', { who: me, pc: g.pc }).total === 2, '🔑 重做拿比較少星 → 進度碼的星數不會變少');
  ok(!!c1('py', { lv: 'P10', mod: 'pylab-teacher', who: me }).run && !c1('pyg', { run: c1('py', { lv: 'P10', mod: 'pylab-teacher' }).run, outs: [] }).pc, '🔑 教師版不鎖關，但也不會發進度碼');
}

/* 8e. ☁️ pylab 雲端存檔（電腦教室有還原卡）：登入就拿回進度、老師看進度表 */
{
  const c1 = (a, d) => gas.call(a, { t: '11601', ...d }), S = gas.ctx, w = { cls: '802', seat: '3' };
  const a0 = c1('pls', { who: { ...w, name: '王小明' } });
  ok(a0.ok && a0.total === 0 && !a0.cloud, '☁️ 新同學登入：0⭐、雲端還沒有紀錄');
  const a1 = c1('pls', { who: { ...w, name: '王小明' }, pc: S.plMake('11601', w, [3, 2, 0, 0, 0, 0, 0, 0, 0, 0]) });
  const tab = gas.sheet(gas.props.get('PYLAB_SHEET_ID'), '學生進度'), row = tab && tab.find(r => String(r[1]) === '802' && String(r[2]) === '3');
  ok(a1.total === 5 && a1.saved && row && row[3] === '王小明' && row[4] === 3 && row[5] === 2 && row[14] === 5, '☁️ 輸入舊的進度碼 → 合併存進試算表（班級、座號、姓名、各關星數、合計）');
  gas.ctx.CacheService.getScriptCache().remove('pl:11601:802_3');   // 模擬快取過期：要從試算表讀
  const a2 = c1('pls', { who: { cls: '802', seat: '03', name: '王小名' } });
  ok(a2.cloud && a2.total === 5 && a2.pc === a1.pc, '☁️ 還原卡清掉之後（沒有進度碼）只填班級座號 → 從雲端拿回 5⭐ 和進度碼');
  ok(!!c1('py', { lv: 'P3', mod: 'pylab', who: w, pc: '' }).run && c1('py', { lv: 'P4', mod: 'pylab', who: w, pc: '' }).err === 'locked', '☁️ 沒帶進度碼也照雲端紀錄鎖關：P3 可以做、P4 還鎖著');
  ok(tab.find(r => String(r[1]) === '802' && String(r[2]) === '3')[3] === '王小名' && tab.filter(r => String(r[1]) === '802').length === 1, '☁️ 姓名打錯重填 → 同一列、姓名改成最新的（不會多一列）');
  const r = c1('py', { lv: 'P1', mod: 'pylab', who: w, pc: '' }), g = c1('pyg', { run: r.run, outs: r.tests.map(() => ({ events: [['out', 'x']] })), feats: {} });
  ok(g.pstars[0] === 3 && tab.find(x => String(x[1]) === '802')[4] === 3, '☁️ 重做拿比較少星 → 雲端紀錄不會變少');
  ok(c1('plt', { key: 'x' }).err === 'no-key', '📊 還沒產生老師密碼 → no-key');
  gas.props.set('PYLAB_TEACHER_KEY', 'K7Q2ABCD');
  ok(c1('plt', { key: 'nope' }).err === 'bad-key', '📊 密碼錯 → 看不到');
  const t = c1('plt', { key: 'K7Q2ABCD', cls: '802' });
  ok(t.ok && t.rows.length === 1 && t.rows[0].name === '王小名' && t.rows[0].total === 5 && t.rows[0].stars[1] === 2, '📊 老師密碼對 → 看到 802 班的進度表');
  ok(c1('plt', { key: 'K7Q2ABCD' }).rows.length >= 2, '📊 不填班級 → 全部班級');
}

/* 8f. 🐍 三段式挑戰 pyc：完成條件在伺服器檢查、情境內容、收據 */
{
  const c1 = d => gas.call('pyc', { t: '11601', who: { cls: '901', seat: '3', name: '測' }, ...d });
  const ev = (outs, talk = []) => [...talk.flatMap(([p, v]) => [['prompt', p], ['in', v]]), ...outs.map(o => ['out', o + '\n'])];
  const g = c1({ lv: 'P2', st: 0, code: "city = input('最想去的城市？')\nprint(city)", events: ev(['花蓮'], [['最想去的城市？', '花蓮']]) });
  const secret = gas.ctx.PropertiesService.getScriptProperties().getProperty('SECRET');
  const sig = crypto.createHmac('sha256', secret).update(['11601', '901', '3', '測', 'python', 'P2', 1, g.ts].join('|')).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  ok(g.ok && g.stars === 1 && g.rc === sig, '🐍 pyc 第 1 題過關 → 1⭐＋簽章收據');
  ok(c1({ lv: 'P2', st: 0, code: "city = input('最想去的城市？')\nprint(city)", events: ev(['香蕉'], [['最想去的城市？', '香蕉']]) }).kind === 'content', '🐍 pyc 情境內容不合理 → content');
  ok(c1({ lv: 'P2', st: 0, code: "city = input('最想去的城市？')", events: ev([], [['最想去的城市？', '花蓮']]) }).kind === 'code', '🐍 pyc 少了完成條件 → code');
  ok(c1({ lv: 'P2', st: 0, code: "city = input('最想去的城市？')\nprint(city)", events: [] }).kind === 'run', '🐍 pyc 沒有執行結果 → run');
  ok(c1({ lv: 'P2', st: 2, code: 'x' }).err === 'no-level' && c1({ lv: 'P99', st: 0, code: 'x' }).err === 'no-level', '🐍 pyc 不存在的題目 → 拒絕');
  const pub = fs.readFileSync(new URL('../11601/content/python.js', import.meta.url), 'utf8');
  ok(pub.includes('"steps"') && !pub.includes('"rule"') && !pub.includes('先保留 print() 的外形'), '🐍 公開題目有三段式挑戰，但沒有檢查規則和線索');
  ok(gas.call('hint', { t: '11601', kind: 'py', lv: 'P1', st: 0, i: 0 }).hint.includes('print()'), '🐍 第 1 題的線索從伺服器拿');
}

/* 9. 📋 一鍵貼上版（全部檔案合成一個）也要能跑，而且和分開的檔案一樣 */
{
  const one = createGas(fileURLToPath(new URL('../private/伺服器一鍵貼上/一鍵貼上_course116.gs', import.meta.url))), h = JSON.parse(one.ctx.doGet().getContent());
  ok(h.ok && h.labs === Object.keys(gas.ctx.SV.labs).length && h.gens === Object.keys(gas.ctx.CARDGAME.gens).length, '📋 一鍵貼上版：健康檢查通過', h.labs + ' 個實驗站、' + h.gens + ' 個出題器');
  const s1 = one.call('start', { t: '11602', lv: lv.id, st: 0 });
  rounds.forEach((rd, ri) => { for (let i = 0; i < s1.sizes[ri]; i++) one.call('ans', { t: '11602', run: s1.run, r: ri, i, v: rd.items[i].a }); });
  ok(one.call('fin', { t: '11602', run: s1.run }).stars === 1, '📋 一鍵貼上版：可以過關拿星');
}

/* 10. 🎲 排序題「不同排法」：第一次作答鎖定排法，中途換排法不行；客人隨機抽 pick 位 */
{
  const PF = priv('11601/content/platform.js').PF_LEVELS, g3 = PF.find(l => l.id === 'G3').stages[0].rounds, pc = (a, d) => gas.call(a, { t: '11601', ...d });
  const s = pc('start', { lv: 'G3', st: 0 }), V1 = g3[0].variants[1];
  ok(s.sizes[0] === 4 && s.sizes[1] === 4, 'G3：排序題每回合 4 題', s.sizes.join(','));
  ok(pc('ans', { run: s.run, r: 0, i: 0, v: V1.items[0].t }).err === 'bad-set', '排序題沒說是哪一種排法 → bad-set');
  ok(pc('ans', { run: s.run, r: 0, i: 0, v: V1.items[0].t, set: 1 }).ok === true, '排法 1：第 1 個答對');
  ok(pc('ans', { run: s.run, r: 0, i: 1, v: g3[0].variants[0].items[1].t, set: 0 }).err === 'bad-set', '中途換成排法 0 → bad-set');
  for (let i = 1; i < 4; i++) pc('ans', { run: s.run, r: 0, i, v: V1.items[i].t, set: 1 });
  ok(gas.runs().find(x => x.id === s.run).ord[0] === 4, '照排法 1 排完 → 這一回合完成');
  const g4 = PF.find(l => l.id === 'G4').stages[0].rounds, s4 = pc('start', { lv: 'G4', st: 0 });
  ok(s4.sizes[1] === 3 && g4[1].customers.length === 6, 'G4：6 位客人抽 3 位', s4.sizes.join(','));
  const g2 = PF.find(l => l.id === 'G2').stages[0].rounds[0], s2 = pc('start', { lv: 'G2', st: 0 });
  ok(s2.sizes[0] === 10 && g2.items.length === 20 && g2.group === 5, 'G2：4 個任務抽 2 個（10 題）');
}

/* 11. 單元一快速檢核：一課一局，伺服器記錯幾次、發星（附收據）；舊版網頁的 dq 只回對錯 */
{
  const RV = JSON.parse(fs.readFileSync(new URL('../private/11601/digital/review.json', import.meta.url))), dc = (a, d) => gas.call(a, { t: '11601', ...d });
  const rv = RV['1'], good = rv.filter(x => x.ok), bad = rv.filter(x => !x.ok);
  const old = dc('dq', { u: '1', q: bad[0].q, v: bad[0].label });
  ok(old.ok === false && !!old.hint && !('stars' in old), '舊版 dq（沒有 run）：只回對錯和提示，不發星');
  const s = dc('dqs', { u: '1', who: { cls: '901', seat: '01', name: '測' } });
  ok(s.run && s.n === 3, '開局：快速檢核 3 題', s.n);
  ok(dc('dqf', { run: s.run }).err === 'incomplete', '沒答完就結算 → incomplete');
  dc('dq', { run: s.run, q: bad[0].q, v: bad[0].label });
  for (const g of good) dc('dq', { run: s.run, q: g.q, v: g.label });
  const again = rv.find(x => !x.ok && x.q === good[0].q); if (again) dc('dq', { run: s.run, q: again.q, v: again.label });   // 這題已經答對，再按錯的不再記錯
  const f = dc('dqf', { run: s.run });
  ok(f.stars === 2 && f.wrong === 1 && !!f.rc, '錯 1 次 → 2⭐、附收據（答對之後再按錯的不算）', JSON.stringify({ stars: f.stars, wrong: f.wrong }));
  ok(dc('dqf', { run: s.run }).err === 'done', '同一局不能結算第二次');
  ok(dc('dq', { run: s.run, q: good[0].q, v: good[0].label }).err === 'done', '已結算的局不能再作答');
}

/* 12. 單元一 🔐 認證挑戰：每一項用正解都過得了（多種子）、亂猜很難過、收據要驗章才算進總星數 */
{
  const XT = JSON.parse(fs.readFileSync(new URL('../private/11601/digital/xtask.json', import.meta.url))), xc = (a, d) => gas.call(a, { t: '11601', ...d });
  const who = { cls: '901', seat: '02', name: '認證' }, runOf = id => gas.runs().find(r => r.id === id);
  let allOk = true, leak = false, worst = 0, worstK = '';
  const nTask = [XT.tasks, XT.bonus || {}].reduce((a, T) => a + Object.values(T).reduce((b, t) => b + Object.keys(t).length, 0), 0);
  for (const [u, ts] of [...Object.entries(XT.tasks), ...Object.entries(XT.bonus || {})]) for (const k of Object.keys(ts)) {
    for (let rep = 0; rep < 25; rep++) {
      const s = xc('xs', { u, k, who }); if (!s.run) { allOk = false; break; }
      if (JSON.stringify(s.qs).includes('"ans"') || JSON.stringify(s.qs).includes('check')) leak = true;
      for (const q of s.qs) { const it = gas.ctx.xItem(runOf(s.run), q.i); const r = xc('xq', { run: s.run, i: q.i, v: it.ans }); if (!r.ok) { allOk = false; console.log('  ✘ 正解被判錯', u, k, it.t, it.ans); } }
      if (!xc('xf', { run: s.run }).task) allOk = false;
    }
    /* 亂猜：選擇題隨便點、輸入題亂填 → 過關機率 */
    let pass = 0; const N = 300;
    for (let rep = 0; rep < N; rep++) {
      const s = xc('xs', { u, k, who }); let qs = s.qs, dead = false;
      for (let j = 0; j < qs.length && !dead; j++) {
        for (let tries = 0; tries < 10; tries++) {
          const q = qs[j], v = q.kind === 'choice' ? q.options[Math.floor(Math.random() * q.options.length)].id : String(Math.floor(Math.random() * 300));
          const r = xc('xq', { run: s.run, i: q.i, v });
          if (r.ok) break; if (r.dead) { dead = true; break; } if (r.swap) qs[j] = r.swap;
        }
      }
      if (!dead && xc('xf', { run: s.run }).task) pass++;
    }
    if (pass / N > worst) { worst = pass / N; worstK = u + '.' + k; }
  }
  ok(allOk, '認證挑戰：' + nTask + ' 項（含加分）× 25 次，正解都判對、都能結算');
  ok(!leak, '認證題目送到網頁時沒有答案、沒有檢查規則');
  ok(worst <= 0.05, '亂猜最容易過的一項 ≤ 5%', worstK, (worst * 100).toFixed(1) + '%');
  /* 收據：第二項認證時送上第一項的收據 → 2⭐；假收據、別人的收據不算 */
  const done1 = (() => { const s = xc('xs', { u: '4', k: 'decode', who }); s.qs.forEach(q => xc('xq', { run: s.run, i: q.i, v: gas.ctx.xItem(runOf(s.run), q.i).ans })); return xc('xf', { run: s.run }); })();
  const fin2 = prev => { const s = xc('xs', { u: '4', k: 'compress', who }); s.qs.forEach(q => xc('xq', { run: s.run, i: q.i, v: gas.ctx.xItem(runOf(s.run), q.i).ans })); return xc('xf', { run: s.run, prev }); };
  ok(fin2([done1.task]).stars === 2, '第二項認證＋第一項的真收據 → 這一課 2⭐');
  ok(fin2([{ ...done1.task, rc: 'fake' }]).stars === 1, '假收據 → 不算，只有 1⭐');
  const other = (() => { const s = xc('xs', { u: '4', k: 'explorer', who: { cls: '901', seat: '03', name: '別人' } }); s.qs.forEach(q => xc('xq', { run: s.run, i: q.i, v: gas.ctx.xItem(runOf(s.run), q.i).ans })); return xc('xf', { run: s.run }); })();
  ok(fin2([other.task]).stars === 1, '別人的收據 → 不算');
  /* 🎖️ 加分（摩斯）：通過只發這一項的收據，不給這一課的星數 */
  const bz = (() => { const s = xc('xs', { u: '2', k: 'send', who }); s.qs.forEach(q => xc('xq', { run: s.run, i: q.i, v: gas.ctx.xItem(runOf(s.run), q.i).ans })); return xc('xf', { run: s.run }); })();
  ok(bz.bonus === true && !!bz.task.rc && bz.stars === undefined && !bz.rc, '加分任務（發報員）→ 只有這一項的收據、不動這一課的星數');
  const pre = (() => { const s = xc('xs', { u: '2', k: 'ascii', who }); s.qs.forEach(q => xc('xq', { run: s.run, i: q.i, v: gas.ctx.xItem(runOf(s.run), q.i).ans })); return xc('xf', { run: s.run, prev: [bz.task] }); })();
  ok(pre.stars === 1, '加分任務的收據不能拿來湊這一課的星數', pre.stars);
  const sq = xc('xs', { u: '2', k: 'ascii', who }); const q0 = sq.qs[0];
  ok(q0.ui === 'ascii' && q0.bytes.length >= 3 && q0.bytes.every(b => /^[01]{8}$/.test(b)), 'ASCII 查表題：送出位元組（教具用），沒有答案');
  const si = xc('xs', { u: '2', k: 'int', who }), c16 = si.qs.find(q => q.n === 16);
  ok(!c16 || (c16.ui === 'cards' && c16.num >= 256), '正整數置物櫃：16 位元題用 16 張紙牌');
  const itc = c16 && gas.ctx.xItem(runOf(si.run), si.qs.indexOf(c16));
  ok(!c16 || !xc('xq', { run: si.run, i: c16.i, v: itc.num.toString(2) }).ok, '沒補 0（位數不夠）→ 判錯');
  const sd = xc('xs', { u: '1', k: 'bits', who });
  ok(xc('xf', { run: sd.run }).err === 'incomplete', '沒答完就結算 → incomplete');
}

/* 13. 💔 連續倒下 3 次 → 修復完還要休息 3 分鐘；讀概念小卡版的修復要真的過 10 秒；過關後歸零、記進過關紀錄 */
{
  const W = { cls: '902', seat: '33', name: '倒下' }, key = gas.ctx.svDownKey('11602', W, '', lv.id, 0);
  const die = () => { const s = call('start', { lv: lv.id, st: 0, who: W }); let r; for (let k = 0; k < 3; k++) r = call('ans', { run: s.run, r: 0, i: 0, v: wrong }); return r; };
  const repair = () => { const p = call('start', { lv: lv.id, st: 0, who: W, practice: true, focus: 0 }); for (let i = 0; i < p.sizes[0]; i++) call('ans', { run: p.run, r: 0, i, v: r0.items[i].a }); call('fin', { run: p.run }); };
  let d = die(); ok(d.dead && d.down === 1 && d.wait === 0, '第 1 次倒下：down＝1、不用休息');
  repair(); d = die(); repair(); d = die();
  ok(d.down === 3 && d.wait > 170 && d.wait <= 180, '連續第 3 次倒下 → 要休息約 3 分鐘', d.wait);
  repair();
  const w = call('start', { lv: lv.id, st: 0, who: W });
  ok(w.err === 'wait' && w.sec > 0 && w.n === 3, '修復完、還沒休息夠 → wait（還要幾秒）', JSON.stringify(w));
  const f = gas.ctx.svGet(key); f.until = Date.now() - 1; gas.ctx.svPut(key, f);
  const s = call('start', { lv: lv.id, st: 0, who: W }); ok(!!s.run, '休息夠了 → 可以挑戰');
  rounds.forEach((rd, ri) => { for (let i = 0; i < s.sizes[ri]; i++) call('ans', { run: s.run, r: ri, i, v: rd.items[i].a }); });
  ok(call('fin', { run: s.run }).stars === 1 && gas.ctx.svGet(key).n === 0, '過關 → 連續倒下次數歸零');
  /* 讀概念小卡版的修復（rpr） */
  die();
  ok(call('rpr', { mod: '', lv: lv.id, st: 0, who: W }).err === 'too-fast', '倒下後馬上說「讀完了」→ too-fast');
  const g = gas.ctx.svGet(key); g.at = Date.now() - 11000; gas.ctx.svPut(key, g);
  ok(call('rpr', { mod: '', lv: lv.id, st: 0, who: W }).ok && !!call('start', { lv: lv.id, st: 0, who: W }).run, '過了 10 秒再說讀完 → 修復完成、可以挑戰');
  /* 修復站、沒登入的都不記 */
  const anon = call('start', { lv: lv.id, st: 0 }); for (let k = 0; k < 3; k++) call('ans', { run: anon.run, r: 0, i: 0, v: wrong });
  ok(!!call('start', { lv: lv.id, st: 0 }).run, '沒登入（沒有班級座號）不記倒下');
}

console.log(bad ? '✘ ' + bad + ' 項沒過' : '✔ 伺服器驗證全部通過');
process.exit(bad ? 1 : 0);
