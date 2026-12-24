// 📡 下學期八章主線（docs/25，2026-12-11）：網路世界是第 9～16 週的主軸、單元六穿插、依序開放
//   一、設定一致：WEEKS 第 9～16 週 ch＝劇本 arcs、每一關都有 gates／膠囊的問題、網路世界不上鎖
//   二、單元四還沒做完：橫幅、下一步建議照原本（第二部、單元四）
//   三、單元四做完：闖關地圖主線卡＋下一步建議照章節、本週任務每一關各自連結、四個頁面的橫幅「📡 第 N 章」
//   四、單元六依序開放：資料偵探、試算表（shared/sheet.js 新的 gates）、密碼特務；#關卡 連結鎖住時回選單；備課模式全開
//   五、每關上方「📡 膠囊的問題（第 N 章）」（cardgame、sheet 的 opts.note）；axe
import { launch, login, BASE, SHOTS } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url).pathname, 'utf8');
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(page.url().split('/').pop() + ': ' + e.message));
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
async function axe() { await page.waitForTimeout(500); await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | '))); }
const seed = (mod, ids, s) => page.evaluate(([m, L, st]) => L.forEach(id => STORE.saveLevel(m, id, st)), [mod, ids, s]);
const L = (p, a, b) => Array.from({ length: b - a + 1 }, (_, k) => p + (a + k));
const go = async (pg, sel) => { await page.goto(BASE + '/11602/' + pg); await page.waitForSelector(sel || '#capsule details', { timeout: 15000 }); await page.waitForTimeout(150); };
const cards = () => page.$$eval('.lvcard', B => B.map(b => ({ locked: b.classList.contains('locked'), t: b.textContent })));

/* ── 一、設定一致 ── */
console.log('一、設定');
await page.goto(BASE + '/11602/hub.html'); await login(page, '930', '9', '八章生');
const D = await page.evaluate(() => ({ W: CONFIG.WEEKS, M: CONFIG.MODULES, S: { arcs: CAPSULE_STORY.arcs, notes: CAPSULE_STORY.notes, lvNames: CAPSULE_STORY.lvNames, arcFrom: CAPSULE_STORY.arcFrom } }));
const W9 = D.W.filter(w => w.w >= 9);
ok(W9.length === 8 && W9.every((w, k) => w.ch === k + 1 && !w.href), '第 9～16 週＝第 1～8 章（寫 ch、不寫 href）', W9.map(w => w.w + ':' + w.ch).join(' '));
ok(D.S.arcs.length === 8 && D.S.arcs.every(a => { const w = W9[a.n - 1]; return a.w[0] === w.w && JSON.stringify(a.items.map(x => x[1])) === JSON.stringify(w.levels); }), '劇本 arcs 和 WEEKS 對得上（週次、關卡）');
const u6 = D.M.find(m => m.id === 'unit6'), net = D.M.find(m => m.id === 'network');
const allU6 = u6.parts.flatMap(p => p.levels).concat(u6.optional || []);
ok(allU6.every(id => u6.parts.some(p => p.gates && p.gates[id])) && !net.gates && !(net.parts || []).some(p => p.gates), '單元六每一關都有前置條件（含 K6 選修）；網路世界不上鎖', allU6.join(','));
ok(allU6.every(id => D.S.notes[id] && D.S.notes[id].q) && Object.keys(D.S.lvNames).length === 41, '單元六每一關都有「膠囊的問題」；下學期 41 關都有短名（2026-12-24 補單元四 16 關）');
{ const where = {}; D.S.arcs.forEach(a => a.items.forEach(x => { where[x[1]] = a.n; }));
  ok(u6.parts.every(p => Object.entries(p.gates).every(([id, g]) => !where[id] || g.ch === '第 ' + where[id] + ' 章')), 'gates 的「第 N 章」和那一關所在的章一致');
  ok(Object.entries(D.S.notes).every(([id, n]) => !where[id] || n.ch === where[id]), '膠囊的問題的章和那一關所在的章一致'); }

/* ── 二、單元四還沒做完 ── */
console.log('二、單元四還沒做完');
await page.evaluate(() => STORE.draft('cap-seen-prologue', '1'));
await go('network.html');
let bt = await page.textContent('#capsule');
ok(bt.includes('第二部') && bt.includes('把膠囊送上雲端') && !bt.includes('📡 第 1 章'), '網路世界橫幅：第二部（還沒開始走八章）');
await page.goto(BASE + '/11602/hub.html?today=2028-02-16'); await page.waitForSelector('#cap-hub');
ok((await page.textContent('#hub')).includes('下一步建議：單元四') && !(await page.textContent('#cap-hub')).includes('膠囊上傳之旅 · 第'), '下一步建議照單元（單元四），主線卡沒有章節');

/* ── 三、單元四做完 ── */
console.log('三、單元四做完 → 第 1 章');
await seed('media', [...L('M', 1, 4), ...L('A', 1, 6)], { stars: 3 }); await seed('media', L('W', 0, 5), { done: true });
await page.goto(BASE + '/11602/hub.html?today=2028-04-12'); await page.waitForSelector('#cap-hub');   // 第 9 週
// 2026-12-12 起八章在路線列的「主線八章」浮動視窗（闖關地圖只放目前要完成的任務）
await page.click('[data-pop="ch"]'); await page.waitForSelector('.modal .ch-card.now');
let card = await page.textContent('.modal .ch-map');
const nowCh = await page.textContent('.modal .ch-card.now');
await page.keyboard.press('Escape'); await page.waitForTimeout(150);
ok(card.includes('膠囊上傳之旅') && nowCh.includes('第 1 章') && nowCh.includes('膠囊出發') && nowCh.includes('N1 網路的範圍與設備') && nowCh.includes('D1 大數據與資訊'), '主線八章視窗：📡 膠囊上傳之旅，目前第 1 章 膠囊出發（N1、N2、D1）');
const hubTxt = await page.textContent('#hub');
ok(hubTxt.includes('下一步建議：第 1 章「膠囊出發」：📡 N1'), '下一步建議照章節：第 1 章的 N1', (hubTxt.match(/下一步建議：[^—]*/) || [''])[0]);
const wk = await page.$$eval('.wk a.wk-i', a => a.map(x => x.getAttribute('href') + ' ' + x.textContent.trim()));
ok(wk.some(x => x.startsWith('network.html#N1')) && wk.some(x => x.startsWith('network.html#N2')) && wk.some(x => x.startsWith('data.html#D1 ') && x.includes('大數據與資訊')), '📅 第 9 週：每一關各自連到自己的頁面（N1、N2 → 網路世界、D1 → 資料偵探）', JSON.stringify(wk));
const hrefs = await page.evaluate(() => ['network/N9', 'data/D2', 'sheet/T4', 'cipher/K3'].map(x => CAPSULE.href(x.split('/')[0], x.split('/')[1], '')));
ok(hrefs.join() === 'network.html#N9,data.html#D2,sheet.html#T4,cipher.html#K3', 'CAPSULE.href 找得到單元六的頁面、帶 #關卡', hrefs.join());
let A = await axe(); ok(!A.length, '♿ 闖關地圖（八章）axe 0', A.join('\n'));
await page.screenshot({ path: SHOTS + 'arcs2_hub_ch1.png', fullPage: true });
await go('network.html');
bt = await page.textContent('#capsule');
ok(bt.includes('📡 第 1 章') && bt.includes('膠囊出發') && bt.includes('完成 0／3'), '網路世界橫幅：📡 第 1 章、完成 0／3');
ok(await page.$$eval('#capsule .ph-arc-list li.hi', L => L.length === 2 && L.every(e => e.textContent.includes('N'))), '橫幅：這一頁的關卡（N1、N2）加粗');
ok(await page.$$eval('.lvcard', B => B.length === 10 && B.every(b => !b.classList.contains('locked'))), '網路世界十關都開著（主軸不上鎖）');
ok((await page.textContent('.lvcard[data-i="0"]')).includes('第 1 章 · 第 1 站') && (await page.textContent('.lvcard[data-i="8"]')).includes('第 5 章 · 第 9 站'), '關卡卡片：第 N 章 · 第 M 站');
await page.screenshot({ path: SHOTS + 'arcs2_network_ch1.png' });

/* ── 四、依序開放 ── */
console.log('四、單元六依序開放');
await go('data.html');
let C = await cards();
ok(C.every(c => c.locked) && C[0].t.includes('第 1 章：先完成 N1 網路的範圍與設備（0／1⭐）') && C[2].t.includes('第 2 章：先完成 N3'), '資料偵探：四關都鎖住，D1 寫「第 1 章：先完成 N1（0／1⭐）」', C[0].t.slice(-30));
ok((await page.textContent('#app')).includes('跟著📡膠囊上傳之旅依序開放'), '選單寫「跟著📡膠囊上傳之旅依序開放」');
await go('data.html?r=1#D1', '.lvcard');
ok(!(await page.$('.learn')), '#D1 鎖住時直接回選單（不能用網址跳關）');
await seed('network', ['N1', 'N2'], { stars: 1 });
await go('data.html');
C = await cards();
ok(!C[0].locked && C[1].locked && C[2].locked && C[3].locked, 'N1 拿到 ⭐ → D1 開了，D2～D4 還鎖著');
bt = await page.textContent('#capsule');
ok(bt.includes('📡 第 1 章') && bt.includes('完成 2／3') && await page.$$eval('#capsule .ph-arc-list li.hi', L => L.length === 1 && L[0].textContent.includes('D1')), '資料偵探橫幅：第 1 章、完成 2／3、D1 加粗');
await page.click('.lvcard[data-i="0"]'); await page.waitForSelector('.learn');
let note = await page.textContent('#app .cap-note');
ok(note.includes('📡 膠囊的問題（第 1 章 🚀 膠囊出發）') && note.includes('數位足跡'), '概念小卡上方：📡 膠囊的問題（第 1 章 🚀 膠囊出發）');
A = await axe(); ok(!A.length, '♿ 資料偵探概念小卡（膠囊的問題）axe 0', A.join('\n'));
await page.screenshot({ path: SHOTS + 'arcs2_data_note.png' });
await seed('data', ['D1'], { stars: 1 });
await go('data.html');
bt = await page.textContent('#capsule');
ok(bt.includes('📡 第 2 章') && bt.includes('太大了，傳不動'), '第 1 章做完 → 橫幅換到第 2 章');

/* 試算表（shared/sheet.js 的 gates） */
await go('sheet.html');
C = await cards();
ok(C.length === 5 && C.every(c => c.locked) && C[0].t.includes('第 4 章：先完成 D2 資料清潔隊（0／1⭐）') && C[3].t.includes('第 5 章：先完成 N9 網速計算機（0／1⭐）'), '試算表：五關都鎖住（T1～T3 等 D2、T4、T5 等 N9）', C[0].t.slice(-25), C[3].t.slice(-25));
await go('sheet.html?r=1#T1', '.lvcard');
ok(!(await page.$('#fx')), '#T1 鎖住時直接回選單');
await seed('network', ['N3', 'N4', 'N6'], { stars: 1 }); await seed('data', ['D3', 'D2'], { stars: 1 });
await go('sheet.html');
C = await cards();
ok(!C[0].locked && !C[1].locked && !C[2].locked && C[3].locked && C[4].locked, 'D2 拿到 ⭐ → T1～T3 開了，T4、T5 還鎖著');
bt = await page.textContent('#capsule');
ok(bt.includes('📡 第 4 章') && bt.includes('全班膠囊清單') && await page.$$eval('#capsule .ph-arc-list li.hi', L => L.length === 3), '試算表橫幅：第 4 章、T1～T3 加粗');
await page.click('.lvcard[data-i="0"]'); await page.waitForSelector('#fx');
note = await page.textContent('#app .cap-note');
ok(note.includes('📡 膠囊的問題（第 4 章 📊 全班膠囊清單）') && note.includes('畢旅零用錢'), '試算表關卡上方：📡 膠囊的問題（第 4 章）');
await page.click('td[data-ref]'); await page.waitForTimeout(100);
ok(await page.$('#app .cap-note'), '點格子重畫後，膠囊的問題還在');
A = await axe(); ok(!A.length, '♿ 試算表關卡（膠囊的問題）axe 0', A.join('\n'));
await page.screenshot({ path: SHOTS + 'arcs2_sheet_note.png' });
await seed('network', ['N9'], { stars: 1 });
await go('sheet.html?r=2#T4', '#app .cap-note');   // 換網址參數：只改 # 不會重新載入
ok((await page.textContent('#app .cap-note')).includes('第 5 章'), 'N9 拿到 ⭐ → #T4 直接打開，膠囊的問題是第 5 章', await page.textContent('#app .cap-note'));

/* 密碼特務：K1 等 D4、之後照原本上一關 2⭐ */
await go('cipher.html');
C = await cards();
ok(C.every(c => c.locked) && C[0].t.includes('第 7 章：先完成 D4 密碼特務入門（0／1⭐）') && C[1].t.includes('第 7 章：先完成 K1 字母編號站（0／2⭐）'), '密碼特務：K1 寫「第 7 章：先完成 D4」、K2 寫「先完成 K1（0／2⭐）」');
await seed('data', ['D4'], { stars: 1 }); await go('cipher.html');
C = await cards(); ok(!C[0].locked && C[1].locked, 'D4 拿到 ⭐ → K1 開了');
await seed('cipher', ['K1'], { stars: 1 }); await go('cipher.html');
C = await cards(); ok(C[1].locked && C[1].t.includes('（1／2⭐）'), 'K1 只有 1⭐ → K2 還鎖著（照原本要 2⭐）');
await seed('cipher', ['K1'], { stars: 2 }); await go('cipher.html');
C = await cards(); ok(!C[1].locked && C[2].locked, 'K1 2⭐ → K2 開了');
await page.click('.lvcard[data-i="1"]'); await page.waitForSelector('.learn');
ok((await page.textContent('#app .cap-note')).includes('第 7 章 🔒 上鎖再上傳'), '密碼特務概念小卡：📡 膠囊的問題（第 7 章 🔒 上鎖再上傳）');

/* 備課模式全開（config.js OPEN_ALL_UNITS） */
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } }), p2 = await ctx2.newPage();   // 另一個瀏覽器：不動到上面學生的紀錄 p2.on('pageerror', e => errors.push('p2: ' + e.message));
await p2.addInitScript(() => { Object.defineProperty(window, 'CONFIG', { configurable: true, set(v) { v.OPEN_ALL_UNITS = true; v.OPEN_ALL_UNTIL = ''; Object.defineProperty(window, 'CONFIG', { value: v, writable: true, configurable: true }); } }); });
for (const pg of ['data.html', 'sheet.html', 'cipher.html']) {
  await p2.goto(BASE + '/11602/' + pg); await p2.evaluate(() => localStorage.setItem('c116-profile', JSON.stringify({ cls: '930', seat: '08', name: '備課' })));
  await p2.reload(); await p2.waitForSelector('.lvcard');
  ok(await p2.$$eval('.lvcard', B => B.every(b => !b.classList.contains('locked'))), '備課模式：' + pg + ' 全部開著');
}
await ctx2.close();

/* 全部做完 → 主線卡沒有「第 N 章」、下一步建議回到原本 */
await seed('network', ['N7', 'N8', 'N10'], { stars: 1 }); await seed('sheet', L('T', 1, 5), { stars: 1 }); await seed('cipher', L('K', 1, 5), { stars: 2 });
await page.goto(BASE + '/11602/hub.html?today=2028-06-01'); await page.waitForSelector('#cap-hub');
ok(!(await page.textContent('#cap-hub')).includes('膠囊上傳之旅 · 第') && (await page.$('#cap-hub [data-cap="seal"]')), '八章都做完：主線卡出現封存典禮', (await page.textContent('#cap-hub')).slice(0, 300));
await go('cipher.html');
ok((await page.textContent('#capsule')).includes('📡 第 8 章') && (await page.textContent('#capsule')).includes('完成 3／3'), '密碼特務橫幅：停在第 8 章、完成 3／3（結尾台詞）', (await page.textContent('#capsule')).slice(0, 200));

console.log('errors', errors);
await browser.close();
console.log(bad ? '✘ ' + bad + ' 項失敗' : '✔ 全部通過');
process.exit(bad || errors.length ? 1 : 0);
