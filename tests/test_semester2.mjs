// 📅 下學期整學期模擬（2026-12-10）：虛擬學生照 11602/config.js 的 WEEKS 從第 1 週走到第 18 週（瀏覽器時鐘真的跳到那一天）
//   一、本機版三個學生
//     🅰 準時生：每週照進度、全部滿星（工作站 W0～W5＝完成）→ 每週核對本週任務卡、膠囊零件、稱號、徽章、單元頁主線橫幅；封存典禮、總複習封條、學期尾聲
//     🅱 一般生：大多 2⭐ → 一樣能封存，稱號停在中間
//     🅲 落後生：一直晚 3 週 → 看闖關地圖對他顯示什麼
//   二、雲端版一班（假 Firebase＋照 firestore.rules 擋的模擬資料庫；同 test_cloud.mjs）
//     準時生、落後生每週用學校帳號登入、進度上傳 → 第 17 週老師打開教師端：全班星數、每週評分（基本分 60＋新增星 ×4）、可疑紀錄
//   關卡本身怎麼玩由各單元的測試負責（test_11602、11602b、labs2、media15…）；這裡用伺服器真的簽的收據把星星寫進去
//   ⚠️ 發現：測出來和設計可能不一樣、但不是程式錯誤的地方，印成「⚠️」，不算失敗
import { launch, BASE, SHOTS, gas } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const FAKE = fs.readFileSync(new URL('./fake_firebase.js', import.meta.url), 'utf8');
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
let bad = 0; const errors = [], notes = [];
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const note = (...m) => { notes.push(m.join(' ')); console.log('  ⚠️', ...m); };
const watch = p => { p.on('pageerror', e => errors.push(p.url().split('/').pop() + ': ' + e.message)); p.on('dialog', d => d.accept()); };
const page = await context.newPage(); watch(page);

await page.goto(BASE + '/11602/hub.html');
const C = await page.evaluate(() => ({ WEEKS: CONFIG.WEEKS, TERM_START: CONFIG.TERM_START, MODULES: CONFIG.MODULES, RANKS: CONFIG.RANKS }));
const MOD = id => /^[MAW]\d$/.test(id) ? 'media' : /^N\d+$/.test(id) ? 'network' : /^D\d$/.test(id) ? 'data' : /^T\d$/.test(id) ? 'sheet' : /^K\d$/.test(id) ? 'cipher' : /^S\d$/.test(id) ? 'arduino' : /^R\d$/.test(id) ? 'review' : null;
const isW = id => /^W\d$/.test(id);
const LAST = C.WEEKS[C.WEEKS.length - 1].w;
const week = w => C.WEEKS.find(x => x.w === w);
/* 第 w 週的星期三上午 10 點（台灣時間）；d＝0 是星期一 */
const at = (w, d = 2, h = 10) => { const t = new Date(C.TERM_START + 'T00:00:00+08:00'); t.setTime(t.getTime() + ((w - 1) * 7 + d) * 864e5 + h * 36e5); return t; };
const ymd = t => new Date(t.getTime() + 8 * 36e5).toISOString().slice(0, 10);
let WHO = null;
const rc = (mod, lv, stars) => gas.ctx.svReceipt({ term: '11602', who: WHO, mod, lv }, stars);
/* 一筆紀錄：計星關卡帶伺服器收據；工作站只記完成（和 media-studio.js 一樣，不計星、沒有收據）；5016B 每節完成＋星數 */
function recOf(id, stars) {
  const mod = MOD(id);
  if (isW(id)) return [mod, id, { done: true }];
  const r = rc(mod, id, stars);
  return [mod, id, Object.assign({ stars, rc: r.rc, ts: r.ts }, mod === 'arduino' ? { done: true } : {})];
}
const seed = (p, list) => p.evaluate(L => L.forEach(x => STORE.saveLevel(x[0], x[1], x[2])), list);
const levelsOfWeek = w => (week(w) || { levels: [] }).levels;
/* 稱號照 config.js：每個計星單元各算完成 %，再取平均（無條件捨去） */
const MODS = C.MODULES.filter(m => m.maxStars);
function expectRank(starsOf) {
  const pct = Math.floor(MODS.reduce((a, m) => a + Math.min(1, m.levels.reduce((s, id) => s + (starsOf[id] || 0), 0) / m.maxStars), 0) / MODS.length * 100);
  let r = C.RANKS[0]; C.RANKS.forEach(x => { if (pct >= x[0]) r = x; }); return { pct, rank: r[1] };
}
async function hub(p) { await p.goto(BASE + '/11602/hub.html'); await p.waitForSelector('#cap-hub', { timeout: 15000 }); await p.waitForTimeout(250); }
const H = p => p.evaluate(() => {
  const wk = document.querySelector('.wk'), cap = document.getElementById('cap-hub'), pct = document.getElementById('avg-pct');
  return { wkTitle: wk ? wk.querySelector('h2').textContent : '', wkChip: wk && wk.querySelector('.chip') ? wk.querySelector('.chip').textContent : '', wkText: wk ? wk.textContent : '',
    parts: (cap.querySelector('.chip').textContent.match(/(\d+) \/ 5/) || [])[1] | 0, on: [...cap.querySelectorAll('.cap-slot.on b')].map(b => b.textContent),
    capText: cap.textContent, rank: pct.closest('.center').firstElementChild.textContent, pct: parseInt(pct.textContent, 10),
    badges: HUB.badgesOn(),   /* 徽章 2026-12-12 起在浮動視窗 */ late: !!document.querySelector('.cap-late'), seal: !!cap.querySelector('[data-cap="seal"]') };
});
/* 主線橫幅（2026-12-11 單元五六整合，docs/25）：第 1～8 週單元四＝「第一部」；第 9～16 週照八章 —— 剛做完第 N 章，橫幅就換到第 N+1 章（最後停在第 8 章） */
const PAGE = { media: 'media.html', network: 'network.html', data: 'data.html', sheet: 'sheet.html', cipher: 'cipher.html' };
const bannerWant = w => week(w).ch ? '📡 第 ' + Math.min(8, week(w).ch + 1) + ' 章' : '第一部';

