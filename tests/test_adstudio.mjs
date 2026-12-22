// 🎬 廣告工作站整合（2026-12-22）：11602/media.html 直接用 ad_studio/ 的程式（shared/ad-bridge.js 轉接登入與進度）
//   一、分頁與登入：沒打開工作站時不動網址；#W3 直接到那一步；素材路徑都找得到（沒有 404）
//   二、W0 → W5 全流程（15 秒基本任務）：邊寫邊存、完成記在 media 模組、分鏡草稿存進 W3、正式說明卡
//   三、改文案 → W4、W5 變「待檢查」，但課程的完成不會退回；換片長時段只換算一次
//   四、獨立版 ad_studio/index.html 照常能用（同一份程式）；axe；手機寬度
import { launch, login, BASE, SHOTS } from './harness.mjs';
import fs from 'fs'; fs.mkdirSync(SHOTS, { recursive: true });
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const { browser, context } = await launch({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [], miss404 = []; let bad = 0;
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => { if (r.status() === 404) miss404.push(r.url()); });
page.on('dialog', d => d.accept());
const ok = (c, ...m) => { if (!c) bad++; console.log(c ? '  ✔' : '  ✘', ...m); };
const rec = id => page.evaluate(i => STORE.level('media', i), id);
async function axe() { await page.waitForTimeout(500); await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | '))); }
const noAxe = async t => { const A = await axe(); ok(!A.length, '♿ ' + t + ' axe 0', A.join('\n')); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8z8DwnwEIGBkZGRlQAQA7mgQDF1HvxQAAAABJRU5ErkJggg==', 'base64');

console.log('一、分頁與登入');
await page.goto(BASE + '/11602/hub.html'); await login(page, '907', '12', '廣告生');
await page.goto(BASE + '/11602/media.html'); await page.waitForSelector('#games .lvcard');
ok(!page.url().includes('#') && !(await page.$('#studio > *')), '停在概念闖關時，工作站還沒畫、網址沒有被改成 #W0');
ok((await page.textContent('#ucards')).includes('15 秒基本任務、30 秒進階挑戰') && (await page.textContent('#ucards')).includes('0 / 6 步'), '課程小卡：15 秒基本任務、30 秒進階挑戰、0 / 6 步');
await page.click('.mtab[data-t="studio"]'); await page.waitForSelector('#w0-name');
ok((await page.$$('.wsteps .step')).length === 6 && !(await page.$('#games > *')), '打開工作站：W0～W5 六步，停在 W0；遊戲先清掉');
const w0t = await page.textContent('#studio');
ok(w0t.includes('廣告偵探') && w0t.includes('第 4 週') && !w0t.includes('六節課怎麼上') && !w0t.includes('下載進度') && !w0t.includes('暱稱'), 'W0 有影片賞析、學期週次；沒有「下載進度」「暱稱」（課程自動存）');
ok(await page.$$eval('#studio img', I => I.length >= 14 && I.every(i => i.src.includes('/ad_studio/media/'))) && !(await page.$('#body video')), '劇照從 ad_studio/media 載入；網站沒有放示範影片');
ok(!await page.getAttribute('#watch-open', 'href') && (await page.textContent('#watch-open')).includes('老師在課堂播放'), 'W0 由老師播放，學生不跳站');
const external = p => p.evaluate(() => [...document.links].filter(a => /^https?:/.test(a.protocol) && a.origin !== location.origin).map(a=>a.href));
ok((await external(page)).every(url => url === 'https://gemini.google.com/app') && (await external(page)).length, '唯一外連是 Gemini');
await page.click('[data-chapter="1"]'); ok((await page.textContent('#watch-status')).includes('00:19 – 00:40') && (await page.textContent('#watch-question')).startsWith('2.'), '點劇照 → 顯示那一段的時間和問題');
await page.click('#to-review');
await page.screenshot({ path: SHOTS + 'ad_W0.png', fullPage: true });
await noAxe('W0');

console.log('二、W0 → W5');
for (const [i, t] of ['先自己想一個再問 AI', '不把同學的臉給 AI', '用了 AI 要寫出來'].entries()) await page.fill('#w0-r' + i, t);
await page.fill('#w0-name', '小剪'); await page.fill('#w0-hi', '我是小剪，我會幫你守住三條規則。');
ok(await page.evaluate(() => { const r = STORE.level('media', 'W0'); return r.extra.name === '小剪' && r.pending && !r.done && !r.tries; }), 'W0 邊寫邊存（pending、不算作答次數）');
await page.click('[data-tech="corner"]'); await page.click('[data-tech="touch"]');
await page.fill('#w0-a0', '我給你三個方向，你挑一個自己寫。'); await page.fill('#w0-a1', '姓名和學校是個資，請先刪掉再給我。');
await page.check('input[name=w0-j0][value="0"]'); await page.check('input[name=w0-j1][value="0"]');
await page.click('#w0-sv'); await page.click('#week-end button'); await page.waitForSelector('#w1-obj');
ok((await rec('W0')).done && (await rec('W0')).extra.review.tips.length === 2, 'W0 完成，選的兩招也存起來');
ok((await page.textContent('#w1-idea')).includes('給小剪'), 'W1 的任務卡寫給小剪');
await page.fill('#w1-obj', '雨傘');
await page.setInputFiles('#w1-photo', { name: 'a.png', mimeType: 'image/png', buffer: PNG }); await page.waitForSelector('#w1-prev img');
await page.fill('#w1-f0', '一按就打開'); await page.fill('#w1-f1', '收起來很小'); await page.fill('#w1-f2', '傘面有圖案');
await page.check('input[name=w1-core][value="0"]'); await page.fill('#w1-usual', '很無聊'); await page.fill('#w1-who', '同學');
await page.click('[data-style] >> nth=2');
await page.screenshot({ path: SHOTS + 'ad_W1.png', fullPage: true }); await noAxe('W1');
await page.click('#w1-sv'); await page.waitForSelector('#w2-open');
ok((await rec('W1')).done && (await rec('W1')).extra.ver === 15 && (await rec('W1')).extra.photo.startsWith('data:image'), 'W1 完成：預設 15 秒、照片有存');
await page.fill('#w2-mine', '雨天也可以很酷'); await page.fill('#w2-open', '下雨天，你在等誰？'); await page.fill('#w2-feat', '一按，就撐開一片天'); await page.fill('#w2-end', '雨天，換我陪你'); await page.fill('#w2-edit', '自己想的，改短一點');
await noAxe('W2'); await page.click('#w2-sv'); await page.waitForSelector('.shot-card');
ok((await rec('W2')).done, 'W2 完成');
ok(page.url().endsWith('#W3-draft') && !await page.isVisible('#shoot') && !await page.isVisible('#w3-practice') &&
   (await page.innerText('#panel')).includes('第 5 週'), '第 5 週文案後先寫草稿，不用實拍');
ok((await page.textContent('#print-area')).includes('907 班 12 號 廣告生'), 'W3 分鏡表印的是班級座號姓名');
if (!(await page.$eval('#w3-rc', d => d.open))) await page.click('#w3-rc summary');
await page.click('#w3-recipe'); await page.waitForTimeout(200);
await page.click('#sv');
ok(!(await rec('W3')).extra.listOk && (await page.textContent('#msg')).includes('食譜原文'), '直接存範例不算草稿通過');
ok((await page.$$('.shot-card')).length === 5, 'W3 鏡頭食譜：15 秒版 5 鏡');
await page.click('#board-all');
for (let i = 0; i < 5; i++) await page.fill(`[data-k="what"][data-i="${i}"]`, '我自己要拍的畫面 ' + (i + 1));
await page.setInputFiles('[data-upload="0"]', { name: 'a.png', mimeType: 'image/png', buffer: PNG }); await page.waitForTimeout(300);
{ const r = await rec('W3'); ok(r.extra.shots.length === 5 && r.extra.shots[4].what.includes('5') && /^data:image/.test(r.extra.shots[0].photo || '') && !r.done, 'W3 還沒按儲存：分鏡和試拍照片已經在學習紀錄裡（換電腦不會不見）'); }
await page.screenshot({ path: SHOTS + 'ad_W3.png', fullPage: true }); await noAxe('W3');
await page.click('[data-demo]'); await page.waitForSelector('.shoot-demo[open]'); await page.click('#demo-play'); ok((await page.textContent('.shoot-demo')).includes('示範影片 0') && !(await page.$('.shoot-demo video')), 'W3 看怎麼拍：動畫照常，寫出示範影片的時間點'); await page.click('#demo-close');
await page.reload(); await page.waitForSelector('.shot-card');
ok((await page.inputValue('[data-k="what"][data-i="2"]')) === '我自己要拍的畫面 3', '重新整理：直接回到 W3，內容都在');
await page.click('#sv'); ok((await page.textContent('#msg')).includes('分鏡已通過'), 'W3 分鏡通過', (await page.textContent('#msg')).slice(0, 120));
ok((await rec('W3')).extra.listOk && !(await rec('W3')).done && (await page.innerText('#draft-state')).includes('草稿已存'), '存好草稿，W3 不會提早完成');
const week = async n => {
  const day = await page.evaluate(w => {
    const date = new Date(CONFIG.TERM_START + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + 7 * (w - 1));
    return date.toISOString().slice(0,10);
  },n);
  await page.goto(BASE + '/11602/hub.html?today=' + day);
  await page.waitForSelector('#wk-card');
  return page.innerText('#wk-card');
};
for (let w=1; w<=8; w++) {
  const task = await week(w);
  ok(task.includes('建議時間') && task.includes('下課前檢查') && (w<5 || !task.includes('⭐')), '第 '+w+' 週時間、下課提醒與完成制');
}
ok((await week(5)).includes('草稿已存'), '第 5 週任務卡確認草稿已存');
await week(6); await page.click('#wk-card a[href="media.html#W3"]'); await page.waitForSelector('#shoot');
ok(await page.isVisible('#w3-practice') && (await page.innerText('#panel')).includes('第 6 週') &&
   !(await page.innerText('#panel')).includes('留到下一節') && await page.inputValue('[data-k="what"][data-i="2"]') === '我自己要拍的畫面 3', '第 6 週接續同一份草稿、試拍和正式拍攝');
ok(await page.isVisible('#w3-practice details[open]'), '已有分鏡時，仍看得到試拍示範');
{ const c = await page.locator('#shoot .chk input').all();
  ok(c.length === 8, '七項實拍檢核與一項自選挑戰');
  for (let k = 0; k < c.length - 1; k++) await c[k].check();
}
await page.click('#week-end button');
await page.waitForSelector('#music-lab .ml-song', { timeout: 8000 });
ok((await page.innerText('.ad-when')).includes('第 7 週'), '第 7 週只做 W4');
ok((await rec('W3')).done, 'W3 完成');
await page.click('[data-use] >> nth=0'); await page.waitForTimeout(200);
ok((await page.getAttribute('#ml-list audio, #music-lab audio', 'src').catch(() => '')) !== null, 'W4 配樂庫載入');
{ const h = await page.$$eval('#music-lab a[download]', A => A.map(a => a.getAttribute('href'))); ok(h.length && h.every(x => x.startsWith('../ad_studio/media/music/')) && (await page.request.get(new URL(h[0], page.url()).href)).status() === 200, 'W4 下載配樂的連結是對的（真的有檔案）', h[0]); }
await page.screenshot({ path: SHOTS + 'ad_W4.png', fullPage: true }); await noAxe('W4');
ok(await page.evaluate(() => [...document.querySelectorAll('.w4-stage')].map(p => p.hidden).join() === 'false,true,true'), 'W4 分三段，一次只顯示一段');
await page.click('#w4-to1'); await page.waitForSelector('#w4-how .cut-stage'); await noAxe('W4 剪輯');
ok((await page.isVisible('#w4-app')) && !(await page.isVisible('#music-lab')) && (await rec('W4')).extra.stage === 1, '選好音樂 → 第 ② 段剪輯圖解（留在 W4）');
for (let i = 0; i < 40 && !(await page.isVisible('#w4-review')); i++) await page.click('#cut-next');
ok(await page.isVisible('#w4-review'), '圖解看完 → 直接到第 ③ 段檢查成片');
await page.click('#w4-sv'); ok((await page.textContent('#w4-msg')).includes('影片長度') && (await page.textContent('#w4-msg')).includes('8 項'), '沒填長度、沒檢核 → 說清楚缺什麼', await page.textContent('#w4-msg'));
await page.fill('#w4-len', '15'); for (const cb of await page.$$('input[data-cl="music"]')) await cb.check();
await noAxe('W4 檢查成片'); await page.reload(); await page.waitForSelector('#w4-stages'); ok(await page.isVisible('#w4-review') && await page.inputValue('#w4-len') === '15' && (await page.$$('input[data-cl="music"]:checked')).length === 8, '重新整理後回到同一段，內容都在');
await page.click('#w4-sv');
ok((await page.innerText('#week-end')).includes('下課前檢查'), '第 7 週剪完後保留檢查提醒');
await page.click('#week-end button'); await page.waitForSelector('#w5-peer');
ok((await page.innerText('.ad-when')).includes('第 8 週'), '第 8 週只做 W5');
ok((await rec('W4')).done && (await rec('W4')).extra.songId, 'W4 完成（記下選的曲子）', await page.locator('#w4-msg').count());
ok(!(await page.$('#w5-app, #film-check')) && (await page.textContent('#panel')).includes('15 秒'), 'W5 只剩評審與交件，成片資料由 W4 帶入'); await page.fill('#w5-peer', '8 號');
for (let i = 0; i < 3; i++) await page.check(`input[name=pq${i}][value="0"]`);
for (let i = 0; i < 6; i++) await page.check(`input[name=sf${i}][value="0"]`);
await page.selectOption('#w5-by', { index: 1 }); await page.fill('#w5-rev', '老師代評：6 項都做到，結尾可以再停久一點');
for (let i = 0; i < 6; i++) await page.check(`input[name=av${i}][value="0"]`);
await page.selectOption('#w5-end', { index: 1 }); await page.fill('#w5-what', '三題都是，不用改');
for (const c of await page.$$('input[name=w5-ai]:checked')) await c.uncheck(); await page.check('input[name=w5-ai][value="0"]');
await page.screenshot({ path: SHOTS + 'ad_W5.png', fullPage: true }); await noAxe('W5');
await page.click('#w5-make'); await page.waitForSelector('#card-canvas');
ok((await page.textContent('#w5-out')).includes('6 / 6 完成') && !(await page.isVisible('#final-backup')), 'W5 正式說明卡；沒有「下載進度檔」');
ok((await page.getAttribute('#w5-out a[download]', 'download')).includes('907_班_12_號_廣告生'), '說明卡檔名有班級座號姓名', await page.getAttribute('#w5-out a[download]', 'download'));
ok(await page.evaluate(() => ['W0', 'W1', 'W2', 'W3', 'W4', 'W5'].every(i => STORE.level('media', i).done)), 'W0～W5 都記成完成');
await page.waitForTimeout(500); ok((await page.textContent('#ucards')).includes('6 / 6 步'), '課程小卡 6 / 6 步');
ok(await page.evaluate(() => { const d = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /11602-progress/.test(k)))); return !('levels' in d); }), '進度檔沒有多存一份 levels');

