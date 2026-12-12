// 教師端「回上一層」（2026-12-12 老師：功能頁要有回上一層的按鈕）：← 回全班總覽、瀏覽器上一頁、Esc、名冊頁 ← 回教師端
// ＋座號 00 測試帳號不計入統計（2026-12-12 老師）
// 👩‍🏫 教師端（shared/teacher.html，docs/23）測試：假 Firebase（tests/fake_firebase.js）＋照規則擋的模擬資料庫＋本機 Apps Script（vrc、tst）
//   非老師被擋、全班卡片（星數、這週 ↑、⚠️ ⏪）、學生明細、每週評分（和 115 同一套算法）＋CSV、上課日設定、即時看板、可疑紀錄、任務卡住與題目分析、作品檢視、切換學期、無障礙
import { launch, BASE, SHOTS, gas } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const FAKE = fs.readFileSync(new URL('./fake_firebase.js', import.meta.url), 'utf8');
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url).pathname, 'utf8');
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
let bad = 0; const errors = [];
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
async function axe(page) { await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | '))); }

/* ── 模擬資料庫（同 test_cloud.mjs）── */
const DB = {}, TEACHER = 'suyungsheng@mail.qfm.kh.edu.tw', DOMAIN = '@mail.qfm.kh.edu.tw';
const owner = (email, sid) => email === 'qfm' + sid + DOMAIN;
function allowed(op, path, email) {
  const [col, id] = path.split('/'), T = email === TEACHER;
  if (col === 'roster') return op === 'get' ? (T || owner(email, id)) : T;
  if (/^1160[12]-config$/.test(col)) return T;
  if (/^1160[12]-grades$/.test(col)) return op === 'get' ? (T || owner(email, id)) : T;   // 老師打的分數：學生只能讀自己的
  if (!/^1160[12]-progress$/.test(col)) return false;
  if (op === 'get') return T || owner(email, id);
  if (op === 'list' || op === 'delete') return T;
  return T || (owner(email, id) && !!DB['roster/' + id]);
}
const fix = v => JSON.parse(JSON.stringify(v, (k, x) => x && x.__ts ? Date.now() : x));
await context.exposeBinding('__fakeDb', (src, op, path, payload, email) => {
  if (!allowed(op, path, email)) return { error: 'permission-denied' };
  if (op === 'get') return { data: DB[path] ? JSON.parse(JSON.stringify(DB[path])) : null };
  if (op === 'set') { DB[path] = fix(payload); return {}; }
  if (op === 'delete') { delete DB[path]; return {}; }
  if (op === 'list') return { docs: Object.keys(DB).filter(k => k.startsWith(path + '/')).map(k => ({ id: k.split('/')[1], data: DB[k] })) };
  if (op === 'update') { if (!DB[path]) return { error: 'not-found' }; for (const [seg, val] of payload) { let o = DB[path]; for (let i = 0; i < seg.length - 1; i++) o = o[seg[i]] = (o[seg[i]] && typeof o[seg[i]] === 'object') ? o[seg[i]] : {}; o[seg[seg.length - 1]] = fix(val); } return {}; }
});
await context.addInitScript(FAKE);

/* ── 測試資料：901 三位、902 一位 ── */
const R = { '1410101': ['901', '01', '王小明'], '1410102': ['901', '02', '李小華'], '1410103': ['901', '03', '陳大文'], '1410201': ['902', '01', '林小美'] };
Object.entries(R).forEach(([sid, [cls, seat, name]]) => { DB['roster/' + sid] = { cls, seat, name }; });
const DAY = 864e5, now = Date.now();
const mon = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() - ((d.getDay() + 6) % 7) * DAY; })();   // 這週星期一
const key = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const start = key(mon - 2 * 7 * DAY);   // 學期開始日：兩週前的星期一 → 現在是第 3 週
function rec(sid, mod, lv, stars, opt = {}) {
  const [cls, seat, name] = R[sid], r = Object.assign({ stars, tries: opt.tries || 1, at: opt.at || now, lastAt: opt.at || now, sa: opt.sa || Array(stars).fill(opt.at || now) }, opt.extra ? { extra: opt.extra } : {}, opt.code ? { code: opt.code } : {});
  if (opt.rc !== false) { const c = gas.ctx.svReceipt({ term: '11601', who: { cls, seat, name }, mod, lv }, opt.rcStars == null ? stars : opt.rcStars); r.rc = c.rc; r.ts = c.ts; }
  return { stars, x: JSON.stringify(r) };
}
const w1 = mon - 14 * DAY + DAY, w2 = mon - 7 * DAY + 2 * DAY, w3 = mon + DAY;   // 第 1、2、3 週的某一天
DB['11601-progress/1410101'] = { sid: '1410101', term: '11601', modules: {
  digital: { levels: { x1: rec('1410101', 'digital', 'x1', 3, { at: w1, sa: [w1, w1, w2] }), u1: rec('1410101', 'digital', 'u1', 2, { at: w3, sa: [w3, w3] }) } },
  python: { levels: { P1: rec('1410101', 'python', 'P1', 3, { at: w3, code: 'print("Hello")' }) } },
  quest: { levels: { 'Q2-1': rec('1410101', 'quest', 'Q2-1', 1, { at: w1, extra: { hand: [[1, 2]], makeup: 1 } }) } },
  arduino: { levels: { S1: rec('1410101', 'arduino', 'S1', 3, { at: w1 }), S5: rec('1410101', 'arduino', 'S5', 3, { at: w1, extra: { 'p-name': '專注守護燈', 'p-in': '超音波', 'p-s1': '上課時有人一直靠近門口' } }) } } },   // 5016B：另外計分，不算進 9⭐
  drafts: { 'phone-name': { v: '小橘', t: w1 }, 'quest-Q2-2-code': { v: 'n = int(input())', t: w3 } },
  att: { [key(w1)]: true, [key(w3)]: true }, now: { p: '11601/digital/1.html', l: '', h: '1-1 二進位原理', t: now - 60000 } };