/* ═════════════ 一、本機版 ═════════════ */
console.log('🅰 準時生（本機版：每週照進度、全部滿星、工作站完成）');
WHO = { cls: '930', seat: '01', name: '準時生' };
await page.evaluate(w => { localStorage.clear(); localStorage.setItem('c116-profile', JSON.stringify(w)); }, WHO);
const rows = [], firstBadge = {}, starsA = {}, partWeek = {};
for (let w = 1; w <= LAST; w++) {
  await context.clock.setFixedTime(at(w));
  const L = levelsOfWeek(w);
  await hub(page);
  if (w === 1) {
    const h0 = await H(page);
    const pro = await page.evaluate(() => CAPSULE.story.prologue.join(''));
    ok(h0.capText.includes('序章') && h0.capText.includes('出發') && pro.includes('隨身碟') && pro.includes('是游標'), '第 1 週：闖關地圖的膠囊小卡有「出發」和「📜 序章」，序章含游標交棒（2026-12-12 起劇情在序章視窗）');
    ok(h0.wkTitle.includes('第 1 週') && h0.wkChip.includes('完成 0 / 4'), '第 1 週：本週任務卡「第 1 週」、完成 0 / 4', h0.wkTitle, h0.wkChip);
    await page.click('#cap-hub [data-cap="go"]');
  }
  await seed(page, L.map(id => recOf(id, 3)));
  L.forEach(id => { if (!isW(id)) starsA[id] = 3; });
  await hub(page);
  const h = await H(page), e = expectRank(starsA);
  h.on.forEach(x => { if (!partWeek[x]) partWeek[x] = w; }); h.badges.forEach(x => { if (!firstBadge[x]) firstBadge[x] = w; });
  rows.push({ w, ...h });
  ok(h.wkTitle.includes('第 ' + w + ' 週') && h.wkChip.includes(w === 5 ? 'W1、W2 完成，別忘了草稿' : '本週完成') && h.rank === e.rank && h.pct === e.pct,
    `第 ${w} 週：本週任務 ${L.join('、')} ✅；零件 ${h.parts}/5；${h.rank}（${h.pct}%）`, h.wkTitle, h.wkChip, e.rank, e.pct);
  /* 本週的頁面：主線橫幅是對的章（第 9 週起一週有好幾個頁面，看第一關的頁面） */
  const page1 = week(w).href ? week(w).href.split('#')[0] : PAGE[MOD(L[0])];
  await page.goto(BASE + '/11602/' + page1); await page.waitForSelector('#capsule details', { timeout: 15000 });
  const bt = await page.textContent('#capsule');
  ok(bt.includes(bannerWant(w)), `第 ${w} 週：${page1} 的主線橫幅是「${bannerWant(w)}」`, bt.slice(0, 80));
  if (week(w).ch && week(w).ch < 8) {   // 闖關地圖「下一步建議」照章節：下一章的第一關
    await hub(page); const nx = week(w + 1).levels[0];
    const ns = await page.$eval('#hub', e => (e.querySelector('#hub-nav .hub-go') || {}).textContent || '');   // 下一步建議 2026-12-12 起在路線列
    ok(ns.includes('第 ' + (week(w).ch + 1) + ' 章') && ns.includes(nx), `第 ${w} 週：下一步建議是第 ${week(w).ch + 1} 章的 ${nx}`, ns.slice(0, 90));
  }
}
console.log('  逐週：\n  | 週 | 本週任務 | 零件 | 裝上的零件 | 稱號 | 平均完成度 |\n  |---|---|---|---|---|---|\n' +
  rows.map(x => `  | ${x.w} | ${levelsOfWeek(x.w).join('、')} | ${x.parts}/5 | ${x.on.join('、')} | ${x.rank} | ${x.pct}% |`).join('\n'));
