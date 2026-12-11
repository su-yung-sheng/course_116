/* =====================================================================
   🎲 上學期課堂挑戰・隨機出題器（CARDGAME.gens）── 伺服器端（2026-12-10，11601/challenge.html 用）
   ---------------------------------------------------------------------
   和 60_gen_net、61_gen_cipher 同一套做法：題目當場隨機產生，原始碼裡沒有「題目＋答案」的清單；
   判斷時照規則把答案算出來比對。只出「打字」（input）和「選擇」（choice）兩種題型，方便投影搶答。
   ans 只留在伺服器（給 tests/test_gen11601.mjs 核對），不會送到網頁（SV_PUB 沒有 ans）。
   用詞照課本（docs/14 用詞表）：量化的位元數、通道數、Big-5／Unicode、四種系統平臺、五大單元、記憶單元四層、IaaS／PaaS／SaaS。
     單元一（數位化）：cD2B、cAudio、cUnits ＋ 55_xtask.js 原本的 xB2D、xInt、xBinPick、xCodec、xQuant、xPix、xRgb
     單元二（Python）：pyArith、pyStr、pyType、pyIf、pyLogic、pyFor、pyWhile（看程式猜結果）
     單元三（系統平臺）：pfPlatform、pfUnit、pfMem、pfCloud、pfLayer
     跨單元任務（手機計算）：phPhotos、phRecord、phMsg、phSpace、phRam
   ※ 學生打的答案先經過 svNorm()：全形轉半形、去空白、轉大寫
   ===================================================================== */
