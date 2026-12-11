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
const signIn = async email => { await page.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), email); await page.waitForSelector('#btn-in:not([disabled])'); await page.click('#btn-in'); };
await page.addInitScript(s => { try { localStorage.setItem('c116-wky-start-11601', s); } catch (e) {} }, start);

console.log('👩‍🏫 登入');
await page.goto(BASE + '/shared/teacher.html?term=11601&cloud=fake');
await signIn('qfm1410101' + DOMAIN);
await page.waitForFunction(() => /只有老師帳號/.test(document.querySelector('#msg').textContent), null, { timeout: 8000 });
ok(await page.$eval('#app', a => a.hidden), '學生帳號：只看到「教師端只有老師帳號能用」');
await page.click('#btn-out');
await signIn(TEACHER);
await page.waitForSelector('#grid .t-card', { timeout: 10000 });
ok(true, '老師登入：全班卡片');

console.log('👥 全班總覽');
const cards = await page.$$eval('#grid .t-card', L => L.map(c => c.textContent));
ok(cards.length === 3 && cards[0].includes('王小明') && cards[0].includes('9/90') && cards[0].includes('↑5'), '901 班 3 人；王小明 9/90（★ 圖示＋星數／滿分，和 115 一樣）、這週 ↑5（u1 兩顆＋P1 三顆）', JSON.stringify(cards));
ok(!cards.some(c => c.includes('⏪')), '還沒開學（TERM_START 在 2027-08）：不會出現 ⏪');
ok((await page.textContent('.t-met')).includes('還沒登入過1'), '指標：還沒登入過 1 人（陳大文）');
await page.click('[data-c="902"]');
ok((await page.$$('#grid .t-card')).length === 1, '切到 902：1 人');
await page.click('[data-c="901"]');
await page.fill('#q', '李'); ok((await page.$$('#grid .t-card')).length === 1, '搜尋「李」：1 人'); await page.fill('#q', '');
let A = await axe(page); ok(!A.length, '♿ 全班總覽 axe 0', A.join('\n'));
await page.screenshot({ path: SHOTS + 'teacher_grid.png', fullPage: true });

console.log('🧑 學生明細');
await page.click('#grid .t-card[data-sid="1410101"]');
await page.waitForSelector('#d-body');
ok((await page.textContent('#d-body')).includes('x1') && (await page.textContent('.modal')).includes('9⭐／'), '各單元：每關星數');
await page.click('[data-t="q"]');
ok((await page.textContent('#d-body')).includes('補做模式'), '跨單元任務：Q2-1 補做模式');
await page.click('[data-t="code"]');
const code = await page.textContent('#d-body');
ok(code.includes('print("Hello")') && code.includes('quest-Q2-2-code') && !code.includes('phone-name'), '程式與作品：Python 最後送出、任務草稿（不列手機名字這種設定）');
await page.click('[data-t="wk"]');
const wk = await page.$$eval('#d-body tbody tr', L => L.map(r => r.textContent));
ok(wk.length === 3 && wk[0].includes('72') && wk[1].includes('64') && wk[2].includes('80'), '每週：第 1 週 3 星 72 分、第 2 週 1 星（那週沒登入，有星照樣算）64 分、第 3 週 5 星 80 分', JSON.stringify(wk));
A = await axe(page); ok(!A.length, '♿ 學生明細 axe 0', A.join('\n'));
await page.click('#d-next'); await page.waitForSelector('#d-body');
ok((await page.textContent('.modal')).includes('李小華'), '下一位：李小華');
await page.click('#d-x');

console.log('📅 每週評分');
await page.click('[data-v="weekly"]');
await page.waitForSelector('#w-tab');
let rows = await page.$$eval('#w-tab tbody tr', L => L.map(r => [...r.children].map(c => c.textContent)));
ok(rows[0].slice(2).join('|') === '72|64·|80|72', '王小明：72、64（那週沒登入，紅點）、80，平均 72', JSON.stringify(rows[0]));
ok(rows[1].slice(2).join('|') === '0·|80|0·|27', '李小華：只有第 2 週（5 星 80 分），其他週缺席 0 分', JSON.stringify(rows[1]));
ok(rows[2].slice(2).join('|') === '0·|0·|0·|0', '陳大文：沒登入、沒星 → 0', JSON.stringify(rows[2]));
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#w-csv')]);
const csvText = fs.readFileSync(await dl.path(), 'utf8');
ok(csvText.charCodeAt(0) === 0xFEFF && csvText.includes('班級,座號,學號,姓名,第1週') && csvText.includes('901,01,1410101,王小明,72,64,80,72'), '匯出 CSV（有 BOM，Excel 打得開中文）');