ok(partWeek['影像晶片'] === 8 && partWeek['全班統計表'] === 13 && partWeek['資料索引卡'] === 14 && partWeek['雲端通行證'] === 16 && partWeek['膠囊密碼鎖'] === 16,
  '零件時間點（八章，docs/25）：影像晶片第 8 週（W5 剪輯完成）、全班統計表第 13 週（T5）、資料索引卡第 14 週（D4）、雲端通行證第 16 週（N10）、膠囊密碼鎖第 16 週（N5、K6 選修不用做）', JSON.stringify(partWeek));
const order = C.RANKS.map(r => r[1]), rk = rows.map(r => r.rank);
ok(rk.every((r, i) => i === 0 || order.indexOf(r) >= order.indexOf(rk[i - 1])) && rk[LAST - 1] === order[order.length - 1], '稱號一路往上升，第 ' + LAST + ' 週是「' + order[order.length - 1] + '」',
  [...new Set(rk)].map(r => r + '（第 ' + (rk.indexOf(r) + 1) + ' 週）').join(' → '));
ok(firstBadge['起步'] === 1 && firstBadge['三星初體驗'] === 1 && firstBadge['準時完成'] === 1 && firstBadge['實驗家'] === 4 && firstBadge['挑戰王'] === 4 && firstBadge['單元制霸'] === 4 && firstBadge['動手做'] === 4 && firstBadge['全部制霸'] === LAST,
  '徽章時間點：起步、三星初體驗、準時完成第 1 週；實驗家、挑戰王、單元制霸、動手做（W0）第 4 週；全部制霸第 ' + LAST + ' 週', JSON.stringify(firstBadge));
/* 下學期主線徽章 9 個（capsule-story.js 的 badges；學年盤點 2-2） */
{ const want = { '廣告上映': 8, 'AI 好夥伴': 4, '上傳成功': 16, '網路全通': 16, '資料偵探': 14, '統計高手': 13, '密碼特務': 16, '膠囊封存': 16 };
  ok(Object.entries(want).every(([k, w]) => firstBadge[k] === w), '主線徽章時間點：AI 好夥伴第 4 週、廣告上映第 8 週、統計高手第 13 週、資料偵探第 14 週、上傳成功＋網路全通＋密碼特務＋膠囊封存第 16 週',
    JSON.stringify(Object.fromEntries(Object.keys(want).map(k => [k, firstBadge[k]])))); }