DB['11601-progress/1410102'] = { sid: '1410102', term: '11601', modules: {
  digital: { levels: { x1: rec('1410102', 'digital', 'x1', 3, { at: w2, rcStars: 1 }), u1: rec('1410102', 'digital', 'u1', 2, { at: w2, rc: false }) } } },   // x1：收據只證明 1 顆（被改過）；u1：沒有收據
  drafts: {}, att: { [key(w2)]: true } };
// 1410103 從沒登入過；1410201（902）有一點進度
DB['11602-progress/1410101'] = { sid: '1410101', term: '11602', modules: { media: { levels: { W1: { stars: 0, done: true, x: JSON.stringify({ stars: 0, done: true, at: now, da: now, extra: { obj: '陪我三年的水壺', feel: '安心', feats: ['很輕', '保溫一整天', ''], core: 1, ver: 30 } }) } } } }, drafts: {}, att: {} };

/* ── 本機 Apps Script：老師密碼、過關紀錄試算表 ── */
const P = gas.ctx.PropertiesService.getScriptProperties();
P.setProperty('TEACHER_KEY', 'TESTKEY123');
const ss = gas.ctx.SpreadsheetApp.create('紀錄'); P.setProperty('LOG_SHEET_ID', ss.getId());
const lg = ss.insertSheet('紀錄'); lg.appendRow(gas.ctx.SV_LOG_HEAD);
lg.appendRow([new Date().toISOString(), '11601', '901', '01', '王小明', 'digital', 'x1', '', 3, 3, 80, '', '']);
lg.appendRow([new Date().toISOString(), '11601', '901', '02', '李小華', 'digital', 'x1', '', 1, 1, 200, '', 'R2#3×2 R1#1×1']);
lg.appendRow([new Date().toISOString(), '11602', '901', '02', '李小華', 'media', 'M1', '', 1, 1, 200, '', 'R1×2']);
const qt = ss.insertSheet('任務進度'); qt.appendRow(gas.ctx.QS_TRACK_HEAD);
qt.appendRow([new Date().toISOString(), '11601', '901', '01', '王小明', 'Q2-1', '完成', '⑦ 用在平台上', '', 1, 0, '', '1', 1, '']);
qt.appendRow([new Date().toISOString(), '11601', '901', '02', '李小華', 'Q2-1', '進行中', '② 手動做', '② 手動做', 3, 1, '', '', 1, '']);

