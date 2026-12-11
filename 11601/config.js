/* =====================================================================
   116-1 上學期設定（單一來源）
   ---------------------------------------------------------------------
   ★ 換學期、改單元名稱、改星數……只改這一支。
   ★ 每個頁面在其他 <script> 之前先載入：<script src="config.js"></script>
   ★ 11602/config.js 結構完全相同，差別只在內容。
   ===================================================================== */
window.CONFIG = {
  TERM: '11601',
  //   🔐 驗證伺服器（Google Apps Script 網頁應用程式的網址，…/exec）：答案、判斷、星星都在那裡（見 server/README.md）
  //   在自己電腦（localhost）預覽時一律用本機模擬伺服器（網址加 ?gas=live 才連這個）；留空＝練習模式（不判斷、不記星）
  VERIFY_URL: 'https://script.google.com/macros/s/AKfycbx4uYlffS8uiRtjUoNQihvUc__v5-oYPpgNRdhFGUd5dnYrqd4m3bAuVXzhSS9vmOha8A/exec',
  SCHOOL: '前峰國中 九年級',
  //   第 1 週的星期一（⚠️ 依 116 學年度行事曆確認後再改）
  TERM_START: '2027-08-30',
  HUB_PAGE: 'hub.html',
  CHALLENGE_PAGE: 'challenge.html',   // 🏁 課堂挑戰（小組搶答，老師投影；2026-12-10）：闖關地圖最下面有連結；不計星、不存雲端

  /* 📚 108 課綱對照（代碼條文在 shared/k12.js）：關卡 id → 學習內容、學習表現代碼
     概念小卡上會顯示；docs/06_課綱對照.md 是整理好的總表。 */
  CURRICULUM: {
    x1: ['資D-IV-1', '資D-IV-2', '運t-IV-1'], u1: ['資D-IV-1', '資D-IV-2', '運t-IV-1'],
    x2: ['資D-IV-2', '運t-IV-1'], u2: ['資D-IV-2', '運t-IV-1'],
    x3: ['資D-IV-1', '運t-IV-1'], u3: ['資D-IV-1', '運t-IV-1'],
    x4: ['資D-IV-1', '資D-IV-3', '運t-IV-1'], u4: ['資D-IV-1', '資D-IV-3', '運t-IV-1'],
    P1: ['資P-IV-1', '運t-IV-4'], P2: ['資P-IV-1', '運t-IV-4'], P3: ['資P-IV-1', '運t-IV-4'], P4: ['資P-IV-1', '資P-IV-2', '運t-IV-4'],
    P5: ['資A-IV-1', '資P-IV-2', '運t-IV-4'], P6: ['資A-IV-1', '資P-IV-2', '運t-IV-4'], P7: ['資A-IV-1', '資P-IV-2', '運t-IV-4'],
    P8: ['資A-IV-1', '資P-IV-2', '運t-IV-4'], P9: ['資A-IV-1', '資P-IV-2', '運t-IV-4'], P10: ['資A-IV-1', '資P-IV-2', '運t-IV-3', '運t-IV-4'],
    G1: ['資S-IV-1', '運t-IV-1'], G2: ['資S-IV-2', '運t-IV-1'], G3: ['資S-IV-2', '運t-IV-1'], G4: ['資S-IV-2', '運t-IV-1'],
    G5: ['資S-IV-2', '運t-IV-2'], G6: ['資S-IV-2', '資H-IV-3', '運t-IV-2'], G7: ['資S-IV-1', '資S-IV-4', '運t-IV-1'], G8: ['資S-IV-2', '資A-IV-1', '運t-IV-4'],
    /* 🧩 跨單元任務（docs/08～11 的課綱欄拆到三次來回：第 1 次數位化＋拆解，第 2 次寫程式，第 3 次平台） */
    'Q1-1': ['資D-IV-1', '資D-IV-3', '運t-IV-4'], 'Q1-2': ['資P-IV-1', '資P-IV-2', '運t-IV-4'], 'Q1-3': ['資S-IV-2', '資D-IV-3', '運t-IV-1', '運t-IV-4'],
    'Q2-1': ['資D-IV-1', '資D-IV-2', '運t-IV-4'], 'Q2-2': ['資A-IV-1', '資P-IV-2', '運t-IV-4'], 'Q2-3': ['資S-IV-2', '資D-IV-2', '運t-IV-1', '運t-IV-4'],
    'Q3-1': ['資D-IV-2', '運t-IV-4'], 'Q3-2': ['資P-IV-1', '資D-IV-2', '運t-IV-4'], 'Q3-3': ['資S-IV-1', '資S-IV-4', '資H-IV-1', '運t-IV-4'],
    'Q4-1': ['資D-IV-1', '運t-IV-4'], 'Q4-2': ['資A-IV-1', '資P-IV-2', '運t-IV-4'], 'Q4-3': ['資S-IV-2', '資H-IV-3', '運t-IV-2', '運t-IV-4'],
    S1: ['資T-IV-2', '運t-IV-3', '運c-IV-2'], S2: ['資T-IV-2', '運t-IV-3', '運c-IV-2'], S3: ['資T-IV-2', '運t-IV-3', '運c-IV-2'], S4: ['資T-IV-2', '運t-IV-3', '運c-IV-2'], S5: ['資T-IV-2', '運t-IV-3', '運p-IV-1']
  },

  /* 📅 本週任務（闖關地圖最上面）：w＝從第幾週開始，levels＝這週要完成的關卡，href＝「前往」連結
     依 docs/01 的建議節次；段考週、放假週請自己把後面的 w 往後挪。 */
  /* 2026-12-10 老師決定（docs/24）：系統平臺是整學期的主軸 —— 8 章「手機事件」，每章由單元三一關開頭 → 單元一內容 → Python 解決 → 任務收尾。
     題目、星數都不變；一週會有不同單元的關卡，所以不寫 href（闖關地圖每一關各自連到自己的頁面）。ch＝第幾章（11601/mypc-story.js 的 arcs） */
  WEEKS: [
    { w: 1, ch: 1, t: '第 1 章 新手機開機：G1 四種系統平臺、1-1 二進位', levels: ['G1', 'x1', 'u1'] },
    { w: 2, ch: 1, t: '第 1 章：P1 print 開機問候；🧩 Q2 第 1 次', levels: ['P1', 'Q2-1'] },
    { w: 3, ch: 2, t: '第 2 章 資料怎麼進出手機：G2 五大單元、1-2 文字數位化', levels: ['G2', 'x2', 'u2'] },
    { w: 4, ch: 2, t: '第 2 章：P2 input 與變數、P3 型態轉換與算術；🧩 Q3 第 1 次', levels: ['P2', 'P3', 'Q3-1'] },
    { w: 5, ch: 3, t: '第 3 章 儲存空間快滿了：G3 記憶單元、1-3 聲音數位化', levels: ['G3', 'x3', 'u3'] },
    { w: 6, ch: 3, t: '第 3 章：1-4 影像數位化；🧩 Q4 第 1 次', levels: ['x4', 'u4', 'Q4-1'] },
    { w: 7, ch: 3, t: '第 3 章：P4 浮點數、P5 if／else；🧩 Q1 第 1 次', levels: ['P4', 'P5', 'Q1-1'] },
    { w: 8, ch: 4, t: '第 4 章 照片存不下：G4 挑規格、P6 if／elif／else', levels: ['G4', 'P6'] },
    { w: 9, ch: 4, t: '第 4 章：🧩 Q1 第 2 次、Q3 第 2 次', levels: ['Q1-2', 'Q3-2'] },
    { w: 10, ch: 5, t: '第 5 章 手機變卡：G5 作業系統、P7 and／or；🧩 Q4 第 2 次', levels: ['G5', 'P7', 'Q4-2'] },
    { w: 11, ch: 6, t: '第 6 章 跳廣告、要維護：G6 系統維護、P8 for 迴圈', levels: ['G6', 'P8'] },
    { w: 12, ch: 6, t: '第 6 章：P9 while 迴圈；🧩 Q2 第 2 次', levels: ['P9', 'Q2-2'] },
    { w: 13, ch: 7, t: '第 7 章 備份上雲端：G7 雲端服務、P10 猜數字；🧩 Q1 第 3 次', levels: ['G7', 'P10', 'Q1-3'] },
    { w: 14, ch: 8, t: '第 8 章 畢業紀念機：G8 嵌入式系統；🧩 Q2、Q4 第 3 次', levels: ['G8', 'Q2-3', 'Q4-3'] },
    { w: 15, ch: 8, t: '第 8 章：🧩 Q3 第 3 次、結局', levels: ['Q3-3'] }
    /* 5016B：2026-12-10 老師決定移出上學期主線（和下學期一樣：不排週次、不計星），頁面保留當延伸挑戰 */
  ],

  /* Python 執行環境（Pyodide）
     ⚠️ 學校網路擋 CDN 時：把 pyodide 整包放到 shared/pyodide/，
        這裡改成 '../shared/pyodide/'（結尾要有斜線）。 */
  PYODIDE_URL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',

  /* 備課用總開關：把 Python 的「依序開放」整個關掉。
     ⚠️ 一定要留到期日 —— 過了那天自動失效（「記得關掉」不是機制，是願望）。 */
  OPEN_ALL_UNITS: false,
  OPEN_ALL_UNTIL: '2027-08-15',

  /* 闖關地圖的卡片（順序即顯示順序）
     maxStars 是進度條的分母，一定要和這門課真的能拿到的星數一致。 */
  MODULES: [
    { id: 'digital', no: '一', title: '數位時代', sub: '0 與 1 的藝術', icon: '💾', color: 'u1',
      href: 'digital/index.html', maxStars: 24, levels: ['x1', 'u1', 'x2', 'u2', 'x3', 'u3', 'x4', 'u4'],
      desc: '二進位、文字編碼、聲音與影像的取樣和量化，四個互動實驗站：每課有 🧪 實驗任務和 ✅ 快速檢核。', chapter: '第 1 章',
      /* 四課的課程小卡（href 相對於 digital/ 資料夾；進度都存在 digital 模組；color 和各課內容的主色一致） */
      parts: [
        { id: 'd1', mod: 'digital', levels: ['x1', 'u1'], maxStars: 6, color: '#2563eb', bg: '#eff6ff', icon: '🔢', title: '1-1 二進位原理', ds: '位元、權重，十進位與二進位互換', href: '1.html' },
        { id: 'd2', mod: 'digital', levels: ['x2', 'u2'], maxStars: 6, color: '#4f46e5', bg: '#eef2ff', icon: '🔤', title: '1-2 文字數位化', ds: '摩斯電碼、ASCII、Big-5、Unicode', href: '2.html' },
        { id: 'd3', mod: 'digital', levels: ['x3', 'u3'], maxStars: 6, color: '#0d9488', bg: '#f0fdfa', icon: '🎵', title: '1-3 聲音數位化', ds: '聲波、取樣頻率、量化的位元數', href: '3.html' },
        { id: 'd4', mod: 'digital', levels: ['x4', 'u4'], maxStars: 6, color: '#e11d48', bg: '#fff1f2', icon: '🖼️', title: '1-4 影像數位化', ds: '像素、解析度、色彩與壓縮', href: '4.html' }
      ] },
    { id: 'python', no: '二', title: '進入 Python 的世界', sub: '畢旅籌備處・10 關 × 3 題', icon: '🐍', color: 'u2',
      href: 'python.html', maxStars: 30, levels: ['P1','P2','P3','P4','P5','P6','P7','P8','P9','P10'], sequential: true,
      desc: '在瀏覽器裡直接寫 Python，送出後用測資自動評分。拿到 2 星才開下一關。', chapter: '第 2 章' },
    { id: 'platform', no: '三', title: '系統平臺大冒險', sub: '🔧 手機怎麼了？・8 件事 · 三星三階🧪', icon: '🖥️', color: 'u3',
      href: 'platform.html', maxStars: 24, levels: ['G1','G2','G3','G4','G5','G6','G7','G8'],
      desc: '整學期的主軸：每一章由手機的一件事開頭 —— 分辨平臺、追蹤五大單元、記憶單元、挑規格、作業系統管家、電腦急診室、雲端服務、嵌入式系統。', chapter: '第 3 章',
      /* 2026-12-10 老師決定（docs/24 第五節）：跟著主線章節依序開放（做完前置就開、不看日期）；[模組, 關卡, 至少幾⭐, 名稱] */
      gates: {
        G2: { ch: '第 2 章', need: [['platform', 'G1', 1, 'G1']] },
        G3: { ch: '第 3 章', need: [['platform', 'G2', 1, 'G2'], ['digital', 'u2', 1, '1-2 快速檢核']] },
        G4: { ch: '第 4 章', need: [['platform', 'G3', 1, 'G3'], ['python', 'P5', 2, 'P5']] },
        G5: { ch: '第 5 章', need: [['platform', 'G4', 1, 'G4'], ['python', 'P6', 2, 'P6']] },
        G6: { ch: '第 6 章', need: [['platform', 'G5', 1, 'G5'], ['python', 'P7', 2, 'P7']] },
        G7: { ch: '第 7 章', need: [['platform', 'G6', 1, 'G6'], ['python', 'P9', 2, 'P9']] },
        G8: { ch: '第 8 章', need: [['platform', 'G7', 1, 'G7']] }
      } },
    /* 🧩 跨單元任務（方案 B，2026-12-09 起計星）：4 條 × 3 次來回，每次 1⭐；判斷在 server/56_quest.js，開放規則見 docs/18 */
    { id: 'quest', no: '🧩', title: '跨單元任務', sub: '4 條任務 × 3 次來回 · 每次 1⭐', icon: '🧩', color: 'u4',
      href: 'quest.html', maxStars: 12, levels: ['Q1-1', 'Q1-2', 'Q1-3', 'Q2-1', 'Q2-2', 'Q2-3', 'Q3-1', 'Q3-2', 'Q3-3', 'Q4-1', 'Q4-2', 'Q4-3'],
      desc: '手算 → 寫成 App → 碰到手機的限制、做決定：把三個單元學的串起來。做完前面的就開，不看日期。', chapter: '跨章' },
    /* 2026-12-10：移出上學期主線（和下學期一樣）—— maxStars: 0＝不算進稱號、總星數、教師端的總星數；也不在「我的手機」主線裡（mypc-story.js）。
       卡片和頁面保留（延伸挑戰，紀錄照存）。要恢復：maxStars 改回 15、WEEKS 第 16、18 週加回 S1～S5、mypc-story.js 加回守護站核心
       💡 另外計分（2026-12-10 老師決定，兩學期一樣）：網站檢核＋實機實作（老師打勾）＋成果發表（老師給分），教師端「💡 5016B 評分」；
       配分預設 30／30／40（shared/labkit.js 的 LABKIT.score），要改就在下面 CONFIG 加 ARDUINO_SCORE: { online: 30, hands: 30, show: 40 } */
    { id: 'arduino', no: '＋', title: '5016B 專題：AIoT 智慧教室守護站', sub: '五節 · 延伸挑戰（另外計分）', icon: '💡', color: 'u4',
      href: '5016b.html', maxStars: 0, levels: ['S1','S2','S3','S4','S5'],
      desc: '感測器取樣、條件判斷、主迴圈、資料上雲端，最後做出自己的教室小幫手。', chapter: '跨章專題' }
  ],

  /* 稱號（依「平均完成度」%）── 遊戲化：學生看得到自己「升級」
     平均完成度＝每個計星單元各自的完成百分比，再取平均（2026-12-10 起 5016B 移出主線、不算；剩單元一、二、三和跨單元任務）。
     這樣每個單元份量一樣：不會因為某個單元星星特別多，只玩它就能升級。 */
  /* 2026-12-10 晚 配合八章主線（docs/24 第八節）重訂門檻：準時全滿星的學生第 3 週 💾、第 6 週 📦、第 8 週 🛠️、第 12 週 🧠、第 15 週 🎓（結局）；
     全部 2⭐ 最後是 🛠️（75%）、全部 1⭐ 是 📦（50%）。之前是 15／33／55／75／92 → 20／40／70／80／92（tests/test_semester.mjs 核對週次） */
  RANKS: [   // 2026-12-09 換成手機版（116-2 的稱號在 11602/config.js，不受影響）
    [0, '📱 手機新主人'],
    [20, '💾 回憶收藏家'],
    [40, '📦 App 小工匠'],
    [60, '🛠️ 系統調校師'],
    [80, '🧠 運算思維高手'],
    [98, '🎓 畢業回憶守護者']
  ]
};
