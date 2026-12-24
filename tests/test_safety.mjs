// 🛡️ 安全與塞車（2026-12-24）：① 學生在自己的雲端進度塞 HTML，教師端各頁都不能執行 ② 班級、姓名送「=公式」，試算表存成文字 ③ 驗證伺服器塞車／斷一下，不會掉進練習模式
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

let nBad = 0; const chk = (c, m, x) => { console.log((c ? '  ✔ ' : '  ✘ ') + m + (c || !x ? '' : ' ' + x)); if (!c) nBad++; };
const X = t => `"'></textarea><img src=x onerror="window.__xss=(window.__xss||'')+'[${t}]'">`;
const evil = t => JSON.stringify({ stars: X(t + '.stars'), tries: X('tries'), at: X('at'), lastAt: X('lastAt'), sa: [X('sa')], da: X('da'), done: true, rc: X('rc'), ts: X('ts'), code: X('code'), extra: { obj: X('obj'), feel: X('feel'), feats: [X('feat')], core: X('core'), ver: X('ver'), shots: [{ t: X('shot') }], 'p-name': X('pname'), [X('key')]: X('val') } });
const MODS = { 11601: { digital: ['x1', 'u1'], python: ['P1'], platform: ['G1'], quest: ['Q2-1'], arduino: ['S1', 'S5'] }, 11602: { media: ['M1', 'W1', 'W3', 'W5'], network: ['N1'], data: ['D1'], sheet: ['T1'], cipher: ['K1'], arduino: ['S5'] } };
const p1 = await context.newPage(); let asked = false;
p1.on('dialog', d => { asked = true; d.accept(d.type() === 'prompt' ? 'TESTKEY123' : undefined); }); p1.on('pageerror', e => chk(false, '頁面錯誤', e.message));
for (const T of ['11601', '11602']) {
  const M = {}; for (const m in MODS[T]) { M[m] = { levels: {} }; MODS[T][m].forEach(l => { M[m].levels[l] = { stars: X('S'), x: evil(m + '.' + l) }; }); }
  DB[T + '-progress/1410102'] = { sid: '1410102', term: T, at: X('at'), modules: M, drafts: { 'phone-name': { v: X('phone'), t: now }, [X('dk')]: { v: X('dv'), t: now } }, att: { [X('ak')]: X('av') }, now: { p: X('np'), l: X('nl'), h: X('nh'), t: now } };
  await p1.goto(BASE + '/shared/teacher.html?term=' + T + '&cloud=fake'); await p1.waitForTimeout(500);
  if (await p1.isVisible('#btn-in')) { await p1.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), TEACHER); await p1.click('#btn-in'); }
  await p1.waitForSelector('#grid .t-card'); await p1.waitForTimeout(300);
  const hit = async () => { await p1.waitForTimeout(250); return p1.evaluate(() => (window.__xss || '') + (document.querySelector('img[src="x"]') ? ' 有插入的標籤' : '')); };
  chk(!(await hit()), T + ' 全班總覽');
  await p1.evaluate(() => [...document.querySelectorAll('#grid .t-card')].find(c => /李小華/.test(c.textContent)).click());
  for (const l of await p1.$$eval('.t-tab, [role=tab], [data-t]', L => L.filter(b => b.offsetParent).map(b => b.textContent.trim()))) { await p1.evaluate(l => { const b = [...document.querySelectorAll('.t-tab, [role=tab], [data-t]')].find(b => b.offsetParent && b.textContent.trim() === l); if (b) b.click(); }, l); await p1.waitForTimeout(80); }
  chk(!(await hit()), T + ' 學生明細每一頁'); await p1.keyboard.press('Escape');
  for (const v of ['weekly', 'live', 'audit', 'works', 'ard']) { await p1.evaluate(v => document.querySelector(`[data-v="${v}"]`).click(), v); await p1.waitForTimeout(250); await p1.evaluate(() => { const b = document.querySelector('#w-go, #a-go'); if (b) b.click(); }); await p1.waitForTimeout(300); chk(!(await hit()), T + ' ' + v); }
}
await p1.close();

gas.ctx.svLog({ term: '11601', who: { cls: '+901', seat: '05', name: '=IMPORTXML("http://x","//a")' }, mod: '@m', lv: 'x1', hearts: 3, t0: Date.now() }, 1);
const row = lg.getDataRange().getValues().pop(); chk([2, 4, 5].every(i => String(row[i]).startsWith("'")), '過關紀錄：= + @ 開頭都存成文字', JSON.stringify(row));

const p2 = await context.newPage(); let fail = 0, how = 'html', ans = 0;
await context.route('**/__gas', r => { if (/"a":"ans"/.test(r.request().postData() || '')) ans++; if (fail > 0) { fail--; return how === 'html' ? r.fulfill({ status: 200, contentType: 'text/html', body: '<html>too many</html>' }) : r.abort('failed'); } return r.fallback(); });
await p2.goto(BASE + '/11601/hub.html'); await p2.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('c116-profile', JSON.stringify({ cls: '901', seat: '05', name: '測試生' })); });
for (const h of ['html', 'net']) {
  how = h; await p2.goto(BASE + '/11601/platform.html?' + h + '#G1'); await p2.waitForSelector('#go'); await p2.waitForTimeout(300);
  fail = 2; await p2.click('#go'); await p2.waitForSelector('.pick', { timeout: 9000 }); chk(!(await p2.textContent('.hud')).includes('練習模式'), (h === 'html' ? '塞車（回 HTML）' : '連線斷兩次') + '：開局自動再試，不是練習模式');
  fail = 1; await p2.click('.pick'); await p2.waitForFunction(() => /[✅❌]/.test((document.querySelector('#fb') || {}).textContent || ''), null, { timeout: 9000 }).then(() => chk(true, '作答中也會自動再送'), () => chk(false, '作答中也會自動再送'));
}
await browser.close(); console.log(nBad ? '✘ ' + nBad + ' 項沒過' : '全部通過'); process.exit(nBad ? 1 : 0);