/* 評審沒過 → 只能產生草稿 → 修正後再產生正式卡；填完欄位後第一下就要有反應（2026-12-22 走流程抓到的） */
if (await page.isVisible('input[name=mj5][value="2"]')) await page.check('input[name=mj5][value="2"]'); await page.selectOption('#w5-end', { index: 2 }); await page.waitForTimeout(100);
ok((await page.textContent('#w5-make')).includes('草稿'), '評審結論「再修改」→ 按鈕變成產生草稿'); await page.click('#w5-make'); await page.waitForSelector('#draft-fix');
ok((await page.textContent('#w5-out')).includes('這是草稿，請勿交件'), '草稿標明請勿交件');
await page.selectOption('#w5-end', { index: 1 }); await page.click('#w5-make'); await page.waitForTimeout(400); ok((await page.textContent('#w5-out')).includes('6 / 6 完成'), '改成通過 → 正式說明卡');
await page.fill('#w5-what', ''); await page.fill('#w5-peer', ''); await page.click('#ready [data-go].primary'); await page.waitForTimeout(700);
ok(await page.evaluate(() => document.activeElement.id === 'w5-peer'), '「帶我去補填」：剛填完別的欄位，按第一下就會過去'); await page.fill('#w5-peer', '8 號'); await page.fill('#w5-what', '三題都是，不用改');
{ await page.click('.wsteps .step[data-i="1"]'); await page.waitForTimeout(900); const y = await page.evaluate(() => [document.querySelector('#panel h3').getBoundingClientRect().top, (document.querySelector('.ucards-ph.stuck>.ucards') || document.body).getBoundingClientRect().bottom]); ok(y[0] > 0 && (y[1] > 400 || y[0] >= y[1] - 2), '換步驟後，標題沒有被固定在上方的小卡蓋住', y.join()); }

