// 🧩 跨單元任務 Q2 🔢 畢業倒數小工具、Q3 💬 畢業留言牆、Q4 🎙️ 錄音祝福（各三次來回，docs/09～11）
// 正解從 private/11601/quest.js 讀（公開網站沒有）；收據用模擬伺服器簽（和真的伺服器同一套）
import { launch, BASE, SHOTS, gas, priv } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const QS = priv('11601/quest.js').QUESTS;
const stepOf = (q, n, id) => QS[q].visits.find(v => v.n === n).steps.find(s => s.id === id);
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const WHO = { cls: '907', seat: '12', name: '任務二' };
const seedRc = (mod, ids, stars) => page.evaluate(([mod, ids, recs]) => ids.forEach((id, i) => STORE.saveLevel(mod, id, recs[i])), [mod, ids,
  ids.map(id => { const r = gas.ctx.svReceipt({ term: '11601', who: WHO, mod, lv: id }, stars); return { stars, rc: r.rc, ts: r.ts }; })]);
const hearts = async () => (await page.textContent('#q-hearts')).split('❤️').length - 1;
const fbText = async () => (await page.textContent('#q-fb')) || '';
async function waitFb(re, t) { await page.waitForFunction(r => new RegExp(r).test(document.querySelector('#q-fb')?.textContent || ''), re.source, { timeout: t || 20000 }); }
async function clickText(sel, text) { const els = await page.$$(sel); for (const e of els) if ((await e.textContent()).trim() === text) { await e.click(); return true; } throw new Error('找不到 ' + text); }
const go = async (q, n) => { await page.goto(BASE + '/11601/quest.html?q=' + q + '&n=' + n); await page.waitForSelector('#q-main'); };
const NM = { Q2: { d: 'days', b: 'bits' }, Q3: { z: 'zh', e: 'en' }, Q4: { r: 'rate', b: 'bits', c: 'ch', s: 'sec' } };
const tok = (q, t) => t.replace(/\{(\w+)\}/g, (_, k) => NM[q][k]);
async function solveOrder(q, st) { for (const a of [...new Set(st.cards.map(c => c.a).filter(Boolean))].sort((x, y) => x - y)) for (const c of st.cards.filter(c => c.a === a)) await clickText('.q-pool .pick', tok(q, c.t)); await page.click('#q-chk'); }
async function solveMulti(st) {
  for (let k = 0; k < st.qs.length; k++) {
    await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('（' + (k + 1) + '／'), k, { timeout: 8000 });
    for (const o of st.qs[k].o) if (o[1] === 1) await clickText('.q-opts .pick', o[0]);
    await page.click('#q-chk'); await page.waitForFunction(() => /note ok/.test(document.querySelector('#q-fb')?.innerHTML || ''), null, { timeout: 8000 });
  }
}
async function solveSort(st) {
  await page.waitForSelector('.q-bk', { timeout: 8000 });
  const items = await page.$$eval('.q-bk-row .it', e => e.map(x => x.textContent));
  for (let i = 0; i < items.length; i++) await page.click(`.q-bk .pick[data-i="${i}"][data-b="${st.items.find(x => x[0] === items[i])[1]}"]`);
  await page.click('#q-chk');
}
async function names(q) { for (const [k, v] of Object.entries(NM[q])) await page.fill('#q-nm-' + k, v); await page.click('#q-chk'); await page.waitForSelector('.q-formula'); }
async function done() { await page.click('#q-nx'); await page.waitForSelector('.note.ok', { timeout: 10000 }); }
async function code(src) { await page.fill('#q-ed', src); await page.click('#q-test'); await page.waitForSelector('#q-res table', { timeout: 90000 }); await page.waitForTimeout(300); }

await page.goto(BASE + '/11601/hub.html');
await page.evaluate(w => localStorage.setItem('c116-profile', JSON.stringify(w)), WHO);
await page.reload();

