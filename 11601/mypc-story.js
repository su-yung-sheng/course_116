/* =====================================================================
   📱 上學期主線 ·「我的手機」劇本與數值（CAPSULE_STORY，mode: 'phone'）
   ---------------------------------------------------------------------
   來源：docs/13（台詞、收集品、數值）、docs/18（任務開放規則）、docs/19（畫面）。由共用的 shared/capsule.js 畫出來。
   原則：
   · 只加外框：闖關地圖最上面的手機卡＋「我的手機」頁（mypc.html）；不自動跳對話框、不擋關卡
   · 收集品和數值全部從學習紀錄（星星）算出來，不另外存；手機名字只存在本機（這位學生的暫存區）
   · 🔒 手機是模擬的：不讀取、也不要求輸入真實手機裡的任何東西
   · 這裡沒有任何答案
   parts：收集品（kind：file 回憶檔案／app App／sticker 手機殼貼紙／quest 跨單元任務）
          ⚠️ 2026-12-10 老師決定：5016B 移出主線（和下學期一樣）—— 拿掉「守護站核心」，結局只要四類收集品；5016B 的星星照樣算稱號
          mod＋levels＝看哪些關卡；min＝至少幾顆 ⭐（沒寫＝1）；w＝故事週（2026-12-10 晚照八章主線重排，docs/24 第三節）
   phone：手機規格與數值（docs/13 第五節）。單位 MB，1 GB＝1024 MB
   ===================================================================== */
