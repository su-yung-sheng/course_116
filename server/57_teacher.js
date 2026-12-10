/* =====================================================================
   👩‍🏫 教師端（shared/teacher.html）要的兩個動作（docs/23）
   ---------------------------------------------------------------------
   · 只有知道「老師密碼」的人能用：指令碼屬性 TEACHER_KEY。
     第一次：編輯器選函式「老師密碼」→ 執行 → 看執行記錄印出的密碼，貼進教師端（存在老師自己的瀏覽器）。想換就直接改這個屬性。
   · vrc：驗收據（可疑紀錄）。教師端把 Firestore 裡每一顆星的 { term, who, mod, lv, stars, rc, ts } 一批送來，
          用 SECRET 重算一次，回「這張收據證明幾顆星」：-1 ＝對不上（被改過或不是伺服器發的）。
          教師端看到「紀錄的星數 > 收據證明的星數」就列成可疑。
   · tst：任務卡住與題目分析。讀 LOG_SHEET_ID 試算表的「任務進度」「紀錄」兩張，回這個學期的列（只有代號、次數、秒數，沒有答案）。
   ⚠️ 這兩個動作不會改任何資料。
   ===================================================================== */
function svTeacherOk(req) {
  var k = PropertiesService.getScriptProperties().getProperty('TEACHER_KEY');
  if (!k) svFail('no-teacher-key');
  if (String(req.key || '') !== k) svFail('teacher-key');
}
function 老師密碼() {
  var P = PropertiesService.getScriptProperties(), k = P.getProperty('TEACHER_KEY');
  if (!k) { var c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; k = ''; for (var i = 0; i < 10; i++) k += c.charAt(Math.floor(Math.random() * c.length)); P.setProperty('TEACHER_KEY', k); }
  Logger.log('🔑 教師端密碼：' + k + '（貼進 shared/teacher.html 的「可疑紀錄」或「任務卡住與題目分析」；想換就改指令碼屬性 TEACHER_KEY）');
  return k;
}

SV_ACTIONS.vrc = function (req) {
  svTeacherOk(req);
  var L = req.items || [];
  if (!Array.isArray(L) || L.length > 3000) svFail('too-many');
  return { ok: true, res: L.map(function (x) {
    if (!x || !x.rc || !x.ts) return -1;
    var w = x.who || {}, head = [x.term, w.cls || '', w.seat || '', w.name || '', x.mod, x.lv].join('|');
    var try1 = [x.stars];   // 先試紀錄上的星數，再試 0～3（工作站這類「完成」的關卡，網頁記的星數和收據可能不同）
    for (var s = 3; s >= 0; s--) if (try1.indexOf(s) < 0) try1.push(s);
    for (var i = 0; i < try1.length; i++) if (svSign(head + '|' + try1[i] + '|' + x.ts) === x.rc) return +try1[i];
    return -1;
  }) };
};

SV_ACTIONS.tst = function (req) {
  svTeacherOk(req);
  var id = PropertiesService.getScriptProperties().getProperty('LOG_SHEET_ID');
  if (!id) return { ok: true, noSheet: true, quest: [], log: [] };
  var term = String(req.t || ''), since = +req.since || 0, out = { ok: true, quest: [], log: [] };
  var ss = SpreadsheetApp.openById(id);
  function rows(name, max) {
    var sh = ss.getSheetByName(name); if (!sh) return [];
    var v = sh.getDataRange().getValues(); v.shift();
    return v.slice(-max);
  }
  function iso(d) { return d instanceof Date ? d.getTime() : (+new Date(d) || 0); }
  rows('任務進度', 6000).forEach(function (r) { if (String(r[1]) === term) out.quest.push([iso(r[0])].concat(r.slice(2, 15).map(String))); });
  rows('紀錄', 20000).forEach(function (r) {
    var t = iso(r[0]); if (String(r[1]) !== term || t < since) return;
    out.log.push([t, String(r[2]), String(r[3]), String(r[5]), String(r[6]), String(r[7]), +r[8] || 0, +r[9] || 0, +r[10] || 0, String(r[11] || ''), String(r[12] || '')]);
  });
  return out;
};