console.log('三、改內容、換片長');
await page.click('.wsteps .step[data-i="2"]'); await page.waitForSelector('#w2-open'); await page.fill('#w2-end', '雨天有我'); await page.waitForTimeout(600);
ok((await page.textContent('.wsteps .step[data-i="4"]')).includes('待檢查') && (await rec('W5')).done, '改文案 → W4、W5 顯示「待檢查」；課程的完成（零件、評分）不會退回');
await page.click('[data-ver="30"]'); await page.waitForTimeout(300); await page.click('.wsteps .step[data-i="3"]'); await page.waitForSelector('.shot-card');
{ const s = (await rec('W3')).extra.shots.map(x => x.seg); ok(JSON.stringify(s) === '[0,2,2,2,4]', '15 → 30 秒：時段換算一次', s.join()); }
await page.click('[data-ver="15"]'); await page.waitForTimeout(300);
{ const s = (await rec('W3')).extra.shots.map(x => x.seg); ok(JSON.stringify(s) === '[0,1,1,1,2]', '30 → 15 秒：換回來一樣', s.join()); }
await page.click('.mtab[data-t="ai"]'); await page.waitForSelector('#ai-games .lvcard'); ok(!page.url().includes('#W'), '切到 AI 前導關：網址的 #W 清掉');
await page.goto(BASE + '/11602/media.html?x=1#W4'); await page.waitForSelector('#w4-stages'); ok(await page.isVisible('#music-lab'), '闖關地圖的 #W4 連結直接打開 W4（改過文案 → 從第 ① 段核對）');
await page.evaluate(() => { location.hash = '#W1'; }); await page.waitForSelector('#w1-obj'); ok(true, '改成 #W1 → 換到 W1');

