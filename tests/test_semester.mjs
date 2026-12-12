// 📅 上學期 20 週整合測試（docs/12「串起來」的最後一項）：三個虛擬學生從第 1 週走到第 20 週
//   🅰 準時生：每週照 config.js 的 WEEKS 做完、全部滿星；12 次任務在畫面上實際做完（quest_solver.mjs）
//   🅱 一般生：大多 2⭐、第 10 週買一個手機殼 → 第 13 週點數不夠換 256 GB 手機，用不換手機的方案過關
//   🅲 落後生：一直晚 3 週 → ⏪ 還沒完成、補做模式（② 只做 1 題）、故事週跟著進度走
// 每週核對 CAPSULE.phone() 的數值和 docs/13 第五、六節；最後印出逐週表（可以貼進 docs/13）
import { launch, BASE, SHOTS, gas, priv } from './harness.mjs';
import { solveVisit } from './quest_solver.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const QS = priv('11601/quest.js').QUESTS;
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

await page.goto(BASE + '/11601/hub.html');
const C = await page.evaluate(() => ({ WEEKS: CONFIG.WEEKS, TERM_START: CONFIG.TERM_START }));
const MOD = id => /^Q\d-\d$/.test(id) ? 'quest' : /^[xu]\d$/.test(id) ? 'digital' : /^P\d+$/.test(id) ? 'python' : /^G\d$/.test(id) ? 'platform' : 'arduino';
const dayOf = w => { const d = new Date(C.TERM_START + 'T12:00:00'); d.setDate(d.getDate() + (w - 1) * 7 + 2); return d.toISOString().slice(0, 10); };
const serverWeek = w => { const d = new Date(Date.now() - ((w - 1) * 7 + 2) * 864e5 + 8 * 36e5); gas.ctx.SV_ANS.quest.termStart = d.toISOString().slice(0, 10); };   // 伺服器的「今天」是第 w 週（補做模式用）
let WHO = null;
async function as(who) { WHO = who; await page.goto(BASE + '/11601/hub.html'); await page.evaluate(w => { localStorage.setItem('c116-profile', JSON.stringify(w)); }, who); }
const rc = (mod, lv, stars, extra) => { const r = gas.ctx.svReceipt({ term: '11601', who: WHO, mod, lv }, stars); return Object.assign({ stars, rc: r.rc, ts: r.ts }, extra ? { extra } : {}); };
const seed = (list) => page.evaluate(L => L.forEach(x => STORE.saveLevel(x[0], x[1], x[2])), list);
const D = () => page.evaluate(() => {
  const d = CAPSULE.phone(), K = CAPSULE.looks();
  return { week: d.week, rw: d.realWeek, free: Math.round(d.storage.free * 10) / 10, ram: Math.round(d.ram.used), crash: d.ram.crash, points: d.points, gb: d.storageGB,
    rec: Math.round(d.storage.cats.find(c => c.id === 'rec').mb * 10) / 10, photos: Math.round(d.storage.cats.find(c => c.id === 'photos').mb * 10) / 10,
    files: d.files.filter(x => x.ok).length, apps: d.apps.filter(x => x.ok).length, stk: d.stickers.filter(x => x.ok).length, qOk: d.quests.filter(x => x.ok).map(x => x.p.id),
    open: d.quests.filter(x => x.open && !x.ok).map(x => x.p.id), late: d.quests.filter(x => x.late && x.live).map(x => x.p.id), sealed: d.sealed,
    tree: d.tree.map(t => t.n), wps: K.wallpapers.filter(x => x.open).map(x => x.w.id) };
});
async function hub(w) { await page.goto(BASE + '/11601/hub.html?today=' + dayOf(w)); await page.waitForSelector('#cap-hub', { timeout: 15000 }); await page.waitForTimeout(300); }
const rank = () => page.$eval('#hub', h => (h.textContent.match(/(📱 手機新主人|💾 回憶收藏家|📦 App 小工匠|🛠️ 系統調校師|🧠 運算思維高手|🎓 畢業回憶守護者)/) || [])[1] || '');
const badgesOn = () => page.evaluate(() => HUB.badgesOn());   // 徽章 2026-12-12 起在浮動視窗
const week = w => C.WEEKS.find(x => x.w === w);