/* ════════════ Q2 🔢 ════════════ */
await go('Q2', 1);
ok((await page.textContent('#q-main')).includes('還沒開放'), 'Q2 🔒 1-1 還沒拿到 ⭐ → 上鎖');
await seedRc('digital', ['u1'], 1);
await go('Q2', 1); await page.waitForSelector('.q-slot');
await solveOrder('Q2', stepOf('Q2', 1, 'dec'));
await page.waitForSelector('.q-div');
await (await page.$('#q-main')).screenshot({ path: SHOTS + 'quest_q2_bin.png' });
async function fillBin(n, wrongRow) {
  const rows = []; let x = n; while (x > 0) { rows.push([Math.floor(x / 2), x % 2]); x = Math.floor(x / 2); }
  for (let i = 0; i < rows.length; i++) {
    if (i) await page.click('#q-add');
    await page.fill(`.q-qi[data-i="${i}"]`, String(rows[i][0]));
    const r = wrongRow === i ? 1 - rows[i][1] : rows[i][1];
    await page.click(`.q-ri[data-i="${i}"]`); if (r === 1) await page.click(`.q-ri[data-i="${i}"]`);
  }
  const bits = n.toString(2).padStart(8, '0');
  for (let i = 0; i < 8; i++) if (bits[i] === '1') await page.click(`.q-dot[data-i="${i}"]`);
  await page.click('#q-ok');
}
const day = async () => parseInt(await page.textContent('.q-day'));
const d0 = await day();
await page.click('#q-ok'); await waitFb(/商數和餘數/);
ok(await hearts() === 3, '② 短除法還沒填完就按確認 → 只提醒、不扣心');
await fillBin(d0, 0); await waitFb(/換一個數字/);
const d1 = await day();
ok(await hearts() === 2 && d1 !== d0 && (await page.textContent('#q-body')).includes('餘數只會是 0 或 1'), '② 餘數寫錯 → 扣 ❤️、換一個數字、給第一層提示', d0, '→', d1);
const days = [];
for (let i = 0; i < 3; i++) {
  await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('第 ' + (k + 1) + ' ／'), i, { timeout: 8000 });
  const d = await day(); days.push(d); await fillBin(d); await waitFb(/答對了/);
}
await page.waitForSelector('#q-nx', { timeout: 8000 });
ok((await page.textContent('#q-body')).includes('280 天大約要') && days.some(d => d >= 128) && days.some(d => d < 16), '② 三個數字（一個 ≥ 128、一個 < 16）都換對 → 「你做 3 天花了…280 天大約要…」', days.join(','));
await page.click('#q-nx');
await solveMulti(stepOf('Q2', 1, 'pat'));
await solveSort(stepOf('Q2', 1, 'abs'));
await page.waitForSelector('#q-nm-d', { timeout: 8000 });
await page.fill('#q-nm-d', 'count'); await page.fill('#q-nm-b', 'bits'); await page.click('#q-chk'); await waitFb(/數次數/);
ok(true, '④ 變數取名 count → 提醒程式裡要用它來數次數');
await names('Q2');
ok((await page.textContent('.q-formula')).includes('bits 從空白開始') && (await page.textContent('.q-formula')).includes('days ÷ 2 的商數'), '④ 過關畫面：用自己的變數名稱寫成的中文演算法');
await done();
const q21 = await page.evaluate(() => STORE.level('quest', 'Q2-1'));
ok(q21 && q21.stars === 1 && q21.extra.hand.length === 3 && q21.extra.names.d === 'days' && q21.extra.tree.dec === 1, 'Q2 第 1 次完成：1⭐、存下手算的 3 天和變數名稱');