/* 換電腦：家裡那台停在舊內容，雲端是學校寫的新內容 → 用新的 */
{ const r = await page.evaluate(() => {
    const p = STORE.me(); STORE.saveLevel('media', 'W1', { extra: { obj: '舊的' }, autosave: true });
    const old = STORE.level('media', 'W1'), now = Object.assign({}, old, { lastAt: old.lastAt + 60000, extra: Object.assign({}, old.extra, { obj: '新的' }) });
    STORE._cloud.merge(p, { modules: { media: { levels: { W1: now } } } }); const a = STORE.level('media', 'W1').extra.obj;
    STORE._cloud.merge(p, { modules: { media: { levels: { W1: old } } } }); return [a, STORE.level('media', 'W1').extra.obj, STORE.level('media', 'W1').done]; });
  ok(r[0] === '新的' && r[1] === '新的' && r[2], '換電腦：比較晚修改的內容留下來，舊的蓋不掉新的', r.join()); }

console.log('四、手機、獨立版');
await page.setViewportSize({ width: 390, height: 800 });
for (let i = 0; i < 6; i++) { await page.click(`.wsteps .step[data-i="${i}"]`); await page.waitForTimeout(300); const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(o <= 1, '手機 390px：W' + i + ' 沒有橫向捲動', o); }
await page.screenshot({ path: SHOTS + 'ad_m_W5.png', fullPage: true });
await page.setViewportSize({ width: 820, height: 1180 });
{ const c3 = await browser.newContext({ viewport: { width: 820, height: 1180 } }), p3 = await c3.newPage(); await p3.goto(BASE + '/11602/hub.html'); await login(p3, '907', '13', '接續生');
  await p3.evaluate(() => ['M1', 'M2', 'M3', 'M4'].forEach(i => STORE.saveLevel('media', i, { stars: 1 }))); await p3.goto(BASE + '/11602/media.html'); await p3.waitForSelector('#ai-games .lvcard'); ok(true, '「下一步建議」進來：概念闖關做完 → 直接打開 AI 前導關');
  await p3.evaluate(() => ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].forEach(i => STORE.saveLevel('media', i, { stars: 1 }))); await p3.goto(BASE + '/11602/media.html?a=1'); await p3.waitForSelector('#w0-name'); await p3.waitForTimeout(900);
  const y = await p3.evaluate(() => document.querySelector('#panel h3').getBoundingClientRect().top); ok(y > 0 && y < 400, 'AI 前導關也做完 → 直接打開工作站、看到 W0', y);
  await p3.goto(BASE + '/11602/media.html?a=2#ai'); await p3.waitForSelector('#w0-name'); ok(true, '第 4 週的「前往本週任務」：A5、A6 做完 → 接著 W0'); await c3.close(); }