/* ═════════════ 🅰 準時生 ═════════════ */
console.log('🅰 準時生（每週照進度、全部滿星、任務在畫面上實際做）');
await as({ cls: '920', seat: '01', name: '準時生' });
const rows = [], firstWp = {}, firstBadge = {}, ranks = [];
for (let w = 1; w <= 20; w++) {
  serverWeek(w);
  const E = week(w), lv = E ? E.levels : [], quests = lv.filter(id => MOD(id) === 'quest');
  await seed(lv.filter(id => MOD(id) !== 'quest').map(id => [MOD(id), id, rc(MOD(id), id, 3)]));
  await hub(w);
  if (w === 1) { ok(!!(await page.$('#ph-name')), '第 1 週：序章請學生幫手機取名字'); await page.fill('#ph-name', '小橘'); await page.click('[data-cap="name-form"] button[type="submit"]'); await page.waitForSelector('#ph-name', { state: 'detached' }); }
  const before = await D();
  if (quests.length) ok(quests.every(id => before.open.includes(id)), `第 ${w} 週：這週的任務 ${quests.join('、')} 都開了（前置都在前面的週次）`, JSON.stringify(before.open));
  for (const id of quests) {
    const [q, n] = id.split('-');
    await page.goto(BASE + `/11601/quest.html?q=${q}&n=${n}&today=${dayOf(w)}`);
    await solveVisit(page, QS, q, +n, { decide: 'keep' });
  }
  await hub(w);
  const d = await D(), r = await rank(), b = await badgesOn();
  d.wps.forEach(x => { if (!firstWp[x]) firstWp[x] = w; }); b.forEach(x => { if (!firstBadge[x]) firstBadge[x] = w; }); ranks.push(r);
  rows.push({ w, ...d, rank: r });
  const want = C.WEEKS.filter(x => x.w <= w).pop().w;
  ok(d.week === want && !d.late.length && !(await page.$('.cap-late')), `第 ${w} 週：故事第 ${d.week} 週、沒有「⏪ 還沒完成」；剩 ${d.free} MB、RAM ${(d.ram / 1024).toFixed(1)} GB、${d.points} 點、${r}`);
}
const R = w => rows.find(x => x.w === w);
console.log('  逐週：\n  | 週 | 故事週 | 💾 剩下 MB | 🧠 RAM GB | 🪙 點 | 收集（檔/App/貼紙/任務） | 稱號 |\n  |---|---|---|---|---|---|---|\n' +
  rows.map(x => `  | ${x.w} | ${x.week} | ${x.free} | ${(x.ram / 1024).toFixed(1)} | ${x.points} | ${x.files}/${x.apps}/${x.stk}/${x.qOk.length} | ${x.rank} |`).join('\n'));
/* docs/13 第六節的 20 週表 */
ok(near(R(1).free, 1014, 15) && R(1).ram === 6656, '第 1 週：約 1,014 MB、RAM 6.5 GB（docs/13）', R(1).free, R(1).ram);
ok(near(R(6).free, 764, 5), '第 6 週：單元一四課都存進來 → 約 764 MB（2026-12-10 晚八章主線）', R(6).free);
ok(near(R(9).free, 614, 5) && near(R(10).ram / 1024, 6.8, 0.06) && !R(10).crash, '第 9 週（Q1 第 2 次）：約 614 MB；第 10 週開相機，G5 同一週學會關遊戲 → RAM 約 6.8 GB、沒有閃退', R(9).free, R(10).ram);
ok(near(R(12).free, 464, 5), '第 12 週：約 464 MB', R(12).free);
ok(near(R(13).free, 236, 5) && near(R(13).photos - R(12).photos, 178, 1), '第 13 週：Q1 存 1080p 壓縮照片 178 MB → 約 236 MB', R(13).free, (R(13).photos - R(12).photos).toFixed(1));
ok(R(14).gb === 128 && near(R(14).rec, 28.1 + 6.7, 0.2) && R(14).free > 2900 && near(R(14).ram / 1024, 7.1, 0.06) && !R(14).crash, '第 14 週：Q4 清除快取 3 GB、存 MP3 28.1 MB（錄音機另有 1-3 的校歌 6.7 MB）；RAM 約 7.1 GB、沒有閃退', R(14).free, R(14).rec, R(14).ram);
ok(near(R(13).points, 840, 30), '第 13 週點數（全部滿星）約 840', R(13).points);
ok(R(15).free === R(14).free, '第 14 週關掉自動下載 → 第 15 週起儲存空間不再減少', R(14).free, R(15).free);
ok(!R(14).sealed && R(15).sealed && R(20).qOk.length === 12 && R(20).tree.every(n => n === 4), '第 15 週：全部收集到（畢業紀念機；5016B 2026-12-10 移出主線，不用等第 16～20 週）；12 次任務、技能樹五枝都 4 節');
/* 稱號、徽章、桌布 */
const order = ['📱 手機新主人', '💾 回憶收藏家', '📦 App 小工匠', '🛠️ 系統調校師', '🧠 運算思維高手', '🎓 畢業回憶守護者'];
{ const first = r => ranks.indexOf(r) + 1, want = { '💾 回憶收藏家': 3, '📦 App 小工匠': 6, '🛠️ 系統調校師': 8, '🧠 運算思維高手': 12, '🎓 畢業回憶守護者': 15 };
  ok(Object.entries(want).every(([r, w]) => first(r) === w), '稱號門檻對齊八章（2026-12-10 晚，docs/24）：💾 第 3 週、📦 第 6 週、🛠️ 第 8 週、🧠 第 12 週、🎓 第 15 週', Object.keys(want).map(r => r + ' ' + first(r)).join('、')); }
