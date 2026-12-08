/* =====================================================================
   單元三「系統平臺」課本導讀＋科技廣角（課本第 3 章 p.100～125）
   ---------------------------------------------------------------------
   2026-12-08 新增（docs/17 第三節）：課本有、但八關沒有教到的內容。
   ★ 都是練習，不計星、不送伺服器；用滑鼠點卡片分類、點出先後順序。
   ★ 這裡的內容全部是課本原文整理，不是關卡的答案。
   ===================================================================== */
(function () {
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  var css = '.pb-book summary{cursor:pointer;font-weight:900}' +
    '.pb-tbl{width:100%;border-collapse:collapse;font-size:.92rem}.pb-tbl th,.pb-tbl td{border:1px solid #d6c29a;padding:.4rem .55rem;text-align:left;vertical-align:top}.pb-tbl th{background:rgba(0,0,0,.05)}' +
    '.pb-sec{margin-top:1rem;padding-top:.8rem;border-top:1px dashed #d6c29a}.pb-sec h3{font-size:1.02rem;font-weight:900}' +
    '.supp{display:inline-flex;align-items:center;font-size:.72rem;font-weight:800;padding:.12rem .5rem;border-radius:999px;background:#fef3c7;color:#92400e;border:1px solid #fcd34d;vertical-align:middle;white-space:nowrap}' +
    '.od-tray{display:flex;flex-wrap:wrap;gap:.45rem;margin:.4rem 0}' +
    '.od-card{border:2px solid #cbd5e1;background:#fff;border-radius:.6rem;padding:.45rem .7rem;font-weight:700;cursor:pointer;font-family:inherit;font-size:.92rem;color:#1e293b}' +
    '.od-card:hover{border-color:#f59e0b}.od-card.bad{border-color:#ef4444;background:#fef2f2}' +
    '.od-line{display:grid;gap:.45rem;margin-top:.4rem}' +
    '.od-step{display:flex;gap:.6rem;align-items:flex-start;border:1px solid #e2e8f0;border-left:5px solid #10b981;background:#fff;border-radius:.6rem;padding:.45rem .7rem;color:#1e293b}' +
    '.od-step b.n{flex:none;width:1.6rem;height:1.6rem;border-radius:999px;background:#10b981;color:#fff;display:grid;place-items:center;font-size:.85rem}' +
    '.od-tip{min-height:1.3rem;font-size:.88rem;font-weight:700}' +
    '.pb-think{width:100%;min-height:4.5rem;border:1px solid #cbd5e1;border-radius:.6rem;padding:.5rem;font:inherit;margin-top:.3rem}' +
    '.pb-pts li{margin:.3rem 0}';
  if (!document.getElementById('pb-book-css')) { var st = el('style'); st.id = 'pb-book-css'; st.textContent = css; document.head.appendChild(st); }

  /* 🔢 點出先後順序：點對了，這張卡翻開放進時間軸；點錯了，提示一句 */
  function order(host, o) {
    var next = 0, tip = el('p', 'od-tip'), tray = el('div', 'od-tray'), line = el('div', 'od-line');
    host.innerHTML = '';
    host.appendChild(el('p', 'tiny bold soft', o.ask || '依先後順序，一張一張點'));
    host.appendChild(tray); host.appendChild(tip); host.appendChild(line);
    var cards = shuffle(o.items.map(function (x, i) { return { x: x, i: i }; }));
    function draw() {
      tray.innerHTML = '';
      cards.forEach(function (c) {
        if (c.i < next) return;
        var b = el('button', 'od-card', c.x.t); b.type = 'button';
        b.onclick = function () {
          if (c.i !== next) { b.classList.add('bad'); tip.textContent = '❌ ' + (o.hint || '還不是這一張，再想想看。'); setTimeout(function () { b.classList.remove('bad'); }, 700); return; }
          next++; tip.textContent = '';
          var s = el('div', 'od-step', '<b class="n">' + next + '</b><span><b>' + c.x.t + '</b>' + (c.x.d ? '<br><span class="small">' + c.x.d + '</span>' : '') + '</span>');
          line.appendChild(s); draw();
          if (next === o.items.length) { tip.textContent = '✅ ' + (o.done || '順序全部正確！'); if (o.onDone) o.onDone(); }
        };
        tray.appendChild(b);
      });
    }
    draw();
  }

  /* 🧺 分類：用單元一的 XW.sort（練習模式：放錯會說為什麼） */
  function sortInto(host, fb, items, bins, done) {
    if (!window.XW) { host.textContent = '（分類工具沒有載入）'; return; }
    items = shuffle(items);
    XW.sort(host, { items: items, need: items.map(function (x) { return x.k; }), practice: true, bins: bins, onDone: function () { fb.textContent = '✅ ' + done; } });
  }

  var BOOK = '' +
    '<summary>📖 課本導讀：系統平臺在哪裡、八關對應課本哪裡，還有關卡沒教到的電腦發展、作業系統、可攜式平臺（課本 p.100～119）</summary>' +
    '<div class="mt1">' +
    '<p class="small">用電腦打報告、用手機上網購物、用智慧型手錶記錄運動 —— 這些都靠<b>系統平臺</b>運作。系統平臺又稱為<b>運算平臺</b>（computing platform），是利用電腦的運算能力，提供使用者各項服務的執行環境。傳統的電腦系統平臺由<b>硬體、作業系統、應用軟體</b>組成；隨著科技進步，又發展出可攜式、雲端、嵌入式等新興系統平臺。</p>' +
    '<p class="small mt1">🏛️ <b>科技名人堂：安迪．葛洛夫（Andy Grove）</b><span class="supp">📎 課本延伸</span>　帶領英特爾（Intel）把電腦的「大腦 —— 處理器」做得越來越小；推動的 x86 架構讓電腦有了共通標準，各家廠商做出的軟硬體可以互相相容，電腦才變成人人買得起的個人電腦。</p>' +
    '<div style="overflow-x:auto"><table class="pb-tbl mt1"><tr><th>關卡</th><th>課本</th><th>頁</th></tr>' +
    '<tr><td>G1 平臺分類局</td><td>3-1 什麼是系統平臺、3-2 新興系統平臺</td><td>p.102～103</td></tr>' +
    '<tr><td>G2 五大單元傳令兵</td><td>3-1 電腦硬體的五大單元</td><td>p.104～105</td></tr>' +
    '<tr><td>G3 記憶體快遞</td><td>3-1 記憶單元</td><td>p.106～107</td></tr>' +
    '<tr><td>G4 電腦組裝師</td><td>3-1 HDD 與 SSD、CPU 與電腦發展</td><td>p.107～109</td></tr>' +
    '<tr><td>G5 作業系統管家</td><td>3-1 作業系統的功能、系統平臺軟體分類</td><td>p.110～111</td></tr>' +
    '<tr><td>G6 電腦急診室</td><td>3-1 電腦系統維護</td><td>p.114～117</td></tr>' +
    '<tr><td>G7 雲端披薩店</td><td>3-2 雲端系統平臺</td><td>p.120～121</td></tr>' +
    '<tr><td>G8 嵌入式工程師</td><td>3-2 嵌入式系統平臺</td><td>p.122～123</td></tr>' +
    '<tr><td>本頁下方</td><td>電腦發展、個人電腦作業系統、可攜式系統平臺、科技廣角</td><td>p.108～113、p.118～119、p.124～125</td></tr></table></div>' +

    '<div class="pb-sec"><h3>🕰️ 電腦發展時間軸（課本 p.108～109）</h3>' +
    '<p class="small">CPU 製作技術的演進，帶動不同世代的電腦發展。想一想：電子元件是怎麼越變越小的？</p>' +
    '<div id="pb-gen"></div>' +
    '<p class="small mt1">🌐 <b>延伸學習：電腦發展的「大、人、物」</b><span class="supp">📎 課本延伸</span>　越來越多設備連上網路組成<b>物聯網</b>；物聯網產生的龐大資料被蒐集儲存，形成<b>大數據</b>；<b>人工智慧</b>再用演算法分析大數據，做出預測或決策。這些都靠運算更強、更快、更小、更省電的硬體。</p></div>' +

    '<div class="pb-sec"><h3>🪟 個人電腦作業系統（課本 p.112～113）</h3>' +
    '<p class="small">常見的個人電腦作業系統有三類：微軟的 Windows、蘋果的 macOS、開放原始碼的 Linux。把每張特色卡放進對的作業系統。</p>' +
    '<div id="pb-os"></div><p class="small bold" id="pb-os-fb"></p>' +
    '<p class="small mt2">作業系統的發展趨勢：從 8 位元、16 位元升級到 32 位元、64 位元；從文字型態的<b>命令行介面</b>進步到圖像化的<b>圖形使用者介面</b>。依出現的先後點點看：</p>' +
    '<div id="pb-win"></div>' +
    '<p class="small mt1">🎙️ 隨著人工智慧發展，用<b>語音</b>操控系統平臺也成為新趨勢，語音助理（蘋果的 Siri、微軟的 Cortana、Google 個人助理）開始內建在作業系統裡。</p></div>' +

    '<div class="pb-sec"><h3>📱 可攜式系統平臺的發展（課本 p.118～119）</h3>' +
    '<p class="small">智慧型手機最主要的兩個作業系統是蘋果的 <b>iOS</b> 和 Google 的 <b>Android</b>。把每張卡放到對的作業系統。</p>' +
    '<div id="pb-mob"></div><p class="small bold" id="pb-mob-fb"></p>' +
    '<p class="small mt1">⌚ 智慧型手錶可以量步數、睡眠品質、心率，有些還能偵測氣壓、GPS 定位、傳訊息（例如 Apple Watch 用 watchOS；課本寫三星 Galaxy Watch 用以 Linux 為核心的 Tizen）。🥽 Google 眼鏡具備人工智慧引擎，可以識物學習、判斷和預測動作，主要給企業和開發者用在建築、醫療輔助等地方。</p>' +
    '<p class="small mt1">🧠 <b>動腦時間</b>：還有哪些日常用品，未來可能搭載可攜式系統平臺？如果你是發明家，最想發明什麼樣的系統平臺？（只存在你自己的畫面，不會送出）</p>' +
    '<textarea class="pb-think" aria-label="動腦時間：我想發明的可攜式系統平臺" placeholder="例如：會提醒我喝水的智慧水壺……"></textarea></div>' +
    '</div>';

  var WIDE = '' +
    '<p class="kicker">科技廣角 · 課本 p.124～125 <span class="supp">📎 課本延伸</span></p>' +
    '<h2 class="bold" style="font-size:1.15rem">🌏 科技的影響與衝擊</h2>' +
    '<p class="small mt1">科技的快速發展帶來便利與創新，例如 3D 列印、穿戴式裝置、共享經濟；同時也帶來隱私安全、就業轉型、數位落差等挑戰。把每張卡放進「帶來的便利」或「帶來的隱憂」。</p>' +
    '<div id="pb-wide" class="mt1"></div><p class="small bold" id="pb-wide-fb"></p>' +
    '<p class="small mt2">🌱 <b>SDGs 想一想</b>（SDG 8 尊嚴就業與經濟發展）：科技發展還可能帶來哪些影響？有什麼可行的解決之道？（只存在你自己的畫面，不會送出）</p>' +
    '<textarea class="pb-think" aria-label="SDGs 想一想" placeholder="例如：政府可以開轉職訓練課程，幫被機器取代的人學新技能……"></textarea>' +
    '<details class="mt2"><summary class="bold" style="cursor:pointer">📋 第 3 章學習重點（課本 p.123）</summary><ul class="pb-pts small mt1">' +
    '<li><b>系統平臺分類</b>：電腦系統平臺、可攜式系統平臺、雲端系統平臺、嵌入式系統平臺。</li>' +
    '<li><b>系統平臺的組成要件</b>：硬體、作業系統、應用軟體。</li>' +
    '<li><b>電腦硬體五大單元</b>：輸入單元、記憶單元、控制單元、算術與邏輯單元、輸出單元（控制單元＋算術與邏輯單元＝中央處理器 CPU）。</li>' +
    '<li><b>電腦作業系統</b>：負責電腦資源的分配與工作管理，是使用者與電腦之間的溝通介面；常見的有 Windows、macOS、Linux；發展趨勢是低位元 → 高位元、命令行介面 → 圖形使用者介面。</li>' +
    '<li><b>可攜式系統平臺</b>：方便攜帶或穿戴的運算平臺，如智慧型手機、智慧型手錶、智慧眼鏡。</li>' +
    '<li><b>雲端系統平臺</b>：依服務內容及對象分成軟體即服務（SaaS）、平臺即服務（PaaS）、基礎設施即服務（IaaS）。</li>' +
    '<li><b>嵌入式系統</b>：通常只執行預先設定的工作，所需的硬體設備較簡易。</li></ul></details>';

  function mount() {
    var app = document.getElementById('app');
    if (!app || document.getElementById('pb-book')) return;
    var book = el('details', 'card pb-book mt1', BOOK); book.id = 'pb-book';
    app.parentNode.insertBefore(book, app);
    var wide = el('section', 'card mt2', WIDE); wide.id = 'pb-wide-card';
    app.parentNode.insertBefore(wide, app.nextSibling);
    /* 只在關卡選單顯示；進到關卡（作答中）就先收起來，不干擾作答 */
    function sync() { var menu = !!app.querySelector('.lvcard'); book.style.display = wide.style.display = menu ? '' : 'none'; }
    if (window.MutationObserver) new MutationObserver(sync).observe(app, { childList: true, subtree: true });
    sync();

    order(document.getElementById('pb-gen'), {
      ask: '五代電腦的核心元件，依出現的先後一張一張點：',
      hint: '電子元件是越做越小、越裝越多 —— 先找最大、最早的那一種。',
      done: '五代都排好了！趨勢是：體積越小、可容納的電子元件越多、計算能力越強。',
      items: [
        { t: '第一代：真空管', d: '1946～1958 年。美國賓州大學用真空管做出第一部使用電子元件的數位電腦 ENIAC，占地 42 坪、重達 30 噸。' },
        { t: '第二代：電晶體', d: '1959～1963 年。電晶體的體積是真空管的二十分之一，耗能更少、穩定性更高。' },
        { t: '第三代：積體電路', d: '1964～1971 年。把數十個微電晶體整合到一個小晶片中，而且可以大規模生產。' },
        { t: '第四代：超大型積體電路', d: '1972～1989 年。一片積體電路中可以放入數萬個微電晶體。' },
        { t: '第五代：多核心、持續發展中', d: '1990 年～。電子元件更小、處理速度更快，或採用多核心設計。' }
      ]
    });
    sortInto(document.getElementById('pb-os'), document.getElementById('pb-os-fb'), [
      { t: '市佔率最高，支援大量的軟硬體', k: 'W', why: '架構較開放、支援大量軟硬體，所以 Windows 市佔率最高。' },
      { t: '可以安裝在使用英特爾（Intel）CPU 的電腦中', k: 'W', why: '課本：Windows 可以安裝在任何裝英特爾 CPU 的電腦。' },
      { t: '系統較封閉、相對穩定，支援的軟硬體比較少', k: 'M', why: '這是 macOS 的特色。' },
      { t: '強調美學設計，受藝術、設計領域的人愛用', k: 'M', why: 'macOS 螢幕色彩與繪圖能力出色。' },
      { t: '開放原始碼的自由軟體，任何人都能使用和修改', k: 'L', why: '這是 Linux 的特色。' },
      { t: '手機 Android 系統的核心就是修改自它', k: 'L', why: 'Android 的核心修改自 Linux。' },
      { t: '有 Ubuntu、CentOS、臺灣開發的 ezgo 等版本', k: 'L', why: 'Linux 是開源軟體，所以有很多版本在流通（課本延伸學習）。' }
    ], [{ k: 'W', t: '🪟 Windows' }, { k: 'M', t: '🍎 macOS' }, { k: 'L', t: '🐧 Linux' }], '三種作業系統的特色都分對了！');
    order(document.getElementById('pb-win'), {
      ask: '以 Windows 為例，依出現的先後點：',
      hint: '先有打指令的文字畫面，後來才有用滑鼠點的圖形畫面。',
      done: '趨勢：命令行介面 → 圖形使用者介面；16 位元 → 64 位元。',
      items: [
        { t: 'MS-DOS', d: '命令行介面、16 位元。要記指令才會用；後來的「命令提示字元」就是執行 MS-DOS 指令的程式。' },
        { t: 'Windows 95', d: '圖形使用者介面、16／32 位元，有「開始工具列」。不用記大量指令、容易上手，讓個人電腦普及。' },
        { t: 'Windows 11', d: '圖形使用者介面、64 位元：置中的開始選單、圓角視窗、多工處理，還整合 Copilot AI 助理。' }
      ]
    });
    sortInto(document.getElementById('pb-mob'), document.getElementById('pb-mob-fb'), [
      { t: '西元 2007 年第一代 iPhone', k: 'I', why: '蘋果的 iPhone 用的是 iOS。' },
      { t: '蘋果公司開發，原名 iPhone OS', k: 'I', why: '2010 年改名為 iOS。' },
      { t: 'Apple Watch 的 watchOS 衍生自它', k: 'I', why: 'watchOS 是從 iOS 衍生出來的。' },
      { t: '西元 2008 年宏達電（HTC）G1，第一部用它的手機', k: 'A', why: 'Google 和宏達電合作推出第一部 Android 手機。' },
      { t: '核心修改自 Linux，由 Google 領導開發', k: 'A', why: 'Android 是以 Linux 為核心的開放原始碼作業系統。' }
    ], [{ k: 'I', t: '🍎 iOS' }, { k: 'A', t: '🤖 Android' }], 'iOS 和 Android 都分對了！');
    sortInto(document.getElementById('pb-wide'), document.getElementById('pb-wide-fb'), [
      { t: '3D 列印：改電腦模型就能客製化生產，減少庫存浪費', k: 'G', why: '快速客製化、零庫存，減少資源浪費。' },
      { t: '3D 列印：快速做出符合病患需要的輔具、義肢', k: 'G', why: '提高醫療品質、降低成本。' },
      { t: '3D 列印：有人印出違法的槍枝而被判刑', k: 'B', why: '只要有設計圖就能印，可能被拿來做違法物品。' },
      { t: '穿戴式裝置：戴上 VR 眼鏡，在家就能虛擬旅遊', k: 'G', why: '打破時空限制的新服務。' },
      { t: '穿戴式裝置：要連網傳資料，可能外洩個資', k: 'B', why: '大量私人資訊在網路上傳輸，有外洩的風險。' },
      { t: '共享經濟：需要時再租共享機車，不必自己買車', k: 'G', why: '省下購買、維護和失竊的成本。' },
      { t: '共享經濟：缺乏有效管理，事故和糾紛時有所聞', k: 'B', why: '臨時服務多，管理不易。' },
      { t: '音樂傳播：只要能上網，就有聽不完的音樂', k: 'G', why: '數位化讓儲存、傳遞的成本降低。' },
      { t: '音樂傳播：非法分享讓唱片業銷售額一度只剩 25％', k: 'B', why: '2005～2015 年受非法分享衝擊，許多唱片公司倒閉。' },
      { t: '就業轉型：高速公路改用電子收費（ETC），近千名收費員面臨失業', k: 'B', why: '自動化取代了原本的工作。' },
      { t: '數位落差：不擅長用手機的長輩，享受不到線上服務', k: 'B', why: '服務都要上網、下載 App、掃 QR code，沒有設備或不會用的人被排除在外。' }
    ], [{ k: 'G', t: '👍 帶來的便利' }, { k: 'B', t: '⚠️ 帶來的隱憂' }], '全部分好了！擁抱新科技的同時，也要有足夠的智慧謹慎面對。');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.PF_BOOK = { mount: mount, order: order };
})();
