// ☁️ 雲端版（Firebase）測試：用 tests/fake_firebase.js 假的 SDK＋這裡模擬的 Firestore（照 shared/firestore.rules 的規則擋）
//   學校 Google 帳號登入 → 名冊帶出身分 → 進度上傳 → 「還原卡」清掉這台電腦 → 再登入拿回來；不在名冊、非學校帳號、老師帳號、名冊管理頁
import { launch, BASE, SHOTS, gas, priv } from './harness.mjs';
import { solveVisit } from './quest_solver.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const FAKE = fs.readFileSync(new URL('./fake_firebase.js', import.meta.url), 'utf8');
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url).pathname, 'utf8');
async function axe(page) { await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | '))); }
const QS = priv('11601/quest.js').QUESTS;
const { browser, context } = await launch();
let bad = 0; const errors = [];
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };

/* ── 模擬的 Firestore（Node 這邊，換頁、清 localStorage 都還在）＋規則 ── */
const DB = {}, TEACHER = 'suyungsheng@mail.qfm.kh.edu.tw', DOMAIN = '@mail.qfm.kh.edu.tw';
const log = [];
const owner = (email, sid) => email === 'qfm' + sid + DOMAIN;
let NOW = new Date('2027-09-15T10:00:00+08:00');   // 學期鎖用的「伺服器時間」
function allowed(op, path, email) {
  const [col, id] = path.split('/'), T = email === TEACHER;
  if (col === 'roster') return op === 'get' ? (T || owner(email, id)) : T;
  const m = /^(1160[12])-progress$/.exec(col); if (!m) return false;
  if (op === 'get') return T || owner(email, id);
  if (op === 'list' || op === 'delete') return T;
  if (T) return true;
  const open = m[1] === '11601' ? NOW < new Date('2028-02-01T00:00:00Z') : NOW >= new Date('2028-02-01T00:00:00Z');
  return owner(email, id) && !!DB['roster/' + id] && open;
}
const fix = v => JSON.parse(JSON.stringify(v, (k, x) => x && x.__ts ? Date.now() : x));
await context.exposeBinding('__fakeDb', (src, op, path, payload, email) => {
  log.push([op, path, email]);
  if (!allowed(op, path, email)) return { error: 'permission-denied' };
  if (op === 'get') return { data: DB[path] ? JSON.parse(JSON.stringify(DB[path])) : null };
  if (op === 'set') { DB[path] = fix(payload); return {}; }
  if (op === 'delete') { delete DB[path]; return {}; }
  if (op === 'list') return { docs: Object.keys(DB).filter(k => k.startsWith(path + '/')).map(k => ({ id: k.split('/')[1], data: DB[k] })) };
  if (op === 'update') {
    if (!DB[path]) return { error: 'not-found' };
    for (const [seg, val] of payload) { let o = DB[path]; for (let i = 0; i < seg.length - 1; i++) o = o[seg[i]] = (o[seg[i]] && typeof o[seg[i]] === 'object') ? o[seg[i]] : {}; o[seg[seg.length - 1]] = fix(val); }
    // Firestore 不收「陣列裡面直接放陣列」：模擬真的 SDK 會丟的錯
    const nested = v => Array.isArray(v) ? v.some(x => Array.isArray(x) || nested(x)) : (v && typeof v === 'object' ? Object.values(v).some(nested) : false);
    if (nested(DB[path])) return { error: 'invalid-argument' };
    return {};
  }
});
await context.addInitScript(FAKE);
const page = await context.newPage();
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/permission|Failed to load resource/.test(m.text())) errors.push(m.text()); });
const nextUser = email => page.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), email);
const flush = () => page.evaluate(() => window.__C116_CLOUD && window.__C116_CLOUD.flush());
const reboot = () => page.evaluate(() => { localStorage.clear(); });   // 還原卡：瀏覽器資料全部清掉（sessionStorage 的測試設定留著）
async function signIn(email) {
  await nextUser(email);
  await page.waitForSelector('#g-login:not([disabled])', { timeout: 10000 });
  await page.click('#g-login');
}
DB['roster/1410101'] = { cls: '901', seat: '01', name: '王小明' };
DB['roster/1410102'] = { cls: '901', seat: '02', name: '李小華' };

