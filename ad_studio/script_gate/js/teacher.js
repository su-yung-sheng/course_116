/* =====================================================================
   📝 腳本過關站 · 教師端
   ① 連線（後端網址＋老師密碼）
   ② 作業：建立／修改規定（可上傳範本請 AI 產生規定草稿）、試評、開放／關閉、學生連結
   ③ 結果：每位學生的次數、通過與否、沒過的規定、需要老師看的；重設次數；匯出 CSV
   ===================================================================== */
(function () {
  var G = GT, esc = G.esc, status = null, tasks = [];
  var TONES = ['溫和、多鼓勵', '直接、說重點', '像學長姐一樣'];
  var PRESETS = {
    ad30: { label: '🎬 30 秒廣告腳本', r: { title: '30 秒廣告腳本', kind: '30 秒廣告的腳本（三句文案＋鏡頭清單＋配樂）', length: '影片約 30 秒、8～12 個鏡頭', items: [
      { t: '開場抓注意', d: '0–3 秒有問句、反差或有趣的動作', must: true },
      { t: '核心特色清楚', d: '寫出一個核心特色，並安排至少 2 個鏡頭拍它', must: true },
      { t: '三句文案齊全', d: '有開場句、特色句、收尾標語，每句 15 字內', must: true },
      { t: '鏡頭寫清楚', d: '每個鏡頭寫了拍什麼、角度、秒數，用手機拍得到', must: true },
      { t: '配樂有出處', d: '寫了曲名和出處，授權可以使用', must: false },
      { t: '不誇大', d: '沒有「最」「第一」「保證」這類誇大用詞', must: false }] } },
    video: { label: '🎥 一般影片腳本', r: { title: '影片腳本', kind: '短影片腳本（分鏡、旁白或字幕）', length: '1～3 分鐘', items: [
      { t: '主題清楚', d: '開頭或結尾說得出影片要傳達的一個主要訊息', must: true },
      { t: '開頭吸引人', d: '前 5 秒有問題、畫面或事件', must: true },
      { t: '段落完整', d: '有開頭、中間、結尾三段', must: true },
      { t: '畫面具體', d: '每一段寫了要拍的畫面，拍得出來', must: true },
      { t: '旁白自然', d: '旁白或字幕用說的聽得懂、沒有錯字', must: false },
      { t: '素材有出處', d: '音樂、圖片寫了出處，或是自己做的', must: false }] } },
    drama: { label: '🎭 短劇劇本', r: { title: '短劇劇本', kind: '短劇劇本（角色、場景、對白、動作指示）', length: '演出 3～5 分鐘', items: [
      { t: '角色表', d: '列出角色，每個角色有一句個性或目標', must: true },
      { t: '場景標示', d: '每一場寫了地點和時間', must: true },
      { t: '有衝突轉折', d: '中間出現問題或衝突，後面有轉折或解決', must: true },
      { t: '動作指示', d: '用括號寫出重要動作或表情', must: true },
      { t: '結局呼應主題', d: '結尾和開頭的問題或主題有關', must: false },
      { t: '演得出來', d: '人數、道具在教室或舞台做得到', must: false }] } }
  };

  /* ── 老師密碼：不勾「記住」只存到關掉分頁 ── */
  function key() { try { return sessionStorage.getItem('gate-tkey') || localStorage.getItem('gate-tkey') || ''; } catch (e) { return ''; } }
  function setKey(k, rem) { try { sessionStorage.removeItem('gate-tkey'); localStorage.removeItem('gate-tkey'); if (k) (rem ? localStorage : sessionStorage).setItem('gate-tkey', k); } catch (e) {} }
  function tcall(a, d) { return G.call(a, Object.assign({ key: key() }, d || {})); }

  /* ================= ① 連線 ================= */
  function drawConn(err) {
    var box = document.getElementById('conn'), ok = !!status;
    box.innerHTML = '<details class="card"' + (ok ? '' : ' open') + '><summary class="row between"><h2 class="h2">🔌 連線</h2>' +
      (ok ? '<span class="chip ok">✅ 已連線・' + esc(status.model) + '</span>' : '<span class="chip warn">⚠️ 還沒連線</span>') + '</summary>' +
      '<p class="small soft mt1">第一次用？先照 <a href="docs/manual.html#appendix">站內部署步驟</a> 把後端部署好（約 10 分鐘）。</p>' +
      '<div class="grid g2 mt2"><label class="field">後端網址（Apps Script 網頁應用程式，/exec 結尾）<input class="input" id="c-url" value="' + esc(G.api()) + '" placeholder="https://script.google.com/macros/s/…/exec"></label>' +
      '<label class="field">老師密碼<input class="input" id="c-key" type="password" autocomplete="off" value="' + esc(key()) + '"></label></div>' +
      '<label class="chk mt1"><input type="checkbox" id="c-rem"' + (function () { try { return localStorage.getItem('gate-tkey') ? ' checked' : ''; } catch (e) { return ''; } })() + '><span>記住密碼在這台電腦（自己的電腦才勾）</span></label>' +
      '<div class="row mt2"><button class="btn go" id="c-go">🔌 連線</button></div><div id="c-msg" class="mt1">' + (err ? '<div class="note bad small">❌ ' + esc(err) + '</div>' : '') + '</div>' +
      (ok ? '<div class="stat mt2"><div><b>Claude 金鑰</b>' + (status.key ? '✅ 已設定' : '❌ 沒設定（指令碼屬性 CLAUDE_KEY）') + '</div>' +
        '<div><b>模型</b>' + esc(status.model) + (status.modelSet ? '' : '<span class="tiny soft">（程式預設）</span>') + '</div>' +
        '<div><b>今天用量</b>' + Number(status.tokens).toLocaleString() + ' / ' + Number(status.cap).toLocaleString() + ' tokens</div>' +
        '<div><b>資料</b>在作業清單按「結果」查看</div></div>' : '') + '</details>';
    document.getElementById('c-go').onclick = function () {
      var u = document.getElementById('c-url').value.trim();
      if (!G.goodApi(u)) { drawConn('後端網址要是 https://script.google.com/… 開頭'); return; }
      G.setApi(u); setKey(document.getElementById('c-key').value.trim(), document.getElementById('c-rem').checked);
      connect();
    };
  }
  function connect() {
    if (!G.api() || !key()) { drawConn(); return; }
    document.getElementById('tasks').innerHTML = '<p class="center soft">⏳ 連線中…</p>';
    tcall('t_status').then(function (o) { status = o; drawConn(); loadTasks(); }, function (er) { status = null; drawConn(er.message); document.getElementById('tasks').innerHTML = ''; });
  }

  /* ================= ② 作業列表 ================= */
  function loadTasks() { return tcall('t_list').then(function (o) { tasks = o.list; drawTasks(); }, function (er) { G.toast('❌ ' + er.message); }); }
  function studentLink(code) {
    var base = location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '') + 'index.html';
    var cfg = (window.CONFIG && CONFIG.API_URL) || '';
    return base + '#c=' + code + (G.api() !== cfg ? '&api=' + encodeURIComponent(G.api()) : '');
  }
  function drawTasks() {
    var box = document.getElementById('tasks');
    box.innerHTML = '<section class="card"><div class="row between"><h2 class="h2">📚 作業</h2><button class="btn primary" id="t-new">＋ 新作業</button></div>' +
      (tasks.length ? '<div class="scroll-x mt2"><table class="t"><tr><th>代碼</th><th>作業</th><th>狀態</th><th>送件</th><th></th></tr>' + tasks.map(function (t, i) {
        return '<tr><td class="mono bold">' + esc(t.code) + '</td><td><b>' + esc(t.title) + '</b><div class="tiny soft">' + t.rules.items.length + ' 條規定・最多 ' + t.max + ' 次・第 ' + t.ver + ' 版</div></td>' +
          '<td>' + (t.open ? '<span class="chip ok">開放中</span>' : '<span class="chip">關閉</span>') + '</td>' +
          '<td class="small">' + t.stat.n + ' 人・通過 ' + t.stat.pass + (t.stat.flag ? '・<b style="color:var(--bad)">⚠️ ' + t.stat.flag + '</b>' : '') + '</td>' +
          '<td class="nowrap"><button class="btn sm" data-res="' + i + '">📊 結果</button> <button class="btn sm" data-ed="' + i + '">✏️ 規定</button> <button class="btn sm" data-link="' + i + '">🔗 學生連結</button></td></tr>';
      }).join('') + '</table></div>' : '<p class="small soft mt2">還沒有作業。按「＋ 新作業」，選範本或上傳範本讓 AI 產生規定。</p>') + '</section>';
    document.getElementById('t-new').onclick = function () { edit(null); };
    box.querySelectorAll('[data-ed]').forEach(function (b) { b.onclick = function () { edit(tasks[+b.dataset.ed]); }; });
    box.querySelectorAll('[data-res]').forEach(function (b) { b.onclick = function () { results(tasks[+b.dataset.res]); }; });
    box.querySelectorAll('[data-link]').forEach(function (b) {
      b.onclick = function () {
        var t = tasks[+b.dataset.link], u = studentLink(t.code);
        G.copy(u, function (ok) { G.toast(ok ? '🔗 已複製「' + t.title + '」的學生連結' : '複製失敗：' + u, 4000); });
      };
    });
  }

  /* ================= 規定編輯 ================= */
  function edit(t) {
    var r = t ? JSON.parse(JSON.stringify(t.rules)) : JSON.parse(JSON.stringify(PRESETS.video.r));
    r.tone = r.tone || TONES[0]; r.extra = r.extra || ''; r.sample = r.sample || ''; r.useSample = !!r.useSample;
    var max = t ? t.max : 5, open = t ? t.open : true;
    var d = G.modal('', true);
    function read() {
      var q = function (id) { var e = d.el.querySelector('#' + id); return e ? e.value.trim() : ''; };
      r.title = q('e-title'); r.kind = q('e-kind'); r.length = q('e-len'); r.tone = q('e-tone'); r.extra = q('e-extra');
      r.sample = d.el.querySelector('#e-sample').value; r.useSample = d.el.querySelector('#e-use').checked;
      max = parseInt(q('e-max'), 10) || 5; open = d.el.querySelector('#e-open').checked;
      d.el.querySelectorAll('[data-f]').forEach(function (e) { var it = r.items[+e.dataset.i]; if (e.dataset.f === 'must') it.must = e.checked; else it[e.dataset.f] = e.value; });
    }
    function draw() {
      d.el.querySelector('.card').innerHTML = '<div class="row between"><h2 class="h2">' + (t ? '✏️ ' + esc(t.code) + '・修改規定' : '＋ 新作業') + '</h2><button class="btn sm" data-close>✕ 關閉</button></div>' +
        (t && t.stat.n ? '<div class="note warn small mt1">已經有 ' + t.stat.n + ' 位學生送過。改了規定會變成新版本：學生重送同一份腳本也會重新判斷（不影響已用掉的次數）。</div>' : '') +
        '<div class="row mt2"><span class="small bold">範本：</span>' + Object.keys(PRESETS).map(function (k) { return '<button type="button" class="chip pre" data-k="' + k + '">' + PRESETS[k].label + '</button>'; }).join('') + '</div>' +
        '<div class="grid g2 mt2"><label class="field">作業名稱<input class="input" id="e-title" maxlength="40" value="' + esc(r.title) + '"></label>' +
        '<label class="field">腳本種類（給 AI 看的）<input class="input" id="e-kind" maxlength="80" value="' + esc(r.kind) + '"></label>' +
        '<label class="field">長度要求（選填）<input class="input" id="e-len" maxlength="40" value="' + esc(r.length) + '"></label>' +
        '<label class="field">回饋語氣<select class="input" id="e-tone">' + TONES.map(function (x) { return '<option' + (x === r.tone ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label></div>' +

        '<details class="samp mt2"' + (r.sample ? ' open' : '') + '><summary class="bold">📄 上傳範本，請 AI 產生規定草稿</summary>' +
        '<p class="tiny soft mt1">範本可以是一份寫得好的學生作品、你的示範，或作業說明。AI 會整理出「範本為什麼好」的共通規定，你再修改。支援 .txt、.md、.docx（PDF 請複製文字貼上）。</p>' +
        '<div class="row mt1"><button type="button" class="btn sm" id="e-up">📂 選擇檔案</button><span class="tiny soft" id="e-upn"></span></div>' +
        '<label class="field mt1">範本內容<span class="cnt" id="e-sc"></span><textarea class="input" id="e-sample" rows="6" maxlength="8000" placeholder="或直接貼上範本">' + esc(r.sample) + '</textarea></label>' +
        '<div class="grid g2 mt1"><label class="field">要幾條規定<select class="input" id="e-n">' + [4, 5, 6, 7, 8].map(function (n) { return '<option' + (n === 6 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
        '<label class="field">給 AI 的提示（選填）<input class="input" id="e-hint" maxlength="300" placeholder="例：重點是分鏡和旁白，不看錯字"></label></div>' +
        '<div class="row mt1"><button type="button" class="btn go" id="e-draft">🤖 分析範本、產生規定草稿</button><span class="tiny soft">會取代下面的規定</span></div><div id="e-dmsg" class="mt1"></div>' +
        '<label class="chk mt2"><input type="checkbox" id="e-use"' + (r.useSample ? ' checked' : '') + '><span>判斷學生作品時，也把範本給 AI 參考（比較準，但每次多花一些 token；AI 會被提醒學生不必寫得一樣）</span></label></details>' +

        '<p class="bold mt3">📏 規定（「必要」全部做到才通過）</p><div class="stack mt1">' + r.items.map(function (x, i) {
          return '<div class="item-row"><span class="no">R' + (i + 1) + '</span>' +
            '<input class="input" data-f="t" data-i="' + i + '" maxlength="30" value="' + esc(x.t) + '" placeholder="規定，例：場景標示" aria-label="R' + (i + 1) + ' 規定">' +
            '<input class="input" data-f="d" data-i="' + i + '" maxlength="120" value="' + esc(x.d) + '" placeholder="做到的樣子：要具體、看得出來" aria-label="R' + (i + 1) + ' 做到的樣子">' +
            '<label class="must"><input type="checkbox" data-f="must" data-i="' + i + '"' + (x.must ? ' checked' : '') + '>必要</label>' +
            '<span class="ops"><button type="button" class="btn sm" data-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="上移">↑</button><button type="button" class="btn sm" data-del="' + i + '" aria-label="刪除">✕</button></span></div>';
        }).join('') + '</div>' + (r.items.length < 10 ? '<button type="button" class="btn sm mt1" id="e-add">＋ 新增一條</button>' : '') +
        '<p class="tiny soft mt1">💡 寫成「對得上腳本內容」的樣子：❌「劇情有創意」 ✅「中間出現問題或衝突，後面有轉折」。</p>' +
        '<label class="field mt2">補充說明（選填，給 AI 看）<textarea class="input" id="e-extra" rows="2" maxlength="500" placeholder="例：本次重點是分鏡，錯字不用管；對白可以用台語">' + esc(r.extra) + '</textarea></label>' +
        '<div class="grid g2 mt2"><label class="field">每位學生最多送幾次<input class="input" id="e-max" type="number" min="1" max="20" value="' + max + '"></label>' +
        '<label class="chk" style="align-self:end"><input type="checkbox" id="e-open"' + (open ? ' checked' : '') + '><span>開放學生送件</span></label></div>' +

        '<details class="samp mt3"><summary class="bold">🧪 試評：先拿樣本測規定（不記錄、不扣學生次數）</summary>' +
        '<p class="tiny soft mt1">建議準備 4 份：完整的（要通過）、只漏一條的（剛好那條沒過）、明顯沒做完的（不通過）、<b>看起來很像但其實沒做到的</b>（不通過）。判反了就把那條規定寫得更具體。</p>' +
        '<textarea class="input mt1" id="e-test" rows="5" placeholder="貼上一份樣本腳本"></textarea>' +
        '<div class="row mt1"><button type="button" class="btn" id="e-try">🧪 試評</button></div><div id="e-tres" class="mt1"></div></details>' +

        '<div class="row mt3"><button class="btn go big" id="e-save">💾 儲存' + (t ? '' : '並產生作業代碼') + '</button><span id="e-msg" class="small"></span></div>';
      wire();
    }
    function wire() {
      var el = d.el;
      function sc() { el.querySelector('#e-sc').textContent = G.len(el.querySelector('#e-sample').value) + ' 字'; }
      el.querySelector('#e-sample').oninput = sc; sc();
      el.querySelectorAll('.pre').forEach(function (b) {
        b.onclick = function () { G.confirm('換成「' + esc(PRESETS[b.dataset.k].label) + '」範本？畫面上的規定會被取代。', '換範本', function () { read(); var p = PRESETS[b.dataset.k].r; r.title = p.title; r.kind = p.kind; r.length = p.length; r.items = JSON.parse(JSON.stringify(p.items)); draw(); }); };
      });
      el.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { read(); if (r.items.length <= 1) return; r.items.splice(+b.dataset.del, 1); draw(); }; });
      el.querySelectorAll('[data-up]').forEach(function (b) { b.onclick = function () { read(); var i = +b.dataset.up, x = r.items[i]; r.items[i] = r.items[i - 1]; r.items[i - 1] = x; draw(); }; });
      var add = el.querySelector('#e-add'); if (add) add.onclick = function () { read(); r.items.push({ t: '', d: '', must: true }); draw(); };
      el.querySelector('#e-up').onclick = function () {
        readFile(function (name, text) { el.querySelector('#e-sample').value = text.slice(0, 8000); el.querySelector('#e-upn').textContent = '已讀入：' + name + (text.length > 8000 ? '（超過 8000 字，只取前面）' : ''); sc(); },
          function (m) { el.querySelector('#e-upn').textContent = '⚠️ ' + m; });
      };
      el.querySelector('#e-draft').onclick = function () {
        read(); var b = this;
        if (G.len(r.sample) < 30) { el.querySelector('#e-dmsg').innerHTML = '<div class="note warn small">先上傳或貼上範本（至少 30 字）</div>'; return; }
        b.disabled = true; b.textContent = '⏳ AI 分析中…';
        tcall('t_draft', { sample: r.sample, kind: r.kind, hint: el.querySelector('#e-hint').value, n: el.querySelector('#e-n').value }).then(function (o) {
          r.items = o.rules.items; if (o.rules.kind) r.kind = o.rules.kind; if (o.rules.length) r.length = o.rules.length;
          draw(); d.el.querySelector('.samp').open = true;
          d.el.querySelector('#e-dmsg').innerHTML = '<div class="note ok small">✅ 草稿好了（' + o.rules.items.length + ' 條）。請逐條看過、改成你要的，再用「🧪 試評」測一下。</div>';
        }, function (er) { b.disabled = false; b.textContent = '🤖 分析範本、產生規定草稿'; el.querySelector('#e-dmsg').innerHTML = '<div class="note bad small">❌ ' + esc(er.message) + '</div>'; });
      };
      el.querySelector('#e-try').onclick = function () {
        read(); var b = this, s = el.querySelector('#e-test').value;
        if (G.len(s) < 10) { el.querySelector('#e-tres').innerHTML = '<div class="note warn small">先貼上樣本</div>'; return; }
        b.disabled = true; b.textContent = '⏳ 試評中…';
        tcall('t_test', { rules: r, script: s }).then(function (o) {
          b.disabled = false; b.textContent = '🧪 再試評一次';
          el.querySelector('#e-tres').innerHTML = fullResult(r, o.result);
        }, function (er) { b.disabled = false; b.textContent = '🧪 試評'; el.querySelector('#e-tres').innerHTML = '<div class="note bad small">❌ ' + esc(er.message) + '</div>'; });
      };
      el.querySelector('#e-save').onclick = function () {
        read(); var b = this, m = el.querySelector('#e-msg');
        var items = r.items.filter(function (x) { return String(x.t || '').trim(); });
        if (!items.length) { m.textContent = '至少要有一條規定'; return; }
        if (!items.some(function (x) { return x.must; })) { m.textContent = '至少要有一條「必要」規定'; return; }
        b.disabled = true; m.textContent = '⏳ 儲存中…';
        tcall('t_save', { code: t ? t.code : '', rules: r, max: max, open: open }).then(function (o) {
          d.close(); G.toast('💾 已儲存：作業代碼 ' + o.code + (o.ver > 1 ? '（第 ' + o.ver + ' 版規定）' : ''), 4000); loadTasks();
        }, function (er) { b.disabled = false; m.textContent = '❌ ' + er.message; });
      };
    }
    draw();
  }

  /* 判定表（老師看的：每一條都有理由） */
  function fullResult(r, res) {
    return '<div class="verdict ' + (res.flag ? 'wait' : res.pass ? 'pass' : 'fail') + '">' + (res.flag ? '⚠️ 需要老師看：' + esc(res.flagWhy) : res.pass ? '🎉 通過' : '🔧 再修改') + '</div>' +
      '<div class="scroll-x mt1"><table class="t small"><tr><th>規定</th><th>判定</th><th>依據／修改方向</th></tr>' + r.items.map(function (x, i) {
        var it = res.items[i] || {};
        return '<tr' + (it.mark ? ' class="' + (x.must ? 'r-bad' : 'r-mid') + '"' : '') + '><td><b>R' + (i + 1) + ' ' + esc(x.t) + '</b> <span class="tag ' + (x.must ? 'must' : 'opt') + '">' + (x.must ? '必要' : '建議') + '</span></td>' +
          '<td class="nowrap">' + G.MARK_IC[it.mark] + ' ' + G.MARKS[it.mark] + '</td><td>' + esc(it.reason || '') + (it.tip ? '<div class="tip">👉 ' + esc(it.tip) + '</div>' : '') + '</td></tr>';
      }).join('') + '</table></div>' + (res.summary ? '<p class="small mt1">💬 ' + esc(res.summary) + '</p>' : '') +
      (res.tokens ? '<p class="tiny soft">' + esc(res.model || '') + '・' + res.tokens + ' tokens</p>' : '');
  }

  /* 讀檔：.txt／.md 直接讀；.docx 解壓 word/document.xml（不用外部函式庫） */
  function readFile(ok, bad) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.txt,.md,.docx,text/plain';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      if (/\.docx$/i.test(f.name)) { f.arrayBuffer().then(docxText).then(function (t) { ok(f.name, t); }, function () { bad('這個 .docx 讀不出來，請打開檔案複製文字貼上'); }); return; }
      if (/\.(pdf|doc)$/i.test(f.name)) { bad('PDF／舊版 .doc 不支援，請打開檔案複製文字貼上'); return; }
      f.text().then(function (t) { ok(f.name, t); }, function () { bad('讀不出來'); });
    };
    inp.click();
  }
  function docxText(buf) {
    var v = new DataView(buf), u8 = new Uint8Array(buf), eocd = -1;
    for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('not zip'));
    var n = v.getUint16(eocd + 10, true), p = v.getUint32(eocd + 16, true), dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      var method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nlen = v.getUint16(p + 28, true), elen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      var name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      if (name === 'word/document.xml') {
        var start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), data = u8.subarray(start, start + csize);
        var xmlP = method === 0 ? Promise.resolve(dec.decode(data)) : new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
        return xmlP.then(function (xml) {
          return xml.replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '')
            .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
        });
      }
      p += 46 + nlen + elen + clen;
    }
    return Promise.reject(new Error('no document.xml'));
  }

  /* ================= ③ 結果 ================= */
  function results(t) {
    var d = G.modal('<p class="center soft">⏳ 讀取中…</p>', true), data = null;
    tcall('t_results', { code: t.code, withScripts: true }).then(function (o) { data = o; draw(); }, function (er) { d.el.querySelector('.card').innerHTML = '<div class="note bad">❌ ' + esc(er.message) + '</div><button class="btn mt2" data-close>關閉</button>'; });
    function draw() {
      var L = data.list, r = data.task.rules, pass = L.filter(function (x) { return x.result === '通過'; }).length, fl = L.filter(function (x) { return x.flag; }).length;
      d.el.querySelector('.card').innerHTML = '<div class="row between"><h2 class="h2">📊 ' + esc(data.task.title) + '（' + esc(data.task.code) + '）</h2><button class="btn sm" data-close>✕ 關閉</button></div>' +
        '<p class="small mt1">' + L.length + ' 人送過・通過 ' + pass + ' 人' + (fl ? '・<b style="color:var(--bad)">⚠️ 需要老師看 ' + fl + ' 人</b>' : '') + '</p>' +
        '<div class="row mt1"><button class="btn sm" id="r-csv">⬇ 匯出 CSV</button><button class="btn sm" id="r-re">↻ 重新整理</button></div>' +
        (data.sheet ? '<details class="mt1"><summary class="small bold">如何查歷次送件？</summary>' +
          '<p class="small">按「查看」可讀最後一次送件。歷次紀錄在老師的試算表「送件紀錄」分頁，請勿分享給學生。</p>' +
          '<label class="field">試算表位置（僅供老師核對）<input class="input" readonly value="' + esc(data.sheet) + '"></label></details>' : '') +
        (L.length ? '<div class="scroll-x mt2"><table class="t small"><tr><th>班級</th><th>座號</th><th>次數</th><th>結果</th><th>沒過的必要規定</th><th>最後送出</th><th></th></tr>' + L.map(function (x, i) {
          return '<tr' + (x.flag ? ' class="r-bad"' : '') + '><td>' + esc(x.cls) + '</td><td>' + esc(x.seat) + '</td><td>' + x.used + ' / ' + data.task.max + '</td>' +
            '<td>' + (x.flag ? '<b style="color:var(--bad)">' + esc(x.flag) + '</b>' : x.result === '通過' ? '<span class="chip ok">通過</span>' : '<span class="chip warn">再修改</span>') + (x.ver !== data.task.ver ? ' <span class="tiny soft">（舊版規定）</span>' : '') + '</td>' +
            '<td>' + esc(x.failed || '') + '</td><td class="tiny">' + esc(x.at) + '</td><td class="nowrap"><button class="btn sm" data-v="' + i + '">查看</button></td></tr>';
        }).join('') + '</table></div>' : '<p class="small soft mt2">還沒有學生送件。</p>') + '<div id="r-one" class="mt2"></div>';
      d.el.querySelector('#r-re').onclick = function () { tcall('t_results', { code: t.code, withScripts: true }).then(function (o) { data = o; draw(); }); };
      d.el.querySelector('#r-csv').onclick = function () { csv(data); };
      d.el.querySelectorAll('[data-v]').forEach(function (b) {
        b.onclick = function () {
          var x = L[+b.dataset.v], one = d.el.querySelector('#r-one');
          one.innerHTML = '<section class="card soft-bg"><div class="row between"><h3 class="h3">' + esc(x.cls) + ' 班 ' + esc(x.seat) + ' 號・第 ' + x.used + ' 次</h3><button class="btn sm" id="r-reset">↺ 重設次數（歸零）</button></div>' +
            (x.items && x.items.length ? fullResult(r, { items: x.items, pass: x.result === '通過', summary: x.summary, flag: !!x.flag, flagWhy: String(x.flag || '').replace(/^⚠️\s*/, '') }) : '') +
            '<p class="bold mt2">最後一次送的腳本</p><div class="script mt1">' + esc(x.script || '（沒有紀錄）') + '</div></section>';
          one.scrollIntoView({ behavior: 'smooth', block: 'start' });
          one.querySelector('#r-reset').onclick = function () {
            G.confirm('把 ' + esc(x.cls) + ' 班 ' + esc(x.seat) + ' 號的送件次數歸零？', '歸零', function () {
              tcall('t_reset', { code: t.code, cls: x.cls, seat: x.seat }).then(function () { G.toast('↺ 已歸零'); x.used = 0; draw(); }, function (er) { G.toast('❌ ' + er.message); });
            });
          };
        };
      });
    }
  }
  function csv(data) {
    var r = data.task.rules;
    function q(s) { s = String(s == null ? '' : s); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
    var head = ['班級', '座號', '次數', '結果', '需要老師看', '沒過的必要規定', '最後送出'].concat(r.items.map(function (x, i) { return 'R' + (i + 1) + ' ' + x.t + (x.must ? '（必要）' : '（建議）'); }), ['總評'], r.items.map(function (x, i) { return 'R' + (i + 1) + ' 依據'; }));
    var rows = data.list.map(function (x) {
      return [x.cls, x.seat, x.used, x.result, x.flag, x.failed, x.at].concat(r.items.map(function (_, i) { var it = (x.items || [])[i]; return it ? G.MARKS[it.mark] : ''; }), [x.summary], r.items.map(function (_, i) { var it = (x.items || [])[i]; return it ? it.reason : ''; }));
    });
    G.download('過關結果-' + G.fileSafe(data.task.title) + '-' + G.today() + '.csv', '﻿' + [head].concat(rows).map(function (row) { return row.map(q).join(','); }).join('\r\n'), 'text/csv;charset=utf-8');
  }

  drawConn(); connect();
})();
