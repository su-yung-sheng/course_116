/* =====================================================================
   共用小元件：跳脫、提示、對話框、複製、暱稱閘門、頁首工具列、上一步／下一步
   需要先載入 config.js、js/store.js
   ===================================================================== */
(function () {
  var UI = {};

  UI.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>'"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c];
    });
  };
  /** 檔名用：拿掉檔名不能用的字 */
  UI.fileSafe = function (s) { return String(s || '').replace(/[\\/:*?"<>|\s]/g, '').slice(0, 20) || '我'; };

  var toastEl = null, toastTimer = null;
  UI.toast = function (msg, ms) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg; toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.style.opacity = '0'; }, ms || 2400);
  };

  /** 對話框：html 裡有 [data-close] 的按鈕會關閉它。回傳 { el, close } */
  UI.modal = function (html, opts) {
    opts = opts || {};
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="card pop" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    function close() { if (m.parentNode) m.parentNode.removeChild(m); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape' && !opts.sticky) close(); }
    document.addEventListener('keydown', onKey);
    m.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) close();
      else if (e.target === m && !opts.sticky) close();
    });
    var f = m.querySelector('input,select,button'); if (f) setTimeout(function () { f.focus(); }, 30);
    return { el: m, close: close };
  };
  /** 確認框（不用瀏覽器內建的 confirm，投影時比較好看） */
  UI.confirm = function (msg, okText, onOk) {
    var d = UI.modal('<p class="bold">' + msg + '</p><div class="row mt2" style="justify-content:flex-end">' +
      '<button class="btn" data-close>取消</button><button class="btn primary" id="cf-ok">' + UI.esc(okText || '確定') + '</button></div>');
    d.el.querySelector('#cf-ok').onclick = function () { d.close(); onOk && onOk(); };
  };

  /** 複製文字：先用 Clipboard API，不行再用舊方法。cb(成功與否) */
  UI.copy = function (text, cb) {
    function old() {
      var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(t); cb && cb(ok);
    }
    try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(function () { cb && cb(true); }, old); return; } } catch (e) {}
    old();
  };

  /** 下載文字檔 */
  UI.download = function (name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* ── 💾 進度：下載、匯入 ── */
  function today() { var d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  UI.exportProgress = function () {
    var m = STORE.me(); if (!m) return;
    UI.download('廣告工作站進度-' + UI.fileSafe(m.nick) + '-' + today() + '.json', STORE.exportJSON());
    UI.toast('請到下載項目找 .json 進度檔，手動備份到雲端。換裝置時按「匯入進度」。', 4500);
  };
  UI.importProgress = function (after) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var x = STORE.readFile(String(r.result || ''));
        if (x.err) { UI.toast('⚠️ ' + x.err); return; }
        function go() { STORE.restore(x); UI.toast('📂 已匯入「' + x.nick + '」的進度'); after && after(); }
        if (STORE.hasData(x.nick)) UI.confirm('這台裝置已經有「' + UI.esc(x.nick) + '」的進度。<br>要用檔案裡的進度（' + UI.esc(String(x.at || '').slice(0, 10)) + '）蓋掉嗎？', '用檔案蓋掉', go);
        else go();
      };
      r.onerror = function () { UI.toast('讀不到檔案。請先下載到這台裝置，再選取 .json 進度檔。'); };
      r.readAsText(f);
    };
    inp.click();
  };

  /* ── 👤 暱稱閘門：沒有暱稱就先問，有了才呼叫 ready() ── */
  function nickDialog(ready, canClose) {
    var list = STORE.nicks(), cur = (STORE.me() || {}).nick;
    var d = UI.modal(
      '<p class="kicker">開始之前</p><h2 class="title" style="font-size:1.4rem">🎬 取一個暱稱</h2>' +
      '<p class="small soft mt1">進度只存在<b>這台裝置的瀏覽器</b>。換裝置前請下載進度，自己存到雲端。請<b>不要用真實姓名</b>，用自己認得出來的暱稱就好。</p>' +
      (STORE.ok() ? '' : '<div class="note warn small mt1">⚠️ 這個瀏覽器不能存檔（可能是無痕模式）。可以用，但關掉就不見了，記得常按「💾 下載進度」。</div>') +
      '<form class="stack mt2" id="nick-form"><label class="field">暱稱（2～12 字）<input name="nick" maxlength="12" autocomplete="off" placeholder="例：阿拍、小剪"></label>' +
      '<p id="nick-err" class="small bold" style="color:var(--bad);min-height:1.2em" aria-live="polite"></p>' +
      '<button class="btn primary big" style="width:100%">開始 →</button></form>' +
      (list.length ? '<p class="small bold mt2">這台裝置用過的暱稱（點一下繼續）</p><div class="row mt1">' + list.map(function (n) {
        return '<button type="button" class="chip nick-pick' + (n === cur ? ' on' : '') + '" data-n="' + UI.esc(n) + '">' + UI.esc(n) + '</button>';
      }).join('') + '</div>' : '') +
      '<div class="row mt2 between"><button type="button" class="btn sm" id="nick-imp">📂 我有進度檔，匯入</button>' +
      (canClose ? '<button type="button" class="btn sm" data-close>取消</button>' : '') + '</div>' +
      (canClose && cur ? '<details class="mt2"><summary class="tiny bold soft">🧹 共用裝置：用完要清掉「' + UI.esc(cur) + '」的進度</summary>' +
        '<p class="tiny soft mt1">清掉之前先按「💾 下載進度」存一份，下次才能匯入繼續。</p>' +
        '<button type="button" class="btn sm mt1" id="nick-forget">🧹 清除「' + UI.esc(cur) + '」在這台裝置的進度</button></details>' : ''),
      { sticky: !canClose });
    var fg = d.el.querySelector('#nick-forget');
    if (fg) fg.onclick = function () {
      d.close();
      UI.confirm('確定要清除「' + UI.esc(cur) + '」在這台裝置的所有進度嗎？<br><span class="small soft">清掉就救不回來了（除非你有下載進度檔）。</span>', '清除', function () {
        STORE.forget(cur); UI.toast('🧹 已清除'); UI.requireNick();
      });
    };
    function done(err) {
      if (err) { d.el.querySelector('#nick-err').textContent = err; return; }
      d.close(); ready && ready(STORE.me());
    }
    d.el.querySelector('#nick-form').addEventListener('submit', function (e) { e.preventDefault(); done(STORE.login(e.target.nick.value)); });
    d.el.querySelectorAll('.nick-pick').forEach(function (b) { b.onclick = function () { done(STORE.login(b.dataset.n)); }; });
    d.el.querySelector('#nick-imp').onclick = function () { UI.importProgress(function () { d.close(); ready && ready(STORE.me()); }); };
  }
  UI.requireNick = function (ready) { if (STORE.me()) ready && ready(STORE.me()); else nickDialog(ready, false); };
  UI.switchNick = function () { nickDialog(null, true); };

  /* ── ⚙️ AI 工具設定 ── */
  UI.aiSettings = function () {
    var t = SETTINGS.aiTool(), P = (window.CONFIG && CONFIG.AI_PRESETS) || [];
    var d = UI.modal(
      '<p class="kicker">設定</p><h2 class="title" style="font-size:1.35rem">⚙️ 要用哪個 AI 工具？</h2>' +
      '<p class="small soft mt1">只有按「開啟 Gemini」才會前往站外。網站不會自動傳送提示詞或作品。設定只存在這台裝置。</p>' +
      '<div class="row mt2">' + P.map(function (p, i) { return '<button type="button" class="chip ai-pre" data-i="' + i + '">' + UI.esc(p.name) + '</button>'; }).join('') + '</div>' +
      '<form class="stack mt2" id="ai-form">' +
      '<label class="field">名稱<input name="name" maxlength="24" value="' + UI.esc(t.name) + '"></label>' +
      '<label class="field">提示詞旁邊的按鈕<select class="input" name="url"><option value="' + SETTINGS.gemini + '">開啟 Gemini（外部網站）</option><option value=""' + (t.url ? '' : ' selected') + '>只複製提示詞</option></select></label>' +
      '<label class="field">用什麼帳號登入（提示學生用，可留空）<input name="login" maxlength="24" value="' + UI.esc(t.login) + '" placeholder="例：學校的 Google 帳號"></label>' +
      '<p id="ai-err" class="small bold" style="color:var(--bad);min-height:1.2em" aria-live="polite"></p>' +
      '<div class="row between"><button type="button" class="btn sm" id="ai-reset">↺ 恢復預設（' + UI.esc(SETTINGS.defaults().name) + '）</button>' +
      '<div class="row"><button type="button" class="btn" data-close>取消</button><button class="btn primary">儲存</button></div></div></form>' +
      '<details class="mt2"><summary class="small bold">👩‍🏫 老師：讓全班用同一個設定</summary>' +
      '<p class="tiny soft mt1">先儲存，再按下面的按鈕複製網址發給學生；學生打開就會套用。也可以直接改網站資料夾裡的 <code>config.js</code>。</p>' +
      '<div class="row mt1"><button type="button" class="btn sm" id="ai-share">🔗 複製分享網址</button><span class="tiny soft" id="ai-share-ok"></span></div></details>');
    var f = d.el.querySelector('#ai-form');
    d.el.querySelectorAll('.ai-pre').forEach(function (b) { b.onclick = function () { var p = P[+b.dataset.i]; f.name.value = p.name; f.url.value = p.url || ''; f.login.value = p.login || ''; }; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = SETTINGS.setAiTool({ name: f.name.value, url: f.url.value, login: f.login.value });
      if (err) { d.el.querySelector('#ai-err').textContent = err; return; }
      d.close(); UI.toast('⚙️ AI 工具改成「' + SETTINGS.aiTool().name + '」');
    });
    d.el.querySelector('#ai-reset').onclick = function () { SETTINGS.reset(); d.close(); UI.toast('↺ 已恢復預設：' + SETTINGS.aiTool().name); };
    d.el.querySelector('#ai-share').onclick = function () {
      var u = SETTINGS.shareUrl(), out = d.el.querySelector('#ai-share-ok');
      if (/^file:/i.test(u)) { out.textContent = '目前是從電腦直接打開的檔案，網址分享不出去；請改 config.js，或把網站放上網再分享。'; return; }
      UI.copy(u, function (ok) { out.textContent = ok ? '✅ 已複製（用的是已儲存的設定）' : u; });
    };
  };

  /* ── 頁首：標題＋暱稱＋工具列 ── */
  UI.topbar = function (el, opts) {
    if (typeof el === 'string') el = document.querySelector(el);
    if (!el) return;
    opts = opts || {};
    function render() {
      var m = STORE.me(), t = SETTINGS.aiTool();
      el.className = 'topbar';
      el.innerHTML = '<div class="tb-title"><p class="kicker">' + UI.esc(opts.kicker || '') + '</p><h1 class="title">' + UI.esc(opts.title || '') + '</h1></div>' +
        '<div class="tb-tools" role="toolbar" aria-label="工具列">' +
        '<button type="button" class="who" id="tb-who" title="換人">👤 ' + (m ? UI.esc(m.nick) : '還沒取暱稱') + '</button>' +
        '<button type="button" class="btn sm" id="tb-save" title="下載進度檔">💾 下載進度</button>' +
        '<button type="button" class="btn sm" id="tb-load" title="匯入進度檔">📂 匯入進度</button>' +
        '<button type="button" class="btn sm" id="tb-ai" title="AI 工具設定">⚙️ 設定 · ' + UI.esc(t.name) + '</button>' +
        (opts.help ? '<a class="btn sm" href="' + UI.esc(opts.help) + '">📘 教師說明</a>' : '') + '</div>';
      el.querySelector('#tb-who').onclick = UI.switchNick;
      el.querySelector('#tb-save').onclick = function () { if (STORE.me()) UI.exportProgress(); else UI.switchNick(); };
      el.querySelector('#tb-load').onclick = function () { UI.importProgress(); };
      el.querySelector('#tb-ai').onclick = UI.aiSettings;
    }
    render();
    window.addEventListener('store:switch', render);
    window.addEventListener('settings:change', render);
  };

  /** 上一步／下一步。item = { lbl, title, go: function } 或 { lbl, title, href } */
  UI.pager = function (el, prev, next) {
    if (typeof el === 'string') el = document.querySelector(el);
    if (!el) return;
    el.className = 'pager';
    function btn(it, cls) {
      if (!it) return '';
      var inner = '<span class="lbl">' + UI.esc(it.lbl) + '</span><span class="ttl">' + UI.esc(it.title) + '</span>';
      var attr = ' class="pg-btn ' + cls + '"';
      return it.href ? '<a' + attr + ' href="' + UI.esc(it.href) + '">' + inner + '</a>' : '<button type="button"' + attr + '>' + inner + '</button>';
    }
    el.innerHTML = btn(prev, 'prev') + btn(next, 'next');
    [['prev', prev], ['next', next]].forEach(function (x) {
      var b = el.querySelector('.' + x[0]); if (b && x[1] && x[1].go) b.onclick = x[1].go;
    });
  };

  window.addEventListener('store:full', function () {
    if (document.getElementById('storage-warning')) return;
    var alert = document.createElement('div');
    alert.id = 'storage-warning';
    alert.className = 'note warn no-print';
    alert.setAttribute('role','alert');
    alert.innerHTML = '裝置無法儲存，最新修改只在本頁。關閉或重整前請先 <button class="btn sm">下載進度</button>';
    alert.querySelector('button').onclick = UI.exportProgress;
    document.body.prepend(alert);
  });

  window.UI = UI;
})();