console.log('☁️ 登入');
await page.goto(BASE + '/11601/hub.html?cloud=fake');
await page.waitForSelector('#g-login', { timeout: 10000 });
ok(!(await page.$('#login-form')) && (await page.textContent('.modal')).includes('qfm＋學號'), '雲端版：登入畫面是學校 Google 帳號，沒有班級座號姓名欄位');
await page.waitForSelector('#g-login:not([disabled])');
let A = await axe(page); ok(!A.length, '♿ 登入畫面 axe 0', A.join('\n'));
await signIn('someone@gmail.com');
await page.waitForFunction(() => /請用學校的帳號/.test(document.querySelector('#login-err').textContent), null, { timeout: 8000 });
ok(true, '不是學校帳號 → 擋下並說明');
await signIn('qfm1419999' + DOMAIN);
await page.waitForFunction(() => /名冊裡還沒有你的學號（1419999）/.test(document.querySelector('#login-err').textContent), null, { timeout: 8000 });
ok(true, '不在名冊 → 擋下並說明「請跟老師說」');
await signIn('qfm1410101' + DOMAIN);
await page.waitForSelector('.modal', { state: 'detached', timeout: 10000 });
await page.waitForSelector('#hub');
let me = await page.evaluate(() => STORE.me());
ok(me.sid === '1410101' && me.cls === '901' && me.seat === '01' && me.name === '王小明', '名冊帶出 901 班 01 號 王小明', JSON.stringify(me));
ok((await page.textContent('#hub')).includes('王小明，歡迎回來'), '闖關地圖：王小明，歡迎回來');
ok(!(await page.$('#btn-export')) && !(await page.$('#file-import')) && (await page.textContent('#cloud-note')).includes('雲端'), '闖關地圖：沒有下載／匯入進度，改成「☁️ 進度存在雲端」');
ok(!!DB['11601-progress/1410101'] && DB['11601-progress/1410101'].sid === '1410101', '第一次登入：建立 11601-progress/1410101');
await page.screenshot({ path: SHOTS + 'cloud_hub.png' });

console.log('☁️ 進度上傳');
// 序章取名字（草稿）＋兩關有收據的星星
await page.fill('#ph-name', '小橘'); await page.click('[data-cap="name-form"] button[type="submit"]');
const who = { cls: '901', seat: '01', name: '王小明' };
const rc = (mod, lv, st) => { const r = gas.ctx.svReceipt({ term: '11601', who, mod, lv }, st); return { stars: st, rc: r.rc, ts: r.ts }; };
await page.evaluate(L => L.forEach(x => STORE.saveLevel(x[0], x[1], x[2])), [['digital', 'x1', rc('digital', 'x1', 3)], ['digital', 'u1', rc('digital', 'u1', 2)]]);
await page.waitForTimeout(1500);
let P = DB['11601-progress/1410101'];
ok(P.modules.digital.levels.x1.stars === 3 && P.modules.digital.levels.x1.rc && JSON.parse(P.modules.digital.levels.x1.x).stars === 3, '過關紀錄 1 秒內上傳（stars、收據 rc、完整紀錄 x）');
ok(JSON.parse(P.modules.digital.levels.x1.x).sa.length === 3 && P.att && Object.keys(P.att).length === 1 && P.now && /11601\/hub\.html/.test(P.now.p), '教師端用的資料：每顆星的時間 sa、今天出席 att、現在在哪一頁 now', JSON.stringify({ att: P.att, now: P.now }));
await flush();
P = DB['11601-progress/1410101'];
ok(P.drafts['phone-name'] && P.drafts['phone-name'].v === '小橘' && P.drafts['cap-seen-prologue'], '草稿上傳：手機名字、看過序章');

