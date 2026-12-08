/* =====================================================================
   📝 腳本過關站 · 共用（學生頁、教師端）
   小工具＋呼叫後端（Apps Script）。後端網址：網址上的 #api= → 這台電腦存的 → config.js
   ===================================================================== */
(function () {
  var G = {};
  G.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>'"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]; }); };
  G.get = function (k, fb) { try { var s = localStorage.getItem('gate-' + k); return s ? JSON.parse(s) : fb; } catch (e) { return fb; } };
  G.set = function (k, v) { try { localStorage.setItem('gate-' + k, JSON.stringify(v)); } catch (e) {} };
  G.len = function (t) { return Array.from(String(t || '').replace(/\s/g, '')).length; };
  G.fileSafe = function (s) { return String(s || '').replace(/[\\/:*?"<>|\s]/g, '').slice(0, 24) || '未命名'; };
  G.today = function () { var d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
  var toastEl, toastT;
  G.toast = function (msg, ms) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.style.opacity = '1'; clearTimeout(toastT); toastT = setTimeout(function () { toastEl.style.opacity = '0'; }, ms || 2600);
  };
  G.modal = function (html, wide) {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="card pop' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    function close() { if (m.parentNode) m.parentNode.removeChild(m); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    m.addEventListener('click', function (e) { if (e.target.closest('[data-close]') || e.target === m) close(); });
    return { el: m, close: close };
  };
  G.confirm = function (msg, ok, fn) {
    var d = G.modal('<p class="bold">' + msg + '</p><div class="row mt2" style="justify-content:flex-end"><button class="btn" data-close>取消</button><button class="btn primary" id="cf-ok">' + G.esc(ok || '確定') + '</button></div>');
    d.el.querySelector('#cf-ok').onclick = function () { d.close(); fn && fn(); };
  };
  G.copy = function (text, cb) {
    function old() {
      var t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} document.body.removeChild(t); cb && cb(ok);
    }
    try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(function () { cb && cb(true); }, old); return; } } catch (e) {}
    old();
  };
  G.download = function (name, text, type) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* ── 網址參數（#c=作業代碼&api=後端網址），讀完就從網址拿掉 ── */
  G.hashParams = function () {
    var o = {}; String(location.hash || '').replace(/^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) { try { o[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (e) {} } });
    return o;
  };
  G.goodApi = function (u) { return /^https:\/\/script\.google(usercontent)?\.com\/[^\s"'<>]+$/i.test(String(u || '').trim()); };
  G.api = function () { return G.get('api', '') || (window.CONFIG && CONFIG.API_URL) || ''; };
  G.setApi = function (u) { G.set('api', String(u || '').trim()); };

  /** 呼叫後端：POST text/plain（Apps Script 不支援 CORS 預檢）。回傳 Promise<物件>；ok:false 會 reject */
  G.call = function (action, data) {
    var url = G.api();
    if (!url) return Promise.reject(new Error('還沒設定後端網址'));
    var body = Object.assign({ action: action }, data || {});
    var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 90000) : 0;
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.text(); }, function (e) { throw new Error(e && e.name === 'AbortError' ? '等太久了，請再試一次' : '連不到後端（網路、或後端網址不對）'); })
      .then(function (t) {
        clearTimeout(timer);
        var o; try { o = JSON.parse(t); } catch (e) { throw new Error('後端回覆讀不懂（網址是不是 /exec 結尾？部署存取權是不是「所有人」？）'); }
        if (!o.ok) { var er = new Error(o.err || '後端錯誤'); er.busy = o.busy; er.retry = o.retry; er.data = o; throw er; }
        return o;
      });
  };

  G.MARKS = ['達成', '未達成', '看不出來']; G.MARK_IC = ['✅', '❌', '❔'];

  window.GT = G;
})();