if (!firstBadge['手感發燙']) note('「🔥 手感發燙」（一次連對 8 題）要真的玩才拿得到，這裡用收據寫星星所以沒有；由 test_11602 等測試負責');
/* 選修 N5、K6：不做也能封存；做了星星也不算進總星數 */
{ await hub(page); const before = await page.$eval('#hub', e => (e.textContent.match(/總星數 (\d+) \/ (\d+)/) || []).slice(1).join('/'));
  await seed(page, [recOf('N5', 3), recOf('K6', 3)]); await hub(page);
  const after = await page.$eval('#hub', e => (e.textContent.match(/總星數 (\d+) \/ (\d+)/) || []).slice(1).join('/'));
  ok(before === '99/99' && after === '99/99', '選修 N5、K6：沒做也拿滿 99 / 99；做了 3⭐ 也不會變成 105', before, after);
  await page.goto(BASE + '/11602/unit6.html'); await page.waitForSelector('#ucards .ucard, #ucards a');
  ok((await page.textContent('body')).includes('42 / 42'), '單元六首頁：42 / 42（K6 選修的星不算）'); }
/* 封存典禮 */
await hub(page);
let h = await H(page);
ok(h.parts === 5 && h.seal, '第 ' + LAST + ' 週：零件 5 / 5，出現「🎓 舉行封存典禮」');
await page.click('#cap-hub [data-cap="seal"]'); await page.waitForSelector('.modal');
const fin = await page.textContent('.modal');
ok(fin.includes('2031') && fin.includes('畢業紀念機') && fin.includes('三年後見') && fin.includes('畢業快樂'), '封存典禮：2031 年打開、游標呼應、畢業快樂');
await page.screenshot({ path: SHOTS + 'semester2_sealed.png', fullPage: true });
await page.click('.modal [data-close]');
/* 番外：總複習三關 → 封存封條（加分收藏） */
await seed(page, ['R1', 'R2', 'R3'].map(id => recOf(id, 1)));
await hub(page); h = await H(page);
ok(h.on.includes('封存封條') && h.parts === 5 && h.badges.includes('封條收藏家') && h.badges.length === 17, '總複習 R1～R3 拿到 ⭐ → 🏷️ 封存封條亮（加分槽，零件還是 5 / 5）、徽章「封條收藏家」；徽章共 17／18（只差要真的玩的手感發燙）', h.badges.length);
/* 學期尾聲 */
await context.clock.setFixedTime(at(LAST + 1)); await hub(page); h = await H(page);
ok(h.wkTitle.includes('第 ' + (LAST + 1) + ' 週') && levelsOfWeek(LAST).every(id => h.wkText.includes(id)) && h.wkChip.includes('本週完成'), '第 ' + (LAST + 1) + ' 週（最後一週的下一週）：沿用第 ' + LAST + ' 週的任務（緩衝週）', h.wkTitle);
await context.clock.setFixedTime(at(LAST + 2)); await hub(page); h = await H(page);
ok(h.wkTitle.includes('學期尾聲') && h.wkText.includes('全部完成'), '第 ' + (LAST + 2) + ' 週：📅 學期尾聲「這學期的任務全部完成！」', h.wkTitle);

