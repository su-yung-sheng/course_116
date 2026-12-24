/* =====================================================================
   🔐 驗證伺服器（Google Apps Script）連線 ── API.call(動作, 資料)
   ---------------------------------------------------------------------
   答案只在伺服器：前端送出學生的操作，伺服器判斷對錯、扣 ❤️、發星星。
   · 網址：config.js 的 VERIFY_URL（部署 Apps Script 網頁應用程式後拿到的 …/exec）
           在自己電腦（localhost）開的話，一律用本機的模擬伺服器 /__gas（網址加 ?gas=live 才連真的）
   · 連不上伺服器 → 練習模式：可以看題目、動手做，但不判斷、不記星（API.online 為 false）
   · 用 text/plain 送 JSON：瀏覽器不會先送 OPTIONS 預檢，Apps Script 才收得到
   ===================================================================== */
(function () {
  var C = window.CONFIG || {}, state = null, waiters = [];
  function url() {   // 自己電腦預覽（localhost）一律用本機模擬伺服器；網址加 ?gas=live 才連真的伺服器
    var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    if (local && !/[?&]gas=live\b/.test(location.search)) return '/__gas';
    return C.VERIFY_URL || '';
  }
  function post(body, ms) {
    var u = url(); if (!u) return Promise.reject({ err: 'offline' });
    var ctl = window.AbortController ? new AbortController() : null, timer = ctl && setTimeout(function () { ctl.abort(); }, ms || 20000);
    return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl ? ctl.signal : undefined, credentials: 'omit' })
      .then(function (r) {
        if (r.status === 429 || r.status >= 500) throw { err: 'busy' };
        if (!r.ok) throw { err: 'http-' + r.status };
        return r.text();
      })
      .then(function (t) { try { return JSON.parse(t); } catch (x) { throw { err: 'busy' }; } })   // 塞車時 Google 回的是一頁 HTML，不是 JSON
      .catch(function (e) { throw e && e.err ? e : { err: 'offline', slow: !!(e && e.name === 'AbortError') }; })
      .then(function (o) { if (timer) clearTimeout(timer); if (o && o.err) throw o; return o; }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  /* ⏳ 等伺服器的時候（Apps Script 每次約 1～2 秒）：畫面下方顯示「伺服器判斷中…」，免得學生以為當掉一直按 */
  var pending = 0;
  function wait(d) {
    pending = Math.max(0, pending + d);
    if (!document.getElementById('api-wait-css')) {
      var st = document.createElement('style'); st.id = 'api-wait-css';
      st.textContent = 'html.api-wait,html.api-wait *{cursor:progress}html.api-wait body::after{content:"⏳ 伺服器判斷中…";position:fixed;left:50%;bottom:1rem;transform:translateX(-50%);' +
        'background:#0f172a;color:#fff;padding:.45rem 1rem;border-radius:999px;font-weight:800;font-size:.95rem;z-index:9999;pointer-events:none;opacity:0;animation:apiw .2s .35s forwards}' +
        '@keyframes apiw{to{opacity:.92}}@media (prefers-reduced-motion:reduce){html.api-wait body::after{animation:none;opacity:.92}}';
      (document.head || document.documentElement).appendChild(st);
    }
    document.documentElement.classList.toggle('api-wait', pending > 0);
  }
  /* 呼叫一個動作：成功 → 伺服器回的物件；失敗 → reject({ err: 代碼 })
     伺服器忙（Apps Script 同時最多處理 30 個）自動等一下再送，最多 5 次。
     塞車時瀏覽器常常只看到「連不上」，分不出來是塞車還是沒網路，所以連不上也再試 2 次，還是不行才進練習模式（2026-12-24；
     以前塞車一次，那位學生整頁就變成練習模式、不記星） */
  function again(e, n) {   // 第 n 次失敗後要不要再送、等多久（毫秒；0＝不送了）
    var max = e.err === 'busy' ? 5 : e.err === 'offline' && !e.slow && navigator.onLine !== false ? 2 : 0;
    return n < max ? Math.round(500 * Math.pow(1.7, n) + Math.random() * 700) : 0;
  }
  function later(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function call(a, data, tries) {
    var body = { a: a, t: C.TERM }; for (var k in data || {}) body[k] = data[k];
    wait(1);
    return post(body).then(function (o) { wait(-1); return o; }, function (e) { wait(-1); throw e; }).catch(function (e) {
      var ms = again(e, tries || 0);
      if (ms) { wait(1); return later(ms).then(function () { wait(-1); return call(a, data, (tries || 0) + 1); }); }
      if (e.err === 'offline') setState(false);
      throw e;
    });
  }
  var checked = 0;   // 上次確認「連不上」的時間
  function setState(v) { state = v; checked = Date.now(); API.online = v; document.documentElement.classList.toggle('offline', !v); }
  /* 開頁面時問一次伺服器在不在（ping），結果快取在 API.online；連不上的話，10 秒後再問就重新確認（不用重新整理） */
  function ping(n) { return post({ a: 'ping', t: C.TERM }, 8000).catch(function (e) { var ms = again(e, n); if (!ms) throw e; return later(ms).then(function () { return ping(n + 1); }); }); }
  function ready() {
    if (state || (state === false && Date.now() - checked < 10000)) return Promise.resolve(state);
    if (waiters.length) return new Promise(function (ok) { waiters.push(ok); });
    return new Promise(function (ok) {
      waiters.push(ok);
      ping(0).then(function () { setState(true); }, function () { setState(false); })
        .then(function () { var w = waiters; waiters = []; w.forEach(function (f) { f(state); }); });
    });
  }
  /* 錯誤代碼 → 給學生看的話 */
  var MSG = {
    offline: '連不上驗證伺服器（可能沒網路）。現在是練習模式：可以做，但不判斷對錯、不記星。',
    'run-expired': '這一局放太久了（超過 6 小時），重新開始一次吧。',
    dead: '❤️ 用完了，這一局結束，重新挑戰吧！',
    busy: '伺服器很忙，等幾秒再按一次。',
    incomplete: '還有題目沒完成喔！',
    'too-many': '這題試太多次了，換下一題吧。',
    'no-term': '伺服器還沒有這學期的題庫（請老師更新伺服器）。',
    'need-repair': '要先完成 🩹 修復站，才能重新挑戰。',
    wait: '連續倒下好幾次了，休息一下再挑戰。',
    'too-fast': '再多看一下概念小卡（至少 10 秒）。'
  };
  function msg(e) { var c = e && e.err || 'server'; return MSG[c] || '伺服器回了一個錯誤（' + c + '），請跟老師說。'; }
  window.API = { url: url, call: call, ready: ready, msg: msg, online: null, retry: function () { state = null; } };   // retry：下次 ready() 重新問一次
})();