await go('Q2', 2);
ok((await page.textContent('#q-main')).includes('P9 →（現在 0⭐，要 2⭐）'), 'Q2 第 2 次：🔒 P9 還沒 2⭐');
await seedRc('python', ['P9'], 2);
await go('Q2', 2); await page.waitForSelector('.q-slot');
ok((await page.$$('.q-pool .q-in')).length === 3, '⑤ 排積木：⤷ 標出放在「重複執行」裡面的積木');
await solveOrder('Q2', stepOf('Q2', 2, 'blocks'));
await page.waitForSelector('#q-ed', { timeout: 8000 });
ok((await page.inputValue('#q-ed')).includes('days = int(input(') && (await page.$$('.q-trial input')).length === 1, '⑤ 起始程式用自己的變數名稱、試跑只要 1 個輸入');
await code("days = int(input('?'))\nbits = ''\ncount = 0\nwhile count < 8:\n    bits = bits + str(days % 2)\n    days = days // 2\n    count += 1\nprint(bits)\n");
ok((await fbText()).includes('順序反了') && (await page.textContent('#q-res')).includes('✘ 不通過'), '⑥ 測試：餘數接在後面 → 不通過＋「順序反了」');
await code("days = int(input('?'))\nbits = ''\nwhile days > 0:\n    bits = str(days % 2) + bits\n    days = days // 2\nprint(bits)\n");
ok((await fbText()).includes('補 0'), '⑥ 測試：while days > 0 → 前面沒補 0 的提示');
await code("days = int(input('?'))\nbits = ''\ncount = 0\nwhile count < 8:\n    bits = str(days % 2) + bits\n    days = days // 2\n    count += 1\nprint('二進位：', bits)\n");
await page.waitForSelector('#q-nx', { timeout: 10000 });
ok((await page.textContent('#q-res')).includes('隱藏測資 3') && !(await page.textContent('#q-res')).includes('✘'), '⑥ 固定做 8 次 → 全部通過（含 0、255、128 隱藏測資）');
await page.click('#q-nx'); await page.waitForSelector('#q-go');
await page.click('#q-go'); await page.waitForSelector('#q-nx', { timeout: 120000 });
const play = await page.textContent('#q-bres');
await (await page.$('#q-main')).screenshot({ path: SHOTS + 'quest_q2_play.png' });
ok(play.includes('出事了') && play.includes('25 天') && play.includes('00011000'), '⑦ 播放 50 天：280～256 共 25 天不對（280 顯示 00011000）');
await done();
const q22 = await page.evaluate(() => STORE.level('quest', 'Q2-2'));
ok(q22 && q22.code.includes('count < 8') && q22.extra.tree.alg === 1, 'Q2 第 2 次完成：存下自己的 App');

await seedRc('platform', ['G2'], 1);
await go('Q2', 3); await page.waitForSelector('.q-bk');
await solveSort(stepOf('Q2', 3, 'five'));
await page.waitForSelector('.q-one', { timeout: 8000 });
await clickText('.q-opts .pick', '改用 32 位元（4 個位元組）'); await page.click('#q-chk'); await waitFb(/多佔了/);
ok(await hearts() === 2, '⑦ 選 32 位元 → 「多佔了 2 個位元組」、扣 ❤️');
await solveMulti(stepOf('Q2', 3, 'width'));
await page.waitForSelector('#q-in', { timeout: 8000 });
await page.fill('#q-in', '65535'); await page.click('#q-ok'); await waitFb(/65535/);
await page.waitForSelector('.q-bits', { timeout: 8000 });
await page.fill('#q-in', '100011000'); await page.click('#q-ok'); await waitFb(/補 0/);
await page.fill('#q-in', '00000001 00011000'); await page.click('#q-ok');
await page.waitForSelector('#q-ed', { timeout: 8000 });
ok((await page.inputValue('#q-ed')).includes('count < 8'), '⑦ 改 App：打開的是自己第 2 次寫的程式');
await code(await page.inputValue('#q-ed'));
ok((await page.textContent('#q-res')).includes('0000000100011000') && (await fbText()).includes('還有測資沒過'), '⑦ 沒改就測 → 280 不通過（要 16 位元）');
await code("days = int(input('?'))\nbits = ''\ncount = 0\nwhile count < 16:\n    bits = str(days % 2) + bits\n    days = days // 2\n    count += 1\nprint(bits)\n");
await page.waitForSelector('#q-nx', { timeout: 10000 });
ok((await fbText()).includes('相容'), '⑦ 改成 16 次 → 0、280、65535 都對，回饋「相容」');
await page.click('#q-nx'); await page.waitForSelector('#q-why');
await page.fill('#q-why', '資料變成 16 位元，程式也要做 16 次才會對'); await page.click('#q-ok'); await page.waitForSelector('.note.ok');
const q23 = await page.evaluate(() => STORE.level('quest', 'Q2-3'));
ok(q23 && q23.stars === 1 && q23.code.includes('count < 16') && q23.extra.tree.dbg === 0.5, 'Q2 第 3 次完成：存下 16 位元版、除錯半節');
await page.screenshot({ path: SHOTS + 'quest_q2_3_done.png', fullPage: true });

