/* =====================================================================
   📝 腳本過關站 · 學生送件
   作業代碼＋班級座號 → 看規定 → 貼腳本送出 → 後端 AI 判斷「通過／再修改」
   ===================================================================== */
(function () {
  var G = GT, esc = G.esc, hp = G.hashParams();
  if (hp.api && G.goodApi(hp.api)) G.setApi(hp.api);
  if (hp.c || hp.api) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  var me = G.get('me', { code: '', cls: '', seat: '' });
  if (hp.c) me.code = String(hp.c).toUpperCase();
  var task = null, box = document.getElementById('app');

  function draftKey() { return 'draft-' + me.code + '-' + me.cls + '-' + me.seat; }

  function login(err) {
    if (!G.api()) {
      box.innerHTML = '<section class="card"><h2 class="h2">🔗 請用老師給的連結打開</h2><p class="small soft mt1">這個網站要連到老師設定好的後端才能送件。請跟老師拿連結（網址裡會帶作業代碼）。</p></section>';
      return;
    }
    box.innerHTML = '<section class="card pop"><div class="tape"></div><p class="kicker">開始之前</p><h2 class="h2" style="font-size:1.35rem">📝 輸入作業代碼和座號</h2>' +
      '<form id="lf" class="grid g3 mt2">' +
      '<label class="field">作業代碼<input class="input" name="code" maxlength="8" autocomplete="off" value="' + esc(me.code) + '" placeholder="老師給的 6 碼" style="text-transform:uppercase"></label>' +
      '<label class="field">班級<input class="input" name="cls" maxlength="8" autocomplete="off" value="' + esc(me.cls) + '" placeholder="例：801"></label>' +
      '<label class="field">座號<input class="input" name="seat" inputmode="numeric" maxlength="2" autocomplete="off" value="' + esc(me.seat) + '" placeholder="例：5"></label>' +
      '<div style="grid-column:1/-1"><p id="lerr" class="small bold" style="color:var(--bad);min-height:1.2em" aria-live="polite">' + esc(err || '') + '</p>' +
      '<button class="btn primary big" style="width:100%">開始 →</button></div></form>' +
      '<p class="tiny soft mt2">⚠️ 請填自己的班級座號；送件紀錄老師都看得到。</p></section>';
    document.getElementById('lf').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, b = f.querySelector('button');
      me = { code: f.code.value.trim().toUpperCase(), cls: f.cls.value.trim(), seat: f.seat.value.trim() };
      if (!/^[A-Z0-9]{4,8}$/.test(me.code)) { document.getElementById('lerr').textContent = '作業代碼是老師給的 6 碼英數字'; return; }
      b.disabled = true; b.textContent = '⏳ 連線中…';
      G.call('info', { code: me.code, cls: me.cls, seat: me.seat }).then(function (o) { G.set('me', me); task = o; main(); },
        function (er) { login(er.message); });
    };
  }

  function main(result, note) {
    var r = task.rules, left = task.max - (task.used || 0), draft = G.get(draftKey(), '');
    box.innerHTML = '<section class="card pop"><div class="tape"></div><div class="row between"><div><p class="kicker">作業 ' + esc(task.code) + '・' + esc(me.cls) + ' 班 ' + esc(me.seat) + ' 號</p>' +
      '<h2 class="h2" style="font-size:1.35rem">' + esc(r.title) + '</h2>' + (r.kind ? '<p class="small soft mt1">' + esc(r.kind) + (r.length ? '・長度：' + esc(r.length) : '') + '</p>' : '') + '</div>' +
      '<div class="center"><div class="black" style="font-size:1.6rem">' + Math.max(0, left) + ' / ' + task.max + '</div><div class="tiny soft bold">剩下幾次</div></div></div>' +
      '<p class="bold mt2">📏 老師的規定</p><ol class="rlist mt1">' + r.items.map(function (x) {
        return '<li><span class="tag ' + (x.must ? 'must' : 'opt') + '">' + (x.must ? '必要' : '建議') + '</span> <b>' + esc(x.t) + '</b>' + (x.d ? '：<span class="soft">' + esc(x.d) + '</span>' : '') + '</li>';
      }).join('') + '</ol><p class="tiny soft mt1">「必要」全部做到就通過；「建議」沒做到會提醒你，但不影響通過。</p>' +
      '<div class="row mt1"><button class="btn sm" id="chg">換作業或座號</button></div></section>' +
      (task.open ? '' : '<div class="note warn mt2">這份作業目前沒有開放送件。</div>') +
      '<section class="card mt2"><h3 class="h3">✍️ 貼上我的腳本</h3>' +
      '<div class="note small mt1">🤖 送出後，判斷你有沒有做到規定的是 <b>AI（Claude）</b>，不是老師本人。AI 會看錯，老師也會再看。<br>🔒 腳本裡<b>不要寫真實姓名、電話、地址</b>，角色用代稱。</div>' +
      '<label class="field mt2">腳本<span class="cnt" id="cnt"></span><textarea class="input" id="script" rows="10" placeholder="把整份腳本貼在這裡">' + esc(draft) + '</textarea></label>' +
      '<div class="row mt2"><button class="btn go big" id="send"' + (task.open && left > 0 ? '' : ' disabled') + '>📨 送出給 AI 判斷</button>' +
      '<span class="tiny soft">同一份腳本重送不會重新判斷，也不扣次數；改過再送才算一次。</span></div><div id="msg" class="mt1"></div></section>' +
      '<div id="res" class="mt2"></div>';
    var ta = document.getElementById('script');
    function cnt() { document.getElementById('cnt').textContent = G.len(ta.value) + ' 字'; }
    ta.oninput = function () { cnt(); G.set(draftKey(), ta.value); }; cnt();
    document.getElementById('chg').onclick = function () { login(); };
    document.getElementById('send').onclick = send;
    showResult(result || task.last, note || (task.last && !result ? '上一次的結果' : ''));
  }

  function send() {
    var b = document.getElementById('send'), t = document.getElementById('script').value;
    if (G.len(t) < 20) { msg('warn', '腳本太短了（至少 20 個字）'); return; }
    b.disabled = true; b.textContent = '⏳ AI 判斷中…（約 5～20 秒）'; msg('', '');
    G.call('submit', { code: me.code, cls: me.cls, seat: me.seat, script: t }).then(function (o) {
      task.used = o.used; main(o.result, o.same ? '這份和上一次送的一樣，結果沒變（沒有扣次數）' : '');
      document.getElementById('res').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, function (er) {
      if (er.data && er.data.used != null) task.used = er.data.used;
      b.disabled = false; b.textContent = '📨 送出給 AI 判斷';
      msg(er.busy ? 'warn' : 'bad', esc(er.message) + (er.retry ? '（約 ' + er.retry + ' 秒後再試）' : ''));
    });
  }
  function msg(kind, html) { document.getElementById('msg').innerHTML = html ? '<div class="note ' + kind + ' small">' + html + '</div>' : ''; }

  function showResult(r, note) {
    var el = document.getElementById('res'); if (!r) { el.innerHTML = ''; return; }
    if (r.flag) { el.innerHTML = '<section class="card result wait"><h3 class="h3">📮 老師會親自看</h3><p class="mt1">' + esc(r.msg) + '</p></section>'; return; }
    el.innerHTML = '<section class="card result ' + (r.pass ? 'pass' : 'fail') + '">' + (note ? '<p class="tiny soft">' + esc(note) + '</p>' : '') +
      '<h3 class="big-verdict">' + (r.pass ? '🎉 通過！' : '🔧 再修改一下') + '</h3>' +
      (r.summary ? '<p class="mt1">💬 ' + esc(r.summary) + '</p>' : '') +
      (r.miss && r.miss.length ? '<p class="bold mt2">還沒做到的必要規定</p><ul class="fix mt1">' + r.miss.map(function (x) {
        return '<li><b>' + G.MARK_IC[x.mark] + ' ' + esc(x.t) + '</b>' + (x.mark === 2 ? '<span class="tiny soft">（AI 在腳本裡找不到）</span>' : '') + (x.tip ? '<div class="small">👉 ' + esc(x.tip) + '</div>' : '') + '</li>';
      }).join('') + '</ul>' : '') +
      (r.tips && r.tips.length ? '<p class="bold mt2">可以更好（建議，不影響通過）</p><ul class="fix opt mt1">' + r.tips.map(function (x) {
        return '<li><b>' + esc(x.t) + '</b>' + (x.tip ? '<div class="small">👉 ' + esc(x.tip) + '</div>' : '') + '</li>';
      }).join('') + '</ul>' : '') +
      '<p class="tiny soft mt2">AI 只說要改什麼方向，句子要自己寫。覺得 AI 判錯了？跟老師說 —— 老師看得到你送的內容和 AI 的判斷。</p></section>';
  }

  if (me.code && me.cls && me.seat && G.api()) {
    G.call('info', { code: me.code, cls: me.cls, seat: me.seat }).then(function (o) { task = o; main(); }, function (er) { login(er.message); });
    box.innerHTML = '<p class="center soft mt3">⏳ 連線中…</p>';
  } else login();
})();
