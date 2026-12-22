// 🔓 5016B 開放時間：整段流程（2026-12-22）＋教師端只讀目前這一班
//   老師在教師端設定 → 存進 {學期}-config/open → 學生用自己的帳號從雲端讀到 → 闖關地圖出現卡片、5016B 頁打開；
//   沒開放、已結束、讀不到設定時，直接打網址也進不去；已經登入過再打開頁面，老師的評分要讀得到。兩學期都跑。
import { launch, BASE, SHOTS } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const FAKE = fs.readFileSync(new URL('./fake_firebase.js', import.meta.url), 'utf8');
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url).pathname, 'utf8');
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
let bad = 0; const errors = [];
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const DB = {}, TEACHER = 'suyungsheng@mail.qfm.kh.edu.tw', mail = sid => 'qfm' + sid + '@mail.qfm.kh.edu.tw';
let oldRules = false;   // true＝規則還是舊版（學生讀不到 config/open）
function allowed(op, path, email) {   // 照 shared/firestore.rules
  const [col, id] = path.split('/'), T = email === TEACHER, own = email === mail(id);
  if (col === 'roster') return op === 'get' ? T || own : T;
  if (/^1160[12]-config$/.test(col)) return T || (op === 'get' && id === 'open' && !!email && !oldRules);
  if (/^1160[12]-grades$/.test(col)) return op === 'get' ? T || own : T;
  if (/^1160[12]-progress$/.test(col)) return op === 'get' ? T || own : op === 'list' || op === 'delete' ? T : T || (own && !!DB['roster/' + id]);
  return false;
}
const fix = v => JSON.parse(JSON.stringify(v, (k, x) => x && x.__ts ? Date.now() : x));
async function wire(cx) {
  await cx.exposeBinding('__fakeDb', async (src, op, path, payload, email) => {
    await new Promise(r => setTimeout(r, 60));   // 模擬網路延遲
    if (!allowed(op, path, email)) return { error: 'permission-denied' };
    if (op === 'get') return { data: DB[path] || null };
    if (op === 'set') { DB[path] = fix(payload); return {}; }
    if (op === 'list') return { docs: Object.keys(DB).filter(k => k.startsWith(path + '/')).map(k => ({ id: k.split('/')[1], data: DB[k] })) };
    if (op === 'update') { if (!DB[path]) return { error: 'not-found' }; for (const [seg, val] of payload) { let o = DB[path]; for (let i = 0; i < seg.length - 1; i++) o = o[seg[i]] = o[seg[i]] && typeof o[seg[i]] === 'object' ? o[seg[i]] : {}; o[seg[seg.length - 1]] = fix(val); } return {}; }
    return {};
  });
  await cx.addInitScript(FAKE);
}
await wire(context);
const cx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } }); await wire(cx2);   // 學生的另一台電腦
const tp = await context.newPage(), sp = await cx2.newPage();
for (const p of [tp, sp]) p.on('pageerror', e => errors.push(e.message));

/* 901 有 35 人（超過 Firestore 一次 30 個的上限）、902 有 2 人 */
for (let i = 1; i <= 35; i++) { const n = String(i).padStart(2, '0'), sid = '14101' + n; DB['roster/' + sid] = { cls: '901', seat: n, name: '甲' + n }; DB['11601-progress/' + sid] = { sid, term: '11601', modules: {}, drafts: {}, att: {} }; }
for (let i = 1; i <= 2; i++) { const sid = '141020' + i; DB['roster/' + sid] = { cls: '902', seat: '0' + i, name: '乙0' + i }; DB['11601-progress/' + sid] = { sid, term: '11601', modules: {}, drafts: {}, att: {} }; }
DB['11601-progress/1410135'].modules = { digital: { levels: { x1: { stars: 3, x: JSON.stringify({ stars: 3, at: 1 }) } } } };
DB['11601-progress/1410201'].modules = { digital: { levels: { x1: { stars: 2, x: JSON.stringify({ stars: 2, at: 1 }) } } } };
const next = (p, email) => p.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), email);