/* ════════════ Q3 💬 ════════════ */
await seedRc('digital', ['u2'], 1);
await go('Q3', 1); await page.waitForSelector('.q-slot');
await solveOrder('Q3', stepOf('Q3', 1, 'dec'));
await page.waitForSelector('.q-bubble');
await (await page.$('#q-main')).screenshot({ path: SHOTS + 'quest_q3_msg.png' });
const cnt = s => [(s.match(/[㐀-鿿]/g) || []).length, (s.match(/[A-Za-z0-9]/g) || []).length];
const msg = async () => (await page.$$eval('.q-ch', e => e.map(x => x.textContent).join('')));
const m0 = await msg(), c0 = cnt(m0);
await page.fill('#q-b5', String(c0[0] * 3 + c0[1])); await page.fill('#q-uni', String((c0[0] + c0[1]) * 2)); await page.click('#q-ok'); await waitFb(/換一則留言/);
ok(await hearts() === 2 && (await msg()) !== m0, '② Big-5 算錯（中文 × 3）→ 扣 ❤️、換一則留言', m0);
for (let i = 0; i < 3; i++) {
  await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('第 ' + (k + 1) + ' ／'), i, { timeout: 8000 });
  const c = cnt(await msg()); await page.fill('#q-b5', String(c[0] * 2 + c[1])); await page.fill('#q-uni', String((c[0] + c[1]) * 2)); await page.click('#q-ok'); await waitFb(/答對了/);
}
await page.waitForSelector('#q-nx', { timeout: 8000 }); await page.click('#q-nx');
await solveMulti(stepOf('Q3', 1, 'pat'));
await solveSort(stepOf('Q3', 1, 'abs'));
await page.waitForSelector('#q-nm-z', { timeout: 8000 }); await names('Q3');
ok((await page.textContent('.q-formula')).includes('Unicode ＝ (zh ＋ en) × 2'), '④ 過關畫面：Big-5 和 Unicode 的公式');
await done();

await seedRc('python', ['P3'], 2);
await go('Q3', 2); await page.waitForSelector('.q-slot');
await solveOrder('Q3', stepOf('Q3', 2, 'blocks'));
await page.waitForSelector('#q-ed', { timeout: 8000 });
await code("zh = int(input('中'))\nen = int(input('英'))\nprint('Big-5', zh * 3 + en)\nprint('Unicode', (zh + en) * 2)\n");
ok((await page.textContent('#q-res')).includes('✘ 不通過'), '⑥ 測試：中文 × 3 → 不通過');
await code("zh = int(input('中'))\nen = int(input('英'))\nprint('Big-5：', zh * 2 + en, 'Byte')\nprint('Unicode：', (zh + en) * 2, 'Byte')\n");
await page.waitForSelector('#q-nx', { timeout: 10000 });
ok(true, '⑥ 輸出裡有「Big-5」（含數字 5）也判斷得對 → 全部通過');
await page.click('#q-nx'); await page.waitForSelector('#q-go'); await page.click('#q-go'); await page.waitForSelector('#q-nx', { timeout: 120000 });
const wall = await page.textContent('#q-bres');
ok(wall.includes('1,863') && wall.includes('2,110'), '⑦ 全班 30 則：Big-5 1,863 Byte、Unicode 2,110 Byte');
await page.click('#q-nx'); await page.waitForSelector('.q-one');
await clickText('.q-opts .pick', 'Big-5'); await page.click('#q-chk'); await waitFb(/亂碼/);
await solveMulti(stepOf('Q3', 2, 'enc'));
await page.waitForFunction(() => /這一次完成了/.test(document.querySelector('#q-main').textContent), null, { timeout: 10000 });
ok((await page.evaluate(() => STORE.level('quest', 'Q3-2'))).code.includes('zh * 2'), 'Q3 第 2 次完成：選 Big-5 → 「亂碼」；選 Unicode 過關');