window.CAPSULE_STORY = {
  mode: 'phone',
  title: '📱 我的手機',
  guide: { name: '游標', icon: '🖱️' },
  page: 'mypc.html',
  questPage: 'quest.html',
  prologue: [
    '開學第一天，班導說：「畢業典禮那天，我們要播放全班三年的回憶。這學期，就用<b>你的手機</b>把它們收好。」',
    '你打開手機 —— 跳出一則通知：「⚠️ 儲存空間幾乎已滿（剩 1 GB）」。輸入框裡，一個游標 🖱️ 對你眨了眨眼。',
    '「哈囉！我是<b>游標</b>，住在你的手機裡。先幫手機取個名字吧？」'
  ],
  greet: '「{name}，好名字！只剩 1 GB 有點擠……不過沒關係，這學期我們一起把它變成<b>畢業紀念機</b>！」',
  finale: [
    '游標：「{name}準備好了 —— 照片、錄音、留言，還有你寫的 14 個 App，全部都在裡面。」',
    '「從一支『儲存空間幾乎已滿』的手機，到畢業紀念機，每一步都是你自己想清楚、再動手做的。」',
    '「下學期還有一件大事……到時候見！」 🎓'
  ],
  kinds: {
    file: { icon: '💾', t: '回憶檔案', got: '💾 存進手機' },
    app: { icon: '📦', t: 'App', got: '📦 App 安裝好了' },
    sticker: { icon: '📱', t: '手機殼貼紙', got: '📱 貼上手機殼貼紙' },
    quest: { icon: '🧩', t: '跨單元任務', got: '🧩 任務完成' }
  },

  parts: [
    /* 💾 回憶檔案：單元一每一課的 ✅ 快速檢核拿到 ⭐（docs/13 第三節） */
    { id: 'f1', kind: 'file', mod: 'digital', levels: ['u1'], w: 1, icon: '🔢', name: '倒數小工具的設定', app: 'home', bytes: 256, how: '256 種顯示方式 × 1 Byte', need: '1-1 快速檢核拿到 ⭐' },
    { id: 'f2', kind: 'file', mod: 'digital', levels: ['u2'], w: 3, icon: '📝', name: '班級名單.txt', app: 'chat', bytes: 21632, how: 'Big-5：中文字 2 Byte、英文字 1 Byte', need: '1-2 快速檢核拿到 ⭐' },
    { id: 'f3', kind: 'file', mod: 'digital', levels: ['u3'], w: 5, icon: '🎵', name: '校歌.wav', app: 'rec', bytes: 7056000, how: '44100 × 16 × 2 × 40 ÷ 8（取樣頻率 × 量化的位元數 × 通道數 × 秒數 ÷ 8）', need: '1-3 快速檢核拿到 ⭐' },
    { id: 'f4', kind: 'file', mod: 'digital', levels: ['u4'], w: 6, icon: '🖼️', name: '班級合照.jpg', app: 'photos', bytes: 3657830, raw: 36578304, how: '4032 × 3024 × 24 ÷ 8 ≈ 34.9 MB（沒壓縮）；存成 JPEG 約 1/10', need: '1-4 快速檢核拿到 ⭐' },
    /* 📦 App：Python 每關 2⭐（各 50 MB RAM）；跨單元任務第 2 次（各 100 MB RAM） */
    { id: 'P1', kind: 'app', mod: 'python', levels: ['P1'], min: 2, w: 2, icon: '👋', name: '開機問候', need: 'P1 拿到 2⭐' },
    { id: 'P2', kind: 'app', mod: 'python', levels: ['P2'], min: 2, w: 4, icon: '📝', name: '畢旅報名表', need: 'P2 拿到 2⭐' },
    { id: 'P3', kind: 'app', mod: 'python', levels: ['P3'], min: 2, w: 4, icon: '💰', name: '旅費分攤計算機', need: 'P3 拿到 2⭐' },
    { id: 'P4', kind: 'app', mod: 'python', levels: ['P4'], min: 2, w: 7, icon: '⚖️', name: 'BMI 健康小幫手', need: 'P4 拿到 2⭐' },
    { id: 'P5', kind: 'app', mod: 'python', levels: ['P5'], min: 2, w: 7, icon: '🎢', name: '身高檢查站', need: 'P5 拿到 2⭐' },
    { id: 'P6', kind: 'app', mod: 'python', levels: ['P6'], min: 2, w: 8, icon: '🎫', name: '自動售票機', need: 'P6 拿到 2⭐' },
    { id: 'P7', kind: 'app', mod: 'python', levels: ['P7'], min: 2, w: 10, icon: '🚀', name: '雙重關卡檢查', need: 'P7 拿到 2⭐' },
    { id: 'P8', kind: 'app', mod: 'python', levels: ['P8'], min: 2, w: 11, icon: '🚌', name: '發車倒數計時器', need: 'P8 拿到 2⭐' },
    { id: 'P9', kind: 'app', mod: 'python', levels: ['P9'], min: 2, w: 12, icon: '🔐', name: '置物櫃密碼鎖', need: 'P9 拿到 2⭐' },
    { id: 'P10', kind: 'app', mod: 'python', levels: ['P10'], min: 2, w: 13, icon: '🎲', name: '猜數字遊戲', need: 'P10 拿到 2⭐' },
    { id: 'A1', kind: 'app', quest: true, q: 'Q1', mod: 'quest', levels: ['Q1-2'], w: 9, icon: '📷', name: '照片大小計算機', need: 'Q1 第 2 次完成' },
    { id: 'A2', kind: 'app', quest: true, q: 'Q2', mod: 'quest', levels: ['Q2-2'], w: 12, icon: '🔢', name: '二進位翻譯機', need: 'Q2 第 2 次完成' },
    { id: 'A3', kind: 'app', quest: true, q: 'Q3', mod: 'quest', levels: ['Q3-2'], w: 9, icon: '💬', name: '留言 Byte 計算機', need: 'Q3 第 2 次完成' },
    { id: 'A4', kind: 'app', quest: true, q: 'Q4', mod: 'quest', levels: ['Q4-2'], w: 10, icon: '🎙️', name: '錄音容量計算機', need: 'Q4 第 2 次完成' },
    /* 📱 手機殼貼紙：系統平臺每關三階全過（和 platform-phone.js 一樣） */
    { id: 'G1', kind: 'sticker', mod: 'platform', levels: ['G1'], min: 3, w: 1, icon: '🏷️', name: '平臺識別證', need: 'G1 三階全過' },
    { id: 'G2', kind: 'sticker', mod: 'platform', levels: ['G2'], min: 3, w: 3, icon: '🧠', name: '處理器晶片', need: 'G2 三階全過' },
    { id: 'G3', kind: 'sticker', mod: 'platform', levels: ['G3'], min: 3, w: 5, icon: '🎞️', name: '記憶體', need: 'G3 三階全過' },
    { id: 'G4', kind: 'sticker', mod: 'platform', levels: ['G4'], min: 3, w: 8, icon: '🛒', name: '規格比較表', need: 'G4 三階全過' },
    { id: 'G5', kind: 'sticker', mod: 'platform', levels: ['G5'], min: 3, w: 10, icon: '🪟', name: '系統管理員徽章', need: 'G5 三階全過' },
    { id: 'G6', kind: 'sticker', mod: 'platform', levels: ['G6'], min: 3, w: 11, icon: '🩺', name: '聽診器', need: 'G6 三階全過' },
    { id: 'G7', kind: 'sticker', mod: 'platform', levels: ['G7'], min: 3, w: 13, icon: '☁️', name: '雲端通行證', need: 'G7 三階全過' },
    { id: 'G8', kind: 'sticker', mod: 'platform', levels: ['G8'], min: 3, w: 14, icon: '🔌', name: '微控制器', need: 'G8 三階全過' },
    /* 🧩 跨單元任務：4 條 × 3 次；gate＝開放條件（docs/18 第二節：做完前置就開，不看日期） */
    { id: 'Q2-1', kind: 'quest', q: 'Q2', n: 1, mod: 'quest', levels: ['Q2-1'], w: 2, gate: [['digital', 'u1', 1]], need: '1-1 拿到 ⭐' },
    { id: 'Q3-1', kind: 'quest', q: 'Q3', n: 1, mod: 'quest', levels: ['Q3-1'], w: 4, gate: [['digital', 'u2', 1]], need: '1-2 拿到 ⭐' },
    { id: 'Q4-1', kind: 'quest', q: 'Q4', n: 1, mod: 'quest', levels: ['Q4-1'], w: 6, gate: [['digital', 'u3', 1]], need: '1-3 拿到 ⭐' },
    { id: 'Q1-1', kind: 'quest', q: 'Q1', n: 1, mod: 'quest', levels: ['Q1-1'], w: 7, gate: [['digital', 'u4', 1]], need: '1-4 拿到 ⭐' },
    { id: 'Q3-2', kind: 'quest', q: 'Q3', n: 2, mod: 'quest', levels: ['Q3-2'], w: 9, gate: [['quest', 'Q3-1', 1], ['python', 'P3', 2]], need: 'Q3 第 1 次完成＋P3 拿到 2⭐' },
    { id: 'Q1-2', kind: 'quest', q: 'Q1', n: 2, mod: 'quest', levels: ['Q1-2'], w: 9, gate: [['quest', 'Q1-1', 1], ['python', 'P3', 2]], need: 'Q1 第 1 次完成＋P3 拿到 2⭐' },
    { id: 'Q4-2', kind: 'quest', q: 'Q4', n: 2, mod: 'quest', levels: ['Q4-2'], w: 10, gate: [['quest', 'Q4-1', 1], ['python', 'P6', 2]], need: 'Q4 第 1 次完成＋P6 拿到 2⭐' },
    { id: 'Q2-2', kind: 'quest', q: 'Q2', n: 2, mod: 'quest', levels: ['Q2-2'], w: 12, gate: [['quest', 'Q2-1', 1], ['python', 'P9', 2]], need: 'Q2 第 1 次完成＋P9 拿到 2⭐' },
    { id: 'Q2-3', kind: 'quest', q: 'Q2', n: 3, mod: 'quest', levels: ['Q2-3'], w: 14, gate: [['quest', 'Q2-2', 1], ['platform', 'G2', 1]], need: 'Q2 第 2 次完成＋G2 拿到 ⭐' },
    { id: 'Q1-3', kind: 'quest', q: 'Q1', n: 3, mod: 'quest', levels: ['Q1-3'], w: 13, gate: [['quest', 'Q1-2', 1], ['platform', 'G3', 1], ['platform', 'G4', 1]], need: 'Q1 第 2 次完成＋G3、G4 拿到 ⭐' },
    { id: 'Q4-3', kind: 'quest', q: 'Q4', n: 3, mod: 'quest', levels: ['Q4-3'], w: 14, gate: [['quest', 'Q4-2', 1], ['platform', 'G6', 1]], need: 'Q4 第 2 次完成＋G6 拿到 ⭐' },
    { id: 'Q3-3', kind: 'quest', q: 'Q3', n: 3, mod: 'quest', levels: ['Q3-3'], w: 15, gate: [['quest', 'Q3-2', 1], ['platform', 'G7', 1]], need: 'Q3 第 2 次完成＋G7 拿到 ⭐' }
  ],

  /* 四條任務（docs/08～11）：名字、App、三次的主題；ready＝任務內容做好了（伺服器有題目；2026-12-09 四條都好了） */
  quests: {
    Q1: { icon: '📷', name: '班遊照片存不下', app: '相簿', ready: true, visits: ['手算照片大小', '寫成 App、處理 300 張', '存不下，做決定'] },
    Q2: { ready: true, icon: '🔢', name: '畢業倒數小工具', app: '主畫面小工具', visits: ['手動換二進位', 'while 做 8 次', '改用 16 位元'] },
    Q3: { ready: true, icon: '💬', name: '畢業留言牆', app: '聊天', visits: ['手算留言 Byte', '算 Byte、選編碼', '家長也要看：上雲端'] },
    Q4: { ready: true, icon: '🎙️', name: '錄音祝福', app: '錄音機', visits: ['手算 WAV 容量', '超過上限才提醒', '中毒又滿了：維修＋選格式'] }
  },

  /* 🌳 運算思維技能樹（docs/13 第五節）：跨單元任務的步驟長出來；任務引擎做好前都是 0 */
  tree: [
    { id: 'dec', icon: '🧩', t: '拆解', how: '每條任務第 1 次的 ①' },
    { id: 'pat', icon: '🔍', t: '樣式辨識', how: '每條任務第 1 次的 ③' },
    { id: 'abs', icon: '🎯', t: '抽象化', how: '每條任務第 1 次的 ④' },
    { id: 'alg', icon: '📋', t: '演算法', how: '每條任務第 2 次的 ⑤' },
    { id: 'dbg', icon: '🐞', t: '除錯與評估', how: '每條任務第 2 次的 ⑥、第 3 次的 ⑦（各半節）' }
  ],

  /* 🎨 手機外觀（docs/19 第六節，2026-12-09 老師決定：桌布跟著進度免費解鎖、手機殼花點數）
     桌布 need：某一類收集品拿到幾個就解鎖（kind：file／app／sticker／quest；app 只算 Python 的 App）
     手機殼 price：點數，買過就一直可以換；點數和 Q1 第 3 次換 256 GB 手機（600 點；2026-12-10 晚從 500 調高，docs/24 第十一節）共用 —— 買之前要想一想 */
  looks: {
    wallpapers: [
      { id: 'night', t: '夜空', how: '一開始就有' },
      { id: 'bits', t: '0 與 1', need: ['file', 2], how: '存進 2 個回憶檔案（單元一）' },
      { id: 'code', t: '程式碼', need: ['app', 5], how: '裝好 5 個 Python App（單元二）' },
      { id: 'circuit', t: '電路板', need: ['sticker', 4], how: '貼上 4 張手機殼貼紙（單元三）' },
      { id: 'sunset', t: '畢旅夕陽', need: ['quest', 3], how: '完成 3 次跨單元任務' },
      { id: 'guard', t: '畢業紀念機', need: ['quest', 12], how: '四條任務 12 次全部完成' }   // id 沿用（原本是 5016B 的「教室守護站」，2026-12-10 5016B 移出主線）
    ],
    cases: [
      { id: 'graphite', t: '石墨', price: 0 },
      { id: 'ocean', t: '海藍', price: 50 },
      { id: 'mint', t: '薄荷', price: 50 },
      { id: 'berry', t: '莓果', price: 50 },
      { id: 'amber', t: '琥珀', price: 50 },
      { id: 'star', t: '星紫', price: 50 }
    ]
  },

  /* 🏅 上學期主線徽章（接在 hub.js 的 9 個通用徽章後面；test 由 capsule.js 判斷） */
  badges: [
    { id: 'ph-files', ic: '💾', t: '回憶全收', need: '4 個回憶檔案都存進手機', test: ['file', 'all'] },
    { id: 'ph-apps', ic: '📦', t: 'App 滿格', need: '10 個 Python App 都裝上', test: ['app', 'all'] },
    { id: 'ph-fix', ic: '🔧', t: '手機維修師', need: '8 張手機殼貼紙都貼上', test: ['sticker', 'all'] },
    { id: 'ph-q1', ic: '📷', t: '照片管家', need: 'Q1 班遊照片三次都完成', test: ['quest', 'Q1'] },
    { id: 'ph-q2', ic: '🔢', t: '倒數工程師', need: 'Q2 畢業倒數小工具三次都完成', test: ['quest', 'Q2'] },
    { id: 'ph-q3', ic: '💬', t: '留言牆版主', need: 'Q3 畢業留言牆三次都完成', test: ['quest', 'Q3'] },
    { id: 'ph-q4', ic: '🎙️', t: '錄音師', need: 'Q4 錄音祝福三次都完成', test: ['quest', 'Q4'] },
    { id: 'ph-tree', ic: '🌳', t: '技能樹開花', need: '技能樹五枝都長滿（各 4 節）', test: ['tree'] },
    { id: 'ph-rep', ic: '🩹', t: '越挫越勇', need: '進過修復站以後，回來把那一次任務做完', test: ['rep'] }
  ],

  /* 📱 手機規格與數值（docs/13 第五節；全部由學習紀錄算出來） */
  phone: {
    storageGB: 128, ramGB: 8,
    used: [   // 開學時已經用掉的 127 GB
      { id: 'sys', t: '⚙️ 系統', gb: 22 }, { id: 'apps', t: '📦 App', gb: 34 }, { id: 'photos', t: '🖼️ 相簿', gb: 53 },
      { id: 'chat', t: '💬 聊天 App 資料', gb: 13 }, { id: 'cache', t: '🧹 快取', gb: 3 }, { id: 'trash', t: '🗑️ 最近刪除的項目', gb: 2 }, { id: 'rec', t: '🎙️ 錄音機', gb: 0 }],
    weekly: { from: 2, mb: 50, cat: 'chat', t: '聊天 App 每週自動下載同學傳的影片' },
    events: [{ w: 14, mb: 170, cat: 'photos', t: '彩排錄的 4K 影片' }],
    fileCat: { home: 'apps', chat: 'chat', rec: 'rec', photos: 'photos' },
    ram: {
      os: 3072,
      bg: [{ id: 'game', t: '🎮 遊戲', mb: 1536 }, { id: 'video', t: '🎬 影音', mb: 819 }, { id: 'social', t: '📣 社群', mb: 717 }, { id: 'chat', t: '💬 聊天', mb: 512 }],
      appMB: 50, questAppMB: 100,
      camera: { w: 10, mb: 1229, t: '📷 相機（錄影）' },   // 2026-12-10 晚：第 5 章「手機變卡」（G5）在第 10 週
      close: { mod: 'platform', id: 'G5', min: 2, bg: 'game', t: 'G5 拿到 2⭐：學會關掉用不到的背景 App（遊戲）' }
    },
    pointsPerStar: 10,
    alerts: { low: 100 }
  },

  /* 📖 八章主線（2026-12-10 晚 老師決定，docs/24）：系統平臺是整學期的主軸 —— 每一章由手機的一件事（單元三一關）開頭，
     接著學需要的內容（單元一），再用 Python 寫 App 解決（單元二），最後用任務收尾。
     items：[模組, 關卡]；完成＝單元三、單元一、任務拿到 ⭐，Python 拿到 2⭐（和開放條件同一套）。w：建議週次（config.js 的 WEEKS 的 ch 要對得上）
     闖關地圖的手機卡、單元頁橫幅、我的手機頁都照這裡顯示「現在第幾章、這一章要做什麼」 */
  arcs: [
    { n: 1, ic: '📱', t: '新手機開機', w: [1, 2], items: [['platform', 'G1'], ['digital', 'x1'], ['digital', 'u1'], ['python', 'P1'], ['quest', 'Q2-1']],
      intro: ['「新的學期，先認識一下{name}：手機到底算不算電腦？」', '「手機裡的東西全部是 <b>0 和 1</b>。先學二進位，再寫第一個 App —— 讓手機開機時跟你打招呼。」'],
      outro: ['「手機開機會打招呼了，倒數小工具的設定也存進來了！」'] },
    { n: 2, ic: '⌨️', t: '資料怎麼進出手機', w: [3, 4], items: [['platform', 'G2'], ['digital', 'x2'], ['digital', 'u2'], ['python', 'P2'], ['python', 'P3'], ['quest', 'Q3-1']],
      intro: ['「你在聊天 App 打的字，是怎麼跑進手機、又顯示出來的？」', '「跟著資料走一趟<b>五大單元</b>、看文字怎麼變成 0 和 1；再寫 App 讓手機會<b>問問題、算數</b>。」'],
      outro: ['「輸入 → 處理 → 輸出：你寫的 App 也是這樣運作的！」'] },
    { n: 3, ic: '💾', t: '儲存空間快滿了', w: [5, 7], items: [['platform', 'G3'], ['digital', 'x3'], ['digital', 'u3'], ['digital', 'x4'], ['digital', 'u4'], ['python', 'P4'], ['python', 'P5'], ['quest', 'Q4-1'], ['quest', 'Q1-1']],
      intro: ['「⚠️ 儲存空間快滿了！錄音、照片到底佔了多少？」', '「先搞懂手機的<b>記憶單元</b>，再算聲音、影像有多大；最後寫 App 判斷<b>存不存得下</b>。」'],
      outro: ['「公式算的是沒壓縮的大小，手機存的是壓縮後的 —— 差很多！」'] },
    { n: 4, ic: '📷', t: '照片存不下', w: [8, 9], items: [['platform', 'G4'], ['python', 'P6'], ['quest', 'Q1-2'], ['quest', 'Q3-2']],
      intro: ['「班遊照片越來越多，真的存不下了……要換一支手機嗎？」', '「先學怎麼<b>挑規格</b>；再寫會依情況選方案的 App，一次處理 300 張照片。」'],
      outro: ['「照片 App、留言 App 都裝好了。存不下的事先記著，第 7 章來做決定。」'] },
    { n: 5, ic: '🐢', t: '手機變卡', w: [10, 10], items: [['platform', 'G5'], ['python', 'P7'], ['quest', 'Q4-2']],
      intro: ['「一打開相機就閃退！背景 App 太多，<b>RAM</b> 不夠了。」', '「看看<b>作業系統</b>這個管家怎麼分配資源；再寫一個要同時符合兩個條件的 App。」'],
      outro: ['「關掉用不到的背景 App，相機又能用了。」'] },
    { n: 6, ic: '🩺', t: '跳廣告、要維護', w: [11, 12], items: [['platform', 'G6'], ['python', 'P8'], ['python', 'P9'], ['quest', 'Q2-2']],
      intro: ['「一直跳出『免費加速器』的廣告……手機需要好好<b>維護</b>了。」', '「當一次電腦急診室的醫生；再學<b>迴圈</b>，讓 App 一次檢查很多筆、一直做到完成為止。」'],
      outro: ['「學會迴圈，二進位翻譯機也做好了：倒數小工具的圓點亮起來了！」'] },
    { n: 7, ic: '☁️', t: '備份上雲端', w: [13, 13], items: [['platform', 'G7'], ['python', 'P10'], ['quest', 'Q1-3']],
      intro: ['「手機放不下，可以放到<b>雲端</b>嗎？雲端服務有好幾種。」', '「學會 IaaS、PaaS、SaaS，打完 Python 魔王關，回頭替班遊照片做最後的決定。」'],
      outro: ['「班遊照片的事解決了！」'] },
    { n: 8, ic: '🎓', t: '畢業紀念機', w: [14, 15], items: [['platform', 'G8'], ['quest', 'Q2-3'], ['quest', 'Q4-3'], ['quest', 'Q3-3']],
      intro: ['「手機以外，家電、紅綠燈裡也藏著電腦 —— <b>嵌入式系統</b>。」', '「把最後三次任務做完，{name}就是畢業紀念機了！」'],
      outro: ['「八章都完成了 —— 從一支快滿的手機，到畢業紀念機。」'] }
  ],

  /* 單元三八關在主線裡的名字（手機卡、橫幅、本週任務用；和 platform-phone.js 的事件一致） */
  pfNames: { G1: '手機算是電腦嗎？', G2: '跟著資料走一趟', G3: '打開相簿好慢', G4: '班遊照片存不下了', G5: '一打開相機就閃退', G6: '一直跳出奇怪的廣告', G7: '家長也想看留言牆', G8: '手機不能一直放在教室' },

  /* 🛠️ Python 十關：這個 App 幫手機解決什麼（docs/24 第四節；題目不變，只在關卡開頭和過關時說明） */
  pyNotes: {
    P1: { ch: 1, q: '手機開機要跟主人打招呼：<b>輸出單元</b>把結果顯示出來，程式裡就是 print()。', ok: '「{name}開機會說話了！」' },
    P2: { ch: 2, q: '資料從<b>輸入單元</b>進來，要先放進記憶體才能用 —— 程式裡就是 input() 和<b>變數</b>。', ok: '「資料進得來、也記得住了。」' },
    P3: { ch: 2, q: 'input() 拿到的是<b>文字</b>（1-2 學的編碼），要先轉成數字，處理器才能拿來算。', ok: '「文字變數字、數字能計算：處理單元動起來了！」' },
    P4: { ch: 3, q: '檔案大小常常有小數（3.5 MB）：要用<b>浮點數</b>才算得準。', ok: '「有小數也算得準了。」' },
    P5: { ch: 3, q: '存得下才存、存不下就提醒：先學一個條件、兩條路（if／else）。', ok: '「App 會自己判斷了 —— 存不存得下，交給它！」' },
    P6: { ch: 4, q: '剩下的空間不同，要選不同的方案（照片要不要壓縮）：多條路就用 if／elif／else。', ok: '「依情況選方案的 App 好了，照片 App 也能用上。」' },
    P7: { ch: 5, q: '空間夠<b>而且</b> RAM 夠，才能開相機錄影：兩個條件一起判斷就用 and／or。', ok: '「兩個條件都顧到了，手機不會再一開相機就閃退。」' },
    P8: { ch: 6, q: '一次檢查很多個檔案、很多張照片：重複固定次數就用 <b>for</b> 迴圈。', ok: '「一次處理一整批，比一張一張快多了！」' },
    P9: { ch: 6, q: '密碼錯就一直問（維護手機安全）；二進位翻譯機也是一直 ÷2 到 0 —— 不知道要做幾次就用 <b>while</b>。', ok: '「學會 while，二進位翻譯機可以寫了！」' },
    P10: { ch: 7, q: '魔王關：把學過的全部用上，當作上雲端之前的總檢查。', ok: '「十個 App 都裝好了，Python 這把工具你會用了！」' }
  },

  /* 各單元的台詞（docs/13 第四節）：2026-12-10 晚起主線改成上面的八章；這裡只留單元頁橫幅的「🔙 對回課本」和單元的收集品說明 */
  chapters: {
    digital: { no: '單元一', title: '💾 把回憶存進手機',
      intro: ['「畢業紀念機要放全班的回憶：照片、錄音、留言……可是手機只看得懂 <b>0 和 1</b>。」', '「這一章學怎麼把數字、文字、聲音、影像變成 0 和 1。每學會一課，就存一個檔案進來！」'],
      outro: ['「四個檔案一共約 10 MB。咦，班級合照用公式算是 34.9 MB，存進相簿卻只有 3.5 MB —— 因為壓縮！」'],
      real: '位元與位元組、十進位轉二進位（÷2 取餘數）、8／16 位元存正整數；ASCII、Big-5、Unicode；取樣頻率、量化、通道數；影像的取樣（像素）與量化、BMP／JPEG／PNG 與壓縮。' },
    python: { no: '單元二', title: '📦 幫手機裝 App',
      intro: ['「存了檔案，接下來要讓手機會<b>做事</b>。」', '「班上在籌備畢旅，有好多事可以交給手機：報名、分攤旅費、自動售票……每一關拿到 2⭐，你寫的程式就變成主畫面上的一個 <b>App</b>！」'],
      outro: ['「十個 App 加起來只有幾 KB。聊天 App 卻有 1.2 GB —— 因為它帶了很多圖片、影片和別人寫好的程式。」'],
      real: 'print、input、變數；型態轉換與算術運算；if／elif／else、and／or；for、while。' },
    platform: { no: '單元三', title: '🔧 手機怎麼了？',
      intro: ['「這學期手機會陸續出八件事：空間不夠、變卡、跳廣告……」', '「每一章先來這裡看看手機裡面怎麼運作。每解決一件事，就貼一張手機殼貼紙！」'],
      outro: ['「📱 八張貼紙都貼上了！手機從裡到外，你都摸透了。」'],
      real: '系統平臺的組成與四種平臺；五大單元；記憶體階層；處理器、RAM、儲存空間；作業系統；系統維護；雲端服務；嵌入式系統。' }
  }
};