console.log('👩‍🏫 只讀目前這一班');
await tp.goto(BASE + '/shared/teacher.html?term=11601&cloud=fake'); await next(tp, TEACHER);
await tp.waitForSelector('#btn-in:not([disabled])'); await tp.click('#btn-in'); await tp.waitForSelector('#grid .t-card');
let L = await tp.evaluate(() => window.__fakeLists.filter(x => x[0] === '11601-progress'));
ok(L.length === 2 && L.every(x => x[1]) && L.flatMap(x => x[1]).length === 35 && L.flatMap(x => x[1]).every(s => s.startsWith('14101')), '打開時只讀 901 的 35 人（30＋5 兩次），沒有讀全年級');
ok((await tp.$$('#grid .t-card')).length === 35 && (await tp.textContent('.t-card[data-sid="1410135"] .st')).includes('3/'), '第 31 位以後的學生也讀得到（35 號 3 顆星）');
await tp.click('#cls [data-c="902"]'); await tp.waitForSelector('.t-card[data-sid="1410201"]');
ok((await tp.textContent('.t-card[data-sid="1410201"] .st')).includes('2/') && (await tp.$$('#grid .t-card')).length === 2, '切到 902 才讀 902');
const n1 = await tp.evaluate(() => window.__fakeLists.length);
await tp.click('#cls [data-c="901"]'); await tp.waitForSelector('.t-card[data-sid="1410101"]');
ok(await tp.evaluate(() => window.__fakeLists.length) === n1, '切回 901：讀過的班不重讀');
await tp.click('[data-v="live"]'); await tp.waitForTimeout(600); await tp.click('#cls [data-c="902"]'); await tp.waitForTimeout(700);
await tp.evaluate(() => { window.__fakeLists.length = 0; }); await tp.waitForTimeout(1000);
L = await tp.evaluate(() => window.__fakeLists);
ok(L.length > 0 && L.every(x => x[1] && x[1].every(s => s.startsWith('14102'))), '即時看板換班後只監聽 902');
DB['11601-progress/1410202'].now = { p: 'x', l: '', h: '測試頁面', t: Date.now() };
await tp.waitForFunction(() => /測試頁面/.test(document.querySelector('#view').textContent), null, { timeout: 4000 }).then(() => ok(true, '即時看板會自動更新'), () => ok(false, '即時看板會自動更新'));

const day = n => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
for (const T of ['11601', '11602']) {
  console.log('🔓 ' + T);
  await tp.goto(BASE + '/shared/teacher.html?term=' + T + '&cloud=fake#ard'); await tp.waitForSelector('#ao-save');
  const set = async (a, b) => { await tp.fill('#ao-from', a); await tp.fill('#ao-to', b); await tp.click('#ao-save'); await tp.waitForFunction(() => /✅/.test(document.querySelector('#ao-msg').textContent)); };
  const lab = async () => { await sp.goto(BASE + '/' + T + '/5016b.html?cloud=fake'); await sp.waitForFunction(() => { const l = document.querySelector('#lk-lock'); return (l && !/確認開放時間中/.test(l.textContent)) || document.querySelector('#sec article'); }); return { lock: await sp.$eval('#lk-lock', e => e.textContent).catch(() => ''), open: !!(await sp.$('#sec article')) }; };
  const hub = async () => { await sp.goto(BASE + '/' + T + '/hub.html?cloud=fake'); await sp.waitForFunction(() => STORE.cloudState() === 'in'); await sp.waitForTimeout(500); return (await sp.$$('#ard-open')).length; };
  await sp.goto(BASE + '/' + T + '/hub.html?cloud=fake');
  if (T === '11601') { await next(sp, mail('1410101')); await sp.waitForSelector('#g-login:not([disabled])'); await sp.click('#g-login'); await sp.waitForSelector('.modal', { state: 'detached' }); }
  let r = await lab();
  ok(await hub() === 0 && !r.open && r.lock.includes('還沒開放'), '老師還沒設定：闖關地圖沒有卡片，直接打網址看到「還沒開放」');
  await set(day(3), day(9)); r = await lab();
  ok(await hub() === 0 && !r.open && r.lock.includes(day(3)), '還沒到開始日：進不去，寫出開放日期');
  await set(day(0), day(0)); r = await lab();
  ok(await hub() === 1 && r.open && !r.lock, '老師設定今天開放 → 學生從雲端讀到：卡片出現（只有一張）、5016B 打得開');
  await sp.click('#ard-open a.btn'); await sp.waitForURL(/5016b\.html/); ok(true, '按卡片進得去');
  DB[T + '-grades/1410101'] = { ard: { h: { S1: true }, show: 90 } }; await lab();
  ok(await sp.waitForFunction(() => /老師給 90 分/.test(document.querySelector('#lk-score').textContent), null, { timeout: 3000 }).then(() => true, () => false), '已經登入過再打開：讀得到老師的評分');
  await set(day(-9), day(-1)); r = await lab();
  const seen = await sp.waitForFunction(() => /老師給 90 分/.test(document.querySelector('#lk-score').textContent), null, { timeout: 3000 }).then(() => true, () => false);
  ok(!r.open && r.lock.includes('已經結束') && seen, '過了結束日：進不去，成績還是看得到');
  if (T === '11601') { await sp.screenshot({ path: SHOTS + 'lock5016b.png' }); await sp.addScriptTag({ content: AXE }); const v = await sp.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(x => x.id)); ok(!v.length, '♿ 還沒開放的畫面 axe 0', v.join()); }
  ok(await hub() === 0, '過了結束日：闖關地圖的卡片消失');
  await set(day(0), ''); oldRules = true; r = await lab();
  ok(!r.open && r.lock.includes('讀不到開放時間') && await hub() === 0, '規則沒重新發布：說明讀不到，不會誤開'); oldRules = false;
  await set('', ''); r = await lab(); ok(!r.open && r.lock.includes('還沒開放'), '兩格清空 → 關閉');
  await tp.goto(BASE + '/' + T + '/5016b.html?cloud=fake'); await tp.waitForSelector('#sec article', { timeout: 5000 }).then(() => ok(true, '老師帳號：沒開放也能看（備課、投影）'), () => ok(false, '老師帳號：沒開放也能看'));
}
console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
