/* =====================================================================
   🎬 多媒體專題頁（11602/media.html）：課程小卡、概念闖關、看示範、AI 前導關、30 秒廣告工作站 W0～W5
   ---------------------------------------------------------------------
   這支只管課程小卡、概念闖關、看示範、AI 前導關和分頁切換。
   🎬 廣告工作站 W0～W5（2026-12-22 起）和獨立版共用同一份程式：ad_studio/js/*.js（步驟文字在 ad_studio/js/content.js），
   由 shared/ad-bridge.js 轉接登入與進度。要改工作站，改 ad_studio/ 就好。
   內容（關卡、示範）在 content/media.js；AI 工具在 config.js 的 AI_TOOL。
   ===================================================================== */
(function () {
  var esc = UI.esc, MOD = 'media', STEPS = window.AD_STEPS;
  var AIT = (window.CONFIG && CONFIG.AI_TOOL) || { name: '老師指定的 AI 工具', url: '', login: '' };   // 學校指定的 AI 工具（config.js）
  UI.topbar('#topbar', { title: '🎬 多媒體專題：30 秒廣告', kicker: '單元四 · 3下 第 1 章 · 好好用 AI' });
  /* 兩組闖關（概念 M1～M4、AI 素養 A1～A6）共用 cardgame 引擎，引擎用固定的元素 id，
     所以同一時間只掛一組：切到哪個分頁就掛哪一組、清掉另一組。 */
  function mountGames() {
    var a = document.getElementById('ai-games'); if (a) a.innerHTML = '';
    CARDGAME.mount({ app: '#games', levels: MEDIA_LEVELS, mod: MOD, headline: '先看懂影片規格，再和 AI 一起拍一支廣告' });
  }
  mountGames();

  /* ── 課程小卡：概念闖關 → 看示範 → AI 前導關 → 廣告工作站（照上課順序，顯示各自的進度）── */
  var TABS = ['games', 'demo', 'ai', 'studio'], curTab = 'games';
  function starsOf(ids) { return ids.reduce(function (a, id) { return a + ((STORE.level(MOD, id) || {}).stars || 0); }, 0); }
  function drawCards() {
    var M = (window.MEDIA_LEVELS || []).map(function (l) { return l.id; }), AI = (window.MEDIA_AI_LEVELS || []).map(function (l) { return l.id; });
    var W = STEPS.filter(function (s) { return (STORE.level(MOD, s.id) || {}).done; }).length, D = window.MEDIA_DEMO || {};
    var C = [
      { t: 'games', icon: '🎮', title: '概念闖關', ds: '畫質、影片格式、時間軸、後製與著作權', got: starsOf(M), max: M.length * 3, unit: '⭐' },
      { t: 'demo', icon: '📺', title: '看示範', ds: '拆解示範廣告的 ' + ((D.moves || []).length || 8) + ' 個手法', note: '課堂一起看' },
      { t: 'ai', icon: '🤖', title: 'AI 前導關', ds: 'AI 素養六關：先認識 AI，再請它幫忙', got: starsOf(AI), max: AI.length * 3, unit: '⭐' },
      { t: 'studio', icon: '🎬', title: '廣告工作站', ds: '好好用 AI，拍一支廣告（基本 15 秒、進階 30 秒）', got: W, max: STEPS.length, unit: '步' }
    ];
    document.getElementById('ucards').innerHTML = C.map(function (c, i) {
      var pct = c.max ? Math.round(c.got / c.max * 100) : 0;
      return '<button class="ucard mtab uc-' + (i + 1) + (c.t === curTab ? ' on' : '') + '" data-t="' + c.t + '" aria-pressed="' + (c.t === curTab) + '">' +
        '<span class="no">' + (i + 1) + '</span><span class="here">目前在這裡 👇</span>' +
        '<span class="ic">' + c.icon + '</span><span class="tt">' + c.title + '</span><span class="ds">' + esc(c.ds) + '</span>' +
        (c.max ? '<span class="pg"><span>' + (c.got >= c.max ? '✅ 完成' : '進度') + '</span><span>' + c.got + ' / ' + c.max + ' ' + c.unit + '</span></span><span class="bar"><i style="width:' + pct + '%"></i></span>'
          : '<span class="pg"><span>👀 ' + c.note + '</span></span>') + '</button>';
    }).join('');
    document.querySelectorAll('#ucards .ucard').forEach(function (b) { b.onclick = function () { clearHash(); tab(b.dataset.t); UI.scrollToNav('#ucards'); }; });
  }
  window.addEventListener('store:change', function () { if (STORE.me()) drawCards(); });
  /* 每一部分的結尾：← 上一部分／下一部分 →（和其他單元的「上一課／下一課」同一組樣式） */
  var TAB_NAMES = { games: '🎮 概念闖關', demo: '📺 看示範', ai: '🤖 AI 前導關', studio: '🎬 廣告工作站' };
  function tabPager(t) {
    var i = TABS.indexOf(t), P = TABS[i - 1], N = TABS[i + 1];
    function go(k) { return function () { clearHash(); tab(k); UI.scrollToNav('#ucards'); }; }
    UI.pager('#tab-pager',
      P ? { lbl: '← 上一部分', title: TAB_NAMES[P], go: go(P) } : null,
      N ? { lbl: '下一部分 →', title: TAB_NAMES[N], go: go(N) } : { lbl: '完成了嗎？回到 →', title: '🗺️ 闖關地圖', href: 'hub.html' });
  }
  function tab(t) {
    curTab = t; drawCards(); tabPager(t);
    TABS.forEach(function (k) { document.getElementById(k).classList.toggle('hidden', k !== t); });
    if (t === 'games' && !document.querySelector('#games .card')) mountGames();
    if (t === 'studio') {   // 遊戲引擎和工作站都用固定的元素 id，打開工作站時先清掉兩組遊戲
      document.getElementById('games').innerHTML = ''; document.getElementById('ai').innerHTML = '';
      AD_BRIDGE.open();
    } else AD_BRIDGE.close();
    if (t === 'demo') demo();
    if (t === 'ai') ai();
  }
  // 手動切分頁時清掉網址的 #關卡（不然引擎會直接打開上次那一關）
  function clearHash() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  drawCards(); tabPager('games');
  UI.stickyNav('#ucards');   // 捲動時精簡版課程小卡固定在上方

  /* ================================================================
     📺 看示範：出處＋手法拆解（影片不放進網站，老師課堂播放）
     ================================================================ */
  function demo() {
    var D = window.MEDIA_DEMO, box = document.getElementById('demo'), found = {};
    function draw() {
      var n = Object.keys(found).length;
      box.innerHTML = '<section class="card pop"><div class="tape"></div><p class="kicker">看示範 · 邊看邊找廣告手法</p>' +
        '<h2 class="black" style="font-size:1.3rem">《' + esc(D.title) + '》</h2>' +
        '<p class="small mt1">創作者：<b>' + esc(D.creator) + '</b>（' + esc(D.platform) + '）· 長度 ' + esc(D.length) +
        ' · <a href="' + esc(D.url) + '" target="_blank" rel="noopener">到創作者頁面看原作 ↗</a></p>' +
        (D.schoolUrl ? '<div class="row mt2"><a class="btn primary" id="demo-play" href="' + esc(D.schoolUrl) + '" target="_blank" rel="noopener">▶ 用學校帳號觀看示範影片</a></div>' +
          '<p class="tiny soft mt1">🔒 影片放在學校雲端硬碟，只有本校 Google 帳號登入後才能看（依著作權法第 46 條：教學使用、限校內、註明出處）。請不要下載或轉傳。</p>'
          : '<p class="tiny soft mt1">🎥 影片是別人的作品，網站不放檔案，由老師在課堂播放。</p>') +
        '<div class="note warn small mt2">🤖 ' + esc(D.aiNote) + '</div></section>' +
        '<section class="card mt2"><div class="row between"><h3 class="bold">🔎 這支廣告用了哪些手法？看到就點一下</h3><span class="chip">找到 ' + n + ' / ' + D.moves.length + '</span></div>' +
        '<div class="grid g2 mt1">' + D.moves.map(function (m, i) {
          return '<button class="move' + (found[i] ? ' on' : '') + '" data-i="' + i + '"><div class="at">' + m.icon + ' ' + esc(m.at) + (found[i] ? ' ✅' : '') + '</div>' +
            '<div class="small mt1">' + esc(m.what) + '</div>' +
            (found[i] ? '<div class="small mt1">💡 ' + esc(m.why) + '</div><div class="tiny soft mt1">➡️ 我們的 30 秒：' + esc(m.ours) + '</div>' : '') + '</button>';
        }).join('') + '</div>' +
        (n === D.moves.length ? '<div class="note ok small mt2">🎉 八個手法都找到了！接下來想想：30 秒裡要留下哪幾個？</div>' : '') + '</section>' +
        '<section class="card mt2"><h3 class="bold">💭 想一想（課堂討論）</h3><ol class="mt1">' + D.think.map(function (t) { return '<li class="mt1">' + esc(t) + '</li>'; }).join('') + '</ol></section>';
      box.querySelectorAll('.move').forEach(function (b) { b.onclick = function () { var i = +b.dataset.i; if (found[i]) delete found[i]; else found[i] = 1; draw(); }; });
    }
    draw();
  }

  /* ================================================================
     🤖 AI 前導關：AI 素養六關（MEDIA_AI_LEVELS，改編自 Day of AI，計星）
     ================================================================ */
  function ai() {
    var box = document.getElementById('ai'), src = window.MEDIA_AI_SOURCE || {};
    document.getElementById('games').innerHTML = '';
    box.innerHTML = '<section class="card pop"><div class="tape"></div><p class="kicker">AI 前導關 · 和 AI 一起做廣告之前先闖這六關</p>' +
      '<h2 class="black" style="font-size:1.3rem">🤖 先認識 AI，再請它幫忙</h2>' +
      '<p class="small mt1">⭐ 這個單元的重點是<b>「好好用 AI」</b>：創意發想、文案、句型、鏡頭、配樂建議都可以請 AI 幫忙。AI 是什麼、怎麼學會的、會在哪裡出錯、哪些事不能做，先弄清楚才能用得好。</p>' +
      rulesHTML(true) + aiHowHTML() + '</section><div id="ai-games" class="mt2"></div>' +
      (src.note ? '<p class="tiny soft mt2">📚 ' + esc(src.note) + ' <a href="' + esc(src.url) + '" target="_blank" rel="noopener">' + esc(src.name) + ' ↗</a></p>' : '');
    CARDGAME.mount({ app: '#ai-games', levels: window.MEDIA_AI_LEVELS || [], mod: MOD, headline: 'AI 素養六關：AI 是什麼 → 怎麼學 → 演算法 → 生成式 AI → 好好問 → 倫理' });
  }

  /* 「和 AI 討論」怎麼做：網站不是 AI，是幫你寫好提示詞，到學校指定的 AI 工具貼上 */
  function aiHowHTML() {
    return '<div class="note small mt2 aihow">🤖 <b>這個網站不是 AI。</b>「和 AI 討論」這樣做：① 按 <b>📋 複製</b>網站幫你寫好的提示詞 → ② 按 <b>↗ 開啟 ' + esc(AIT.name) + '</b>' +
      (AIT.login ? '（用' + esc(AIT.login) + '登入）' : '') + '，貼上送出 → ③ 把 AI 的回答貼回網站，寫下你採用或修改了什麼。' +
      (AIT.url ? ' <a class="btn sm" href="' + esc(AIT.url) + '" target="_blank" rel="noopener">↗ 開啟 ' + esc(AIT.name) + '</a>' : '') + '</div>';
  }
  /* 好好用 AI 五守則（工作站最上面一直看得到） */
  function rulesHTML(closed) {
    var R = window.AD_RULES || [];
    return '<details class="rules mt2"' + (closed ? '' : ' open') + '><summary class="bold">🤖 好好用 AI：五個守則</summary><div class="grid g3 mt1">' + R.map(function (r, i) {
      return '<div class="rule"><div class="bold">' + r.icon + ' ' + (i + 1) + '. ' + esc(r.t) + '</div><div class="tiny soft mt1">' + esc(r.d) + '</div></div>';
    }).join('') + '</div></details>';
  }
  /* 網址 #W3 → 工作站分頁；#ai、#demo → 對應分頁 */
  function route() {
    var h = location.hash;
    if (/^#W\d/.test(h)) { if (curTab !== 'studio') tab('studio'); }   // 第幾步由 ad_studio/js/studio.js 自己處理
    else if (h === '#ai' && passed(AI_IDS) && !studioDone()) tab('studio');   // 第 4 週：AI 前導關做完了，接著是 W0
    else if (h === '#ai' || /^#A\d/.test(h)) tab('ai');
    else if (h === '#demo') tab('demo');
  }
  /* 從闖關地圖「下一步建議」進來（網址沒有 #）：直接打開還沒做完的那一部分，不用自己找 */
  var AI_IDS = (window.MEDIA_AI_LEVELS || []).map(function (l) { return l.id; }), M_IDS = (window.MEDIA_LEVELS || []).map(function (l) { return l.id; });
  function passed(ids) { return !!STORE.me() && ids.every(function (id) { return ((STORE.level(MOD, id) || {}).stars || 0) > 0; }); }
  function studioDone() { return STEPS.every(function (s) { return (STORE.level(MOD, s.id) || {}).done; }); }
  AD_BRIDGE.landing = true;
  route();
  if (!location.hash && passed(M_IDS)) { if (!passed(AI_IDS)) tab('ai'); else if (!studioDone()) tab('studio'); }
  if (curTab !== 'studio') AD_BRIDGE.landing = false;
  window.addEventListener('hashchange', route);
})();