console.log('🅱 一般生（本機版：大多 2⭐）');
WHO = { cls: '930', seat: '02', name: '一般生' };
await page.evaluate(w => { localStorage.clear(); localStorage.setItem('c116-profile', JSON.stringify(w)); }, WHO);
const starsB = {};
for (let w = 1; w <= LAST; w++) {
  await context.clock.setFixedTime(at(w));
  await hub(page);
  if (w === 1) await page.click('#cap-hub [data-cap="go"]');
  await seed(page, levelsOfWeek(w).map(id => recOf(id, 2)));
  levelsOfWeek(w).forEach(id => { if (!isW(id)) starsB[id] = 2; });
}
await hub(page); h = await H(page);
const eB = expectRank(starsB);
ok(h.parts === 5 && h.seal, '一般生：每關有 ⭐ 就能裝零件 → 第 ' + LAST + ' 週一樣能舉行封存典禮');
ok(h.rank === eB.rank && h.pct === eB.pct && !h.badges.includes('三星初體驗') && !h.badges.includes('全部制霸') && h.badges.includes('膠囊封存') && !h.badges.includes('AI 好夥伴') && !h.badges.includes('網路全通'), `一般生：${h.rank}（${h.pct}%），有膠囊封存；沒有三星初體驗、全部制霸、AI 好夥伴、網路全通（要 3⭐）`, JSON.stringify(h.badges));

console.log('🅲 落後生（本機版：一直晚 3 週）');
WHO = { cls: '930', seat: '03', name: '落後生' };
await page.evaluate(w => { localStorage.clear(); localStorage.setItem('c116-profile', JSON.stringify(w)); }, WHO);
for (let w = 1; w <= LAST + 2; w++) {
  await context.clock.setFixedTime(at(w));
  if (w === 1) { await hub(page); await page.click('#cap-hub [data-cap="go"]'); }
  if (w > 3 && w - 3 <= LAST) await seed(page, levelsOfWeek(w - 3).map(id => recOf(id, 2)));
  if (w === 10) {
    await hub(page); h = await H(page);
    ok(h.wkTitle.includes('第 10 週') && h.wkChip.includes('完成 0 / ' + levelsOfWeek(10).length), '真實第 10 週（做到第 7 週）：本週任務卡顯示第 10 週 ' + levelsOfWeek(10).join('、') + '、完成 0 / ' + levelsOfWeek(10).length, h.wkTitle, h.wkChip);
    ok(h.parts === 0 && h.capText.includes('下一個零件') && h.capText.includes('影像晶片') && h.capText.includes('15 / 16 關'), '膠囊：0 / 5，下一個零件影像晶片（15 / 16 關，還差 W5）');
    if (!h.late && !/W5|N1|N2|N3/.test(h.wkText)) note('落後生在闖關地圖上只看到「這週」的任務（N4～N6）；前面沒做完的 W5、N1～N3 沒有地方提醒（上學期有「⏪ 還沒完成」，下學期沒有）。膠囊卡的「下一個零件 15 / 16 關」是唯一線索');
    await page.screenshot({ path: SHOTS + 'semester2_late_w10.png', fullPage: true });
  }
}
await hub(page); h = await H(page);
const left = levelsOfWeek(LAST);
ok(h.wkTitle.includes('學期尾聲') && left.every(id => h.wkText.includes(id)) && !levelsOfWeek(LAST - 1).some(id => h.wkText.includes(id + ' ')) && h.parts === 3 && !h.seal,
  '學期尾聲（第 ' + (LAST + 2) + ' 週，做到第 ' + (LAST - 1) + ' 週）：列出還沒完成的 ' + left.join('、') + '；零件 3 / 5（雲端通行證差 N10、密碼鎖差 K4、K5），還不能封存', h.wkTitle, h.parts);

