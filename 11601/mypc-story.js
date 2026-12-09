/* =====================================================================
   📱 上學期主線 ·「我的手機」劇本與數值（CAPSULE_STORY，mode: 'phone'）
   ---------------------------------------------------------------------
   來源：docs/13（台詞、收集品、數值）、docs/18（任務開放規則）、docs/19（畫面）。由共用的 shared/capsule.js 畫出來。
   原則：
   · 只加外框：闖關地圖最上面的手機卡＋「我的手機」頁（mypc.html）；不自動跳對話框、不擋關卡
   · 收集品和數值全部從學習紀錄（星星）算出來，不另外存；手機名字只存在本機（這位學生的暫存區）
   · 🔒 手機是模擬的：不讀取、也不要求輸入真實手機裡的任何東西
   · 這裡沒有任何答案
   parts：收集品（kind：file 回憶檔案／app App／sticker 手機殼貼紙／quest 跨單元任務／core 守護站核心）
          mod＋levels＝看哪些關卡；min＝至少幾顆 ⭐（沒寫＝1）；w＝故事週（docs/12 第五節）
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
    quest: { icon: '🧩', t: '跨單元任務', got: '🧩 任務完成' },
    core: { icon: '🛡️', t: '守護站核心', got: '🛡️ 裝上守護站核心' }
  },

  parts: [
    /* 💾 回憶檔案：單元一每一課的 ✅ 快速檢核拿到 ⭐（docs/13 第三節） */
    { id: 'f1', kind: 'file', mod: 'digital', levels: ['u1'], w: 1, icon: '🔢', name: '倒數小工具的設定', app: 'home', bytes: 256, how: '256 種顯示方式 × 1 Byte', need: '1-1 快速檢核拿到 ⭐' },
    { id: 'f2', kind: 'file', mod: 'digital', levels: ['u2'], w: 2, icon: '📝', name: '班級名單.txt', app: 'chat', bytes: 21632, how: 'Big-5：中文字 2 Byte、英文字 1 Byte', need: '1-2 快速檢核拿到 ⭐' },
    { id: 'f3', kind: 'file', mod: 'digital', levels: ['u3'], w: 3, icon: '🎵', name: '校歌.wav', app: 'rec', bytes: 7056000, how: '44100 × 16 × 2 × 40 ÷ 8（取樣頻率 × 量化的位元數 × 通道數 × 秒數 ÷ 8）', need: '1-3 快速檢核拿到 ⭐' },
    { id: 'f4', kind: 'file', mod: 'digital', levels: ['u4'], w: 4, icon: '🖼️', name: '班級合照.jpg', app: 'photos', bytes: 3657830, raw: 36578304, how: '4032 × 3024 × 24 ÷ 8 ≈ 34.9 MB（沒壓縮）；存成 JPEG 約 1/10', need: '1-4 快速檢核拿到 ⭐' },
    /* 📦 App：Python 每關 2⭐（各 50 MB RAM）；跨單元任務第 2 次（各 100 MB RAM） */
    { id: 'P1', kind: 'app', mod: 'python', levels: ['P1'], min: 2, w: 5, icon: '👋', name: '開機問候', need: 'P1 拿到 2⭐' },
    { id: 'P2', kind: 'app', mod: 'python', levels: ['P2'], min: 2, w: 5, icon: '📝', name: '畢旅報名表', need: 'P2 拿到 2⭐' },
    { id: 'P3', kind: 'app', mod: 'python', levels: ['P3'], min: 2, w: 6, icon: '💰', name: '旅費分攤計算機', need: 'P3 拿到 2⭐' },
    { id: 'P4', kind: 'app', mod: 'python', levels: ['P4'], min: 2, w: 7, icon: '⚖️', name: 'BMI 健康小幫手', need: 'P4 拿到 2⭐' },
    { id: 'P5', kind: 'app', mod: 'python', levels: ['P5'], min: 2, w: 7, icon: '🎢', name: '身高檢查站', need: 'P5 拿到 2⭐' },
    { id: 'P6', kind: 'app', mod: 'python', levels: ['P6'], min: 2, w: 8, icon: '🎫', name: '自動售票機', need: 'P6 拿到 2⭐' },
    { id: 'P7', kind: 'app', mod: 'python', levels: ['P7'], min: 2, w: 9, icon: '🚀', name: '雙重關卡檢查', need: 'P7 拿到 2⭐' },
    { id: 'P8', kind: 'app', mod: 'python', levels: ['P8'], min: 2, w: 9, icon: '🚌', name: '發車倒數計時器', need: 'P8 拿到 2⭐' },
    { id: 'P9', kind: 'app', mod: 'python', levels: ['P9'], min: 2, w: 10, icon: '🔐', name: '置物櫃密碼鎖', need: 'P9 拿到 2⭐' },
    { id: 'P10', kind: 'app', mod: 'python', levels: ['P10'], min: 2, w: 11, icon: '🎲', name: '猜數字遊戲', need: 'P10 拿到 2⭐' },
    { id: 'A1', kind: 'app', quest: true, q: 'Q1', mod: 'quest', levels: ['Q1-2'], w: 7, icon: '📷', name: '照片大小計算機', need: 'Q1 第 2 次完成' },
    { id: 'A2', kind: 'app', quest: true, q: 'Q2', mod: 'quest', levels: ['Q2-2'], w: 10, icon: '🔢', name: '二進位翻譯機', need: 'Q2 第 2 次完成' },
    { id: 'A3', kind: 'app', quest: true, q: 'Q3', mod: 'quest', levels: ['Q3-2'], w: 6, icon: '💬', name: '留言 Byte 計算機', need: 'Q3 第 2 次完成' },
    { id: 'A4', kind: 'app', quest: true, q: 'Q4', mod: 'quest', levels: ['Q4-2'], w: 8, icon: '🎙️', name: '錄音容量計算機', need: 'Q4 第 2 次完成' },
    /* 📱 手機殼貼紙：系統平臺每關三階全過（和 platform-phone.js 一樣） */
    { id: 'G1', kind: 'sticker', mod: 'platform', levels: ['G1'], min: 3, w: 12, icon: '🏷️', name: '平臺識別證', need: 'G1 三階全過' },
    { id: 'G2', kind: 'sticker', mod: 'platform', levels: ['G2'], min: 3, w: 12, icon: '🧠', name: '處理器晶片', need: 'G2 三階全過' },
    { id: 'G3', kind: 'sticker', mod: 'platform', levels: ['G3'], min: 3, w: 13, icon: '🎞️', name: '記憶體', need: 'G3 三階全過' },
    { id: 'G4', kind: 'sticker', mod: 'platform', levels: ['G4'], min: 3, w: 13, icon: '🛒', name: '規格比較表', need: 'G4 三階全過' },
    { id: 'G5', kind: 'sticker', mod: 'platform', levels: ['G5'], min: 3, w: 14, icon: '🪟', name: '系統管理員徽章', need: 'G5 三階全過' },
    { id: 'G6', kind: 'sticker', mod: 'platform', levels: ['G6'], min: 3, w: 14, icon: '🩺', name: '聽診器', need: 'G6 三階全過' },
    { id: 'G7', kind: 'sticker', mod: 'platform', levels: ['G7'], min: 3, w: 15, icon: '☁️', name: '雲端通行證', need: 'G7 三階全過' },
    { id: 'G8', kind: 'sticker', mod: 'platform', levels: ['G8'], min: 3, w: 15, icon: '🔌', name: '微控制器', need: 'G8 三階全過' },
    /* 🧩 跨單元任務：4 條 × 3 次；gate＝開放條件（docs/18 第二節：做完前置就開，不看日期） */
    { id: 'Q2-1', kind: 'quest', q: 'Q2', n: 1, mod: 'quest', levels: ['Q2-1'], w: 1, gate: [['digital', 'u1', 1]], need: '1-1 拿到 ⭐' },
    { id: 'Q3-1', kind: 'quest', q: 'Q3', n: 1, mod: 'quest', levels: ['Q3-1'], w: 2, gate: [['digital', 'u2', 1]], need: '1-2 拿到 ⭐' },
    { id: 'Q4-1', kind: 'quest', q: 'Q4', n: 1, mod: 'quest', levels: ['Q4-1'], w: 3, gate: [['digital', 'u3', 1]], need: '1-3 拿到 ⭐' },
    { id: 'Q1-1', kind: 'quest', q: 'Q1', n: 1, mod: 'quest', levels: ['Q1-1'], w: 4, gate: [['digital', 'u4', 1]], need: '1-4 拿到 ⭐' },
    { id: 'Q3-2', kind: 'quest', q: 'Q3', n: 2, mod: 'quest', levels: ['Q3-2'], w: 6, gate: [['quest', 'Q3-1', 1], ['python', 'P3', 2]], need: 'Q3 第 1 次完成＋P3 拿到 2⭐' },
    { id: 'Q1-2', kind: 'quest', q: 'Q1', n: 2, mod: 'quest', levels: ['Q1-2'], w: 7, gate: [['quest', 'Q1-1', 1], ['python', 'P3', 2]], need: 'Q1 第 1 次完成＋P3 拿到 2⭐' },
    { id: 'Q4-2', kind: 'quest', q: 'Q4', n: 2, mod: 'quest', levels: ['Q4-2'], w: 8, gate: [['quest', 'Q4-1', 1], ['python', 'P6', 2]], need: 'Q4 第 1 次完成＋P6 拿到 2⭐' },
    { id: 'Q2-2', kind: 'quest', q: 'Q2', n: 2, mod: 'quest', levels: ['Q2-2'], w: 10, gate: [['quest', 'Q2-1', 1], ['python', 'P9', 2]], need: 'Q2 第 1 次完成＋P9 拿到 2⭐' },
    { id: 'Q2-3', kind: 'quest', q: 'Q2', n: 3, mod: 'quest', levels: ['Q2-3'], w: 12, gate: [['quest', 'Q2-2', 1], ['platform', 'G2', 1]], need: 'Q2 第 2 次完成＋G2 拿到 ⭐' },
    { id: 'Q1-3', kind: 'quest', q: 'Q1', n: 3, mod: 'quest', levels: ['Q1-3'], w: 13, gate: [['quest', 'Q1-2', 1], ['platform', 'G3', 1], ['platform', 'G4', 1]], need: 'Q1 第 2 次完成＋G3、G4 拿到 ⭐' },
    { id: 'Q4-3', kind: 'quest', q: 'Q4', n: 3, mod: 'quest', levels: ['Q4-3'], w: 14, gate: [['quest', 'Q4-2', 1], ['platform', 'G6', 1]], need: 'Q4 第 2 次完成＋G6 拿到 ⭐' },
    { id: 'Q3-3', kind: 'quest', q: 'Q3', n: 3, mod: 'quest', levels: ['Q3-3'], w: 15, gate: [['quest', 'Q3-2', 1], ['platform', 'G7', 1]], need: 'Q3 第 2 次完成＋G7 拿到 ⭐' },
    /* 🛡️ 終章：5016B 五節都拿到 ⭐ */
    { id: 'core', kind: 'core', mod: 'arduino', levels: ['S1', 'S2', 'S3', 'S4', 'S5'], w: 20, icon: '🛡️', name: '守護站核心', need: '5016B 五節都拿到 ⭐' }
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
     桌布 need：某一類收集品拿到幾個就解鎖（kind：file／app／sticker／quest／core；app 只算 Python 的 App）
     手機殼 price：點數，買過就一直可以換；點數和 Q1 第 3 次換 256 GB 手機（500 點）共用 —— 買之前要想一想 */
  looks: {
    wallpapers: [
      { id: 'night', t: '夜空', how: '一開始就有' },
      { id: 'bits', t: '0 與 1', need: ['file', 2], how: '存進 2 個回憶檔案（單元一）' },
      { id: 'code', t: '程式碼', need: ['app', 5], how: '裝好 5 個 Python App（單元二）' },
      { id: 'circuit', t: '電路板', need: ['sticker', 4], how: '貼上 4 張手機殼貼紙（單元三）' },
      { id: 'sunset', t: '畢旅夕陽', need: ['quest', 3], how: '完成 3 次跨單元任務' },
      { id: 'guard', t: '教室守護站', need: ['core', 1], how: '裝好守護站核心（5016B）' }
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
      camera: { w: 14, mb: 1229, t: '📷 相機（錄 4K 影片）' },
      close: { mod: 'platform', id: 'G5', min: 2, bg: 'game', t: 'G5 拿到 2⭐：學會關掉用不到的背景 App（遊戲）' }
    },
    pointsPerStar: 10,
    alerts: { low: 100 }
  },

  /* 各單元的章節台詞（docs/13 第四節；之後單元頁的主線橫幅會用到） */
  chapters: {
    digital: { no: '第一章', title: '💾 把回憶存進手機',
      intro: ['「畢業紀念機要放全班的回憶：照片、錄音、留言……可是手機只看得懂 <b>0 和 1</b>。」', '「這一章學怎麼把數字、文字、聲音、影像變成 0 和 1。每學會一課，就存一個檔案進來！」'],
      outro: ['「四個檔案一共約 10 MB。咦，班級合照用公式算是 34.9 MB，存進相簿卻只有 3.5 MB —— 因為壓縮！」'],
      real: '位元與位元組、十進位轉二進位（÷2 取餘數）、8／16 位元存正整數；ASCII、Big-5、Unicode；取樣頻率、量化、通道數；影像的取樣（像素）與量化、BMP／JPEG／PNG 與壓縮。' },
    python: { no: '第二章', title: '📦 幫手機裝 App',
      intro: ['「存了檔案，接下來要讓手機會<b>做事</b>。」', '「班上在籌備畢旅，有好多事可以交給手機：報名、分攤旅費、自動售票……每一關拿到 2⭐，你寫的程式就變成主畫面上的一個 <b>App</b>！」'],
      outro: ['「十個 App 加起來只有幾 KB。聊天 App 卻有 1.2 GB —— 因為它帶了很多圖片、影片和別人寫好的程式。」'],
      real: 'print、input、變數；型態轉換與算術運算；if／elif／else、and／or；for、while。' },
    platform: { no: '第三章', title: '🔧 手機怎麼了？',
      intro: ['「手機用了一學期，開始怪怪的：越來越卡、空間不夠，還會跳出奇怪的廣告。」', '「這一章看看手機裡面怎麼運作。每解決一件事，就貼一張手機殼貼紙！」'],
      outro: ['「📱 八張貼紙都貼上了！手機從裡到外，你都摸透了。」'],
      real: '系統平臺的組成與四種平臺；五大單元；記憶體階層；處理器、RAM、儲存空間；作業系統；系統維護；雲端服務；嵌入式系統。' },
    arduino: { no: '終章', title: '🛡️ 畢業紀念機',
      intro: ['「手機很貴，不能一直放在教室裡。」', '「我們用一塊控制板、幾個感測器，做一個只做一件事的<b>教室守護站</b>，再用手機看它的資料。做完五節，畢業紀念機就完成了！」'],
      outro: ['「🛡️ 守護站核心裝好了！」'],
      real: '感測器就是取樣器（1-3）；if／elif（2-2）；嵌入式的主迴圈（3-2）；資料上雲端（3-2）。' }
  }
};