console.log('☁️ 跨單元任務（雲端版照樣要伺服器收據）');
await page.goto(BASE + '/11601/quest.html?q=Q2&n=1&cloud=fake');
await solveVisit(page, QS, 'Q2', 1);
await page.waitForTimeout(1500);
P = DB['11601-progress/1410101'];
ok(P.modules.quest && P.modules.quest.levels['Q2-1'] && P.modules.quest.levels['Q2-1'].stars === 1 && P.modules.quest.levels['Q2-1'].rc, 'Q2 第 1 次做完：任務收據上傳（extra 裡的陣列包在 x 裡，Firestore 收得下）');

console.log('☁️ 還原卡：重開機後再登入');
await reboot();
await page.goto(BASE + '/11601/hub.html?cloud=fake');
await page.waitForSelector('#g-login', { timeout: 10000 });
ok(!(await page.evaluate(() => STORE.me())), '重開機後：這台電腦沒有身分，要重新登入');
await signIn('qfm1410101' + DOMAIN);
await page.waitForSelector('.modal', { state: 'detached', timeout: 10000 });
await page.waitForFunction(() => STORE.level('digital', 'x1') && STORE.level('quest', 'Q2-1'), null, { timeout: 8000 });
const back = await page.evaluate(() => ({ x1: STORE.level('digital', 'x1'), q: STORE.level('quest', 'Q2-1'), name: CAPSULE.phone().name }));
ok(back.x1.stars === 3 && back.x1.rc && back.q.stars === 1 && Array.isArray(back.q.extra && back.q.extra.hand), '星星、收據、任務紀錄（含 extra）都拿回來了');
ok(back.name === '小橘' && !(await page.$('#ph-name')), '手機名字回來了、序章不會再問一次');

console.log('☁️ 合併：這台電腦和雲端各有一份');
// 雲端：x1 3⭐、u1 2⭐；這台電腦：u1 改成 3⭐（新收據）→ 上傳；雲端另外多一關 x2（例如在另一台電腦做的）→ 拿下來
DB['11601-progress/1410101'].modules.digital.levels.x2 = { stars: 2, x: JSON.stringify(rc('digital', 'x2', 2)) };
await page.evaluate(r => STORE.saveLevel('digital', 'u1', r), rc('digital', 'u1', 3));
await page.waitForTimeout(1500);
await page.reload(); await page.waitForSelector('#hub');
await page.waitForFunction(() => STORE.level('digital', 'x2'), null, { timeout: 8000 });
ok(DB['11601-progress/1410101'].modules.digital.levels.u1.stars === 3 && (await page.evaluate(() => STORE.level('digital', 'x2').stars)) === 2, '這台電腦新的 3⭐ 傳上去、別台電腦做的 x2 拿下來');
// 雲端比較差的舊紀錄不會蓋掉這台電腦比較好的
DB['11601-progress/1410101'].modules.digital.levels.x1 = { stars: 1, x: JSON.stringify(rc('digital', 'x1', 1)) };
await page.reload(); await page.waitForSelector('#hub'); await page.waitForTimeout(1500);
ok((await page.evaluate(() => STORE.level('digital', 'x1').stars)) === 3 && DB['11601-progress/1410101'].modules.digital.levels.x1.stars === 3, '星星只會變多：雲端舊的 1⭐ 不會蓋掉 3⭐，還會被補回 3⭐');

console.log('☁️ 登出、換人');
ok(!(await page.$('#btn-logout')), '學生端沒有登出按鈕（2026-12-12 老師）');
await page.evaluate(() => { STORE.logout(); UI.requireLogin(() => HUB.render()); });   // 換人：直接呼叫（畫面上不提供）
await page.waitForSelector('#g-login', { timeout: 10000 });
ok(!(await page.evaluate(() => STORE.me())), '登出：身分清掉、回到登入畫面');
await signIn('qfm1410102' + DOMAIN);
await page.waitForSelector('.modal', { state: 'detached', timeout: 10000 });
me = await page.evaluate(() => STORE.me());
ok(me.name === '李小華' && !(await page.evaluate(() => STORE.level('digital', 'x1'))), '換李小華：看不到王小明的進度');