await seedRc('platform', ['G7'], 1);
await go('Q3', 3); await page.waitForSelector('#q-in');
await page.fill('#q-in', '5'); await page.click('#q-ok'); await waitFb(/Unicode 每個字 2 個 Byte/);
await page.fill('#q-in', '10'); await page.click('#q-ok'); await page.waitForFunction(() => /（2／2）/.test(document.querySelector('#q-body p')?.textContent || ''), null, { timeout: 8000 });
await page.fill('#q-in', '2.1'); await page.click('#q-ok');
await page.waitForSelector('.q-one', { timeout: 8000 });
await clickText('.q-opts .pick', 'IaaS：租一台雲端主機，自己裝系統、架留言板'); await page.click('#q-chk'); await waitFb(/自己管作業系統/);
await solveMulti(stepOf('Q3', 3, 'where'));
await solveSort(stepOf('Q3', 3, 'layer'));
await page.waitForSelector('.q-one', { timeout: 8000 });
await solveMulti(stepOf('Q3', 3, 'share'));
await page.waitForSelector('#q-why', { timeout: 8000 });
await page.fill('#q-why', '用 SaaS 的留言板不用管主機，分享範圍只給受邀的同學和家長'); await page.click('#q-ok'); await page.waitForSelector('.note.ok');
const q33 = await page.evaluate(() => STORE.level('quest', 'Q3-3'));
ok(q33 && q33.stars === 1 && q33.extra.tree.dbg === 0.5, 'Q3 第 3 次完成：Byte → KB、IaaS 扣心、SaaS、分工、分享範圍、理由');