ok(ranks.every((r, i) => i === 0 || order.indexOf(r) >= order.indexOf(ranks[i - 1])) && ranks[19] === '🎓 畢業回憶守護者', '稱號一路往上升，第 20 週是「🎓 畢業回憶守護者」', [...new Set(ranks)].map(r => r + '（第 ' + (ranks.indexOf(r) + 1) + ' 週）').join(' → '));
ok(firstWp.bits === 3 && firstWp.sunset === 6 && firstWp.code === 7 && firstWp.circuit === 8 && firstWp.guard === 15, '桌布解鎖：0 與 1 第 3 週、畢旅夕陽第 6 週、程式碼第 7 週、電路板第 8 週、畢業紀念機第 15 週（四條任務做完）', JSON.stringify(firstWp));
const main = ['回憶全收', 'App 滿格', '手機維修師', '照片管家', '倒數工程師', '留言牆版主', '錄音師', '技能樹開花'];
ok(main.every(x => firstBadge[x]) && !firstBadge['越挫越勇'], '主線徽章：8 個都拿到（準時生沒進過修復站，所以沒有「越挫越勇」）', JSON.stringify(firstBadge));
ok(firstBadge['回憶全收'] === 6 && firstBadge['照片管家'] === 13 && firstBadge['倒數工程師'] === 14 && firstBadge['錄音師'] === 14 && firstBadge['留言牆版主'] === 15 && firstBadge['技能樹開花'] === 15, '徽章時間點：回憶全收第 6 週、照片管家第 13 週、倒數工程師和錄音師第 14 週、留言牆版主和技能樹開花第 15 週');
await hub(15);
ok(!!(await page.$('[data-cap="seal"]')), '第 15 週：闖關地圖出現「🎓 看結局」');
await page.click('[data-cap="seal"]'); await page.waitForSelector('.modal');
ok((await page.textContent('.modal')).includes('畢業紀念機') && (await page.textContent('.modal')).includes('小橘'), '結局彈窗：畢業紀念機（用學生取的手機名字）');
await page.screenshot({ path: SHOTS + 'semester_a_end.png', fullPage: true });

/* ═════════════ 🅱 一般生 ═════════════ */
console.log('🅱 一般生（大多 2⭐、買一個手機殼）');
await as({ cls: '920', seat: '02', name: '一般生' });
const TREE1 = { dec: 1, pat: 1, abs: 1 }, TREE2 = { alg: 1, dbg: 0.5 };
for (let w = 1; w <= 12; w++) {
  const E = week(w); if (!E) continue;
  await seed(E.levels.map(id => MOD(id) === 'quest' ? ['quest', id, rc('quest', id, 1, id.endsWith('-1') ? { tree: TREE1 } : id.endsWith('-2') ? { tree: TREE2 } : { tree: { dbg: 0.5 } })] : [MOD(id), id, rc(MOD(id), id, 2)]));
  if (w === 10) {   // 第 10 週買一個手機殼
    await page.goto(BASE + '/11601/mypc.html#set'); await page.waitForSelector('#mp-look');
    await page.click('[data-cs="ocean"]'); await page.waitForSelector('.phone.cs-ocean');
  }
}
await seed(['G3', 'G4'].map(id => ['platform', id, rc('platform', id, 2)]));
serverWeek(13); await hub(13);
const b13 = await D();
ok(b13.points === 490, '第 13 週：一般生 54⭐ ＝ 540 點，買殼花 50 → 剩 490 點', b13.points);
await page.goto(BASE + `/11601/quest.html?q=Q1&n=3&today=${dayOf(13)}`);
await page.waitForSelector('#q-plan', { timeout: 20000 });
ok(!(await page.$('#q-up')) && (await page.textContent('#q-body')).includes('你有 490 點'), 'Q1 第 3 次：點數不夠換 256 GB 手機（要 600），按鈕上鎖並說明');
await page.goto(BASE + `/11601/quest.html?q=Q1&n=3&today=${dayOf(13)}`);
await solveVisit(page, QS, 'Q1', 3, { decide: 'keep' });
const b13b = await D();
ok(b13b.qOk.includes('Q1-3') && b13b.gb === 128 && near(b13b.photos - b13.photos, 178, 1), '不換手機：選 1080p 壓縮（178 MB）一樣過關', (b13b.photos - b13.photos).toFixed(1));

