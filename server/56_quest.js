/* =====================================================================
   🧩 跨單元任務（方案 B「我的手機」，docs/07～11、18、20）
   ---------------------------------------------------------------------
   qs { t, q, n, who, wallet, hand } → 開一局（第 n 次來回）：檢查前置收據（docs/18）、用「學期|班|號|姓名|任務」當種子，
                                        回傳每一步的題目（選項打亂、不含正解）
   qq { run, s, k, v }               → 第 s 步（第 k 小題）的答案；錯了扣 ❤️、給提示、換題；❤️ 用完進 🩹 修復站
                                        （修復站不扣心；把卡住的那一步做完，這一局就結束，要重新開始）
   qf { run }                        → 每一步都通過才結算：收據（mod＝quest、lv＝Q1-1、1⭐）＋技能樹、任務結果（extra）
   qh { run, what }                  → 求助（docs/18 第四節）：demo＝修復站第 2 次起「👀 看一次示範」（換一組數字做一遍）；
                                        fill＝⑤ 寫程式的「✍️ 填空版」（過了照樣 1⭐，技能樹「演算法」只長半節）
   · 補做模式：今天比建議週晚兩週以上 → ② 手動做只做 1 題（伺服器照 config.js 的 TERM_START 判斷，學生不能自己選）
   · 教師端：LOG_SHEET_ID 的試算表多一張「任務進度」（每人每次來回一列：步驟、卡住的步驟、修復站／示範／填空版次數）
   · 內容（步驟文字、正解）在 private/11601/quest.js → SV_ANS.quest
   · 四條任務的「題目」各是一種資料（kind）：photo 照片、bin 天數、msg 留言、wav 錄音；
     QS_K[kind] 負責出題、手算判斷、程式輸出判斷（公式都用課本的，伺服器當場算正解）
   · wallet：網頁存的收據 [{ mod, lv, stars, ts, rc }]，這裡逐一驗章，用來檢查前置、算點數（換手機）
   ===================================================================== */