/* ═════════════ 二、雲端版一班＋教師端 ═════════════ */
console.log('☁️ 雲端版：901 班兩位學生每週登入 → 第 ' + (LAST + 1) + ' 週老師看教師端');
const DB = {}, TEACHER = 'suyungsheng@mail.qfm.kh.edu.tw', DOMAIN = '@mail.qfm.kh.edu.tw';
let NOW = at(1);
const owner = (email, sid) => email === 'qfm' + sid + DOMAIN;
function allowed(op, path, email) {   // 照 shared/firestore.rules（同 test_cloud.mjs、test_teacher.mjs）
  const [col, id] = path.split('/'), T = email === TEACHER;
  if (col === 'roster') return op === 'get' ? (T || owner(email, id)) : T;
  if (/^1160[12]-config$/.test(col)) return T;
  const m = /^(1160[12])-progress$/.exec(col); if (!m) return false;
  if (op === 'get') return T || owner(email, id);
  if (op === 'list' || op === 'delete') return T;
  if (T) return true;
  const open = m[1] === '11601' ? NOW < new Date('2028-02-01T00:00:00Z') : NOW >= new Date('2028-02-01T00:00:00Z');
  return owner(email, id) && !!DB['roster/' + id] && open;
}
const fix = v => JSON.parse(JSON.stringify(v, (k, x) => x && x.__ts ? NOW.getTime() : x));
async function cloudCtx() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
  await ctx.route('**/__gas', route => route.fulfill({ status: 200, body: gas.post(route.request().postData() || ''), headers: { 'content-type': 'application/json' } }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, route => route.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css' } }));
  await ctx.exposeBinding('__fakeDb', (src, op, path, payload, email) => {
    if (!allowed(op, path, email)) return { error: 'permission-denied' };
    if (op === 'get') return { data: DB[path] ? JSON.parse(JSON.stringify(DB[path])) : null };
    if (op === 'set') { DB[path] = fix(payload); return {}; }
    if (op === 'delete') { delete DB[path]; return {}; }
    if (op === 'list') return { docs: Object.keys(DB).filter(k => k.startsWith(path + '/')).map(k => ({ id: k.split('/')[1], data: DB[k] })) };
    if (op === 'update') { if (!DB[path]) return { error: 'not-found' }; for (const [seg, val] of payload) { let o = DB[path]; for (let i = 0; i < seg.length - 1; i++) o = o[seg[i]] = (o[seg[i]] && typeof o[seg[i]] === 'object') ? o[seg[i]] : {}; o[seg[seg.length - 1]] = fix(val); } return {}; }
  });
  await ctx.addInitScript(FAKE);
  const p = await ctx.newPage(); watch(p);
  return { ctx, p };
}
const SIDS = { '1420101': ['901', '01', '雲端準時生'], '1420102': ['901', '02', '雲端落後生'] };
Object.entries(SIDS).forEach(([sid, [cls, seat, name]]) => { DB['roster/' + sid] = { cls, seat, name }; });
const stu = {};
for (const sid of Object.keys(SIDS)) stu[sid] = await cloudCtx();
const lag = { '1420101': 0, '1420102': 3 }, starsOfStu = { '1420101': 2, '1420102': 2 };
starsOfStu['1420101'] = 3;
const expectWeek = { '1420101': [], '1420102': [] }, expectStar = { '1420101': [], '1420102': [] };
for (let w = 1; w <= LAST; w++) {
  NOW = at(w);
  for (const sid of Object.keys(SIDS)) {
    const { ctx, p } = stu[sid], [cls, seat, name] = SIDS[sid];
    await ctx.clock.setFixedTime(at(w));
    await p.goto(BASE + '/11602/hub.html?cloud=fake');
    if (w === 1) {
      await p.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), 'qfm' + sid + DOMAIN);
      await p.waitForSelector('#g-login:not([disabled])', { timeout: 10000 }); await p.click('#g-login');
      await p.waitForSelector('.modal', { state: 'detached', timeout: 10000 });
    }
    await p.waitForSelector('#cap-hub', { timeout: 15000 });
    if (w === 1) await p.click('#cap-hub [data-cap="go"]');
    const src = w - lag[sid], L = src >= 1 ? levelsOfWeek(src) : [];
    WHO = { cls, seat, name };
    await seed(p, L.map(id => recOf(id, starsOfStu[sid])));
    await p.evaluate(() => window.__C116_CLOUD && window.__C116_CLOUD.flush());
    /* 下學期每週評分＝本週完成度（2026-12-10 老師決定）：60＋40 ×（這週新增的星＋這週完成的工作站 ×3）÷（本週任務關數 ×3） */
    const got = L.filter(id => !isW(id)).length * starsOfStu[sid] + 3 * L.filter(isW).length, full = levelsOfWeek(w).length * 3;
    expectWeek[sid].push(got > 0 ? Math.min(100, Math.round(60 + 40 * Math.min(1, got / full))) : 60);
    expectStar[sid].push((s => s > 0 ? Math.min(100, 60 + 4 * s) : 60)(L.filter(id => !isW(id)).length * starsOfStu[sid]));
  }
}
await stu['1420101'].p.waitForTimeout(500);
const dA = DB['11602-progress/1420101'], dC = DB['11602-progress/1420102'];
const cnt = d => Object.values((d && d.modules) || {}).reduce((a, m) => a + Object.values(m.levels || {}).reduce((s, r) => s + (r.stars || 0), 0), 0);
const totalA = MODS.reduce((a, m) => a + m.maxStars, 0);
ok(dA && cnt(dA) === totalA && Object.keys(dA.att || {}).length === LAST, `雲端：準時生 ${cnt(dA)}⭐ 都上傳到 11602-progress/1420101；出席 ${Object.keys((dA && dA.att) || {}).length} 天（每週登入一次）`);
ok(dA && dA.modules.media && dA.modules.media.levels.W5 && JSON.parse(dA.modules.media.levels.W5.x).done === true, '雲端：工作站 W5「完成」也上傳了');
/* 換一台電腦（新的瀏覽器）登入 → 拿回整學期進度、膠囊已封存 */
{
  const { ctx, p } = await cloudCtx();
  await ctx.clock.setFixedTime(at(LAST, 4)); NOW = at(LAST, 4);
  await p.goto(BASE + '/11602/hub.html?cloud=fake');
  await p.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), 'qfm1420101' + DOMAIN);
  await p.waitForSelector('#g-login:not([disabled])', { timeout: 10000 }); await p.click('#g-login');
  await p.waitForSelector('.modal', { state: 'detached', timeout: 10000 }); await p.waitForSelector('#cap-hub');
  await p.waitForTimeout(300);
  const hh = await H(p);
  ok(hh.parts === 5 && hh.rank === order[order.length - 1], '換一台電腦登入：雲端拿回整學期進度，零件 5 / 5、' + hh.rank);
  await ctx.close();
}