console.log('🗓️ 上課日設定');
await page.click('[data-v="sched"]');
await page.fill('#sc-3-2', '901');   // 星期三第 2 節
await page.fill('#sc-1-1', '902');
await page.fill('#sx-d', key(mon + 2 * DAY)); await page.selectOption('#sx-p', '2'); await page.click('#sx-off');   // 這週三停課
await page.click('#sc-save');
await page.waitForFunction(() => /已儲存/.test(document.querySelector('#sc-msg').textContent));
ok(DB['11601-config/schedule'] && DB['11601-config/schedule'].base['3-2'] === '901' && DB['11601-config/schedule'].off[key(mon + 2 * DAY)][0] === '3-2', '存進 11601-config/schedule（課表＋停課）');
await page.click('[data-v="weekly"]');
rows = await page.$$eval('#w-tab tbody tr', L => L.map(r => [...r.children].map(c => c.textContent)));
ok(rows[0][4] === '—', '設了課表：這週三停課 → 第 3 週沒課，顯示 —', JSON.stringify(rows[0]));

console.log('📡 即時看板');
await page.click('[data-v="live"]');
await page.waitForSelector('#grid .t-card');
let live = await page.$eval('#grid .t-card[data-sid="1410101"]', c => c.textContent + (c.classList.contains('idle') ? '[idle]' : ''));
ok(live.includes('1-1 二進位原理') && live.includes('1 分鐘前') && !live.includes('[idle]'), '王小明：在 1-1、1 分鐘前', live);
DB['11601-progress/1410102'].now = { p: '11601/quest.html', l: 'Q2-1', h: 'Q2 第 1 次', t: Date.now() };
await page.waitForFunction(() => /Q2 第 1 次/.test(document.querySelector('#grid .t-card[data-sid="1410102"]').textContent), null, { timeout: 5000 });
ok(true, '李小華換頁 → 看板自動更新（Q2 第 1 次 · Q2-1）');
ok(await page.$eval('#grid .t-card[data-sid="1410103"]', c => c.classList.contains('idle') && c.textContent.includes('還沒上線')), '陳大文：還沒上線（變淡）');

console.log('🔍 可疑紀錄');
await page.click('[data-v="audit"]');
page.once('dialog', d => d.accept('TESTKEY123'));
await page.click('#a-go');
await page.waitForFunction(() => /上次驗證/.test(document.querySelector('#view').textContent), null, { timeout: 10000 });
const aud = await page.$$eval('#view tbody tr', L => L.map(r => r.textContent));
ok(aud.length === 2 && aud.some(t => t.includes('李小華') && t.includes('x1') && t.includes('只證明 1 顆')) && aud.some(t => t.includes('u1') && t.includes('沒有伺服器收據')), '李小華：x1 收據只證明 1 顆、u1 沒有收據；王小明全部對得上', JSON.stringify(aud));
await page.click('[data-v="grid"]');
ok((await page.$eval('#grid .t-card[data-sid="1410102"]', c => c.textContent)).includes('⚠️'), '全班卡片：李小華出現 ⚠️');
await page.click('#grid .t-card[data-sid="1410101"]'); await page.waitForSelector('#d-body');
ok((await page.textContent('#d-body')).includes('✅'), '學生明細：驗過的收據顯示 ✅'); await page.click('#d-x');

console.log('🧩 任務卡住與題目分析');
await page.click('[data-v="stats"]');
await page.click('#s-go');
await page.waitForSelector('#s-heat', { timeout: 10000 });
const cell = await page.$eval('#s-heat td[data-q="Q2-1"][data-k="2"]', td => td.textContent);
ok(cell === '1', 'Q2-1 第 2 步（手動做）卡住 1 人', cell);
await page.click('#s-heat td[data-q="Q2-1"][data-k="2"]');
ok((await page.textContent('#s-who')).includes('901-02 李小華'), '點格子：列出李小華');
const st = await page.textContent('#view');
ok(st.includes('digital / x1') && st.includes('R2#3（2）') && !st.includes('media / M1'), '題目分析：x1 最常錯 R2#3（2 次）；下學期的紀錄不混進來');
await page.click('[data-v="grid"]'); await page.click('#grid .t-card[data-sid="1410102"]'); await page.waitForSelector('#d-body'); await page.click('[data-t="q"]');
ok((await page.textContent('#d-body')).includes('② 手動做'), '學生明細的任務頁：卡住的步驟'); await page.click('#d-x');