/* ════════════ Q4 🎙️ ════════════ */
await seedRc('digital', ['u3'], 1);
await go('Q4', 1); await page.waitForSelector('.q-slot');
await solveOrder('Q4', stepOf('Q4', 1, 'dec'));
await page.waitForSelector('.q-rec');
await (await page.$('#q-main')).screenshot({ path: SHOTS + 'quest_q4_wav.png' });
async function wavNow() { const dd = await page.$$eval('.q-kv dd', d => d.map(x => x.textContent)); return [parseInt(dd[0]), parseInt(dd[1]), dd[2].includes('單') ? 1 : 2, parseInt(dd[3])]; }
const LIM = 2646000;
const w0 = await wavNow(), b0 = w0[0] * w0[1] * w0[2] * w0[3] / 8;
await page.fill('#q-in', String(b0)); await page.click(b0 > LIM ? '[data-o="0"]' : '[data-o="1"]'); await page.click('#q-ok'); await waitFb(/換一段錄音/);
ok(await hearts() === 2 && (await page.textContent('#q-body')).includes('剛好等於不算超過'), '② Byte 對、「有沒有超過」選錯 → 扣 ❤️、換一段、直接給第二層提示（邊界）');
const wl = [];
for (let i = 0; i < 3; i++) {
  await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('第 ' + (k + 1) + ' ／'), i, { timeout: 8000 });
  const w = await wavNow(), b = w[0] * w[1] * w[2] * w[3] / 8; wl.push(b);
  await page.fill('#q-in', String(b)); await page.click(b > LIM ? '[data-o="1"]' : '[data-o="0"]'); await page.click('#q-ok'); await waitFb(/答對了/);
}
ok(wl.some(b => b > LIM) && wl.some(b => b <= LIM), '② 三段錄音裡有超過、有沒超過', wl.join(','));
await page.waitForSelector('.q-cmp');
const askRow = await page.$$eval('.q-cmp tbody tr', r => r.map(x => x.textContent).find(t => t.includes('❓')));
const sec = parseInt(askRow.split('／').pop());
await page.fill('#q-in', String(16 * sec)); await page.click('#q-ok'); await page.waitForSelector('#q-nx', { timeout: 8000 });
ok((await page.textContent('#q-body')).includes('30 段大約要'), '② 看懂壓縮：MP3 每秒 16 KB → ' + 16 * sec + ' KB');
await page.click('#q-nx');
await solveMulti(stepOf('Q4', 1, 'pat'));
await solveSort(stepOf('Q4', 1, 'abs'));
await page.waitForSelector('#q-nm-r', { timeout: 8000 }); await names('Q4');
ok((await page.textContent('.q-formula')).includes('rate × bits × ch × sec ÷ 8'), '④ 過關畫面：size ＝ rate × bits × ch × sec ÷ 8＋判斷');
await done();

await seedRc('python', ['P6'], 2);
await go('Q4', 2); await page.waitForSelector('.q-slot');
await solveOrder('Q4', stepOf('Q4', 2, 'blocks'));
await page.waitForSelector('#q-ed', { timeout: 8000 });
ok((await page.$$('.q-trial input')).length === 4, '⑤ 試跑有 4 個輸入');
const W1 = "rate = int(input())\nbits = int(input())\nch = int(input())\nsec = int(input())\nsize = rate * bits * ch * sec // 8\nprint(size, 'Byte')\nif size >= 2646000:\n    print('太大了')\n";
await code(W1);
ok((await fbText()).includes('邊界值'), '⑥ 測試：用 >= → 剛好等於上限也提醒 → 「邊界值」提示');
await code(W1.replace('>=', '>'));
await page.waitForSelector('#q-nx', { timeout: 10000 });
await page.click('#q-nx'); await page.waitForSelector('#q-go'); await page.click('#q-go'); await page.waitForSelector('#q-nx', { timeout: 120000 });
const cls = await page.textContent('#q-bres');
await (await page.$('#q-main')).screenshot({ path: SHOTS + 'quest_q4_batch.png' });
ok(cls.includes('18 段') && cls.includes('222,264,000'), '⑦ 全班 30 段：App 提醒 18 段太大、一共 222,264,000 Byte');
await page.click('#q-nx'); await page.waitForSelector('.q-one');
await solveMulti(stepOf('Q4', 2, 'which'));
await page.waitForFunction(() => /這一次完成了/.test(document.querySelector('#q-main').textContent), null, { timeout: 10000 });