var QS_MB = 1048576;
function qsSpec(term, q) { var T = (SV_ANS.quest || {})[term] || {}; var Q = T[q]; if (!Q) svFail('bad-item'); return Q; }
function qsVisit(Q, n) { var V = Q.visits.filter(function (v) { return v.n === n; })[0]; if (!V) svFail('bad-item'); return V; }
function qsHash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function qsMB(p) { return p[0] * p[1] * p[2] / 8 / QS_MB; }
function qsShuffle(a, R) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function qsRange(n, from) { var o = []; for (var i = 0; i < n; i++) o.push((from || 0) + i); return o; }
function qsNum(v) { var x = parseFloat(String(v == null ? '' : v).replace(/[,，\s]/g, '').replace(/[０-９．]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })); return isFinite(x) ? x : NaN; }
function qsFmt(x, d) { var m = Math.pow(10, d == null ? 1 : d); return String(Math.round(x * m) / m); }
function qsComma(x) { return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function qsSame(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function qsOutText(o) { var ev = Array.isArray(o && o.events) ? o.events.slice(0, 2000) : []; return ev.filter(function (e) { return e && e[0] === 'out'; }).map(function (e) { return String(e[1]); }).join(''); }
function qsNums(txt) { var m = pyHalf(txt).replace(/,/g, '').match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi); return m ? m.map(parseFloat) : []; }
function qsReq(need, f) { return (Array.isArray(need) ? need : [need]).some(function (x) { return pyReq(x, f); }); }   // 陣列＝其中一個成立就好（例：while 或 for）
/* 收據驗章（和 svReceipt 同一個字串） */
function qsVerify(term, who, r) {
  if (!r || !r.rc) return false;
  var w = who || {};
  return svSign([term, w.cls || '', w.seat || '', w.name || '', String(r.mod), String(r.lv), +r.stars, +r.ts].join('|')) === String(r.rc);
}
function qsWallet(term, who, list) {   // 驗過章的收據：{ 'mod/lv': stars }
  var ok = {};
  (Array.isArray(list) ? list : []).slice(0, 120).forEach(function (r) {
    if (r && qsVerify(term, who, r)) { var k = r.mod + '/' + r.lv; ok[k] = Math.max(ok[k] || 0, +r.stars || 0); }
  });
  return ok;
}
function qsRealWeek() { var t = (SV_ANS.quest || {}).termStart; if (!t) return null; return Math.floor((Date.now() - new Date(t + 'T00:00:00+08:00').getTime()) / 864e5 / 7) + 1; }
function qsOpenAll() { var u = (SV_ANS.quest || {}).openUntil; return !!u && new Date().toISOString().slice(0, 10) <= u; }   // 備課：config.js 的 OPEN_ALL_UNITS＋到期日（build 時帶進來）

/* ── 四種題目（kind）── pick：用種子出題 [[類別, 題目]…]（前 n 個是這一局的，後面是備用；答錯換同類別的）
   valid：網頁送回來的「手算過的題目」合不合法；inputs：餵給學生程式的輸入；label：測資表上的名字
   hand：② 手動做的判斷；code：程式輸出的判斷；zip：② 看懂壓縮 ─────────────────────────────── */
function qsBin(n, w) { var s = Number(n).toString(2); while (s.length < w) s = '0' + s; return s; }
function qsMsgCount(s) { s = String(s); return [(s.match(/[㐀-鿿가-힯]/g) || []).length, (s.match(/[A-Za-z0-9]/g) || []).length]; }
function qsWavCombos(Q) { var o = []; Q.rates.forEach(function (r) { Q.bitsList.forEach(function (b) { Q.chList.forEach(function (c) { Q.secList.forEach(function (s) { o.push([r, b, c, s]); }); }); }); }); return o; }
function qsWavBytes(p) { return p[0] * p[1] * p[2] * p[3] / 8; }
var QS_K = {
  photo: {
    pick: function (Q, R) {   // 先 1 張灰階＋2 張全彩
      var idx = qsShuffle(qsRange(Q.pool.length), R), gray = idx.filter(function (i) { return Q.pool[i][2] === 8; }), color = idx.filter(function (i) { return Q.pool[i][2] !== 8; });
      var first = qsShuffle([['g', gray[0]], ['c', color[0]], ['c', color[1]]], R), used = first.map(function (x) { return x[1]; });
      return first.concat(idx.filter(function (i) { return used.indexOf(i) < 0; }).map(function (i) { return [Q.pool[i][2] === 8 ? 'g' : 'c', i]; })).map(function (x) { return [x[0], Q.pool[x[1]]]; });
    },
    valid: function (Q, it) { return Q.pool.map(String).indexOf(String(it)) >= 0; },
    inputs: function (it) { return it.map(String); },
    label: function (it) { return it[0] + ' × ' + it[1] + ' × ' + it[2]; },
    hand: function (Q, st, it, v) {
      var a = qsNum(v), mb = qsMB(it); if (isNaN(a)) return null;
      return { ok: Math.abs(a - mb) <= st.tol + 1e-9, why: it[0] + ' × ' + it[1] + ' × ' + it[2] + ' ÷ 8 ÷ 1024 ÷ 1024 ≈ ' + qsFmt(mb) + ' MB' };
    },
    code: function (Q, st, it, txt) { var m = qsNums(txt), got = m.length ? m[m.length - 1] : null; return { pass: got != null && Math.abs(got - qsMB(it)) < st.tol, want: qsFmt(qsMB(it)) + ' MB', got: got == null ? null : qsFmt(got, 2) + ' MB' }; },
    zipAsk: function (Q, items) { var b = 0; items.forEach(function (p, i) { if (qsMB(p) > qsMB(items[b])) b = i; }); return b; },
    zip: function (Q, it) { var w = qsMB(it) / Q.zip; return { want: w, tol: Math.max(0.2, w * 0.05), why: '公式算 ' + qsFmt(qsMB(it)) + ' MB，相簿裡大約只有 ' + qsFmt(w, 2) + ' MB。' }; },
    demo: function (Q, st, it) {
      var b = it[0] * it[1] * it[2];
      return ['照片：寬 ' + it[0] + '、高 ' + it[1] + ' 像素，' + (it[2] === 8 ? '灰階 8 位元' : '全彩 24 位元'), '① ' + it[0] + ' × ' + it[1] + ' × ' + it[2] + ' ＝ ' + qsComma(b) + ' 位元',
        '② ÷ 8 ＝ ' + qsComma(b / 8) + ' Byte', '③ ÷ 1024 ＝ ' + qsFmt(b / 8 / 1024, 2) + ' KB', '④ 再 ÷ 1024 ≈ ' + qsFmt(b / 8 / QS_MB) + ' MB（四捨五入到小數第一位）'];
    },
    zipDemo: function (Q, it) { return ['照片 ' + it[0] + ' × ' + it[1] + '：沒壓縮 ' + qsFmt(qsMB(it)) + ' MB', 'JPEG 壓縮大約變成 1/' + Q.zip + '：' + qsFmt(qsMB(it)) + ' ÷ ' + Q.zip + ' ≈ ' + qsFmt(qsMB(it) / Q.zip, 2) + ' MB']; }
  },
  bin: {
    pick: function (Q, R) {   // 1～255：一個 ≥ 128、一個 < 16（練補 0）、一個中間
      var hi = qsShuffle(qsRange(128, 128), R), lo = qsShuffle(qsRange(15, 1), R), mid = qsShuffle(qsRange(112, 16), R);
      var first = qsShuffle([['hi', hi[0]], ['lo', lo[0]], ['mid', mid[0]]], R), out = first.slice();
      for (var i = 1; i <= 5; i++) out.push(['hi', hi[i]], ['lo', lo[i]], ['mid', mid[i]]);
      return out.map(function (x) { return [x[0], [x[1]]]; });
    },
    valid: function (Q, it) { return Array.isArray(it) && it.length === 1 && it[0] === Math.floor(it[0]) && it[0] >= 1 && it[0] <= 255; },
    inputs: function (it) { return [String(it[0])]; },
    label: function (it) { return it[0] + ' 天'; },
    rows: function (n) { var o = []; while (n > 0) { o.push([Math.floor(n / 2), n % 2]); n = Math.floor(n / 2); } return o; },
    hand: function (Q, st, it, v) {
      if (!v || !Array.isArray(v.rows)) return null;
      var want = QS_K.bin.rows(it[0]), got = v.rows.slice(0, 20).map(function (r) { return [Math.round(qsNum(r && r[0])), Math.round(qsNum(r && r[1]))]; }), bad = -1;
      for (var i = 0; i < Math.max(want.length, got.length); i++) if (!want[i] || !got[i] || want[i][0] !== got[i][0] || want[i][1] !== got[i][1]) { bad = i; break; }
      var bits = qsBin(it[0], st.width || 8);
      if (bad >= 0) return { ok: false, bad: bad, lvl: 0 };
      if (String(v.bits || '') !== bits) return { ok: false, bad: 'bits', lvl: 1 };
      return { ok: true, why: it[0] + ' → ' + bits };
    },
    code: function (Q, st, it, txt) {
      var w = st.width || 8, want = qsBin(it[0], w), runs = pyHalf(txt).match(/(?<![0-9])[01]+(?![0-9])/g) || [];
      var pass = runs.indexOf(want) >= 0, got = runs.filter(function (r) { return r.length === w; }).pop() || runs.sort(function (a, b) { return b.length - a.length; })[0] || null, tip = null;
      if (!pass && got) {
        if (got.split('').reverse().join('') === want) tip = 'rev';
        else if (got.length < w && want.slice(w - got.length) === got) tip = 'short';
      }
      return { pass: pass, want: want, got: got, tip: tip };
    },
    demo: function (Q, st, it) {
      var n = it[0], L = ['把 ' + n + ' 換成 ' + (st.width || 8) + ' 位元（短除法）：'];
      QS_K.bin.rows(n).forEach(function (r, i, a) { L.push((i ? a[i - 1][0] : n) + ' ÷ 2 ＝ ' + r[0] + ' 餘 ' + r[1]); });
      var raw = Number(n).toString(2);
      L.push('商數是 0，停。餘數<b>由下往上</b>讀：' + raw, '不夠 ' + (st.width || 8) + ' 位元，前面補 0：' + qsBin(n, st.width || 8) + '（亮的圓點就是 1）');
      return L;
    }
  },
  msg: {
    pick: function (Q, R) { return qsShuffle(Q.pool, R).map(function (s) { return ['m', s]; }); },
    valid: function (Q, it) { return Q.pool.indexOf(it) >= 0; },
    zhen: function (it) { return typeof it === 'string' ? qsMsgCount(it) : it; },
    want: function (it) { var c = QS_K.msg.zhen(it); return [c[0] * 2 + c[1], (c[0] + c[1]) * 2]; },
    inputs: function (it) { return QS_K.msg.zhen(it).map(String); },
    label: function (it) { var c = QS_K.msg.zhen(it); return (typeof it === 'string' ? '「' + it + '」' : '') + '中文 ' + c[0] + '、英文 ' + c[1]; },
    hand: function (Q, st, it, v) {
      var a = qsNum(v && v.b5), b = qsNum(v && v.uni), w = QS_K.msg.want(it), c = QS_K.msg.zhen(it); if (isNaN(a) || isNaN(b)) return null;
      return { ok: a === w[0] && b === w[1], lvl: a === w[0] ? 1 : 0, why: '中文 ' + c[0] + ' 個、英文 ' + c[1] + ' 個：Big-5 ＝ ' + c[0] + ' × 2 ＋ ' + c[1] + ' ＝ ' + w[0] + '；Unicode ＝ (' + c[0] + ' ＋ ' + c[1] + ') × 2 ＝ ' + w[1] };
    },
    code: function (Q, st, it, txt) {   // 先拿掉編碼名稱（Big-5 裡有數字 5），再取最後兩個數字
      var w = QS_K.msg.want(it), m = qsNums(pyHalf(txt).replace(/big\s*-?\s*5|unicode|utf\s*-?\s*8/gi, ' ')), t = m.slice(-2);
      return { pass: t.length === 2 && t[0] === w[0] && t[1] === w[1], want: w[0] + '、' + w[1], got: t.length ? t.join('、') : null };
    },
    demo: function (Q, st, it) {
      var c = QS_K.msg.zhen(it), w = QS_K.msg.want(it);
      return ['留言「' + it + '」：中文 ' + c[0] + ' 個，英文字母和數字 ' + c[1] + ' 個（一格一個字，慢慢數）', 'Big-5：中文 ' + c[0] + ' × 2 ＋ 英文 ' + c[1] + ' × 1 ＝ ' + w[0] + ' Byte',
        'Unicode：每個字都是 2 Byte → (' + c[0] + ' ＋ ' + c[1] + ') × 2 ＝ ' + w[1] + ' Byte'];
    }
  },
  wav: {
    pick: function (Q, R) {   // 保證 3 段裡有超過、有沒超過
      var all = qsShuffle(qsWavCombos(Q), R), cat = function (p) { return qsWavBytes(p) > Q.limit ? 'o' : 'u'; };
      var o = all.filter(function (p) { return cat(p) === 'o'; }), u = all.filter(function (p) { return cat(p) === 'u'; }), third = u[1];
      var first = qsShuffle([o[0], u[0], third], R), rest = all.filter(function (p) { return first.indexOf(p) < 0; });
      return first.concat(rest).map(function (p) { return [cat(p), p]; });
    },
    valid: function (Q, it) { return qsWavCombos(Q).map(String).indexOf(String(it)) >= 0; },
    inputs: function (it) { return it.map(String); },
    label: function (it) { return it[0] + ' Hz／' + it[1] + ' 位元／' + (it[2] === 1 ? '單' : '雙') + '聲道／' + it[3] + ' 秒'; },
    hand: function (Q, st, it, v) {
      var a = qsNum(v && v.bytes), size = qsWavBytes(it), over = size > Q.limit; if (isNaN(a) || !v || typeof v.over !== 'boolean') return null;
      return { ok: a === size && v.over === over, lvl: a === size ? 1 : 0, why: it[0] + ' × ' + it[1] + ' × ' + it[2] + ' × ' + it[3] + ' ÷ 8 ＝ ' + qsComma(size) + ' Byte，' + (over ? '超過上限' : size === Q.limit ? '剛好等於上限，不算超過' : '沒有超過上限') };
    },
    code: function (Q, st, it, txt) {
      var size = qsWavBytes(it), over = size > Q.limit, has = qsNums(txt).some(function (x) { return Math.abs(x - size) < 0.5; }), big = /太大/.test(txt);
      return { pass: has && big === over, want: qsComma(size) + (over ? '＋「太大」' : '（不提醒）'), got: (has ? qsComma(size) : '沒有正確的 Byte 數') + (big ? '＋「太大」' : ''), tip: size === Q.limit && big ? 'edge' : null };
    },
    zipAsk: function (Q, items) { var b = 0; items.forEach(function (p, i) { if (p[3] > items[b][3]) b = i; }); return b; },
    zip: function (Q, it) { var w = Q.mp3KB * it[3]; return { want: w, tol: 1, why: Q.mp3KB + ' KB × ' + it[3] + ' 秒 ＝ ' + w + ' KB；WAV 是 ' + qsComma(qsWavBytes(it) / 1024) + ' KB。' }; },
    demo: function (Q, st, it) {
      var b = it[0] * it[1] * it[2] * it[3], s = b / 8;
      return ['錄音：' + it[0] + ' Hz、' + it[1] + ' 位元、' + (it[2] === 1 ? '單聲道（1）' : '雙聲道（2）') + '、' + it[3] + ' 秒', '① ' + it[0] + ' × ' + it[1] + ' × ' + it[2] + ' × ' + it[3] + ' ＝ ' + qsComma(b) + ' 位元',
        '② ÷ 8 ＝ ' + qsComma(s) + ' Byte', '③ 和每段的上限（2646000 Byte）比：' + (s > Q.limit ? '比較大 → <b>超過</b>' : s === Q.limit ? '剛好一樣 → <b>不算超過</b>' : '比較小 → <b>沒有超過</b>')];
    },
    zipDemo: function (Q, it) { return ['錄音 ' + it[3] + ' 秒存成 MP3：每秒大約 ' + Q.mp3KB + ' KB', Q.mp3KB + ' × ' + it[3] + ' ＝ ' + Q.mp3KB * it[3] + ' KB（WAV 是 ' + qsComma(qsWavBytes(it) / 1024) + ' KB）']; }
  }
};
function qsKind(Q) { var K = QS_K[Q.kind || 'photo']; if (!K) svFail('bad-item'); return K; }
function qsSwap(run, k) {   // 答錯換一題：優先換同一類的
  var it = run.items, c = it.cat[k], j = -1;
  for (var i = 0; i < it.spare.length; i++) if (it.spare[i][0] === c) { j = i; break; }
  if (j < 0 && it.spare.length) j = 0;
  if (j >= 0) { var x = it.spare.splice(j, 1)[0]; it.cur[k] = x[1]; it.cat[k] = x[0]; }
}
function qsTests(run, Q, st) {   // 程式測資：第 1 次手算過的 3 題＋隱藏測資（或這一步自己指定的）
  if (st.tests) return st.tests.map(function (p) { return { p: p }; });
  return run.items.cur.map(function (p) { return { p: p }; }).concat((Q.hidden || []).map(function (p) { return { p: p, hidden: true }; }));
}

/* 每一步送到網頁的樣子（打亂、拿掉正解；打亂的方式記在 run.perm） */
function qsPub(run, Q, st, si) {
  var R = svSeeded(run.seed + 7919 * (si + 1) + run.salt), K = qsKind(Q), o = { id: st.id, type: st.type, mark: st.mark, say: st.say, prompt: st.prompt, kind: Q.kind || 'photo' };
  if (st.type === 'order') {
    var perm = qsShuffle(qsRange(st.cards.length), R); run.perm[st.id] = perm;
    o.n = st.cards.filter(function (c) { return c.a; }).length; o.blocks = !!st.blocks;
    o.cards = perm.map(function (i) { return { t: st.cards[i].t, k: st.cards[i].k, in: st.cards[i].in ? 1 : 0 }; });
  } else if (st.type === 'photos' || st.type === 'bin' || st.type === 'msg' || st.type === 'wav') {
    o.n = run.hn || st.n; o.k = run.sub; o.item = run.items.cur[run.sub]; o.width = st.width; o.after = st.after; o.limit = Q.limit;
  } else if (st.type === 'zip') {
    o.items = run.items.cur; o.ask = K.zipAsk(Q, run.items.cur); o.note = st.note; o.zip = Q.zip; o.mp3KB = Q.mp3KB;
  } else if (st.type === 'multi') {
    o.one = !!st.one;
    o.qs = st.qs.map(function (x, qi) { var p = qsShuffle(qsRange(x.o.length), R); run.perm[st.id + qi] = p; return { q: x.q, o: p.map(function (i) { return x.o[i][0]; }) }; });
  } else if (st.type === 'num') {
    o.qs = st.qs.map(function (x) { return { q: x.q, unit: x.unit || '', bits: x.bits || 0 }; });
  } else if (st.type === 'sort3') {
    var p3 = qsShuffle(qsRange(st.items.length), R); run.perm[st.id] = p3;
    o.buckets = st.buckets; o.items = p3.map(function (i) { return st.items[i][0]; });
  } else if (st.type === 'names') {
    o.fields = st.fields;
  } else if (st.type === 'code') {
    o.start = st.start; o.req = st.req.map(function (r) { return r.msg; }); o.ins = st.ins; o.key = st.key || 'code'; o.from = st.from || null; o.width = st.width; o.okMsg = st.okMsg;
    o.tests = qsTests(run, Q, st).map(function (t) { return { in: K.inputs(t.p), label: t.hidden ? '' : K.label(t.p), hidden: !!t.hidden }; });
  } else if (st.type === 'batch') {
    ['album', 'list', 'from', 'to', 'width', 'free', 'end'].forEach(function (k) { if (st[k] != null) o[k] = st[k]; });
    o.zip = Q.zip; o.limit = Q.limit;
  } else if (st.type === 'decide') {
    o.plans = st.plans.map(function (x) { return { t: x.t, p: x.p, z: x.z }; }); o.free = st.free; o.count = st.count; o.upGB = st.upGB; o.cost = st.cost;
    o.canUp = run.canUp; o.points = run.points; o.minW = st.minW; o.minH = st.minH; o.zip = Q.zip;
  } else if (st.type === 'fmt') {
    o.plans = st.plans.map(function (x) { return { t: x.t, p: x.p || null, mp3: !!x.mp3 }; }); o.count = st.count; o.sec = st.sec; o.minRate = st.minRate; o.mp3KB = Q.mp3KB;
    o.freed = qsFreed(run, Q).mb;
  } else if (st.type === 'reason') {
    o.min = st.min; o.label = st.label;
  }
  return o;
}
/* Q4 第 3 次：⑦-1 維修選了哪些「看方案」的清理（選項的第 4、5 格：空出幾 MB、哪一類） */
function qsFreed(run, Q) {
  var V = qsVisit(Q, run.n), st = V.steps.filter(function (s) { return s.save === 'fix'; })[0], out = { mb: 0, list: [] };
  if (!st || !run.out.fix) return out;
  run.out.fix.forEach(function (i) { var o = st.qs[0].o[i]; if (o && o[3]) { out.mb += o[3]; out.list.push(o); } });
  return out;
}
function qsLoad(req) { var run = svRun(req.run); if (run.kind !== 'q') svFail('bad-run'); return run; }
function qsStep(run) { var Q = qsSpec(run.term, run.q), V = qsVisit(Q, run.n); return { Q: Q, V: V, st: V.steps[run.step] }; }

SV_ACTIONS.qs = function (req) {
  var term = String(req.t), q = String(req.q || ''), n = +req.n, Q = qsSpec(term, q), V = qsVisit(Q, n), who = req.who || null, K = qsKind(Q);
  var W = qsWallet(term, who, req.wallet), open = qsOpenAll();
  var miss = (V.gate || []).filter(function (g) { return (W[g[0] + '/' + g[1]] || 0) < g[2]; });
  if (miss.length && !open) svFail('locked', { need: miss.map(function (g) { return g[0] + '/' + g[1]; }) });
  var w = who || {}, seed = qsHash([term, w.cls || '', w.seat || '', w.name || '', q].join('|'));
  var run = { id: svId(16), kind: 'q', term: term, mod: 'quest', lv: q + '-' + n, q: q, n: n, st: null, seed: seed, salt: svRnd(100000), who: who,
    hearts: SV_HEARTS, step: 0, sub: 0, perm: {}, tries: 0, repair: false, t0: Date.now(), tree: {}, out: {} };
  var hs = V.steps.filter(function (s) { return /^(photos|bin|msg|wav)$/.test(s.type); })[0], nh = hs ? hs.n : 3, rw = qsRealWeek();
  run.makeup = !!hs && !open && rw != null && rw - V.w >= 2;   // 補做模式：比建議週晚兩週以上 → ② 只做 1 題（docs/18）
  run.hn = run.makeup ? 1 : nh;
  var pk = K.pick(Q, svSeeded(seed));
  run.items = { cur: pk.slice(0, run.hn).map(function (x) { return x[1]; }), cat: pk.slice(0, run.hn).map(function (x) { return x[0]; }), spare: pk.slice(run.hn) };
  if (n > 1 && Array.isArray(req.hand) && req.hand.length >= 1 && req.hand.length <= 3 && req.hand.every(function (p) { return K.valid(Q, p); })) {   // 用第 1 次手算過的題目當測資（網頁送來的，要合法才算數；補做模式只有 1 題，再補種子的題目到 3 題）
    var hk = req.hand.map(String), more = pk.map(function (x) { return x[1]; }).filter(function (p) { return hk.indexOf(String(p)) < 0; });
    run.items.cur = req.hand.concat(more).slice(0, 3); run.items.cat = run.items.cur.map(function () { return 'x'; });
  }
  var dec = V.steps.filter(function (s) { return s.type === 'decide'; })[0];
  if (dec) {   // Q1 第 3 次：換手機要 G4 ⭐⭐、而且點數夠（點數＝驗過章的星星 × 10）
    var pts = 0; for (var k in W) pts += W[k] * 10;
    pts -= Math.max(0, Math.min(1000, +req.cos || 0));   // 🎨 買手機殼花掉的點數（網頁記的，只是外觀；docs/19 第六節）
    run.points = pts; run.canUp = (open || (W[dec.upNeed[0] + '/' + dec.upNeed[1]] || 0) >= dec.upNeed[2]) && pts >= dec.cost;
  }
  var steps = V.steps.map(function (st, si) { return qsPub(run, Q, st, si); });
  svSave(run);
  qsTrack(run, { state: '進行中', step: V.steps[0].mark, start: 1 });
  return { run: run.id, hearts: run.hearts, q: q, n: n, intro: V.intro, outro: V.outro, title: V.title, names0: Q.names0 || {}, makeup: run.makeup, steps: steps };
};

SV_ACTIONS.qq = function (req) {
  return svWithLock(function () {
    var run = qsLoad(req); if (run.dead) svFail('dead'); if (run.done) svFail('done');
    var s = +req.s; if (s !== run.step) svFail('bad-step');
    var X = qsStep(run), Q = X.Q, st = X.st, K = qsKind(Q), v = req.v, res = { ok: false };
    if (!st) svFail('bad-step');
    function hit(r) {
      r.ok = false;
      if (!run.repair) {
        run.hearts--;
        if (run.hearts <= 0) {   // 進修復站：同一步第幾次（跨局，記在快取 6 小時）→ 第 2 次起可以看示範、第 3 次記成「卡住」給老師看
          run.hearts = 0; run.repair = true; r.repair = true;
          var key = 'qrep:' + qsHash([run.term, (run.who || {}).cls, (run.who || {}).seat, (run.who || {}).name, run.lv, st.id].join('|')), cnt = (svGet(key) || 0) + 1;
          svPut(key, cnt); run.repairN = cnt; run.demoOk = cnt >= 2;
          qsTrack(run, { step: st.mark, repair: 1, stuck: cnt >= 3 ? st.mark : null });
        }
      }
      if (run.repair && run.demoOk) r.demo = true;
      run.tries++; return r;
    }
    function pass(r) {
      r.ok = true; run.tries = 0;
      for (var b in st.tree || {}) run.tree[b] = (run.tree[b] || 0) + st.tree[b];
      run.step++; run.sub = 0;
      if (run.repair) { run.dead = true; r.repairDone = true; }
      else if (X.V.steps[run.step]) r.next = qsPub(run, Q, X.V.steps[run.step], run.step);   // 下一步（有些步驟要用到這一步的結果，重新產生）
      return r;
    }
    if (st.type === 'order') {
      var perm = run.perm[st.id], got = Array.isArray(v) ? v.map(function (x) { return perm[+x]; }) : [];
      var want = st.cards.map(function (c) { return c.a; }).filter(Boolean).sort(function (a, b) { return a - b; });
      if (got.length !== want.length || got.some(function (c) { return c == null || !st.cards[c]; })) svFail('bad-answer');
      var bad = -1; for (var i = 0; i < want.length; i++) if (st.cards[got[i]].a !== want[i]) { bad = i; break; }
      if (bad < 0) pass(res);
      else { hit(res); res.bad = bad; res.hint = st.cards[got[bad]].a ? st.hintO : st.hintX; }
    } else if (st.type === 'photos' || st.type === 'bin' || st.type === 'msg' || st.type === 'wav') {   // ② 手動做：一題一題，答錯換一題
      var it = run.items.cur[run.sub], h = K.hand(Q, st, it, v);
      if (!h) svFail('bad-answer');
      if (h.ok) {
        res.ok = true; res.why = h.why; res.done = run.items.cur.slice(0, run.sub + 1);
        run.sub++; run.tries = 0;
        if (run.sub >= (run.hn || st.n)) pass(res);
        else res.item = run.items.cur[run.sub];
      } else {
        hit(res); res.bad = h.bad;
        var lv = h.lvl != null ? Math.max(h.lvl, run.tries - 1) : run.tries - 1;
        res.hint = st.hints[Math.min(lv, st.hints.length - 1)];
        qsSwap(run, run.sub); res.item = run.items.cur[run.sub];
      }
    } else if (st.type === 'zip') {
      var z = K.zip(Q, run.items.cur[K.zipAsk(Q, run.items.cur)]), a2 = qsNum(v);
      if (isNaN(a2)) svFail('bad-answer');
      if (Math.abs(a2 - z.want) <= z.tol) { res.why = z.why; pass(res); }
      else { hit(res); res.hint = st.hint; }
    } else if (st.type === 'multi') {   // 選項 [文字, 1＝要選／0＝不能選／2＝看情況, 選錯的回饋, …]
      var qi = run.sub, item = st.qs[qi], pm = run.perm[st.id + qi], sel = {};
      (Array.isArray(v) ? v : []).forEach(function (x) { if (pm[+x] != null) sel[pm[+x]] = 1; });
      var wrong = item.o.filter(function (o, i) { return sel[i] && !o[1]; }), missing = item.o.filter(function (o, i) { return !sel[i] && o[1] === 1; }).length;
      if (st.one && Object.keys(sel).length !== 1) svFail('bad-answer');
      if (!wrong.length && !missing) {
        res.ok = true; res.why = item.ok; run.sub++; run.tries = 0;
        if (st.save) run.out[st.save] = Object.keys(sel).map(Number).sort(function (a, b) { return a - b; });
        if (run.sub >= st.qs.length) pass(res);
      } else {
        hit(res); res.hint = st.hint;
        res.fbs = wrong.map(function (o) { return o[2]; }).filter(Boolean);
        if (!st.one && missing) res.miss = missing;
      }
    } else if (st.type === 'num') {
      var nq = st.qs[run.sub], okN;
      if (nq.bits) okN = String(v == null ? '' : v).replace(/\s/g, '') === String(nq.a);
      else { var a4 = qsNum(v); if (isNaN(a4)) svFail('bad-answer'); okN = Math.abs(a4 - nq.a) <= (nq.tol || 0) + 1e-9; }
      if (okN) { res.ok = true; res.why = nq.ok; run.sub++; run.tries = 0; if (run.sub >= st.qs.length) pass(res); }
      else { hit(res); res.hint = nq.hint; }
    } else if (st.type === 'sort3') {
      var p3 = run.perm[st.id], wr = [];
      if (!v || typeof v !== 'object') svFail('bad-answer');
      p3.forEach(function (orig, pos) { if (String(v[pos]) !== st.items[orig][1]) wr.push(pos); });
      if (!wr.length) { res.why = st.ok; pass(res); } else { hit(res); res.wrong = wr; res.hint = st.hint; }
    } else if (st.type === 'names') {   // 變數名稱：檢查寫法，不扣心（沒有標準答案）
      var RES = ['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield', 'print', 'input', 'int', 'float', 'str', 'count'];
      var nm = {}, err = '';
      st.fields.forEach(function (f) {
        var x = String((v || {})[f[0]] || '').trim(); nm[f[0]] = x;
        if (err) return;
        if (!x) err = f[1] + ' 還沒取名字。';
        else if (/\s/.test(x)) err = '「' + x + '」中間不能有空格，可以用底線。';
        else if (/^\d/.test(x)) err = '「' + x + '」不能用數字開頭。';
        else if (!/^[A-Za-z_][A-Za-z0-9_]{0,19}$/.test(x)) err = '「' + x + '」請只用英文字母、數字和底線（20 個字以內）。';
        else if (RES.indexOf(x) >= 0) err = '「' + x + '」是 Python 已經在用的字' + (x === 'count' ? '（程式裡要用它來數次數）' : '') + '，換一個吧。';
      });
      var vals = st.fields.map(function (f) { return nm[f[0]]; });
      if (!err && vals.some(function (x, i) { return vals.indexOf(x) !== i; })) err = st.fields.length + ' 個數字要用 ' + st.fields.length + ' 個不同的名字，不然程式會分不清楚。';
      if (err) { res.ok = false; res.warn = err; }
      else { run.out.names = nm; pass(res); res.after = st.after; res.formula = String(st.formula || '').replace(/\{(\w+)\}/g, function (_, k) { return nm[k] || k; }); }
    } else if (st.type === 'code') {   // 程式在學生的瀏覽器跑（Pyodide），輸出送回來比對；不扣心（除錯本來就要試很多次）
      var tests = qsTests(run, Q, st), outs = (v && v.outs) || [], tips = {};
      if (!Array.isArray(outs) || outs.length !== tests.length) svFail('bad-answer');
      var rows = tests.map(function (t, ti) {
        var o = outs[ti] || {}, c = K.code(Q, st, t.p, qsOutText(o)), okT = !o.err && c.pass;
        if (!okT && c.tip && st.tips && st.tips[c.tip]) tips[c.tip] = 1;
        return t.hidden ? { hidden: true, pass: okT } : { pass: okT, want: c.want, got: o.err ? null : c.got };
      });
      var feats = (v && v.feats) || null, reqs = st.req.map(function (r) { return qsReq(r.need, feats); });
      res.rows = rows; res.reqs = reqs; res.tips = Object.keys(tips).map(function (k) { return st.tips[k]; });
      if (rows.every(function (r) { return r.pass; }) && reqs.every(Boolean)) {
        run.out[st.key || 'code'] = 1;
        if (run.fillAt === st.id) { run.out.fill = 1; if (run.tree.alg) run.tree.alg = Math.max(0, run.tree.alg - 0.5); }   // 用填空版過關：演算法只長半節
        pass(res);
      } else { res.ok = false; run.codeFails = (run.codeFails || 0) + 1; if (st.fill && run.fillAt !== st.id) res.fillOk = true; }
    } else if (st.type === 'batch') {
      pass(res);
    } else if (st.type === 'decide') {
      var pl = st.plans[+(v && v.plan)], up = !!(v && v.up), a3 = qsNum(v && v.mb);
      if (!pl || isNaN(a3)) svFail('bad-answer');
      if (up && !run.canUp) svFail('bad-answer');
      var need = qsMB(pl.p) / pl.z * st.count, room = st.free + (up ? st.upGB * 1024 : 0), why = [];
      if (Math.abs(a3 - need) > st.tol) why.push('mb');
      else {
        if (need > room) why.push('full');
        if (pl.p[0] < st.minW || pl.p[1] < st.minH || pl.p[2] < st.minBits) why.push('blur');
      }
      if (why.length) { hit(res); res.why = why; }
      else {
        run.out.decide = { plan: +v.plan, up: up, mb: Math.round(need * 10) / 10 };
        res.msg = up ? st.okUp : st.okKeep.replace('{left}', qsFmt(room - need, 0) + ' MB');
        pass(res);
      }
    } else if (st.type === 'fmt') {   // Q4 第 3 次：選錄音格式（剩餘空間＝手機頁算的＋這一局維修清出來的）
      var fp = st.plans[+(v && v.plan)], a5 = qsNum(v && v.mb), free = Math.max(0, Math.min(300000, qsNum(v && v.free) || 0));
      if (!fp || isNaN(a5)) svFail('bad-answer');
      var needF = fp.mp3 ? Q.mp3KB * st.sec * st.count / 1024 : qsWavBytes(fp.p.concat([st.sec])) * st.count / QS_MB, roomF = free + qsFreed(run, Q).mb, whyF = [];
      if (Math.abs(a5 - needF) > st.tol + 1e-9) whyF.push('mb');
      else {
        if (needF > roomF) whyF.push('full');
        if (!fp.mp3 && fp.p[0] < st.minRate) whyF.push('low');
      }
      if (whyF.length) { hit(res); res.why = whyF; }
      else { run.out.fmt = { plan: +v.plan, mb: Math.round(needF * 10) / 10 }; res.msg = fp.mp3 ? st.okMp3 : st.okWav; pass(res); }
    } else if (st.type === 'reason') {
      var t = String(v || '').trim();
      if (t.length < st.min) { res.ok = false; res.warn = (st.warn || '再多寫一點') + '（' + st.min + ' 字以上）。'; }
      else { run.out.reason = t.slice(0, 200); pass(res); }
    } else svFail('bad-step');
    svSave(run);
    res.hearts = run.hearts; res.step = run.step; res.sub = run.sub; if (run.repair) res.inRepair = true;
    return res;
  });
};

SV_ACTIONS.qf = function (req) {
  return svWithLock(function () {
    var run = qsLoad(req); if (run.done) svFail('done'); if (run.dead) svFail('dead');
    var X = qsStep(run), Q = X.Q;
    if (run.step < X.V.steps.length) svFail('incomplete');
    run.done = true; svSave(run);
    var rc = svReceipt(run, 1), extra = { tree: run.tree };
    if (run.n === 1) { extra.hand = run.items.cur; if (run.q === 'Q1') extra.photos = run.items.cur; if (run.out.names) extra.names = run.out.names; }
    if (run.out.decide) {
      var d = run.out.decide, st = X.V.steps.filter(function (s) { return s.type === 'decide'; })[0];
      extra.plan = d.plan; extra.planT = st.plans[d.plan].t; extra.store = d.mb; if (d.up) { extra.gb = st.upGB; extra.spend = st.cost; }
    }
    if (run.out.fmt) {   // Q4：錄音存進手機、維修清出來的空間、關掉自動下載（從這一週起不再增加）
      var f = run.out.fmt, sf = X.V.steps.filter(function (s) { return s.type === 'fmt'; })[0];
      extra.plan = f.plan; extra.planT = sf.plans[f.plan].t;
      extra.adds = [['rec', f.mb, Q.icon + ' 錄音祝福 30 段（' + sf.plans[f.plan].t + '）']].concat(qsFreed(run, Q).list.map(function (o) { return [o[4], -o[3], '🧹 ' + o[0]]; }));
      extra.stopWeekly = X.V.w;
    }
    if (run.out.reason) extra.reason = run.out.reason;
    if (run.out.fill) extra.fill = 1;
    if (qsRepaired(run, X.V)) extra.rep = 1;   // 🩹 越挫越勇：這一次來回之前進過修復站（快取 6 小時內），還是回來做完了
    if (run.makeup) extra.makeup = 1;
    if (run.demos) extra.demos = run.demos;
    svLog(run, 1, '跨單元任務，剩 ' + run.hearts + ' 顆❤️' + (run.makeup ? '、補做模式' : '') + (run.out.fill ? '、填空版' : '') + (run.demos ? '、看示範 ' + run.demos + ' 次' : ''));
    qsTrack(run, { state: '完成', done: 1 });
    return { ok: true, stars: 1, rc: rc.rc, ts: rc.ts, extra: extra };
  });
};

/* ── 求助：👀 看一次示範（修復站第 2 次起）、✍️ 填空版（寫程式沒過之後）── */
function qsDemo(run, Q, st) {
  var K = qsKind(Q), out = { title: '👀 示範：' + st.mark, lines: [] }, L = out.lines;
  if (/^(photos|bin|msg|wav)$/.test(st.type)) {   // 換一組數字，把這一步完整做一遍
    var cur = String(run.items.cur[run.sub]), it = (run.items.spare.filter(function (x) { return String(x[1]) !== cur; })[0] || [0, run.items.cur[run.sub]])[1];
    out.title = '👀 示範：換一組數字做一遍'; [].push.apply(L, K.demo(Q, st, it)); L.push('看懂了嗎？換你用自己的數字做。');
  } else if (st.type === 'zip') {
    var ask = K.zipAsk(Q, run.items.cur), other = run.items.cur.filter(function (x, i) { return i !== ask; })[0] || run.items.cur[ask];
    [].push.apply(L, K.zipDemo(Q, other));
  } else if (st.type === 'order') {   // 示範前一半的格子
    var want = st.cards.filter(function (c) { return c.a; }).sort(function (a, b) { return a.a - b.a; }), half = Math.ceil(want.length / 2);
    L.push('前 ' + half + ' 格是這樣排的（後面換你想）：'); want.slice(0, half).forEach(function (c, i) { L.push('第 ' + (i + 1) + ' 格：' + c.t); });
    if (st.hintO) L.push('想一想：' + st.hintO);
  } else if (st.type === 'multi') {   // 一個要選的、一個不用選的（附理由）
    var x = st.qs[run.sub], yes = x.o.filter(function (o) { return o[1] === 1; })[0], no = x.o.filter(function (o) { return o[1] === 0; })[0];
    if (yes) L.push('✔「' + yes[0] + '」要選。'); if (no) L.push('✘「' + no[0] + '」不用選' + (no[2] ? '：' + no[2] : '。')); if (st.hint) L.push(st.hint);
  } else if (st.type === 'sort3') {   // 示範一半的項目放哪一籃
    var nm = {}; st.buckets.forEach(function (b) { nm[b[0]] = b[1]; });
    var pick = st.items.filter(function (_, i) { return i % 2 === 0; });
    L.push('先看這幾個放哪裡：'); pick.forEach(function (it) { L.push('「' + it[0] + '」→ ' + nm[it[1]]); }); if (st.hint) L.push(st.hint);
  } else if (st.type === 'num') {
    var nq = st.qs[run.sub]; L.push(nq.demo || nq.hint || '再看一次題目給的數字。');
  } else if (st.type === 'decide') {
    var p0 = st.plans[0], m0 = qsMB(p0.p) / p0.z;
    L.push('算一個方案給你看：' + p0.t, '一張：' + p0.p.join(' × ') + ' ÷ 8 ÷ 1024 ÷ 1024 ≈ ' + qsFmt(qsMB(p0.p)) + ' MB' + (p0.z > 1 ? '，壓縮 ÷ ' + p0.z + ' ≈ ' + qsFmt(m0, 2) + ' MB' : '（沒壓縮）'),
      st.count + ' 張：' + qsFmt(m0, 2) + ' × ' + st.count + ' ≈ ' + qsComma(m0 * st.count) + ' MB；手機只剩 ' + st.free + ' MB → ' + (m0 * st.count > st.free ? '存不下' : '放得下'),
      '每個方案都要檢查三件事：MB 算對、放得下、至少 ' + st.minW + ' × ' + st.minH + ' 全彩。');
  } else if (st.type === 'fmt') {
    var w = st.plans.filter(function (x) { return x.p && x.p[0] >= st.minRate; })[0], one = qsWavBytes(w.p.concat([st.sec]));
    L.push('算一個格式給你看：' + w.t, '一段：' + w.p.join(' × ') + ' × ' + st.sec + ' ÷ 8 ＝ ' + qsComma(one) + ' Byte', st.count + ' 段：' + qsComma(one) + ' × ' + st.count + ' ÷ 1024 ÷ 1024 ≈ ' + qsFmt(one * st.count / QS_MB) + ' MB',
      'MP3 不能用 App 算：每秒約 ' + Q.mp3KB + ' KB × 秒數 × 段數，再 ÷ 1024 變成 MB。', '再檢查：放得下（手機剩的＋維修清出來的）、取樣頻率至少 ' + st.minRate + ' Hz。');
  } else L.push(st.hint || '照提示再試一次。');
  return out;
}
SV_ACTIONS.qh = function (req) {
  return svWithLock(function () {
    var run = qsLoad(req); if (run.dead) svFail('dead'); if (run.done) svFail('done');
    var X = qsStep(run), st = X.st; if (!st) svFail('bad-step');
    if (req.what === 'demo') {
      if (!run.repair || !run.demoOk) svFail('bad-step');
      run.demos = (run.demos || 0) + 1; svSave(run);
      qsTrack(run, { step: st.mark, demo: 1 });
      return { demo: qsDemo(run, X.Q, st) };
    }
    if (req.what === 'fill') {
      if (st.type !== 'code' || !st.fill || !run.codeFails) svFail('bad-step');
      run.fillAt = st.id; svSave(run);
      qsTrack(run, { step: st.mark, fill: 1 });
      return { fill: st.fill };
    }
    svFail('bad-step');
  });
};

/* ── 教師端：「任務進度」工作表（LOG_SHEET_ID 那一份）── 每人每次來回一列，事件發生時更新（開始、進修復站、看示範、填空版、完成） */
var QS_TRACK_HEAD = ['更新時間', '學期', '班級', '座號', '姓名', '任務', '狀態', '目前步驟', '卡住的步驟', '修復站次數', '看示範次數', '填空版', '補做模式', '開始次數', '完成時間'];
function qsTrack(run, ev) {
  var id = PropertiesService.getScriptProperties().getProperty('LOG_SHEET_ID');
  if (!id) return;
  try {
    var ss = SpreadsheetApp.openById(id), sh = ss.getSheetByName('任務進度'), w = run.who || {};
    if (!sh) {
      sh = ss.insertSheet('任務進度'); sh.appendRow(QS_TRACK_HEAD); sh.setFrozenRows(1);
      var sum = ss.getSheetByName('任務卡住統計') || ss.insertSheet('任務卡住統計');   // 老師一打開就看得到：哪一次來回、哪一步卡住最多人
      sum.getRange(1, 1).setFormula("=IFERROR(QUERY('任務進度'!A:O,\"select F, I, count(E) where I <> '' group by F, I order by count(E) desc label count(E) '人數'\",1),\"還沒有人卡住\")");
    }
    var key = [run.term, w.cls || '', w.seat || '', w.name || '', run.lv].join('|'), n = sh.getLastRow(), row = -1, old = null;
    if (n > 1) {
      var keys = sh.getRange(2, 2, n - 1, 5).getValues();
      for (var i = keys.length - 1; i >= 0; i--) if (keys[i].join('|') === key) { row = i + 2; break; }
    }
    if (row > 0) old = sh.getRange(row, 1, 1, QS_TRACK_HEAD.length).getValues()[0];
    var o = old || [new Date(), run.term, svCell(w.cls, 8), svCell(w.seat, 4), svCell(w.name, 20), run.lv, '', '', '', 0, 0, '', '', 0, ''];
    o[0] = new Date(); if (old) for (var z = 2; z < 5; z++) o[z] = svCell(o[z], 20);   // 從試算表讀回來會少掉開頭的 '，寫回去前再補一次
    if (o[6] !== '完成' || ev.done) o[6] = ev.state || o[6] || '進行中';
    if (ev.step) o[7] = ev.step;
    if (ev.stuck) o[8] = ev.stuck;
    if (ev.repair) o[9] = (+o[9] || 0) + 1;
    if (ev.demo) o[10] = (+o[10] || 0) + 1;
    if (ev.fill) o[11] = '用過';
    if (run.makeup) o[12] = '是';
    if (ev.start) o[13] = (+o[13] || 0) + 1;
    if (ev.done) { o[14] = new Date(); o[7] = '全部完成'; }
    if (row > 0) sh.getRange(row, 1, 1, o.length).setValues([o]); else sh.appendRow(o);
  } catch (e) { /* 紀錄失敗不影響作答 */ }
}

/* 這一次來回的任何一步，最近進過修復站嗎（hit() 記的次數，快取 6 小時） */
function qsRepaired(run, V) {
  var w = run.who || {};
  return V.steps.some(function (st) { return (svGet('qrep:' + qsHash([run.term, w.cls, w.seat, w.name, run.lv, st.id].join('|'))) || 0) > 0; });
}