console.log('👩‍🏫 教師端（第 ' + (LAST + 1) + ' 週星期一）');
const P = gas.ctx.PropertiesService.getScriptProperties(); P.setProperty('TEACHER_KEY', 'SIMKEY116');
const T = await cloudCtx();
NOW = at(LAST + 1, 0); await T.ctx.clock.setFixedTime(at(LAST + 1, 0));
await T.p.goto(BASE + '/shared/teacher.html?term=11602&cloud=fake');
await T.p.evaluate(e => sessionStorage.setItem('__FAKE_NEXT_USER', JSON.stringify({ email: e })), TEACHER);
await T.p.waitForSelector('#btn-in:not([disabled])', { timeout: 10000 }); await T.p.click('#btn-in');
await T.p.waitForSelector('#grid .t-card', { timeout: 10000 });
const cards = await T.p.$$eval('#grid .t-card', L => L.map(c => c.textContent));
ok(cards.length === 2 && cards.some(c => c.includes('雲端準時生') && c.includes(totalA + '/')) && cards.some(c => c.includes('雲端落後生') && c.includes(cnt(dC) + '/'))   /* 教師端卡片 2026-12-11 起照 115 寫「★ 星數/滿分」 */, `全班卡片：準時生 ${totalA}⭐、落後生 ${cnt(dC)}⭐`, JSON.stringify(cards));
await T.p.screenshot({ path: SHOTS + 'semester2_teacher_grid.png', fullPage: true });
await T.p.click('[data-v="weekly"]'); await T.p.waitForSelector('#w-tab');
const wrows = await T.p.$$eval('#w-tab tbody tr', L => L.map(r => [...r.children].map(c => c.textContent.replace('·', ''))));
const head = await T.p.$$eval('#w-tab thead th', L => L.map(x => x.textContent));
const rowOf = name => wrows.find(r => r.join('').includes(name)).slice(2);
const A = rowOf('雲端準時生'), Cw = rowOf('雲端落後生');
ok(head.filter(x => /第\d+週/.test(x)).length === LAST + 1, '每週評分：第 1～' + (LAST + 1) + ' 週', head.filter(x => /第\d+週/.test(x)).length);
ok(await T.p.$eval('#w-mode', e => e.value) === 'done', '下學期預設計分方式：本週完成度');
{ await T.p.addScriptTag({ content: fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url).pathname, 'utf8') });
  const v = await T.p.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | ')));
  ok(!v.length, '♿ 每週評分（含計分方式選單）axe 0', v.join('\n')); }
