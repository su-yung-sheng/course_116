/* =====================================================================
   課表與停課：算「某一週，這個班有哪幾天上課」
   ---------------------------------------------------------------------
   ★ 2026-12-10 從 course_115 的 shared/schedule.js 搬過來（老師：教師端照 115；docs/23）。
     116 只有教師端用（每週評分、出席、上課日設定）；115 的「模組開放日」116 用不到，拿掉了。
     116 的 {學期}-config 只有老師讀得到（firestore.rules），學生端不讀課表。
     以下是 115 原本的說明：
   資料存在 {學期}-config/schedule：

     base : { "星期-節次": "班級" }        例 { "3-2": "801" } = 週三第 2 節上 801
     off  : { "YYYY-MM-DD": ["3-2", …] }   該日期哪幾節停課
     move : { "YYYY-MM-DD": { "3-2": "5-4" } } 該週把某節課調到別的時段
     extra: { "YYYY-MM-DD": { "4-3": "801" } } 某一天**另外加**一堂課（補課，老師 2026-11-05）

   ★ 為什麼獨立成一支（2026-08-19）
     老師決定「這週有登入但沒拿星 → 60 分，缺席 → 0 分」，
     而「有沒有出席」是照**該班上課日**判定的。
     這件事教師端本來就會算，現在學生端的本週成績卡也要算 ——
     ⚠️ 如果把教師端那段複製一份到 hub，就又多一個「同一個規則兩份實作」。
        這個專案這幾天修的問題幾乎都是這樣來的（星數、加分、週分數）。
     ⇒ 規則只留一份在這裡，兩邊都呼叫。

   ⚠️ 學生端讀得到這份課表嗎？
      {學期}-config 本來只有老師讀得到。shared/firestore.rules 為此開了
      **單筆、唯讀、只限 schedule 這一份**的例外（allow get）。
      改了規則要記得去 Firebase Console 按發布，否則學生端拿到
      permission-denied，症狀是「本週成績卡永遠當成缺席」。
   ===================================================================== */