console.log('📦 作品檢視');
await page.click('[data-v="works"]');
await page.selectOption('#wk-src', 'lv:python/P1');
await page.waitForFunction(() => /print\("Hello"\)/.test(document.querySelector('#view').textContent));
ok(true, 'Python P1：看到王小明的程式');
const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('#wk-dl')]);
ok(fs.readFileSync(await dl2.path(), 'utf8').includes('===== 901-01 王小明'), '全部下載成 .txt');

console.log('💡 5016B 評分（另外計分）');
await page.click('[data-v="ard"]');
await page.waitForSelector('#ard-body tr[data-sid="1410101"]');
const ardRow = sid => page.$eval('#ard-body tr[data-sid="' + sid + '"]', r => [...r.children].map(c => c.textContent.trim()));
let ar = await ardRow('1410101');
ok(ar[1].includes('2／5 節') && ar[1].includes('12 分') && ar[8] === '12', '王小明：網站完成 S1、S5 → 2／5 節 12 分，合計 12（老師還沒評）', JSON.stringify(ar));
ok(!(await page.textContent('#view')).includes('讀不到'), '讀得到 11601-grades（規則有開）');
await page.check('#ard-body tr[data-sid="1410101"] [data-h="S1"]');
await page.fill('#ard-body tr[data-sid="1410101"] [data-show]', '85'); await page.press('#ard-body tr[data-sid="1410101"] [data-show]', 'Tab');
ar = await ardRow('1410101');
ok(ar[8] === '52', '打勾 S1、成果發表 85 → 12＋6＋34＝52', ar[8]);
await page.click('[data-all="S2"]');
ok((await ardRow('1410103'))[8] === '6' && (await page.textContent('#ard-save')).includes('3 位有改'), 'S2 全勾：陳大文 6 分；儲存鈕顯示 3 位有改');
await page.fill('#ard-body tr[data-sid="1410102"] [data-show]', '150'); await page.press('#ard-body tr[data-sid="1410102"] [data-show]', 'Tab');
ok((await page.$eval('#ard-body tr[data-sid="1410102"] [data-show]', i => i.value)) === '100', '成果發表超過 100 → 改成 100');
await page.click('#ard-save');
await page.waitForFunction(() => /已儲存 3 位/.test(document.querySelector('#ard-msg').textContent), null, { timeout: 5000 });
const G1 = (DB['11601-grades/1410101'] || {}).ard || {};
ok(G1.h && G1.h.S1 && G1.h.S2 && !G1.h.S3 && G1.show === 85 && (DB['11601-grades/1410103'] || {}).ard.h.S2 === true, '存進 11601-grades/{學號} 的 ard（打勾、成果發表）', JSON.stringify(G1));
ok(!DB['11601-progress/1410101'].modules.arduino.levels.S1.x.includes('show'), '學生的進度沒有被改');
await page.click('#ard-body tr[data-sid="1410101"] [data-card]'); await page.waitForSelector('#ac-x');
ok((await page.textContent('.modal')).includes('作品名稱') && (await page.textContent('.modal')).includes('專注守護燈'), '📄 看成果卡：作品名稱、三句話');
await page.waitForTimeout(700); A = await axe(page); ok(!A.length, '♿ 成果卡 axe 0', A.join('\n'));
await page.click('#ac-x');
const [dl4] = await Promise.all([page.waitForEvent('download'), page.click('#ard-csv')]);
const ardCsv = fs.readFileSync(await dl4.path(), 'utf8');
ok(ardCsv.includes('網站檢核（節）') && ardCsv.includes('901,01,王小明,1410101,2,12,✔,✔,,,,12,85,34,58'), '匯出 CSV（王小明 58 分）', ardCsv.split('\n').slice(0, 2).join(' / '));
A = await axe(page); ok(!A.length, '♿ 5016B 評分 axe 0', A.join('\n'));
await page.screenshot({ path: SHOTS + 'teacher_ard.png', fullPage: true });
await page.click('[data-v="grid"]');
ok((await page.$eval('#grid .t-card[data-sid="1410101"] .st span', c => c.textContent)).startsWith('9/'), '全班卡片：5016B 的伺服器星數不算進總星（還是 9⭐）');
await page.click('#grid .t-card[data-sid="1410101"]'); await page.waitForSelector('#d-body');
ok((await page.textContent('#d-body')).includes('另外計分 · 網站完成 2／5 節'), '學生明細：5016B 顯示「另外計分 · 網站完成 2／5 節」');
await page.click('#d-x');

