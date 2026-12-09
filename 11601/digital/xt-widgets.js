/* =====================================================================
   🖱️ 單元一 滑鼠教具（2026-12-08）
   ---------------------------------------------------------------------
   同一套教具給兩個地方用：
   · 頁面練習（practice:true）：在本地給「方向」回饋（太大／太小、單數雙數），不直接說答案
   · 🔐 認證題（practice:false）：只把學生做出來的結果交給 onChange，對錯由伺服器判斷
   XW.cards(host, { n, value, lock, onChange })     權重紙牌（課本 p.10～11）：翻面＝1、背面＝0
   XW.ladder(host, { num, practice, onChange, onDone })  除法樓梯（課本 p.12）：÷2 取餘數、由後往前
   XW.ascii(host, { bytes, practice, onChange, onDone }) ASCII 查表偵探（課本 p.15～16）：點位元組、再點表格
   XW.formula(host, { chips, need, practice, onChange, onDone }) 公式積木（課本 p.21）：先組公式、再放數字
   XW.sort(host, { items, bins, need, practice, onChange, onDone }) 分類箱：點卡片、再點箱子（例如點陣圖／向量圖，課本 p.28～29）
   ===================================================================== */
(function () {
  var SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function sup(n) { return String(n).split('').map(function (d) { return SUP[+d]; }).join(''); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function shake(e) { e.classList.remove('xw-shake'); void e.offsetWidth; e.classList.add('xw-shake'); }

  var css = '' +
    '.xw-cards{display:flex;gap:.45rem;justify-content:center;flex-wrap:wrap}' +
    '.xw-col{display:flex;flex-direction:column;align-items:center;gap:.3rem}' +
    '.xw-card{width:3.6rem;height:4.9rem;border-radius:.8rem;border:2px solid #cbd5e1;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'font-family:inherit;transition:transform .25s,background .25s,box-shadow .25s;background:repeating-linear-gradient(45deg,#e2e8f0 0 6px,#f1f5f9 6px 12px);color:#64748b}' +
    '.xw-card .w{font-size:.75rem;font-weight:700}.xw-card .v{font-size:1.45rem;font-weight:900;line-height:1.1}' +
    '.xw-card.up{background:#fff;border-color:#2563eb;color:#1d4ed8;box-shadow:0 6px 16px rgba(37,99,235,.25);transform:translateY(-4px)}' +
    '.xw-card.down .v{visibility:hidden}.xw-card .v.l4{font-size:1.05rem}.xw-card .v.l5{font-size:.85rem}' +
    '.xw-byte{font-size:.75rem;font-weight:800;color:#64748b;text-align:center;margin:.3rem 0 .1rem}' +
    '.xw-card:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}' +
    '.xw-card[disabled]{cursor:default}' +
    '.xw-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '.xw-bit{font-family:"JetBrains Mono",monospace;font-weight:900;font-size:1.3rem;color:#94a3b8}.xw-bit.on{color:#2563eb}' +
    '.xw-lad{font-size:1.05rem}.xw-row{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;padding:.35rem .5rem;border-bottom:1px dashed #e2e8f0}' +
    '.xw-num{font-family:"JetBrains Mono",monospace;font-weight:900;min-width:2.6rem;text-align:right}' +
    '.xw-chip{min-width:2.4rem;height:2.4rem;border-radius:.6rem;border:2px solid #cbd5e1;background:#fff;font-weight:900;font-size:1.1rem;cursor:pointer;font-family:"JetBrains Mono",monospace}' +
    '.xw-chip.sel{background:#2563eb;color:#fff;border-color:#1d4ed8}.xw-chip.used{opacity:.35}' +
    '.xw-chip.pick{border-color:#f59e0b;box-shadow:0 0 0 3px rgba(245,158,11,.25)}' +
    '.xw-slots{display:flex;gap:.3rem;flex-wrap:wrap;align-items:center;min-height:2.6rem}' +
    '.xw-slot{width:2.2rem;height:2.4rem;border-radius:.5rem;border:2px dashed #94a3b8;display:flex;align-items:center;justify-content:center;font-weight:900;font-family:"JetBrains Mono",monospace;font-size:1.1rem}' +
    '.xw-slot.f{border-style:solid;border-color:#2563eb;color:#1d4ed8;background:#eff6ff}' +
    '.xw-btn{border:2px solid #2563eb;background:#2563eb;color:#fff;border-radius:999px;padding:.35rem .9rem;font-weight:800;cursor:pointer;font-family:inherit}' +
    '.xw-btn.ghost{background:#fff;color:#2563eb}.xw-btn[disabled]{opacity:.4;cursor:default}' +
    '.xw-tip{font-size:.85rem;font-weight:700;color:#475569;min-height:1.3rem}' +
    '.xw-shake{animation:xwShake .35s}@keyframes xwShake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}' +
    '@media (max-width:520px){.xw-cards{gap:.2rem;flex-wrap:nowrap}.xw-card{width:2.05rem;height:3.3rem;border-radius:.5rem;border-width:1.5px}.xw-card .v{font-size:.85rem}.xw-card .v.l4{font-size:.62rem}.xw-card .v.l5{font-size:.5rem}.xw-card .w{font-size:.6rem}.xw-bit{font-size:1rem}.xw-step{flex-wrap:nowrap;gap:.3rem}.xw-step .xw-num{min-width:2rem}.xw-chip{min-width:2.1rem;height:2.1rem}}';
  if (!document.getElementById('xw-css')) { var st = el('style'); st.id = 'xw-css'; st.textContent = css; document.head.appendChild(st); }

  /* ---------- 權重紙牌 ---------- */
  function cards(host, o) {
    o = o || {}; var n = o.n || 8, bits = [], btns = [], marks = [];
    host.innerHTML = ''; var rowsEl = [];
    for (var r = 0; r < Math.ceil(n / 8); r++) {   // 超過 8 張（16 位元）：每 8 張一排＝1 個位元組
      if (n > 8) host.appendChild(el('p', 'xw-byte', '第 ' + (r + 1) + ' 個位元組'));
      var rw = el('div', 'xw-cards'); host.appendChild(rw); rowsEl.push(rw);
    }
    for (var i = 0; i < n; i++) (function (i) {
      var p = n - 1 - i, w = Math.pow(2, p), col = el('div', 'xw-col'), row = rowsEl[Math.floor(i / 8)];
      var b = el('button', 'xw-card down', '<span class="xw-sr">權重 </span><span class="w">2' + sup(p) + '</span><span class="v' + (String(w).length >= 4 ? ' l' + String(w).length : '') + '">' + w + '</span>');
      b.type = 'button';   // 名稱＝看得到的字（2⁷ 128）前面加「權重」：不用 aria-label，避免念的和看的不一樣
      var m = el('span', 'xw-bit', '0');
      b.onclick = function () { if (o.lock) return; bits[i] = bits[i] ? 0 : 1; paint(); if (o.onChange) o.onChange(get()); };
      col.appendChild(b); col.appendChild(m); row.appendChild(col); btns.push(b); marks.push(m); bits.push(0);
    })(i);
    function paint() {
      for (var i = 0; i < n; i++) {
        btns[i].className = 'xw-card ' + (bits[i] ? 'up' : 'down'); btns[i].setAttribute('aria-pressed', bits[i] ? 'true' : 'false');
        marks[i].textContent = bits[i]; marks[i].className = 'xw-bit' + (bits[i] ? ' on' : '');
        if (o.lock) btns[i].disabled = true;
      }
    }
    function get() { return bits.join(''); }
    function set(s) {   // 接受 1～n 位的 0／1（不足左邊補 0）；不合格就不動
      s = String(s || '').replace(/\s+/g, ''); if (!/^[01]*$/.test(s) || s.length > n) return false;
      while (s.length < n) s = '0' + s; for (var i = 0; i < n; i++) bits[i] = +s[i]; paint(); return true;
    }
    /* 目前翻開的權重（只回傳「翻了哪幾張」，總和由學生自己算） */
    function weights() { var a = []; for (var i = 0; i < n; i++) if (bits[i]) a.push(Math.pow(2, n - 1 - i)); return a; }
    if (o.value != null) set(o.value); else paint();
    return { get: get, set: set, weights: weights, reset: function () { set(''); } };
  }

  /* ---------- 除法樓梯 ---------- */
  function ladder(host, o) {
    o = o || {}; var num = o.num, rows = [], order = [], phase = 1;
    host.innerHTML = '';
    var box = el('div', 'xw-lad'), list = el('div'), ctl = el('div', 'xw-row'), tip = el('p', 'xw-tip');
    var ans = el('div', 'xw-row'); ans.style.display = 'none';
    box.appendChild(el('div', 'xw-row', '<span class="xw-num">' + num + '</span><span class="small soft">← 從這裡開始，每次 ÷ 2</span>'));
    box.appendChild(list); box.appendChild(ctl); box.appendChild(ans); box.appendChild(tip); host.appendChild(box);
    var go = el('button', 'xw-btn', '⬇ ÷ 2 往下走'); go.type = 'button'; ctl.appendChild(go);
    var undo = el('button', 'xw-btn ghost', '↺ 重來'); undo.type = 'button'; ctl.appendChild(undo);
    function cur() { return rows.length ? rows[rows.length - 1].q : num; }
    function say(t) { tip.textContent = t || ''; }
    go.onclick = function () {
      if (rows.length && rows[rows.length - 1].r == null) { say('先點這一階的餘數是 0 還是 1。'); shake(list.lastChild); return; }
      var a = cur(); if (a === 0) return;
      var r = { a: a, q: Math.floor(a / 2), r: null }, line = el('div', 'xw-row xw-step');
      line.innerHTML = '<span class="xw-num">' + a + '</span><span>÷ 2 ＝</span><span class="xw-num">' + r.q + '</span><span>餘</span>';
      [0, 1].forEach(function (v) {
        var c = el('button', 'xw-chip', String(v)); c.type = 'button';
        c.onclick = function () {
          if (phase !== 1) return;
          if (o.practice && v !== a % 2) { say(a + ' 是' + (a % 2 ? '單數' : '雙數') + '，÷ 2 會剩下多少？'); shake(c); return; }
          r.r = v; line.querySelectorAll('.xw-chip').forEach(function (x) { x.classList.toggle('sel', x === c); });
          say(r.q === 0 ? '商數是 0 了，樓梯走完！接下來「由後往前」取餘數。' : ''); if (r.q === 0) toPhase2();
          emit();
        };
        line.appendChild(c);
      });
      r.line = line; rows.push(r); list.appendChild(line); say('');
    };
    undo.onclick = function () { rows = []; order = []; phase = 1; list.innerHTML = ''; ans.style.display = 'none'; go.disabled = false; say(''); emit(); };
    function toPhase2() {
      phase = 2; go.disabled = true; ans.style.display = '';
      ans.innerHTML = '<span class="small bold">由後往前取餘數：依序點上面每一階的餘數 →</span><span class="xw-slots"></span>';
      var slots = ans.querySelector('.xw-slots');
      for (var i = 0; i < rows.length; i++) slots.appendChild(el('span', 'xw-slot'));
      rows.forEach(function (r, i) {
        var c = r.line.querySelector('.xw-chip.sel'); c.classList.add('pick');
        c.onclick = function () {
          if (order.indexOf(i) >= 0) return;
          if (o.practice && i !== rows.length - 1 - order.length) { say('要從「最下面」那一階開始往上取喔。'); shake(c); return; }
          order.push(i); c.classList.add('used'); c.classList.remove('pick');
          var s = slots.children[order.length - 1]; s.textContent = r.r; s.classList.add('f');
          if (order.length === rows.length) { say(o.practice ? '' : '排好了！可以按「送出」。'); if (o.onDone) o.onDone(answer()); }
          emit();
        };
      });
    }
    function answer() { return order.map(function (i) { return rows[i].r; }).join(''); }
    function emit() { if (o.onChange) o.onChange(phase === 2 && order.length === rows.length ? answer() : ''); }
    return { answer: answer, reset: function () { undo.onclick(); } };
  }

  /* ---------- ASCII 查表偵探（課本 p.15～16）----------
     左邊：一排一排的 8 個位元（每排＝1 個位元組＝1 個字元）；右邊：ASCII 表（十進位、二進位、字元，和課本表 1-1-4 一樣）
     點一排 → 再到表裡點對應的那一格，字元就填進去 */
  var ASCII_TABLE = null;
  function asciiTable() {
    if (ASCII_TABLE) return ASCII_TABLE; ASCII_TABLE = [];
    for (var c = 32; c < 127; c++) { var b = c.toString(2); while (b.length < 8) b = '0' + b; ASCII_TABLE.push({ d: c, b: b, ch: String.fromCharCode(c) }); }
    return ASCII_TABLE;
  }
  function ascii(host, o) {
    o = o || {}; var bytes = o.bytes || [], got = bytes.map(function () { return null; }), cur = 0;
    host.innerHTML = '';
    var wrap = el('div', 'xw-asc'), left = el('div', 'xw-asc-l'), right = el('div', 'xw-asc-r'), tip = el('p', 'xw-tip');
    left.appendChild(el('p', 'tiny bold soft', '① 點一排位元組'));
    var rows = bytes.map(function (b, i) {
      var r = el('button', 'xw-asc-row', '<span class="xw-asc-b">' + b.slice(0, 4) + ' ' + b.slice(4) + '</span><span class="xw-asc-c">?</span>');
      r.type = 'button'; r.onclick = function () { cur = i; paint(); }; left.appendChild(r); return r;
    });
    right.appendChild(el('p', 'tiny bold soft', '② 在 ASCII 表裡點對應的那一格（表可以捲動）'));
    var tb = el('div', 'xw-asc-t'); tb.tabIndex = 0; tb.setAttribute('aria-label', 'ASCII 編碼表（可捲動）');
    asciiTable().forEach(function (e) {
      var cell = el('button', 'xw-asc-cell', '<span class="d">' + ('00' + e.d).slice(-3) + '</span><span class="b">' + e.b + '</span><span class="ch">' + (e.d === 32 ? '空白' : UIesc(e.ch)) + '</span>');
      cell.type = 'button';
      cell.onclick = function () {
        if (cur == null || cur >= bytes.length) { say('先在左邊點一排位元組。'); return; }
        if (o.practice && e.b !== bytes[cur]) { say('這一格是 ' + e.b + '，和第 ' + (cur + 1) + ' 排不一樣；一位一位對對看。'); shake(cell); return; }
        got[cur] = e.ch; say('');
        var nx = got.indexOf(null); cur = nx < 0 ? null : nx; paint(); emit();
        if (nx < 0 && o.onDone) o.onDone(word());
      };
      tb.appendChild(cell);
    });
    right.appendChild(tb); wrap.appendChild(left); wrap.appendChild(right); host.appendChild(wrap); host.appendChild(tip);
    function say(t) { tip.textContent = t || ''; }
    function word() { return got.map(function (c) { return c == null ? '?' : c; }).join(''); }
    function emit() { if (o.onChange) o.onChange(got.indexOf(null) < 0 ? word() : ''); }
    function paint() {
      rows.forEach(function (r, i) {
        r.classList.toggle('on', i === cur); r.classList.toggle('f', got[i] != null);
        r.querySelector('.xw-asc-c').textContent = got[i] == null ? '?' : (got[i] === ' ' ? '␣' : got[i]);
      });
    }
    paint();
    return { word: word };
  }
  function UIesc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var css2 = '.xw-asc{display:grid;grid-template-columns:minmax(10rem,14rem) 1fr;gap:1rem;align-items:start}' +
    '.xw-asc-l{display:flex;flex-direction:column;gap:.4rem}' +
    '.xw-asc-row{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.45rem .7rem;border:2px solid #cbd5e1;border-radius:.7rem;background:#fff;cursor:pointer;font-family:inherit}' +
    '.xw-asc-row.on{border-color:#f59e0b;box-shadow:0 0 0 3px rgba(245,158,11,.25)}.xw-asc-row.f{background:#eef2ff;border-color:#6366f1}' +
    '.xw-asc-b{font-family:"JetBrains Mono",monospace;font-weight:800;font-size:1.05rem;letter-spacing:.04em}' +
    '.xw-asc-c{font-family:"JetBrains Mono",monospace;font-weight:900;font-size:1.3rem;color:#4338ca;min-width:1.4rem;text-align:center}' +
    '.xw-asc-t{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.6rem,1fr));gap:.25rem;max-height:20rem;overflow:auto;padding:.25rem;border:1px solid #e2e8f0;border-radius:.7rem;background:#f8fafc}' +
    '.xw-asc-cell{display:flex;gap:.35rem;align-items:center;justify-content:space-between;padding:.25rem .4rem;border:1px solid #e2e8f0;border-radius:.45rem;background:#fff;cursor:pointer;font-family:"JetBrains Mono",monospace;font-size:.78rem}' +
    '.xw-asc-cell .ch{white-space:nowrap}.xw-asc-cell:hover{border-color:#6366f1;background:#eef2ff}.xw-asc-cell .d{color:#64748b}.xw-asc-cell .ch{font-weight:900;color:#1e293b;font-size:.95rem}' +
    '@media (max-width:640px){.xw-asc{grid-template-columns:1fr}.xw-asc-t{max-height:16rem}}';
  if (!document.getElementById('xw-css2')) { var st2 = el('style'); st2.id = 'xw-css2'; st2.textContent = css2; document.head.appendChild(st2); }

  /* ---------- 公式積木（課本 p.21）----------
     第 1 步：從因子卡裡挑 4 張放進「檔案大小 ＝ □ × □ × □ × □」（有干擾卡：解析度、像素數…）
     第 2 步：從題目給的數字卡裡挑數字放進每一格（要自己換單位：kHz→Hz、位元→位元組、分鐘→秒）
     practice：本地判斷，放錯會提示；認證：不判斷，只把 4 個數字乘起來交給 onChange（對錯由伺服器判斷）
     need（只有練習用）：{ hz, B, ch, sec }＝每一格正確的數字 */
  var FCARDS = [
    { k: 'hz', t: '取樣頻率', u: 'Hz' }, { k: 'B', t: '量化的位元組', u: 'Byte' }, { k: 'ch', t: '通道數', u: '' }, { k: 'sec', t: '秒數', u: '秒' },
    { k: 'x1', t: '解析度', u: 'DPI', why: '解析度（DPI）是影像用的，聲音用不到。' },
    { k: 'x2', t: '像素數', u: '寬×高', why: '像素是影像的格子，聲音用不到。' },
    { k: 'x3', t: '量化的位元數', u: 'bit', why: '課本的公式用「位元組」：電腦的容量以位元組計算，位元數要 ÷ 8。' }
  ];
  function fmtN(n) { var s = String(n), p = s.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return p.join('.'); }
  function formula(host, o) {
    o = o || {}; var slots = [null, null, null, null], vals = [null, null, null, null], pick = null, stage = 1;
    host.innerHTML = '';
    var box = el('div', 'xw-fx'), eq = el('div', 'xw-fx-eq'), tray = el('div', 'xw-fx-tray'), tip = el('p', 'xw-tip'), out = el('div', 'xw-fx-out');
    var head = el('p', 'tiny bold soft', '① 挑 4 張因子卡放進公式（先點卡片、再點空格；點已放好的格子可以拿回來）');
    box.appendChild(head); box.appendChild(eq); box.appendChild(tray); box.appendChild(tip); box.appendChild(out); host.appendChild(box);
    var cards = shuffleL(FCARDS.slice()), chips = (o.chips || []).map(function (v, i) { return { i: i, v: v }; });
    function shuffleL(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function say(t) { tip.textContent = t || ''; }
    function used(k) { return stage === 1 ? slots.some(function (c) { return c && c.k === k; }) : vals.some(function (c) { return c && c.i === k; }); }
    function draw() {
      eq.innerHTML = '<span class="xw-fx-lhs">檔案大小 ＝</span>';
      slots.forEach(function (c, i) {
        if (i) eq.appendChild(el('span', 'xw-fx-x', '×'));
        var s = el('button', 'xw-fx-slot' + (c ? ' f' : '') + (stage === 2 && vals[i] ? ' v' : ''));
        s.type = 'button';
        s.innerHTML = c ? '<span class="n">' + c.t + '</span><span class="val">' + (stage === 2 ? (vals[i] ? fmtN(vals[i].v) : '?') : '') + '</span>' : '<span class="n soft">空格</span>';
        s.onclick = function () { slotClick(i, s); };
        eq.appendChild(s);
      });
      tray.innerHTML = '';
      if (stage === 1) cards.forEach(function (c) {
        if (used(c.k)) return;
        var b = el('button', 'xw-fx-card' + (pick === c ? ' on' : ''), c.t + (c.u ? '<span class="u">（' + c.u + '）</span>' : ''));
        b.type = 'button'; b.draggable = true;
        b.onclick = function () { pick = pick === c ? null : c; draw(); };
        b.ondragstart = function (e) { pick = c; try { e.dataTransfer.setData('text/plain', c.k); } catch (x) {} };
        tray.appendChild(b);
      });
      else chips.forEach(function (c) {
        if (used(c.i)) return;
        var b = el('button', 'xw-fx-chip' + (pick === c ? ' on' : ''), fmtN(c.v));
        b.type = 'button'; b.draggable = true;
        b.onclick = function () { pick = pick === c ? null : c; draw(); };
        b.ondragstart = function (e) { pick = c; try { e.dataTransfer.setData('text/plain', String(c.i)); } catch (x) {} };
        tray.appendChild(b);
      });
      eq.querySelectorAll('.xw-fx-slot').forEach(function (s, i) {
        s.ondragover = function (e) { e.preventDefault(); }; s.ondrop = function (e) { e.preventDefault(); if (pick) slotClick(i, s); };
      });
    }
    function slotClick(i, s) {
      if (stage === 1) {
        if (!pick) { if (slots[i]) { slots[i] = null; draw(); } else say('先點一張因子卡。'); return; }
        if (o.practice && pick.why) { say('❌ ' + pick.why); shake(s); pick = null; draw(); return; }
        slots[i] = pick; pick = null; say(''); draw();
        if (slots.every(Boolean)) {
          if (o.practice && !['hz', 'B', 'ch', 'sec'].every(function (k) { return slots.some(function (c) { return c.k === k; }); })) { say('有一張卡不對，再檢查看看。'); return; }
          toStage2();
        }
        return;
      }
      if (!pick) { if (vals[i]) { vals[i] = null; out.innerHTML = ''; emit(); draw(); } else say('先點一個數字。'); return; }
      if (o.practice && o.need) {
        var want = o.need[slots[i].k], v = pick.v;
        if (v !== want) { say('❌ ' + hintFor(slots[i].k, v, want)); shake(s); pick = null; draw(); return; }
      }
      vals[i] = pick; pick = null; say(''); draw(); emit();
    }
    function hintFor(k, v, want) {
      if (k === 'hz') return v * 1000 === want ? '1 kHz ＝ 1000 Hz：取樣頻率要換成 Hz（每秒幾次）。' : '取樣頻率是「每秒取樣幾次」，看題目的 Hz 或 kHz。';
      if (k === 'B') return v === want * 8 ? '公式要「位元組」：量化的位元數 ÷ 8。' : '量化的位元組 ＝ 量化的位元數 ÷ 8。';
      if (k === 'ch') return '單聲道是 1 個通道，雙聲道是 2 個通道。';
      return v * 60 === want ? '1 分鐘 ＝ 60 秒：要換成秒數。' : '看題目錄了多久，換成秒數。';
    }
    function toStage2() {
      stage = 2; pick = null;
      head.textContent = '② 把題目的數字放進每一格（要換單位的先自己換好；點已放好的數字可以拿回來）';
      say(o.practice ? '公式組好了！和課本 p.21 一樣。接下來放數字。' : '公式組好了，接下來放數字。');
      draw();
    }
    function product() { return vals.reduce(function (a, c) { return a * c.v; }, 1); }
    function emit() {
      var full = stage === 2 && vals.every(Boolean);
      if (!full) { if (o.onChange) o.onChange(''); return; }
      var p = Math.round(product() * 1000) / 1000;
      out.innerHTML = '<p class="xw-fx-res">' + vals.map(function (c) { return fmtN(c.v); }).join(' × ') + ' ＝ <b>' + fmtN(p) + '</b> Byte</p>' +
        (o.practice ? '<p class="tiny soft">≒ ' + fmtN((p / 1024).toFixed(2)) + ' KB ≒ ' + fmtN((p / 1048576).toFixed(2)) + ' MB（1 KB ＝ 1024 Byte）。這是沒壓縮的 WAV；存成 MP3 會經過壓縮，檔案小很多。</p>' : '<p class="tiny soft">算出來的數字會自動填進答案，檢查沒問題再送出。</p>');
      if (o.onChange) o.onChange(String(p));
      if (o.onDone) o.onDone(p);
    }
    draw();
    return { product: product, stage: function () { return stage; } };
  }
  var css3 = '.xw-fx-eq{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem;margin:.4rem 0 .8rem}.xw-fx-lhs{font-weight:900;font-size:1.05rem}.xw-fx-x{font-weight:900;color:#64748b}' +
    '.xw-fx-slot{min-width:6.4rem;min-height:3.4rem;border:2px dashed #94a3b8;border-radius:.7rem;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.2rem .4rem;cursor:pointer;font-family:inherit}' +
    '.xw-fx-slot .n{font-size:.8rem;font-weight:800}.xw-fx-slot .soft{color:#94a3b8}.xw-fx-slot .val{font-family:"JetBrains Mono",monospace;font-weight:900;font-size:1.05rem;color:#0f766e}' +
    '.xw-fx-slot.f{border-style:solid;border-color:#0d9488;background:#f0fdfa}.xw-fx-slot.v{background:#ccfbf1}' +
    '.xw-fx-tray{display:flex;flex-wrap:wrap;gap:.45rem;padding:.6rem;border:1px solid #e2e8f0;border-radius:.8rem;background:#f8fafc;min-height:3rem}' +
    '.xw-fx-card,.xw-fx-chip{border:2px solid #cbd5e1;background:#fff;border-radius:.6rem;padding:.4rem .7rem;font-weight:800;cursor:grab;font-family:inherit}' +
    '.xw-fx-card .u{font-weight:600;color:#64748b;font-size:.8rem}.xw-fx-chip{font-family:"JetBrains Mono",monospace;font-size:1.05rem}' +
    '.xw-fx-card.on,.xw-fx-chip.on{border-color:#f59e0b;box-shadow:0 0 0 3px rgba(245,158,11,.25)}' +
    '.xw-fx-res{font-family:"JetBrains Mono",monospace;font-weight:800;margin-top:.5rem;overflow-wrap:break-word}.xw-fx-res b{color:#0f766e;font-size:1.15rem;white-space:nowrap}' +
    '@media (max-width:520px){.xw-fx-slot{min-width:4.6rem}.xw-fx-slot .n{font-size:.7rem}}';
  if (!document.getElementById('xw-css3')) { var st3 = el('style'); st3.id = 'xw-css3'; st3.textContent = css3; document.head.appendChild(st3); }

  /* ---------- 分類箱 ----------
     items：[{ t, why? }]；bins：[{ k, t }]；結果＝每張卡片放進的箱子 k，照卡片順序接成字串（全部放好才送出）
     practice＋need（每張卡片正確的 k）：放錯會晃、顯示 why */
  function sort(host, o) {
    o = o || {}; var items = o.items || [], bins = o.bins || [], at = items.map(function () { return null; }), pick = null;
    host.innerHTML = '';
    var tray = el('div', 'xw-so-tray'), row = el('div', 'xw-so-bins'), tip = el('p', 'xw-tip');
    host.appendChild(el('p', 'tiny bold soft', '先點一張卡片，再點它該去的箱子（點箱子裡的卡片可以拿回來）'));
    host.appendChild(tray); host.appendChild(row); host.appendChild(tip);
    function say(t) { tip.textContent = t || ''; }
    function card(i, inBin, binEl) {
      var b = el('button', 'xw-so-card' + (pick === i ? ' on' : ''), items[i].t); b.type = 'button'; b.draggable = !inBin;
      b.onclick = function (e) {
        e.stopPropagation();
        if (inBin) { if (pick != null) { drop(at[i], binEl); return; } at[i] = null; emit(); draw(); return; }   // 手上有卡片時點箱子裡的卡＝放進這個箱子
        pick = pick === i ? null : i; draw();
      };
      b.ondragstart = function (e) { pick = i; try { e.dataTransfer.setData('text/plain', String(i)); } catch (x) {} };
      return b;
    }
    function draw() {
      tray.innerHTML = '';
      items.forEach(function (_, i) { if (at[i] == null) tray.appendChild(card(i, false)); });
      if (!tray.children.length) tray.appendChild(el('span', 'tiny soft', '卡片都分好了！'));
      row.innerHTML = '';
      bins.forEach(function (bn) {
        var b = el('div', 'xw-so-bin'); b.setAttribute('role', 'button'); b.tabIndex = 0;
        b.appendChild(el('p', 'xw-so-bt', bn.t));
        items.forEach(function (_, i) { if (at[i] === bn.k) b.appendChild(card(i, true, b)); });
        b.onclick = function () { drop(bn.k, b); };
        b.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drop(bn.k, b); } };
        b.ondragover = function (e) { e.preventDefault(); }; b.ondrop = function (e) { e.preventDefault(); drop(bn.k, b); };
        row.appendChild(b);
      });
    }
    function drop(k, b) {
      if (pick == null) { say('先點一張卡片。'); return; }
      if (o.practice && o.need && o.need[pick] !== k) { say('❌ ' + (items[pick].why || '再想想看。')); shake(b); pick = null; draw(); return; }
      at[pick] = k; pick = null; say(''); draw(); emit();
    }
    function emit() {
      var full = at.every(function (x) { return x != null; });
      if (o.onChange) o.onChange(full ? at.join('') : '');
      if (full && o.onDone) o.onDone(at.join(''));
    }
    draw();
    return { get: function () { return at.slice(); } };
  }
  var css4 = '.xw-so-tray{display:flex;flex-wrap:wrap;gap:.45rem;padding:.6rem;border:1px solid #e2e8f0;border-radius:.8rem;background:#f8fafc;min-height:3rem;margin:.3rem 0 .7rem}' +
    '.xw-so-card{border:2px solid #cbd5e1;background:#fff;border-radius:.6rem;padding:.45rem .7rem;font-weight:700;cursor:pointer;font-family:inherit;text-align:left;font-size:.9rem}' +
    '.xw-so-card.on{border-color:#f59e0b;box-shadow:0 0 0 3px rgba(245,158,11,.25)}' +
    '.xw-so-bins{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:.7rem}' +
    '.xw-so-bin{border:2px dashed #94a3b8;border-radius:.9rem;padding:.6rem;min-height:7rem;display:flex;flex-direction:column;gap:.35rem;cursor:pointer;background:#fff}' +
    '.xw-so-bin:hover{border-color:#e11d48;background:#fff1f2}.xw-so-bin .xw-so-card{background:#fff1f2;border-color:#fda4af}' +
    '.xw-so-bt{font-weight:900;text-align:center}';
  if (!document.getElementById('xw-css4')) { var st4 = el('style'); st4.id = 'xw-css4'; st4.textContent = css4; document.head.appendChild(st4); }

  window.XW = { cards: cards, ladder: ladder, ascii: ascii, formula: formula, sort: sort, sup: sup };
})();