await seedRc('platform', ['G6'], 1);
await go('Q4', 3); await page.waitForSelector('.q-opts');
const fix = stepOf('Q4', 3, 'fix').qs[0].o;
for (const o of fix) if (o[1] === 1) await clickText('.q-opts .pick', o[0]);
await clickText('.q-opts .pick', '從多工畫面把背景 App 全部滑掉，空出儲存空間'); await page.click('#q-chk'); await waitFb(/RAM/);
ok(await hearts() === 2, '⑦ 維修：選了「滑掉背景 App 空出儲存空間」→ 回饋「空出的是 RAM」、扣 ❤️');
for (const o of fix) if (o[1] === 1 || o[0].startsWith('清除快取')) await clickText('.q-opts .pick', o[0]);
await page.click('#q-chk'); await waitFb(/Windows Update/);
ok(true, '⑦ 必做的都選、加上清除快取 → 過關，顯示「手機和電腦一樣」對照表');
await page.click('#q-nx'); await page.waitForSelector('#q-plan', { timeout: 8000 });
ok((await page.textContent('#q-body')).includes('再清出 3 GB'), '⑦ 選格式：顯示維修清出來的空間（3 GB）');
await (await page.$('#q-main')).screenshot({ path: SHOTS + 'quest_q4_fmt.png' });
await page.click('#q-plan .pick[data-k="3"]'); await page.fill('#q-in', '13.7'); await page.click('#q-ok'); await waitFb(/音質不夠/);
await page.click('#q-plan .pick[data-k="0"]'); await page.click('#q-app'); await page.waitForFunction(() => /10584000/.test(document.querySelector('#q-appout').textContent), null, { timeout: 30000 });
ok(true, '⑦ 選格式：8000 Hz → 「音質不夠」；用自己的 App 算一段 44100／16／雙聲道 → 10584000');
await page.click('#q-plan .pick[data-k="2"]'); await page.fill('#q-in', '28.1'); await page.click('#q-ok'); await page.waitForSelector('#q-why', { timeout: 8000 });
await page.fill('#q-why', '我先刪掉免費加速器、裝更新、備份照片，再選 MP3，小又清楚'); await page.click('#q-ok'); await page.waitForSelector('.note.ok');
const q43 = await page.evaluate(() => STORE.level('quest', 'Q4-3'));
ok(q43 && q43.extra.adds[0][0] === 'rec' && Math.abs(q43.extra.adds[0][1] - 28.1) < 0.05 && q43.extra.adds.some(a => a[0] === 'cache' && a[1] === -3072) && q43.extra.stopWeekly === 14, 'Q4 第 3 次完成：錄音 28.1 MB 存進錄音機、快取清掉 3 GB、第 14 週關掉自動下載', JSON.stringify(q43 && q43.extra.adds));
const D = await page.evaluate(() => { const d = CAPSULE.phone(); const c = id => d.storage.cats.find(x => x.id === id); return { rec: c('rec').add.filter(a => a.t.includes('錄音祝福')).reduce((x, a) => x + a.mb, 0), cache: c('cache').mb, q: d.quests.filter(x => x.ok).length, apps: d.apps.filter(a => a.ok && a.p.quest).length, tree: d.tree.map(t => t.n) }; });
ok(Math.abs(D.rec - 28.1) < 0.05 && D.cache === 0 && D.q === 9 && D.apps === 3, '「我的手機」：錄音機 28.1 MB、快取 0、任務 9 / 12、三個任務 App', JSON.stringify(D));

/* 總表 */
await page.goto(BASE + '/11601/quest.html'); await page.waitForSelector('.qv-list');
ok((await page.$$('a.qv.ok')).length === 9, '任務總表：Q2～Q4 九次都完成');
await page.setViewportSize({ width: 390, height: 844 });
for (const u of ['?q=Q2&n=1', '?q=Q3&n=1', '?q=Q4&n=1']) {
  await page.goto(BASE + '/11601/quest.html' + u); await page.waitForTimeout(400);
  const b = await page.$('#again'); if (b) { await b.click(); await page.waitForTimeout(1500); }
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '📱 手機寬度沒有橫向捲動', u);
}
await page.goto(BASE + '/11601/quest.html?q=Q2&n=1'); await page.click('#again'); await page.waitForSelector('.q-slot');
await solveOrder('Q2', stepOf('Q2', 1, 'dec')); await page.waitForSelector('.q-div');
const dotBox = await page.$eval('.q-dot', e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; });
ok(dotBox[0] >= 44 && dotBox[1] >= 44, '📱 圓點至少 44 px', dotBox.join('×'));
await page.screenshot({ path: SHOTS + 'quest_q2_bin_mobile.png', fullPage: true });
console.log('errors', errors); await browser.close();
if (bad || errors.length) process.exit(1);