const page = await context.newPage();
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/permission|Failed to load resource/.test(m.text())) errors.push(m.text()); });
const R2 = []; const ok2 = (c, m) => R2.push((c ? '✔ ' : '✘ ') + m);
DB['roster/1410700'] = { cls: '901', seat: '00', name: '測試帳號' };   // 座號 00＝測試帳號（2026-12-12）：卡片照樣顯示，但不算進統計
await page.goto(BASE + '/shared/roster.html?cloud=fake'); ok2(await page.isVisible('#btn-back'), '名冊頁有「← 回教師端」');
await page.goto(BASE + '/shared/teacher.html?term=11601&cloud=fake'); await page.waitForSelector('#btn-in:not([disabled])');
await page.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), TEACHER); await page.click('#btn-in');
await page.waitForSelector('#view'); await page.waitForTimeout(500);
ok2(await page.isHidden('#t-back'), '全班總覽沒有回上一層列');
await page.click('[data-v="weekly"]'); await page.waitForTimeout(300);
ok2(await page.isVisible('#t-back') && (await page.textContent('#t-back-t')).includes('每週評分'), '每週評分上方有「← 回全班總覽 / 每週評分」');
await page.screenshot({ path: 'shots/s_back.png' });
await page.click('[data-v="audit"]'); await page.waitForTimeout(300);
await page.click('#btn-back'); await page.waitForTimeout(400);
ok2(await page.isHidden('#t-back') && (await page.$('#grid')) && page.url().endsWith('#grid'), '回上一層 → 全班總覽（功能頁之間切換不疊紀錄）');
await page.click('[data-v="stats"]'); await page.waitForTimeout(300);
await page.goBack(); await page.waitForTimeout(400);
ok2(page.url().includes('teacher.html') && (await page.$('#grid')) && await page.isHidden('#t-back'), '瀏覽器「上一頁」→ 回全班總覽，不會離開教師端');
await page.click('[data-v="sched"]'); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
ok2(await page.$('#grid'), 'Esc 也能回全班總覽');
await page.click('[data-v="works"]'); await page.waitForTimeout(300); await page.click('[data-v="grid"]'); await page.waitForTimeout(400);
ok2(await page.$('#grid') && await page.isHidden('#t-back'), '按「全班總覽」也回得去');
await page.goBack(); await page.waitForTimeout(400);
ok2(!page.url().includes('#works'), '按全班總覽回來後，上一頁不會又跳回作品檢視');
// 🧪 測試帳號（座號 00）不計入統計
ok2(page.url().includes('roster.html'), '（上一頁再按一次就回到進教師端之前的頁面，和一般網頁一樣）');
await page.goto(BASE + '/shared/teacher.html?term=11601&cloud=fake'); await page.waitForSelector('#btn-in:not([disabled])');
if (await page.isVisible('#btn-in')) { await page.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), TEACHER); await page.click('#btn-in'); }
await page.waitForSelector('#grid .t-card'); await page.waitForTimeout(300);
ok2(!(await page.$('#cls [data-c=""]')) && (await page.$$('#cls [data-c]')).length >= 1, '班級分頁只有各班，沒有「全部」（2026-12-12）');
ok2((await page.textContent('#count')).includes('另有測試帳號 1 個') && !(await page.textContent('#count')).startsWith('共 4'), '人數不算測試帳號：' + await page.textContent('#count'));
ok2(await page.$eval('#grid .t-card[data-sid="1410700"]', c => c.classList.contains('test') && c.textContent.includes('測試帳號・不計入統計')), '測試帳號卡片照樣顯示、標 🧪');
ok2((await page.textContent('#status')).includes('還沒登入過1'), '狀態列「還沒登入過」不算測試帳號：' + await page.textContent('#status'));
await page.click('[data-v="weekly"]'); await page.waitForTimeout(400);
ok2(!(await page.textContent('#view')).includes('測試帳號'), '每週評分不列測試帳號');
await page.click('[data-v="ard"]'); await page.waitForTimeout(400);
ok2(!(await page.textContent('#view')).includes('測試帳號'), '5016B 評分不列測試帳號');
// 🔓 5016B 學生入口的開放時間（2026-12-12）：教師端存 {學期}-config/open
await page.fill('#ao-from', '2027-12-01'); await page.fill('#ao-to', '2027-12-31'); await page.click('#ao-save'); await page.waitForTimeout(400);
ok2((DB['11601-config/open'] || {}).ard && DB['11601-config/open'].ard.from === '2027-12-01' && DB['11601-config/open'].ard.to === '2027-12-31' && (await page.textContent('#ao-msg')).includes('已儲存'), '5016B 開放時間存進 11601-config/open', JSON.stringify(DB['11601-config/open'] || null));
// 名冊接受座號 0，顯示補成 00
await page.goto(BASE + '/shared/roster.html?cloud=fake'); await page.waitForSelector('#btn-in:not([disabled])');
if (await page.isVisible('#btn-in')) { await page.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), TEACHER); await page.click('#btn-in'); }
await page.waitForSelector('#sec-import:not([hidden])');
await page.fill('#bulk', '1410701,901,0,測試二\n1410702,901,5,小五\n1410703,901,41,太大');
await page.click('#btn-check'); await page.waitForTimeout(300);
const chk = await page.textContent('#msg') + await page.textContent('#check');
ok2(chk.includes('座號要 0～40（41）') && !chk.includes('（0）'), '名冊：座號 0 可以、41 擋下：' + chk.replace(/\s+/g, ' ').slice(0, 120));
console.log(R2.join('\n')); console.log('errors', errors); await browser.close();