/* ═════════════ 🅲 落後生 ═════════════ */
console.log('🅲 落後生（一直晚 3 週）');
await as({ cls: '920', seat: '03', name: '落後生' });
for (let w = 1; w <= 3; w++) await seed(week(w).levels.map(id => MOD(id) === 'quest' ? ['quest', id, rc('quest', id, 1, { tree: TREE1 })] : [MOD(id), id, rc(MOD(id), id, 2)]));
serverWeek(8); await hub(8);
let c = await D();
const late = await page.$$eval('.cap-late-list li', l => l.map(x => x.textContent));
ok(c.week === 3 && c.rw === 8, '真實第 8 週、故事第 3 週（故事週跟著進度，不看日期）', c.week, c.rw);
ok(late.length === 3 && late[0].includes('Q3') && late[0].includes('⏪ 補做') && late[1].includes('Q4') && late[1].includes('⏪ 補做') && late[1].includes('1-3 快速檢核') && late[2].includes('Q1') && !late[2].includes('⏪ 補做'), '⏪ 還沒完成：Q3 第 1 次（晚 4 週 → 補做）、Q4 第 1 次（晚 2 週 → 補做、先完成 1-3）、Q1 第 1 次（晚 1 週）', JSON.stringify(late));
await seed(['x3', 'u3'].map(id => ['digital', id, rc('digital', id, 2)]));
await page.goto(BASE + `/11601/quest.html?q=Q4&n=1&today=${dayOf(8)}`);
await page.waitForSelector('.q-slot', { timeout: 20000 });
ok((await page.textContent('#q-main')).includes('補做模式'), '補完 1-3 去做 Q4 第 1 次 → 補做模式');
await solveVisit(page, QS, 'Q4', 1);
const r41 = await page.evaluate(() => STORE.level('quest', 'Q4-1'));
ok(r41.stars === 1 && r41.extra.makeup === 1 && r41.extra.hand.length === 1, 'Q4 第 1 次（補做）：一樣 1⭐，② 只做了 1 段錄音');
for (let w = 4; w <= 9; w++) { const E = week(w); await seed(E.levels.map(id => MOD(id) === 'quest' ? ['quest', id, rc('quest', id, 1, { tree: id.endsWith('-1') ? TREE1 : TREE2 })] : [MOD(id), id, rc(MOD(id), id, 2)])); }
serverWeek(12); await hub(12);
c = await D();
const late12 = await page.$$eval('.cap-late-list li', l => l.map(x => x.textContent));
ok(c.week === 9 && c.rw === 12 && c.late.join() === 'Q4-2' && late12.length === 1 && late12[0].includes('⏪ 補做') && c.open.includes('Q2-3') === false, '真實第 12 週、故事第 9 週：⏪ 還沒完成只有 Q4 第 2 次（晚 2 週 → 補做）；Q2 第 3 次還要先做第 2 次', JSON.stringify(c.late));
serverWeek(15); await hub(15);
c = await D();
const more = await page.$eval('.cap-late', s => s.textContent).catch(() => '');
ok(c.week === 9 && c.late.length === 5 && (await page.$$('.cap-late-list li')).length === 3 && more.includes('還有 2 件'), '真實第 15 週還停在第 9 週：晚了 5 件 → 只列 3 件，另外顯示「還有 2 件 → 看全部任務」', JSON.stringify(c.late));

console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