ok(expectWeek['1420101'].every((v, k) => +A[k] === v) && A.slice(0, LAST).every(v => +v === 100), '準時生每週都是 100（工作站週也是）', A.slice(0, LAST).join(' '));
ok(expectWeek['1420102'].every((v, k) => +Cw[k] === v), '落後生：前 3 週只有上線 → 60；之後補做前面的關卡照完成度算', Cw.slice(0, LAST).join(' '));
ok(+A[LAST] === 0, '第 ' + (LAST + 1) + ' 週沒排任務、也沒上線 → 0（沒排任務的週只看出席）', A[LAST]);
console.log('  | 週 | ' + Array.from({ length: LAST }, (_, k) => k + 1).join(' | ') + ' |\n  | 準時生 | ' + A.slice(0, LAST).join(' | ') + ' |\n  | 落後生 | ' + Cw.slice(0, LAST).join(' | ') + ' |');
/* 還可以切回 115 的「每顆星加分」（上學期一直用這個） */
await T.p.selectOption('#w-mode', 'star'); await T.p.click('#w-go'); await T.p.waitForSelector('#w-per');
const A2 = (await T.p.$$eval('#w-tab tbody tr', L => L.map(r => [...r.children].map(c => c.textContent.replace('·', ''))))).find(r => r.join('').includes('雲端準時生')).slice(2);
ok(expectStar['1420101'].every((v, k) => +A2[k] === v), '切到「每顆星加分（115）」：準時生工作站週回到 60（舊算法）', A2.slice(0, LAST).join(' '));
await T.p.selectOption('#w-mode', 'done'); await T.p.click('#w-go'); await T.p.waitForSelector('#w-tab');
/* 可疑紀錄：所有星星都有對得上的收據；工作站沒有收據也不會被當成可疑 */
await T.p.click('[data-v="audit"]');
T.p.removeAllListeners('dialog'); T.p.once('dialog', d => d.accept('SIMKEY116'));
await T.p.click('#a-go');
await T.p.waitForFunction(() => /上次驗證/.test(document.querySelector('#view').textContent), null, { timeout: 20000 });
ok((await T.p.textContent('#view')).includes('都有對得上的收據'), '可疑紀錄：兩位學生整學期的星星都有對得上的收據（工作站只記完成、不會被當成可疑）');
await T.p.click('[data-v="grid"]'); await T.p.click('#grid .t-card[data-sid="1420101"]'); await T.p.waitForSelector('#d-body');
const det = await T.p.textContent('#d-body');
ok(det.includes('W5') && det.includes('✔ 完成'), '學生明細：工作站顯示「✔ 完成」');
await T.p.click('[data-t="wk"]');
const wk5 = await T.p.$$eval('#d-body tbody tr', L => L.map(r => r.textContent));
ok(wk5[4].includes('6／6') && wk5[4].includes('100') && wk5[5].includes('3／3'), '學生明細「每週」：第 5 週工作站 W1、W2 完成 6／6 → 100；第 6 週 3／3', wk5[4], wk5[5]);
await T.p.click('#d-x');

console.log('errors', errors);
if (notes.length) console.log('⚠️ 發現（不算失敗，給老師決定）：\n' + notes.map((n, i) => '  ' + (i + 1) + '. ' + n).join('\n'));
await browser.close();
console.log(bad ? '✘ ' + bad + ' 項失敗' : '✔ 全部通過');
process.exit(bad || errors.length ? 1 : 0);