console.log('🎒 學生在 5016B 頁看到自己的分數');
{ const sp = await context.newPage(); sp.on('pageerror', e => errors.push('[學生頁] ' + e.message));
  await sp.goto(BASE + '/11601/5016b.html?cloud=fake');
  await sp.evaluate(() => { localStorage.removeItem('__fakeAuthUser'); sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: 'qfm1410101@mail.qfm.kh.edu.tw' })); });
  await sp.reload();
  await sp.waitForSelector('#g-login:not([disabled])', { timeout: 10000 }); await sp.click('#g-login');
  await sp.waitForFunction(() => /老師給 85 分/.test((document.querySelector('#lk-score') || {}).textContent || ''), null, { timeout: 10000 });
  const sc = await sp.textContent('#lk-score');
  ok(sc.includes('完成 2／5 節') && sc.includes('S1 ✅') && sc.includes('S3 ⬜') && sc.includes('58／100') && !sc.includes('老師評完才是最後成績'), '學生頁：網站 2／5 節、實機 S1 ✅ S2 ✅、成果發表 85、合計 58／100', sc.replace(/\s+/g, ' '));
  ok(!(await sp.textContent('#tabs')).includes('⭐'), '學生頁：五節小卡不顯示星星');
  await sp.waitForTimeout(900); A = await axe(sp); ok(!A.length, '♿ 學生 5016B 頁（雲端版成績表）axe 0', A.join('\n'));
  await sp.screenshot({ path: SHOTS + 'student_ard_score.png', fullPage: true });
  await sp.evaluate(() => localStorage.removeItem('__fakeAuthUser'));
  await sp.close(); }
await page.evaluate(() => localStorage.setItem('__fakeAuthUser', JSON.stringify({ uid: 'u-t', email: 'suyungsheng@mail.qfm.kh.edu.tw', emailVerified: true })));

console.log('🔁 切換學期');
await page.selectOption('#term', '11602');
await page.waitForURL(/term=11602/);
await page.waitForSelector('#app:not([hidden])', { timeout: 10000 });
ok((await page.$eval('[data-v="grid"]', b => b.getAttribute('aria-pressed'))) === 'true', '換學期後停在同一個功能（全班）');
await page.click('[data-v="grid"]');
await page.waitForSelector('#grid .t-card', { timeout: 10000 });
ok((await page.evaluate(() => CONFIG.TERM)) === '11602' && (await page.$eval('#grid .t-card[data-sid="1410101"] .st span', c => c.textContent)).startsWith('0/'), '11602：讀下學期設定、星數從 0 開始');

console.log('🎬 工作站成果（下學期廣告工作站）');
await page.click('[data-v="works"]');
await page.selectOption('#wk-src', 'ex:media/W1');
await page.click('#view details:first-of-type summary');
let wtxt = await page.textContent('#view');
ok(wtxt.includes('工作站成果') && wtxt.includes('主角') && wtxt.includes('陪我三年的水壺') && wtxt.includes('很輕、保溫一整天'), '作品檢視：W1 的主角、特色（工作站存在 extra 裡的內容）', wtxt.slice(0, 200));
const [dl3] = await Promise.all([page.waitForEvent('download'), page.click('#wk-dl')]);
ok(fs.readFileSync(await dl3.path(), 'utf8').includes('主角：陪我三年的水壺'), '工作站成果也能全部下載成 .txt');
await page.click('[data-v="grid"]'); await page.click('#grid .t-card[data-sid="1410101"]'); await page.waitForSelector('#d-body'); await page.click('[data-t="code"]');
ok((await page.textContent('#d-body')).includes('🎬 W1') && (await page.textContent('#d-body')).includes('想讓觀眾覺得'), '學生明細「程式與作品」：也看得到 W1');
A = await axe(page); ok(!A.length, '♿ 工作站成果 axe 0', A.join('\n'));
await page.click('#d-x');

console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