const c2 = await browser.newContext(), p2 = await c2.newPage(); p2.on('pageerror', e => errors.push('獨立版 ' + e.message)); p2.on('response', r => { if (r.status() === 404) miss404.push(r.url()); });
await p2.goto(BASE + '/ad_studio/index.html'); await p2.fill('[name=nick]', '小測'); await p2.click('#nick-form .btn.primary'); await p2.waitForSelector('#w0-name');
ok((await p2.textContent('#watch-open')).includes('老師在課堂播放') && (await p2.getAttribute('.cinema img', 'src')) === 'media/cover.jpg' && (await p2.textContent('#studio')).includes('換裝置前先下載進度'), '獨立版照常：media/ 路徑、提醒下載進度');
ok((await p2.textContent('#studio')).includes('六節課怎麼上') && (await p2.locator('[data-lesson]').count()) === 6, '獨立版保留六節課');
await p2.click('.lesson-plan summary'); await p2.click('[data-lesson="3"]');
ok(await p2.isVisible('#w3-practice') && await p2.isVisible('#shoot') && !(await p2.$('#w3-mode')), '獨立版 W3 保留兩節與實拍提示');
await c2.close();
console.log('五、舊進度與重新檢查');
{ const c3 = await browser.newContext({ viewport: { width: 1000, height: 900 } }); const p = await c3.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
  const at = () => p.$$eval('.w4-stage', A => A.findIndex(x => !x.hidden) + 1), marks = () => p.$$eval('input[data-cl="music"]', A => A.map(x => +x.checked).join(''));
  const open = async h => { await p.goto(BASE + '/11602/hub.html'); await p.goto(BASE + '/11602/media.html#' + h); await p.waitForSelector('#panel h3'); await p.waitForTimeout(400); };
  await p.goto(BASE + '/11602/media.html'); await login(p, '907', '9', '舊進度');
  await p.evaluate(() => { const S = (i, e) => STORE.saveLevel('media', i, { done: true, extra: e }), six = [1, 1, 1, 1, 1, 1].map(Boolean);
    S('W0', { name: '阿拍' }); S('W1', { obj: '水壺', feats: ['一按就喝到水', 'b', 'c'], core: 0, who: '同學' }); S('W2', { mode: '字幕', mine: '口渴時的好朋友', lines: { open: '你渴了嗎？', feat: '一按水就來', end: '一按就解渴' } }); S('W3', { shots: [] });
    S('W4', { name: '我的歌', src: '自己錄的聲音', credit: '我自己', lic: '自己做的', beat: 12, checks: six }); S('W5', { app: 'iMovie', len: 15.2, ratio: '9:16 直式', guides: { iMovie: 3 }, checks: six, self: [0, 0, 0, 0, 0, 0], peer: '小明', pa: [0, 0, 0], end: '通過', what: '不用改喔' }); });
  await open('W4'); ok(await p.inputValue('#w4-len') === '15.2' && await p.inputValue('#w4-app') === 'iMovie' && await marks() === '11111111', '改版前的進度：長度、軟體、檢核都帶過來，不必重做');
  await open('W5'); await p.click('#back-to-cut'); ok(await at() === 2, 'W5「回 W4 看剪輯圖解」→ 直接到第 ② 段');
  await open('W2'); await p.fill('#w2-end', '一按就很解渴'); await p.fill('#w2-edit', '自己改短的'); await p.click('#w2-sv'); await p.waitForTimeout(700);
  await open('W4'); ok(await at() === 1 && await marks() === '10011110', '改文案 → 從第 ① 段核對，只重查三句話、標語和匯出', await marks());
  await p.click('[data-ver="30"]'); await open('W4'); ok(await marks() === '00000000', '換片長 → 八項全部重查');
  await p.click('[data-stage="2"]'); for (const c of await p.$$('input[data-cl="music"]')) await c.check(); await p.click('#w4-sv'); ok((await p.textContent('#w4-msg')).includes('目前 15.2 秒'), '長度不合新片長 → 說出目前幾秒');
  await p.click('[data-stage="0"]'); await p.click('[data-use] >> nth=0'); ok(await marks() === '11100000', '換音樂 → 只重查聲音、出處和匯出', await marks());
  await c3.close(); }
ok(!miss404.length, '沒有 404', miss404.join('\n'));
console.log('errors', errors);
await browser.close();
console.log(bad ? '✘ ' + bad + ' 項失敗' : '✔ 全部通過');
process.exit(bad || errors.length ? 1 : 0);