(function (global) {
  'use strict';

  var PERIODS = 7;                    // 一天七節
  var WEEK_MS = 7 * 86400000;

  /** 這個日期所在那一週的星期一（00:00） */
  function mondayOf(d) {
    var x = new Date(d);
    var wd = (x.getDay() + 6) % 7;    // 星期一 = 0
    x.setHours(0, 0, 0, 0);
    return new Date(x.getTime() - wd * 86400000);
  }

  /** Date → 'YYYY-MM-DD'（用本地時間，和老師看到的日期一致） */
  function key(d) {
    return d.getFullYear() + '-' +
           String(d.getMonth() + 1).padStart(2, '0') + '-' +
           String(d.getDate()).padStart(2, '0');
  }

  /** 這一週的星期 wd（1～5）是幾號 */
  function dateOf(monday, wd) {
    return new Date(monday.getTime() + (wd - 1) * 86400000);
  }

  /**
   * 某一週的某一格是哪個班的課、有沒有停課。
   * ⚠️ 調課（move）是「這一週的事」：move 的鍵是日期，
   *    所以判斷「從別處調來」時，要確認來源那一格的日期也落在同一週，
   *    否則上上週的一次調課會影響到這一週。
   */
  function cellInfo(sched, monday, wd, period) {
    sched = sched || {};
    var base = sched.base || {}, off = sched.off || {}, move = sched.move || {};
    var slot = wd + '-' + period;
    var dateKey = key(dateOf(monday, wd));

    var movedAway = Object.keys(move[dateKey] || {}).some(function (from) {
      return from === slot;
    });

    var movedIn = null;
    Object.keys(move).forEach(function (dk) {
      var mp = move[dk] || {};
      Object.keys(mp).forEach(function (from) {
        if (mp[from] !== slot) return;
        var wdFrom = Number(String(from).split('-')[0]);
        if (key(dateOf(monday, wdFrom)) === dk) movedIn = base[from] || null;
      });
    });

    var cls = movedIn || (movedAway ? null : (base[slot] || null));
    /* ── 補課（老師 2026-11-05：「這一次改到別週上，所以某一週會上兩次課」）──
       move 只能在**同一週**裡換時段；跨週補課就是「那一天那一節另外加一堂」。
       ★ 只填**空的**格子：那一格本來有課（或有課調進來）就以原本的為準 ——
         同一節不可能同時上兩個班，教師端也不讓老師把補課放在有課的格子。
       ★ 補課也可以被點成停課（off），和一般的課同一套。 */
    var extra = false;
    if (!cls) {
      var ex = ((sched.extra || {})[dateKey] || {})[slot];
      if (ex) { cls = String(ex); extra = true; }
    }
    return { cls: cls, off: (off[dateKey] || []).indexOf(slot) >= 0,
             slot: slot, dateKey: dateKey,
             movedIn: !!movedIn, movedAway: movedAway, extra: extra };
  }

  /**
   * 這一週這個班有哪幾天要上課（'YYYY-MM-DD' 陣列，可能不只一天）。
   * 全部停課或那一週沒課 → 空陣列。
   * @param weekStart 那一週裡的任何一天都可以（會自己找星期一）
   */
  function classDatesOfWeek(sched, cls, weekStart) {
    var monday = mondayOf(weekStart);
    var out = [];
    for (var wd = 1; wd <= 5; wd++) {
      for (var p = 1; p <= PERIODS; p++) {
        var info = cellInfo(sched, monday, wd, p);
        if (info.cls === cls && !info.off) {
          var k = key(dateOf(monday, wd));
          if (out.indexOf(k) < 0) out.push(k);
        }
      }
    }
    return out;
  }

  /**
   * 這一週算不算「有出席」：該班上課日裡，有任何一天在 attendance 裡。
   * @param attendance { 'YYYY-MM-DD': 時間戳 }（hub 每日首次登入寫的）
   *
   * ⚠️ 這是「那天有沒有登入系統」，不是點名。
   *    人來了但沒登入 → 算缺席；在家登入但不是上課日 → 也不算。
   *    老師 2026-08-19 選的就是這個定義（比「那週有登入就算」嚴格）。
   */
  function attended(sched, cls, weekStart, attendance) {
    var days = classDatesOfWeek(sched, cls, weekStart);
    var att = attendance || {};
    return days.some(function (d) { return !!att[d]; });
  }

  /**
   * 這一週的分數（老師 2026-08-19 定的規則）
   *   有拿星       → base + 星數 × per（上限 100）
   *   0 星但有出席 → base（人來了、也登入了，只是這節沒拿到星）
   *   0 星又缺席   → 0
   * ⚠️ 學生端與教師端一律呼叫這一支。
   *    「0 星要給幾分」以前兩邊寫的不一樣（學生端 0 分、教師端 60 分），
   *    同一個學生在兩個畫面看到不同分數 —— 這種事發生過太多次了。
   */
  function weekScore(stars, wasHere, base, per) {
    var s = Number(stars) || 0;
    var b = Number(base), p = Number(per);
    if (!isFinite(b)) b = 60;
    if (!isFinite(p)) p = 4;
    if (s > 0) return Math.min(100, b + s * p);
    return wasHere ? b : 0;
  }

  /**
   * 某班從 from 到 to（含兩端）每一節課的明細 —— 給教師端「班級上課日」查詢用（老師 2026-10-21）。
   * 回傳 [{ date:'YYYY-MM-DD', wd:1～5, period, slot, off, movedIn, extra }]，照日期、節次排好。
   *   extra   ：這一節是另外加的補課（sched.extra）
   *   off     ：這一節停課（**照樣列出來**，畫面上標灰 —— 老師要看的就是「哪天停過課」）
   *   movedIn ：這一節是從同一週別的時段調過來的
   * ⚠️ 判斷每一格「是誰的課」一律走 cellInfo（和每週評分、出席紀錄同一份規則），
   *    不另外寫一份 —— 兩份規則的差異就是「出席說有上課、評分說停課」那種 bug 的來源。
   * ⚠️ 被調走的那一格（movedAway）cellInfo 已經回 cls=null，不會重複列。
   */
  function classLessons(sched, cls, from, to) {
    cls = String(cls || '');
    var out = [];
    if (!cls) return out;
    var end = new Date(to); end.setHours(0, 0, 0, 0);
    var start = new Date(from); start.setHours(0, 0, 0, 0);
    if (isNaN(start) || isNaN(end) || start > end) return out;
    for (var mon = mondayOf(start); mon <= end; mon = new Date(mon.getTime() + WEEK_MS)) {
      for (var wd = 1; wd <= 5; wd++) {
        var day = dateOf(mon, wd);
        if (day < start || day > end) continue;
        for (var p = 1; p <= PERIODS; p++) {
          var info = cellInfo(sched, mon, wd, p);
          if (info.cls !== cls) continue;
          out.push({ date: info.dateKey, wd: wd, period: p, slot: info.slot,
                     off: info.off, movedIn: info.movedIn, extra: info.extra });
        }
      }
    }
    return out;
  }

  global.SCHEDULE = {
    PERIODS: PERIODS, WEEK_MS: WEEK_MS,
    mondayOf: mondayOf, key: key, dateOf: dateOf,
    cellInfo: cellInfo, classDatesOfWeek: classDatesOfWeek, classLessons: classLessons,
    attended: attended, weekScore: weekScore
  };

})(window);