console.log('☁️ 規則：不能寫別人的、學期鎖');
const denied = await page.evaluate(async () => { const F = window.__C116_FAKE_FB; try { await F.updateDoc(F.doc(null, '11601-progress', '1410101'), new F.FieldPath('modules', 'digital', 'levels', 'x9'), { stars: 3 }); return 'ok'; } catch (e) { return e.code; } });
ok(denied === 'permission-denied', '李小華寫王小明的進度 → permission-denied');
NOW = new Date('2028-02-03T10:00:00+08:00');
await page.evaluate(() => STORE.saveLevel('digital', 'x3', { stars: 2 }));
await page.waitForTimeout(1500);
ok(!(DB['11601-progress/1410102'].modules.digital && DB['11601-progress/1410102'].modules.digital.levels.x3) && (await page.evaluate(() => !!(STORE.cloudMode() && JSON.parse(localStorage.getItem('c116-11601-pending-901-02') || '[]').includes('lv|digital|x3')))), '下學期才寫上學期 → 擋下（學期鎖），這台電腦還留著待上傳');
NOW = new Date('2027-09-15T10:00:00+08:00');

console.log('☁️ 老師帳號＝測試學生');
await page.evaluate(() => { localStorage.clear(); });
await page.goto(BASE + '/11601/hub.html?cloud=fake');
await signIn(TEACHER);
await page.waitForSelector('.modal', { state: 'detached', timeout: 10000 });
me = await page.evaluate(() => STORE.me());
ok(me.teacher && me.name.includes('老師') && !!DB['11601-progress/teacher'], '老師登入：測試身分「老師（測試）」，進度存 11601-progress/teacher');

console.log('☁️ 下學期也是同一套');
await page.goto(BASE + '/11602/hub.html?cloud=fake');
await page.waitForSelector('#hub', { timeout: 10000 });
await page.waitForFunction(() => STORE.cloudState() === 'in', null, { timeout: 8000 });
ok(!!DB['11602-progress/teacher'] && (await page.textContent('#hub')).includes('老師（測試）'), '11602 闖關地圖：同一個登入，進度存 11602-progress');

console.log('👥 名冊管理頁');
await page.goto(BASE + '/shared/roster.html?cloud=fake');
await page.waitForSelector('#sec-list:not([hidden])', { timeout: 10000 });
ok((await page.textContent('#count')).includes('2 人'), '老師已登入：看到名冊 2 人');
await page.fill('#bulk', '1410103,902,3,張小美\n1410104\t902\t4\t陳大文\n141010,902,5,錯誤');
await page.click('#btn-check');
ok((await page.textContent('#check')).includes('學號要 7 位數字') && await page.$eval('#btn-save', b => b.disabled), '格式錯的行會指出來，不能寫入');
await page.fill('#bulk', '1410103,902,3,張小美\n1410104\t902\t4\t陳大文\n1410101,901,1,王小明');
await page.click('#btn-check');
ok((await page.textContent('#check')).includes('新增 2、更新 1'), '檢查：新增 2、更新 1（Excel 複製的 Tab 也可以）');
await page.click('#btn-save');
await page.waitForFunction(() => /4 人/.test(document.querySelector('#count').textContent), null, { timeout: 8000 });
ok(DB['roster/1410104'].seat === '04' && DB['roster/1410104'].name === '陳大文', '寫入名冊：座號補 0');
await page.screenshot({ path: SHOTS + 'cloud_roster.png', fullPage: true });
A = await axe(page); ok(!A.length, '♿ 名冊管理頁 axe 0', A.join('\n'));
await page.click('#btn-out');
await nextUser('qfm1410101' + DOMAIN);
await page.click('#btn-in');
await page.waitForFunction(() => /只有老師帳號/.test(document.querySelector('#msg').textContent), null, { timeout: 8000 });
ok(await page.$eval('#sec-list', s => s.hidden), '學生帳號開名冊頁：只看到「只有老師帳號能用」');

console.log('📴 本機版不受影響');
await page.goto(BASE + '/11601/hub.html?cloud=off');
await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForSelector('#login-form', { timeout: 10000 });
ok(await page.evaluate(() => STORE.cloudMode() === ''), 'localhost 預設本機版：班級座號姓名的登入表單');

console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