(function () {
  function rnd(n) { return Math.floor((CARDGAME.rand || Math.random)() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function picks(a, n) { a = a.slice(); var o = []; while (o.length < n && a.length) o.push(a.splice(rnd(a.length), 1)[0]); return o; }
  function between(lo, hi) { return lo + rnd(hi - lo + 1); }
  function shuffle(a) { return picks(a, a.length); }
  function times(n, f) { var o = []; for (var i = 0; i < n; i++) o.push(f(i)); return o; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function bin8(n) { var s = n.toString(2); while (s.length < 8) s = '0' + s; return s; }
  function numOf(v) { var s = String(v).replace(/[,，\s]/g, ''); return /^-?\d+(\.\d+)?$/.test(s) ? +s : NaN; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function code(src) { return '<pre class="ch-code">' + esc(src) + '</pre>'; }
  function norm(s) { return String(s == null ? '' : s).replace(/[！-～]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/\s+/g, '').toUpperCase(); }
  function weights(n) { var w = [128, 64, 32, 16, 8, 4, 2, 1].filter(function (x) { return n & x; }); return w.length ? w.join(' + ') : '0'; }
  /* 數字題：answer 是數字；文字題：answer 是字串（照 svNorm 比） */
  function numItem(o, answer) { o.kind = 'input'; o.ans = String(answer); o.check = function (v) { return Math.abs(numOf(v) - answer) < 1e-9; }; if (!o.ph) o.ph = '輸入數字'; return o; }
  function textItem(o, answer) { o.kind = 'input'; o.ans = String(answer); o.check = function (v) { return norm(v) === norm(answer); }; return o; }
  function choiceItem(o, labels, answer) {   // labels：選項文字（id 就用文字本身）
    o.kind = 'choice'; o.ans = answer; o.options = labels.map(function (x) { return { id: x, label: x }; });
    o.check = function (v) { return v === answer; }; return o;
  }
  /* Python 的 print 怎麼印浮點數：整數值也會有 .0（6 / 2 → 3.0） */
  function pyNum(x) { if (typeof x !== 'number') return String(x); if (Math.round(x) === x) return String(x); return String(Math.round(x * 1e6) / 1e6); }

  var G = {
    /* ═════════════ 單元一：數位化 ═════════════ */
    /* 十進位 → 8 位元二進位（投影用：不提紙牌，直接寫答案） */
    cD2B: function (rd) {
      return times(rd.n || 1, function () {
        var n = rd.hard ? between(130, 255) : between(5, 127);
        return { kind: 'input', icon: '🃏', mono: true, t: '十進位 ' + n, sub: '換成 8 個位元的二進位是什麼？（前面要補 0）', ph: '8 個 0 或 1', ans: bin8(n),
          check: function (v) { v = String(v).replace(/\s+/g, ''); return /^[01]{8}$/.test(v) && parseInt(v, 2) === n; },
          why: n + ' ＝ ' + weights(n) + ' → ' + bin8(n) + '。',
          hint: '權重由大到小 128、64、32、16、8、4、2、1：放得下就寫 1，放不下寫 0。也可以一直 ÷ 2 取餘數，由後往前讀。' };
      });
    },
    /* 未壓縮的聲音檔案大小（課本 p.21：取樣頻率 × 量化的位元數 × 通道數 × 秒數 ÷ 8 ＝ Byte） */
    cAudio: function (rd) {
      return times(rd.n || 1, function () {
        var f = pick(rd.hard ? [8000, 11025, 22050, 44100] : [8000, 10000, 20000]), b = pick([8, 16]), c = pick([1, 2]), s = pick(rd.hard ? [3, 5, 10, 30] : [1, 2, 4, 5]);
        var bytes = f * b * c * s / 8;
        return numItem({ icon: '🎙️', t: '取樣頻率 ' + fmt(f) + ' Hz、量化的位元數 ' + b + ' 位元、' + (c === 1 ? '單聲道（1 個通道）' : '立體聲（2 個通道）') + '、錄 ' + s + ' 秒',
          sub: '沒有壓縮的 WAV 檔是多少 Byte？',
          why: fmt(f) + ' × ' + b + ' × ' + c + ' × ' + s + ' ÷ 8 ＝ ' + fmt(bytes) + ' Byte。',
          hint: '課本的公式：取樣頻率 × 量化的位元數 × 通道數 × 秒數，算出來是位元，再 ÷ 8 換成 Byte。' }, bytes);
      });
    },
    /* 資料儲存單位（1 Byte ＝ 8 bit、1 KB ＝ 1024 Byte …） */
    cUnits: function (rd) {
      var U = ['Byte', 'KB', 'MB', 'GB', 'TB'];
      return times(rd.n || 1, function () {
        var k = rnd(rd.hard ? 4 : 3);
        if (k === 0) { var n = between(2, 16);
          return numItem({ icon: '📦', t: n + ' Byte', sub: '是多少 bit（位元）？', why: '1 Byte ＝ 8 bit，' + n + ' × 8 ＝ ' + (n * 8) + ' bit。', hint: '1 個位元組（Byte）有 8 個位元（bit）。' }, n * 8); }
        var i = between(1, 3), m = pick([1, 2, 3, 4, 8]);
        if (k === 1) return numItem({ icon: '📦', t: m + ' ' + U[i + 1], sub: '是多少 ' + U[i] + '？', why: '1 ' + U[i + 1] + ' ＝ 1024 ' + U[i] + '，' + m + ' × 1024 ＝ ' + fmt(m * 1024) + ' ' + U[i] + '。', hint: '相鄰兩個單位差 1024 倍。' }, m * 1024);
        if (k === 2) return numItem({ icon: '📦', t: fmt(m * 1024) + ' ' + U[i], sub: '是多少 ' + U[i + 1] + '？', why: fmt(m * 1024) + ' ÷ 1024 ＝ ' + m + ' ' + U[i + 1] + '。', hint: '往大的單位換：÷ 1024。' }, m);
        return numItem({ icon: '📦', t: m + ' ' + U[i + 1], sub: '是多少 ' + U[i - 1] + '？（跳兩級）', why: m + ' × 1024 × 1024 ＝ ' + fmt(m * 1048576) + ' ' + U[i - 1] + '。', hint: '跳兩級就是 × 1024 再 × 1024。' }, m * 1048576);
      });
    },

    /* ═════════════ 單元二：Python（看程式猜結果） ═════════════ */
    /* 算術運算子：+ − * / // % ** */
    pyArith: function (rd) {
      return times(rd.n || 1, function () {
        var ops = rd.hard ? ['/', '//', '%', '**', 'mix'] : ['+', '-', '*', '//', '%', '/'], op = pick(ops), a, b, src, val, why;
        if (op === '**') { a = between(2, 5); b = between(2, 3); val = Math.pow(a, b); src = 'a = ' + a + '\nb = ' + b + '\nprint(a ** b)'; why = a + ' ** ' + b + ' 是 ' + a + ' 的 ' + b + ' 次方 ＝ ' + val + '。'; }
        else if (op === 'mix') { a = between(2, 9); b = between(2, 5); var c = between(2, 4); val = a + b * c; src = 'a = ' + a + '\nb = ' + b + '\nc = ' + c + '\nprint(a + b * c)'; why = '先乘除後加減：' + b + ' × ' + c + ' ＝ ' + (b * c) + '，再加 ' + a + ' ＝ ' + val + '。'; }
        else {
          b = pick(op === '/' ? [2, 4, 5] : [2, 3, 4, 5, 6, 7]); a = op === '/' ? b * between(1, 9) + rnd(b) : between(b + 1, 50);   // / 的結果最多兩位小數（JS 和 Python 印出來一樣）
          if (op === '+') val = a + b; else if (op === '-') val = a - b; else if (op === '*') val = a * b;
          else if (op === '//') val = Math.floor(a / b); else if (op === '%') val = a % b; else val = a / b;
          src = 'a = ' + a + '\nb = ' + b + '\nprint(a ' + op + ' b)';
          why = { '+': '加法', '-': '減法', '*': '乘法', '//': '// 是「整數除法」，只留商數', '%': '% 是「取餘數」', '/': '/ 是一般除法，結果一定是浮點數（有小數點）' }[op] + '：' + a + ' ' + op + ' ' + b + ' ＝ ';
        }
        var out = op === '/' ? (Math.round(val) === val ? val + '.0' : pyNum(val)) : String(val);
        if (op !== '**' && op !== 'mix') why += out + '。';
        return textItem({ icon: '🐍', mono: false, t: '這段程式會印出什麼？', html: code(src), ph: '輸入印出來的結果', why: why,
          hint: '/ 一般除法（一定有小數點）、// 整數除法（只留商）、% 取餘數、** 次方。' }, out);
      });
    },
    /* 字串與型態轉換：+ 接起來、* 重複、int()、str() */
    pyStr: function (rd) {
      return times(rd.n || 1, function () {
        var k = rnd(rd.hard ? 5 : 4), src, out, why;
        if (k === 0) { var w = pick(['ab', 'go', 'ha', 'Hi', 'yo']), n = between(2, 4); src = 's = "' + w + '"\nprint(s * ' + n + ')'; out = new Array(n + 1).join(w); why = '字串 * ' + n + ' 是把字串重複 ' + n + ' 次：' + out + '。'; }
        else if (k === 1) { var x = between(1, 9), y = between(1, 9); src = 'a = "' + x + '"\nb = "' + y + '"\nprint(a + b)'; out = '' + x + y; why = '"' + x + '" 和 "' + y + '" 都是字串，+ 是把它們接起來：' + out + '（不是 ' + (x + y) + '）。'; }
        else if (k === 2) { var p = between(10, 40), q = between(2, 9); src = 'a = "' + p + '"\nb = ' + q + '\nprint(int(a) + b)'; out = String(p + q); why = 'int("' + p + '") 把字串變成整數 ' + p + '，再加 ' + q + ' ＝ ' + out + '。'; }
        else if (k === 3) { var r = between(2, 9), z = pick(['0', '00', '5']); src = 'n = ' + r + '\nprint(str(n) + "' + z + '")'; out = r + z; why = 'str(' + r + ') 變成字串 "' + r + '"，再和 "' + z + '" 接起來：' + out + '。'; }
        else { var m = between(2, 5), d = between(2, 9); src = 'x = input()      # 使用者輸入 ' + d + '\nprint(x * ' + m + ')'; out = new Array(m + 1).join(String(d)); why = 'input() 拿到的是字串 "' + d + '"，字串 * ' + m + ' 是重複 ' + m + ' 次：' + out + '（要先 int() 才會變成乘法）。'; }
        return textItem({ icon: '🐍', mono: false, t: '這段程式會印出什麼？', html: code(src), ph: '輸入印出來的結果', why: why, hint: '先看是字串（有引號、input() 拿到的）還是數字：字串 + 是接起來、字串 * 是重複。' }, out);
      });
    },
    /* 資料型態：int／float／str／bool */
    pyType: function (rd) {
      var T = ['int（整數）', 'float（浮點數）', 'str（字串）', 'bool（布林值）'];
      return times(rd.n || 1, function () {
        var a = between(2, 9), b = between(2, 9), E = [
          ['x = ' + (a * b) + ' / ' + a, 1, '/ 一般除法的結果一定是浮點數（例如 ' + (a * b) + ' / ' + a + ' ＝ ' + b + '.0）。'],
          ['x = ' + (a * b) + ' // ' + a, 0, '// 整數除法的結果是整數。'],
          ['x = "' + a + b + '"', 2, '有引號就是字串。'],
          ['x = input()      # 使用者輸入 ' + a, 2, 'input() 拿到的一定是字串，要用 int() 才會變成整數。'],
          ['x = int("' + a + '")', 0, 'int() 把字串變成整數。'],
          ['x = float(' + a + ')', 1, 'float() 變成浮點數 ' + a + '.0。'],
          ['x = ' + a + ' > ' + b, 3, '比較的結果是 True 或 False，是布林值。'],
          ['x = ' + a + '.5', 1, '有小數點就是浮點數。'],
          ['x = str(' + a + ')', 2, 'str() 把數字變成字串。']
        ], e = pick(E);
        return choiceItem({ icon: '🐍', mono: false, t: '執行完，x 是哪一種資料型態？', html: code(e[0]), why: e[2], hint: '有引號、input() → 字串；有小數點、/ → 浮點數；比較大小 → 布林值。' }, T, T[e[1]]);
      });
    },
    /* if／elif／else：走哪一條 */
    pyIf: function (rd) {
      return times(rd.n || 1, function () {
        var hi = pick([80, 85, 90]), lo = pick([50, 60]), s, src, out, why;
        var swap = rd.hard && rnd(3) === 0;   // 挑戰：條件順序寫反（大的範圍先檢查 → 後面那一條永遠輪不到）
        s = rd.hard ? pick([hi, lo, hi - 1, lo - 1, between(0, 100)]) : between(30, 100);
        if (!swap) {
          src = 'score = ' + s + '\nif score >= ' + hi + ':\n    print("A")\nelif score >= ' + lo + ':\n    print("B")\nelse:\n    print("C")';
          out = s >= hi ? 'A' : s >= lo ? 'B' : 'C';
          why = s >= hi ? s + ' >= ' + hi + ' 成立 → 印 A，後面不再檢查。' : s >= lo ? s + ' >= ' + hi + ' 不成立，往下：' + s + ' >= ' + lo + ' 成立 → 印 B。' : '兩個條件都不成立 → 走 else，印 C。';
        } else {
          src = 'score = ' + s + '\nif score >= ' + lo + ':\n    print("B")\nelif score >= ' + hi + ':\n    print("A")\nelse:\n    print("C")';
          out = s >= lo ? 'B' : 'C';
          why = s >= lo ? s + ' >= ' + lo + ' 先成立 → 印 B。注意：條件順序寫反了，A 那一條永遠輪不到！' : '兩個條件都不成立 → 走 else，印 C。';
        }
        return textItem({ icon: '🐍', mono: false, t: '這段程式會印出什麼？', html: code(src), ph: 'A、B 或 C', why: why, hint: '由上往下檢查，第一個成立的條件做完就跳出去；>= 包含等於。' }, out);
      });
    },
    /* and／or：True 還是 False */
    pyLogic: function (rd) {
      return times(rd.n || 1, function () {
        var a = between(1, 20), b = between(1, 20), x = between(3, 15), y = between(3, 15), op = pick(['and', 'or']), c1 = pick(['>', '<']), c2 = pick(['>', '<', '==']);
        function cmp(p, o, q) { return o === '>' ? p > q : o === '<' ? p < q : p === q; }
        var r1 = cmp(a, c1, x), r2 = cmp(b, c2, y), val = op === 'and' ? (r1 && r2) : (r1 || r2), V = val ? 'True' : 'False';
        var src = 'a = ' + a + '\nb = ' + b + '\nprint(a ' + c1 + ' ' + x + ' ' + op + ' b ' + c2 + ' ' + y + ')';
        return choiceItem({ icon: '🐍', mono: false, t: '這段程式會印出什麼？', html: code(src),
          why: 'a ' + c1 + ' ' + x + ' 是 ' + (r1 ? 'True' : 'False') + '，b ' + c2 + ' ' + y + ' 是 ' + (r2 ? 'True' : 'False') + '；' + (op === 'and' ? 'and 要兩邊都 True 才是 True' : 'or 只要有一邊 True 就是 True') + ' → ' + V + '。',
          hint: '先算兩邊各是 True 還是 False。and：兩個都要對；or：一個對就好。' }, ['True', 'False'], V);
      });
    },
    /* for 迴圈：range 跑幾次、加總 */
    pyFor: function (rd) {
      return times(rd.n || 1, function () {
        var k = rnd(3), src, out, why;
        if (k === 0) { var n = between(3, rd.hard ? 20 : 10); src = 'total = 0\nfor i in range(1, ' + (n + 1) + '):\n    total = total + i\nprint(total)'; out = n * (n + 1) / 2; why = 'range(1, ' + (n + 1) + ') 是 1 到 ' + n + '（不含 ' + (n + 1) + '），加起來 ＝ ' + out + '。'; }
        else if (k === 1) { var a = between(0, 5), st = rd.hard ? pick([2, 3]) : 1, b = a + st * between(3, 8) + (rd.hard ? rnd(st) : 0), cnt = Math.ceil((b - a) / st);
          src = 'for i in range(' + a + ', ' + b + (st > 1 ? ', ' + st : '') + '):\n    print("嗨")'; out = cnt; why = 'i 從 ' + a + ' 開始、每次 +' + st + '、到 ' + b + ' 之前停（不含 ' + b + '），一共跑 ' + cnt + ' 次，印 ' + cnt + ' 次「嗨」。'; }
        else { var m = between(3, 7), t = between(2, 5); src = 'count = 0\nfor i in range(' + m + '):\n    count = count + ' + t + '\nprint(count)'; out = m * t; why = 'range(' + m + ') 是 0～' + (m - 1) + '，跑 ' + m + ' 次，每次加 ' + t + '：' + m + ' × ' + t + ' ＝ ' + out + '。'; }
        return numItem({ icon: '🐍', mono: false, t: k === 1 ? '「嗨」會印出幾次？' : '這段程式會印出什麼？', html: code(src), why: why, hint: 'range(a, b) 從 a 開始，到 b 之前停（不含 b）；range(n) 是 0 到 n−1，共 n 次。' }, out);
      });
    },
    /* while 迴圈：條件不成立就停 */
    pyWhile: function (rd) {
      return times(rd.n || 1, function () {
        var k = rnd(2), src, out, why;
        if (k === 0) { var n = pick(rd.hard ? [50, 100, 64, 200] : [8, 10, 16, 20, 32]), c = 0, v = n; while (v > 1) { v = Math.floor(v / 2); c++; }
          src = 'n = ' + n + '\ncount = 0\nwhile n > 1:\n    n = n // 2\n    count = count + 1\nprint(count)'; out = c; why = n + ' 一直 // 2 直到不大於 1：一共做了 ' + c + ' 次。'; }
        else { var s = between(10, 30), d = between(2, 6), x = s; while (x > 0) x -= d;
          src = 'n = ' + s + '\nwhile n > 0:\n    n = n - ' + d + '\nprint(n)'; out = x; why = '每次減 ' + d + '，n 變成 0 或負數時條件不成立才停，最後 n ＝ ' + x + '。'; }
        return numItem({ icon: '🐍', mono: false, t: '這段程式會印出什麼？', html: code(src), why: why, hint: '每跑完一次就回頭檢查條件；條件不成立才離開迴圈，然後執行 print。' }, out);
      });
    },

    /* ═════════════ 單元三：系統平臺 ═════════════ */
    /* 四種系統平臺（課本 p.102～103） */
    pfPlatform: function (rd) {
      var P = ['電腦系統平臺', '可攜式系統平臺', '雲端系統平臺', '嵌入式系統平臺'];
      var EX = [['桌上型電腦', '筆記型電腦', '電腦教室的電腦'], ['手機', '平板', '智慧手錶'], ['Google 文件', '線上相簿', 'Gmail', '雲端硬碟'], ['洗衣機', '掃地機器人', 'YouBike 2.0', '智慧冷氣', '電子鍋', '紅綠燈']];
      return times(rd.n || 1, function () {
        var k = rnd(4), ex = pick(EX[k]);
        return choiceItem({ icon: '🖥️', mono: false, t: ex, sub: '屬於哪一種系統平臺？',
          why: ['桌機、筆電：電腦系統平臺。', '手機、平板、手錶可以帶著走：可攜式系統平臺。', '在網路上用、資料存在遠端的伺服器：雲端系統平臺。', '電腦「嵌」在裝置裡，只做特定工作：嵌入式系統平臺。'][k],
          hint: '可以帶著走？在網路上用？還是電腦被藏在家電、裝置裡面？' }, P, P[k]);
      });
    },
    /* 五大單元（課本 p.104～105） */
    pfUnit: function (rd) {
      var U = ['輸入單元', '輸出單元', '記憶單元', '算術與邏輯單元', '控制單元'];
      var EX = [['鍵盤', '滑鼠', '麥克風', '相機鏡頭', '掃描器'], ['螢幕', '喇叭', '印表機', '耳機'], ['隨機存取記憶體（RAM）', '硬碟', '隨身碟', '記憶卡'],
        ['計算 35 + 27', '比較兩個數字哪個比較大', '判斷密碼對不對（比對是否相等）'], ['指揮各單元照程式的順序工作', '決定下一個要執行哪一個指令']];
      return times(rd.n || 1, function () {
        var k = rnd(5), ex = pick(EX[k]);
        return choiceItem({ icon: '🧩', mono: false, t: ex, sub: '屬於（或是在做）電腦五大單元的哪一個？',
          why: ['把資料送進電腦 → 輸入單元。', '把結果呈現出來 → 輸出單元。', '存放資料和程式 → 記憶單元。', '計算和比較 → 算術與邏輯單元（在中央處理器裡）。', '指揮協調 → 控制單元（在中央處理器裡）。'][k],
          hint: '資料進來、存起來、算一算／比一比、指揮、送出去。' }, U, U[k]);
      });
    },
    /* 記憶單元四層（課本 p.106）：暫存器＞快取記憶體＞隨機存取記憶體＞輔助記憶體 */
    pfMem: function (rd) {
      var L = ['暫存器', '快取記憶體', '隨機存取記憶體（RAM）', '輔助記憶體'];
      return times(rd.n || 1, function () {
        var k = rnd(rd.hard ? 4 : 3);
        if (k === 3) { var q = pick([['手機的「儲存空間」（存照片、App 的地方）', 3, '儲存空間、硬碟、記憶卡都是輔助記憶體：關機資料還在。'], ['關掉背景 App，空出來的是', 2, '正在執行的程式放在 RAM，關掉背景 App 就空出 RAM。'], ['離中央處理器最近、速度最快的是', 0, '暫存器在中央處理器裡面，最快、容量最小。']]);
          return choiceItem({ icon: '🧠', mono: false, t: q[0], sub: '是記憶單元的哪一層？', why: q[2], hint: '由快到慢：暫存器 → 快取記憶體 → RAM → 輔助記憶體。' }, L, L[q[1]]); }
        var two = picks([0, 1, 2, 3], 2).sort(), fast = k !== 2;
        var ans = fast ? two[0] : two[1];
        return choiceItem({ icon: '🧠', mono: false, t: L[two[0]] + '　vs　' + L[two[1]], sub: fast ? '哪一個存取速度比較快？' : '哪一個容量通常比較大、價格比較便宜？',
          why: '由快到慢：暫存器 → 快取記憶體 → RAM → 輔助記憶體；越快的容量越小、越貴。', hint: '越靠近中央處理器越快、容量越小。' }, [L[two[0]], L[two[1]]], L[ans]);
      });
    },
    /* 雲端服務 IaaS／PaaS／SaaS（課本 p.120～121：看服務對象） */
    pfCloud: function (rd) {
      var S = ['IaaS', 'PaaS', 'SaaS'];
      var EX = [['一家公司租用雲端的伺服器和儲存空間，業者負責到作業系統，公司自己裝要用的軟體', '遊戲公司在新遊戲上市前，租雲端主機應付大量玩家'],
        ['App 開發者用雲端提供的 API 和雲端資料庫，專心寫自己的程式', '學生社團的工程師用雲端平臺的開發工具和資料庫做報名系統'],
        ['同學直接打開 Google 文件一起寫報告', '用線上相簿存照片、用網頁版信箱收信', '老師用線上表單收作業']];
      return times(rd.n || 1, function () {
        var k = rnd(3);
        return choiceItem({ icon: '☁️', mono: false, t: pick(EX[k]), sub: '用的是哪一種雲端服務？',
          why: ['IaaS：服務對象是企業、公司（租用基礎設施，業者負責到作業系統）。', 'PaaS：服務對象是開發者（API、雲端資料庫、開發工具）。', 'SaaS：服務對象是一般使用者（打開就能用的軟體）。'][k],
          hint: '看服務對象：企業租設備 → IaaS；開發者寫程式 → PaaS；一般使用者直接用軟體 → SaaS。' }, S, S[k]);
      });
    },
    /* 使用者／應用軟體／作業系統／硬體各做什麼（課本圖 1-3-7） */
    pfLayer: function (rd) {
      var R = ['使用者', '應用軟體', '作業系統', '硬體'];
      var EX = [['用手指點開相簿、選一張照片傳給朋友', '在鍵盤上打字輸入作文'], ['聊天 App 把訊息顯示成對話框', '修圖 App 幫照片加上濾鏡', '瀏覽器打開網頁'],
        ['協調各個 App 要用多少記憶體', '當使用者和電腦之間的溝通介面', '管理檔案存在哪裡、分配硬體資源'], ['中央處理器做運算', '螢幕發出光、喇叭發出聲音', '記憶卡實際存下資料']];
      return times(rd.n || 1, function () {
        var k = rnd(4);
        return choiceItem({ icon: '🗂️', mono: false, t: pick(EX[k]), sub: '這是誰在做的事？',
          why: ['使用者：下指令、操作。', '應用軟體（App）：完成某一件特定的工作。', '作業系統是電腦的管家：協調硬體與軟體的資源、當使用者和電腦的溝通介面。', '硬體：實際運算、存放、輸出。'][k],
          hint: '使用者下指令 → App 做事 → 作業系統（管家）協調 → 硬體實際動作。' }, R, R[k]);
      });
    },

    /* ═════════════ 跨單元任務：手機計算 ═════════════ */
    /* Q1 班遊照片：還能存幾張 */
    phPhotos: function (rd) {
      return times(rd.n || 1, function () {
        var each = pick([2, 3, 4, 5]), gb = rd.hard && rnd(2) === 0, free = gb ? pick([1, 2]) * 1024 + pick([0, 100, 300]) : between(50, 900), n = Math.floor(free / each);
        return numItem({ icon: '📸', mono: false, t: '手機剩 ' + (gb ? (free % 1024 ? Math.floor(free / 1024) + ' GB 又 ' + (free % 1024) + ' MB' : (free / 1024) + ' GB') : free + ' MB') + '，每張壓縮後的照片約 ' + each + ' MB',
          sub: '最多還能存幾張？', why: (gb ? '先換成 MB：' + fmt(free) + ' MB；' : '') + fmt(free) + ' ÷ ' + each + ' ＝ ' + (free / each).toFixed(2).replace(/\.?0+$/, '') + '，只能存整張 → ' + n + ' 張。',
          hint: (gb ? '1 GB ＝ 1024 MB，先換成 MB。' : '') + '剩下的空間 ÷ 每張的大小，不足一張的不算。' }, n);
      });
    },
    /* Q4 錄音祝福：沒壓縮的錄音是幾 KB */
    phRecord: function (rd) {
      return times(rd.n || 1, function () {
        var b = pick([8, 16]), c = rd.hard ? pick([1, 2]) : 1, s = pick([16, 32, 48, 64]), kb = 8000 * b * c * s / 8 / 1024;
        return numItem({ icon: '🎤', mono: false, t: '錄一段 ' + s + ' 秒的祝福：取樣頻率 8,000 Hz、量化的位元數 ' + b + ' 位元、' + (c === 1 ? '1 個通道' : '2 個通道'),
          sub: '沒有壓縮的話是幾 KB？（1 KB ＝ 1024 Byte）', why: '8,000 × ' + b + ' × ' + c + ' × ' + s + ' ÷ 8 ＝ ' + fmt(kb * 1024) + ' Byte，÷ 1024 ＝ ' + fmt(kb) + ' KB。',
          hint: '取樣頻率 × 量化的位元數 × 通道數 × 秒數 ÷ 8 ＝ Byte，再 ÷ 1024 換成 KB。' }, kb);
      });
    },
    /* Q3 畢業留言牆：全班留言幾個 Byte（Big-5 中文 2、英數 1；Unicode 每字 2） */
    phMsg: function (rd) {
      return times(rd.n || 1, function () {
        var p = between(rd.hard ? 20 : 3, rd.hard ? 30 : 6), z = between(4, 10), e = between(0, 4), uni = rnd(2) === 0, per = uni ? (z + e) * 2 : z * 2 + e, tot = per * p;
        return numItem({ icon: '💬', mono: false, t: p + ' 位同學各留一則：每則 ' + z + ' 個中文字' + (e ? '、' + e + ' 個英文字母或數字' : ''),
          sub: '用 ' + (uni ? 'Unicode' : 'Big-5') + ' 存，全部一共幾個 Byte？',
          why: '每則 ' + (uni ? '(' + z + ' ＋ ' + e + ') × 2' : z + ' × 2 ＋ ' + e) + ' ＝ ' + per + ' Byte，× ' + p + ' 則 ＝ ' + fmt(tot) + ' Byte。',
          hint: uni ? 'Unicode：中文、英文每個字都是 2 個 Byte。' : 'Big-5：中文字 2 個 Byte，英文字母、數字 1 個 Byte。' }, tot);
      });
    },
    /* 存得下嗎：存完還剩幾 MB */
    phSpace: function (rd) {
      return times(rd.n || 1, function () {
        var gb = rd.hard, free = gb ? pick([1, 2, 3]) * 1024 : between(300, 1000), app = between(50, 200), vid = between(50, 200);
        if (app + vid > free) vid = Math.max(10, free - app - between(10, 50));
        var left = free - app - vid;
        return numItem({ icon: '💾', mono: false, t: '手機剩 ' + (gb ? (free / 1024) + ' GB' : free + ' MB') + '：要裝一個 ' + app + ' MB 的 App，再存一段 ' + vid + ' MB 的影片',
          sub: '都存進去之後，還剩幾 MB？', why: (gb ? (free / 1024) + ' GB ＝ ' + fmt(free) + ' MB；' : '') + fmt(free) + ' − ' + app + ' − ' + vid + ' ＝ ' + fmt(left) + ' MB。',
          hint: (gb ? '先把 GB 換成 MB（× 1024），' : '') + '用剩下的空間減掉要存的東西。' }, left);
      });
    },
    /* RAM 不夠：至少要關掉多少 GB 的背景 App（G5 開相機） */
    phRam: function (rd) {
      return times(rd.n || 1, function () {
        var used = pick([6.5, 7, 7.2, 7.4, 6.8]), cam = pick([1, 1.2, 1.5, 2]), need = Math.round((used + cam - 8) * 10) / 10;
        if (need <= 0) { cam = Math.round((8 - used + 0.5) * 10) / 10; need = Math.round((used + cam - 8) * 10) / 10; }
        return numItem({ icon: '📷', mono: false, t: '手機 RAM 8 GB，背景 App 已經用了 ' + used + ' GB，打開相機還要 ' + cam + ' GB',
          sub: '至少要關掉幾 GB 的背景 App？', ph: '輸入數字（可以有小數）', why: used + ' ＋ ' + cam + ' ＝ ' + Math.round((used + cam) * 10) / 10 + ' GB，比 8 GB 多 ' + need + ' GB，至少要空出 ' + need + ' GB。',
          hint: '全部加起來，超過 8 GB 的部分就是要關掉的。' }, need);
      });
    }
  };
  CARDGAME.gens = Object.assign(CARDGAME.gens || {}, G);
})();
