// 🧩 跨單元任務的「解題機器人」：照 private/11601/quest.js 的正解，在畫面上把一次來回從頭做到尾（整合測試用）
// solveVisit(page, QS, q, n, opt)：opt.names（變數名稱）、opt.decide（Q1 第 3 次：'keep' 用 1080p 壓縮、'up' 換手機存原始檔）、
//   opt.fix（Q4 第 3 次額外選的清理，預設清除快取）、opt.fmt（Q4 第 3 次的格式 index，預設 MP3）
const NM = { Q1: { w: 'width', h: 'height', b: 'bits' }, Q2: { d: 'days', b: 'bits' }, Q3: { z: 'zh', e: 'en' }, Q4: { r: 'rate', b: 'bits', c: 'ch', s: 'sec' } };
const CODE = {
  'Q1-2': 'width = int(input("寬"))\nheight = int(input("高"))\nbits = int(input("位元"))\nprint(width * height * bits / 8 / 1024 / 1024)\n',
  'Q2-2': "days = int(input('?'))\nbits = ''\ncount = 0\nwhile count < 8:\n    bits = str(days % 2) + bits\n    days = days // 2\n    count += 1\nprint(bits)\n",
  'Q2-3': "days = int(input('?'))\nbits = ''\ncount = 0\nwhile count < 16:\n    bits = str(days % 2) + bits\n    days = days // 2\n    count += 1\nprint(bits)\n",
  'Q3-2': "zh = int(input('中'))\nen = int(input('英'))\nprint('Big-5', zh * 2 + en)\nprint('Unicode', (zh + en) * 2)\n",
  'Q4-2': "rate = int(input())\nbits = int(input())\nch = int(input())\nsec = int(input())\nsize = rate * bits * ch * sec // 8\nprint(size)\nif size > 2646000:\n    print('太大了')\n"
};
const mbOf = p => p[0] * p[1] * p[2] / 8 / 1048576;

export async function solveVisit(page, QS, q, n, opt = {}) {
  const V = QS[q].visits.find(v => v.n === n), nm = opt.names || NM[q], tok = t => t.replace(/\{(\w+)\}/g, (_, k) => nm[k] || k);
  const fbOk = () => page.waitForFunction(() => /note ok/.test(document.querySelector('#q-fb')?.innerHTML || ''), null, { timeout: 15000 });
  const waitP = (re, t) => page.waitForFunction(r => new RegExp(r).test(document.querySelector('#q-body')?.textContent || ''), re.source, { timeout: t || 15000 });
  async function clickText(sel, text) { for (const e of await page.$$(sel)) if ((await e.textContent()).trim() === text) { await e.click(); return; } throw new Error(q + '-' + n + ' 找不到：' + text); }
  async function next() { try { await page.waitForSelector('#q-nx', { timeout: 20000 }); } catch (e) { throw new Error(q + '-' + n + ' 等不到「下一步」：' + ((await page.textContent('#q-main').catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 600)); } await page.click('#q-nx'); }
  await page.waitForSelector('#q-body', { timeout: 20000 });
  for (let si = 0; si < V.steps.length; si++) {
    const st = V.steps[si];
    await page.waitForFunction(si => [...document.querySelectorAll('.q-steps .q-stp')].findIndex(x => x.classList.contains('on')) === si, si, { timeout: 30000 });   // 畫面換到第 si 步了
    if (st.type === 'order') {
      await page.waitForSelector('.q-slot');
      for (const a of [...new Set(st.cards.map(c => c.a).filter(Boolean))].sort((x, y) => x - y)) for (const c of st.cards.filter(c => c.a === a)) await clickText('.q-pool .pick', tok(c.t));
      await page.click('#q-chk'); await fbOk();
    } else if (/^(photos|bin|msg|wav)$/.test(st.type)) {
      const total = await page.$eval('#q-body p', p => +(p.textContent.match(/／ (\d+)/) || [])[1]);
      for (let k = 0; k < total; k++) {
        await waitP(new RegExp('第 ' + (k + 1) + ' ／'));
        if (st.type === 'photos') {
          const p = await page.$$eval('.q-kv dd', d => d.map(x => parseInt(x.textContent))), bits = (await page.textContent('.q-kv')).includes('灰階') ? 8 : 24;
          await page.fill('#q-in', mbOf([p[0], p[1], bits]).toFixed(1));
        } else if (st.type === 'bin') {
          const day = parseInt(await page.textContent('.q-day')), rows = []; let x = day;
          while (x > 0) { rows.push([Math.floor(x / 2), x % 2]); x = Math.floor(x / 2); }
          for (let i = 0; i < rows.length; i++) { if (i) await page.click('#q-add'); await page.fill(`.q-qi[data-i="${i}"]`, String(rows[i][0])); await page.click(`.q-ri[data-i="${i}"]`); if (rows[i][1]) await page.click(`.q-ri[data-i="${i}"]`); }
          const bits = day.toString(2).padStart(8, '0'); for (let i = 0; i < 8; i++) if (bits[i] === '1') await page.click(`.q-dot[data-i="${i}"]`);
        } else if (st.type === 'msg') {
          const s = await page.$$eval('.q-ch', e => e.map(x => x.textContent).join('')), zh = (s.match(/[㐀-鿿]/g) || []).length, en = (s.match(/[A-Za-z0-9]/g) || []).length;
          await page.fill('#q-b5', String(zh * 2 + en)); await page.fill('#q-uni', String((zh + en) * 2));
        } else {
          const dd = await page.$$eval('.q-kv dd', d => d.map(x => x.textContent)), w = [parseInt(dd[0]), parseInt(dd[1]), dd[2].includes('單') ? 1 : 2, parseInt(dd[3])], b = w[0] * w[1] * w[2] * w[3] / 8;
          await page.fill('#q-in', String(b)); await page.click(b > QS.Q4.limit ? '[data-o="1"]' : '[data-o="0"]');
        }
        await page.click('#q-ok'); await fbOk();
      }
      const nx = V.steps[si + 1]; if (!nx || nx.type !== 'zip') await next();
    } else if (st.type === 'zip') {
      await page.waitForSelector('.q-cmp');
      const row = await page.$$eval('.q-cmp tbody tr', r => r.map(x => [...x.children].map(c => c.textContent).join(' ｜ ')).find(t => t.includes('❓')));
      if (q === 'Q4') { const sec = parseInt(row.split('／').pop()); await page.fill('#q-in', String(16 * sec)); }
      else { const m = row.match(/(\d+) × (\d+)/), gray = row.includes('灰階'); await page.fill('#q-in', (mbOf([+m[1], +m[2], gray ? 8 : 24]) / QS.Q1.zip).toFixed(2)); }
      await page.click('#q-ok'); await next();
    } else if (st.type === 'multi') {
      for (let k = 0; k < st.qs.length; k++) {
        await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('（' + (k + 1) + '／'), k, { timeout: 15000 });
        const want = st.qs[k].o.filter(o => o[1] === 1 || (st.save === 'fix' && o[1] === 2 && (opt.fix || ['清除快取']).some(f => o[0].startsWith(f))));
        for (const o of want) await clickText('.q-opts .pick', o[0]);
        await page.click('#q-chk'); await fbOk();
      }
      if (await page.$('#q-nx')) await page.click('#q-nx');
    } else if (st.type === 'num') {
      for (let k = 0; k < st.qs.length; k++) {
        await page.waitForFunction(k => (document.querySelector('#q-body p')?.textContent || '').includes('（' + (k + 1) + '／'), k, { timeout: 15000 });
        const x = st.qs[k]; await page.fill('#q-in', x.bits ? String(x.a) : String(Math.round(x.a * 100) / 100)); await page.click('#q-ok'); await fbOk();
      }
    } else if (st.type === 'sort3') {
      await page.waitForSelector('.q-bk');
      const items = await page.$$eval('.q-bk-row .it', e => e.map(x => x.textContent));
      for (let i = 0; i < items.length; i++) await page.click(`.q-bk .pick[data-i="${i}"][data-b="${st.items.find(x => x[0] === items[i])[1]}"]`);
      await page.click('#q-chk'); await fbOk();
    } else if (st.type === 'names') {
      await page.waitForSelector('#q-nm-' + st.fields[0][0]);
      for (const f of st.fields) await page.fill('#q-nm-' + f[0], nm[f[0]]);
      await page.click('#q-chk'); await next();
    } else if (st.type === 'code') {
      await page.waitForSelector('#q-ed');
      await page.fill('#q-ed', CODE[q + '-' + n]); await page.click('#q-test'); await next();
    } else if (st.type === 'batch') {
      await page.waitForSelector('#q-go'); await page.click('#q-go'); await next();
    } else if (st.type === 'decide') {
      await page.waitForSelector('#q-plan');
      if (opt.decide === 'up') { await page.click('#q-plan .pick[data-k="0"]'); await page.click('#q-up'); await page.fill('#q-in', String(Math.round(mbOf(st.plans[0].p) * st.count))); }
      else { const k = st.plans.findIndex(p => p.z > 1 && p.p[0] >= st.minW && p.p[1] >= st.minH && mbOf(p.p) / p.z * st.count <= st.free); await page.click(`#q-plan .pick[data-k="${k}"]`); await page.fill('#q-in', (mbOf(st.plans[k].p) / st.plans[k].z * st.count).toFixed(1)); }
      await page.click('#q-ok'); await fbOk();
    } else if (st.type === 'fmt') {
      await page.waitForSelector('#q-plan');
      const k = opt.fmt == null ? st.plans.findIndex(p => p.mp3) : opt.fmt, p = st.plans[k];
      const mb = p.mp3 ? QS.Q4.mp3KB * st.sec * st.count / 1024 : p.p[0] * p.p[1] * p.p[2] * st.sec / 8 * st.count / 1048576;
      await page.click(`#q-plan .pick[data-k="${k}"]`); await page.fill('#q-in', mb.toFixed(1)); await page.click('#q-ok'); await fbOk();
    } else if (st.type === 'reason') {
      await page.waitForSelector('#q-why'); await page.fill('#q-why', '我照班導的要求比較了大小和需求，選了最適合的做法'); await page.click('#q-ok');
    }
  }
  await page.waitForFunction(() => /這一次完成了/.test(document.querySelector('#q-main')?.textContent || ''), null, { timeout: 20000 });
}
