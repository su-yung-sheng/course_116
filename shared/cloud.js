/* =====================================================================
   ☁️ 雲端進度（Firebase：學校 Google 帳號＋Firestore）── 兩學期共用
   ---------------------------------------------------------------------
   由 shared/store.js 自動載入（只有雲端版才載入；本機版、localhost 預覽不會）。頁面不用改任何東西。
   寫法參考 course_115 的 shared/auth.js、sso.js（帳號格式、老師白名單、名冊、換人時重新整理）。

   運作：
     1. Google 登入 → email 一定要是 qfm{7 位學號}@mail.qfm.kh.edu.tw（老師帳號＝測試身分）
     2. 讀名冊 /roster/{學號} 帶出班級、座號、姓名（學生不用自己填，也不能亂填）
     3. 讀 {學期}-progress/{學號}，和這台電腦的進度合併（星星取最佳、草稿取最新）→ 畫面重畫
     4. 之後每次 STORE.saveLevel／draft：先寫這台電腦（畫面立刻更新），再排隊上傳
        關卡紀錄 1 秒內傳、草稿每 15 秒一批（Spark 免費方案每天 2 萬次寫入，一個班一節課約幾百次）；
        待上傳清單存在這台電腦，斷線、關分頁都不會掉，下次開任何一頁就補傳
   文件形狀（{學期}-progress/{學號}）：
     { sid, term, at, modules: { 單元: { levels: { 關卡: { stars, done, at, rc, ts, x } } } }, drafts: { 鍵: { v, t } },
       att: { 'YYYY-MM-DD': true }（出席）, now: { p 頁面, l 關卡, h 標題, t 時間 }（教師端即時看板） }
     老師打的分數另外放 {學期}-grades/{學號}（STORE.cloudGrade() 讀，學生只能讀、不能寫）
     x 是整筆紀錄的 JSON（extra 裡有陣列套陣列，Firestore 不收）；stars／done／rc 另外放一份給教師端直接讀
   ⚠️ 真正的把關在 shared/firestore.rules（只能寫自己的、要在名冊上、學期鎖）；這裡的檢查只是早點給學生看得懂的訊息。
   ===================================================================== */
const S = window.STORE, C = window.CONFIG || {};
const MODE = S.cloudMode();
const DOMAIN = 'mail.qfm.kh.edu.tw', PREFIX = 'qfm', TEACHER = 'suyungsheng@' + DOMAIN;
const TEACHER_ME = { sid: 'teacher', cls: '900', seat: '00', name: '老師（測試）', teacher: true };   // 老師登入＝測試學生（進度存 {學期}-progress/teacher）
const TERM = C.TERM || '11601', COL = TERM + '-progress';
const V = '11.6.1', CDN = 'https://www.gstatic.com/firebasejs/' + V + '/';
const DRAFT_MAX = 20000;   // 超過的草稿只留在這台電腦（文件上限 1 MB）

const api = { state: 'loading', error: '', signIn, signOut, schedule, flush, grade, openCfg };
let sdk = null, auth = null, db = null, adopting = null, timer = null, lvTimer = null, warned = false;

function setState(st, err) {
  api.state = st; if (err !== undefined) api.error = err;
  try { window.dispatchEvent(new CustomEvent('cloud:state', { detail: st })); } catch (e) {}
}
function friendly(msg) { const e = new Error(msg); e.friendly = msg; return e; }
function sidFromEmail(email) {
  email = String(email || '').toLowerCase().trim();
  if (!email.endsWith('@' + DOMAIN)) return '';
  const local = email.split('@')[0];
  if (!local.startsWith(PREFIX)) return '';
  const sid = local.slice(PREFIX.length);
  return /^\d{7}$/.test(sid) ? sid : '';
}
const HINT = {
  'auth/operation-not-allowed': '系統還沒開啟 Google 登入，請跟老師說。',
  'auth/unauthorized-domain': '這個網址還沒被授權，請跟老師說。',
  'auth/popup-blocked': '瀏覽器擋掉了登入視窗。請允許彈出視窗後再試一次。',
  'auth/popup-closed-by-user': '登入視窗被關掉了，請再按一次。',
  'auth/cancelled-popup-request': '有另一個登入視窗還開著，關掉它再試一次。',
  'auth/network-request-failed': '網路連線有問題，請確認網路後再試。',
  'auth/internal-error': '登入被中斷。一直失敗的話，可能是學校帳號的權限設定，請跟老師說。'
};
const hintFor = code => HINT[code] || ('登入失敗（' + code + '），請跟老師說。');

/* ── 載入 SDK：測試時用假的（只有 localhost 的 ?cloud=fake 才會走到這裡）── */
async function loadSdk() {
  if (MODE === 'fake') {
    for (let i = 0; i < 100 && !window.__C116_FAKE_FB; i++) await new Promise(r => setTimeout(r, 20));
    if (!window.__C116_FAKE_FB) throw new Error('沒有假的 Firebase（tests/test_cloud.mjs 會提供）');
    return window.__C116_FAKE_FB;
  }
  const [a, b, c] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
  return Object.assign({}, a, b, c);
}

/* ── 記錄 ⇄ Firestore 的形狀 ── */
function pack(rec) {
  if (!rec) return null;
  const o = { stars: rec.stars || 0, x: JSON.stringify(rec) };
  if (rec.done) o.done = true;
  if (rec.at) o.at = rec.at;
  if (rec.rc) { o.rc = rec.rc; o.ts = rec.ts || 0; }
  return o;
}
function unpack(o) { if (!o) return null; if (typeof o.x === 'string') { try { return JSON.parse(o.x); } catch (e) {} } const r = Object.assign({}, o); delete r.x; return r; }
function unpackDoc(d) {
  const out = { modules: {}, drafts: (d && d.drafts) || {} };
  const M = (d && d.modules) || {};
  Object.keys(M).forEach(mod => {
    const L = (M[mod] && M[mod].levels) || {};
    out.modules[mod] = { levels: {} };
    Object.keys(L).forEach(id => { out.modules[mod].levels[id] = unpack(L[id]); });
  });
  return out;
}

/* ── 登入後：名冊 → 合併進度 ── */
async function adopt(user) {
  const email = String(user.email || '').toLowerCase();
  if (user.emailVerified === false) { await sdk.signOut(auth).catch(() => {}); throw friendly('這個帳號的 email 還沒驗證，請跟老師說。'); }
  let me;
  if (email === TEACHER) me = Object.assign({}, TEACHER_ME);
  else {
    const sid = sidFromEmail(email);
    if (!sid) { await sdk.signOut(auth).catch(() => {}); throw friendly('請用學校的帳號登入（' + PREFIX + '學號@' + DOMAIN + '）。\n你剛才用的是：' + email); }
    let snap;
    try { snap = await sdk.getDoc(sdk.doc(db, 'roster', sid)); }
    catch (e) { throw friendly('讀不到名冊（' + (e.code || e.message) + '），請跟老師說。'); }
    if (!snap.exists()) { await sdk.signOut(auth).catch(() => {}); throw friendly('名冊裡還沒有你的學號（' + sid + '），請跟老師說。'); }
    const r = snap.data() || {};
    me = { sid, cls: String(r.cls || ''), seat: String(r.seat || '').padStart(2, '0'), name: String(r.name || '').slice(0, 12) };
    if (!/^9\d{2}$/.test(me.cls) || !/^\d{2}$/.test(me.seat)) throw friendly('名冊裡你的班級或座號格式不對（' + me.cls + ' 班 ' + me.seat + ' 號），請跟老師說。');
  }
  const before = S.me();
  S._cloud.setMe(me);
  if (before && before.sid !== me.sid) { location.reload(); return me; }   // 這個分頁原本是別人：令牌已經換人了，畫面一定要跟著換（115 的經驗）
  const ref = sdk.doc(db, COL, me.sid);
  let remote = null;
  try { const snap = await sdk.getDoc(ref); remote = snap.exists() ? snap.data() : null; }
  catch (e) { throw friendly('讀不到雲端進度（' + (e.code || e.message) + '），請跟老師說。'); }
  if (!remote) {
    try { await sdk.setDoc(ref, { sid: me.sid, term: TERM, modules: {}, drafts: {}, at: sdk.serverTimestamp() }); }
    catch (e) { console.warn('[cloud] 建立進度文件失敗', e); }
  }
  S._cloud.merge(me, unpackDoc(remote));
  setState('in', '');
  S._cloud.fire();
  flush();
  presence(me, true);
  return me;
}

/* ── 教師端用（docs/23）：出席 att.{日期}（一天第一次登入寫一次）、現在在哪一頁 now（換頁就寫，同一頁每 4 分鐘報一次「還在」）── */
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function pageInfo() {
  const p = location.pathname.replace(/^.*?\/(116\d\d\/|shared\/)/, '$1');
  const q = new URLSearchParams(location.search), lv = q.get('q') ? q.get('q') + (q.get('n') ? '-' + q.get('n') : '') : (q.get('lv') || location.hash.replace(/^#/, '') || '');
  return { p: p.slice(0, 80), l: String(lv).slice(0, 20), h: String(document.title || '').replace(/\s*[·|｜-]\s*116.*$/, '').slice(0, 40), t: Date.now() };
}
let lastNow = 0, beat = null;
function presence(me, first) {
  if (api.state !== 'in' || !db || !me || !me.sid) return;
  const ref = sdk.doc(db, COL, me.sid), args = [], d = today(), ak = 'c116-att-' + TERM + '-' + me.sid + '-' + d;
  let mark = false; try { mark = !localStorage.getItem(ak); } catch (e) {}
  if (mark) args.push(new sdk.FieldPath('att', d), true);
  if (first || Date.now() - lastNow > 60000) args.push(new sdk.FieldPath('now'), pageInfo());
  if (!args.length) return;
  lastNow = Date.now();
  sdk.updateDoc(ref, ...args).then(() => { if (mark) try { localStorage.setItem(ak, '1'); } catch (e) {} }, e => console.warn('[cloud] now/att', e));
  if (!beat) beat = setInterval(() => { if (document.visibilityState === 'visible') presence(S.me(), true); }, 240000);
}
function adoptOnce(user) {
  if (adopting && adopting.uid === user.uid) return adopting.p;
  const p = adopt(user).catch(e => { setState('out', e.friendly || e.message); S._cloud.fire(); throw e; });
  adopting = { uid: user.uid, p };
  p.catch(() => { if (adopting && adopting.p === p) adopting = null; });
  return p;
}

async function signIn() {
  if (!auth) throw friendly('系統還在載入，請稍等一下再按');
  const provider = new sdk.GoogleAuthProvider();
  if (provider.setCustomParameters) provider.setCustomParameters({ hd: DOMAIN, prompt: 'select_account' });   // hd 只是讓 Google 先列學校帳號，不是安全限制
  let cred;
  try { cred = await sdk.signInWithPopup(auth, provider); }
  catch (e) { throw friendly(hintFor(e.code || 'unknown')); }
  return adoptOnce(cred.user);
}
function signOut() {
  adopting = null; setState('out', '');
  return auth ? sdk.signOut(auth).catch(() => {}) : Promise.resolve();
}

/* ── 上傳：待上傳清單在 STORE（這台電腦），這裡負責照時間把它送出去 ── */
function schedule(item) {
  if (item.startsWith('lv|')) { clearTimeout(lvTimer); lvTimer = setTimeout(flush, 800); }
  else if (!timer) timer = setTimeout(() => { timer = null; flush(); }, 15000);
}
let flushing = null;
async function flush() {
  if (api.state !== 'in' || !db) return;
  if (flushing) return flushing;
  const me = S.me(); if (!me || !me.sid) return;
  const items = S._cloud.pending(me).slice(0, 60);
  if (!items.length) return;
  const args = [], sent = [];
  items.forEach(it => {
    const a = it.split('|'), v = S._cloud.value(me, it);
    if (v == null) { sent.push(it); return; }
    if (a[0] === 'lv') { args.push(new sdk.FieldPath('modules', a[1], 'levels', a[2]), pack(v)); sent.push(it); }
    else if (a[0] === 'dr') { if (String(v.v).length <= DRAFT_MAX) args.push(new sdk.FieldPath('drafts', a[1]), { v: String(v.v), t: v.t || Date.now() }); sent.push(it); }
    else sent.push(it);
  });
  if (!args.length) { S._cloud.done(me, sent); return; }
  args.push(new sdk.FieldPath('at'), sdk.serverTimestamp());
  const ref = sdk.doc(db, COL, me.sid);
  flushing = sdk.updateDoc(ref, ...args).then(() => {
    S._cloud.done(me, sent);
    if (S._cloud.pending(me).length) setTimeout(flush, 300);
  }, e => {
    console.warn('[cloud] 上傳失敗，稍後再試', e);
    if (!warned && e && e.code === 'permission-denied') {
      warned = true;
      if (window.UI && UI.toast) UI.toast('☁️ 進度存不進雲端（沒有權限）—— 這台電腦還留著，請跟老師說。', 6000);
    }
    setTimeout(flush, 20000);
  }).finally(() => { flushing = null; });
  return flushing;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); else presence(S.me(), false); });
window.addEventListener('pagehide', () => { flush(); });

/* ── 老師打的分數（{學期}-grades/{學號}，只有老師能寫、學生只能讀自己的；例如 5016B 的 ard，shared/labkit.js 顯示）── */
async function grade() {
  const me = S.me(); if (!me || !db || api.state !== 'in') return null;
  const snap = await sdk.getDoc(sdk.doc(db, TERM + '-grades', me.sid));
  return snap.exists() ? snap.data() : null;
}

/* ── 老師設定的開放時間（{學期}-config/open；例如 5016B 的 ard: { from, to }；2026-12-12）── */
async function openCfg() {
  if (!db || api.state !== 'in') return null;
  try { const snap = await sdk.getDoc(sdk.doc(db, TERM + '-config', 'open')); return snap.exists() ? snap.data() : null; } catch (e) { return null; }
}

/* ── 啟動 ── */
(async function start() {
  try {
    sdk = await loadSdk();
    const app = sdk.initializeApp(S._cloud.firebase);
    auth = sdk.getAuth(app);
    db = sdk.getFirestore(app);
  } catch (e) {
    console.error('[cloud] 載入 Firebase 失敗', e);
    S._cloud.attach(api); setState('error', '連不上登入系統（可能是網路或學校擋掉了），請跟老師說。'); S._cloud.fire();
    return;
  }
  S._cloud.attach(api);
  if (MODE === 'fake') window.__C116_CLOUD = api;   // 測試用（tests/test_cloud.mjs）
  let first = true;
  sdk.onAuthStateChanged(auth, user => {
    const wasFirst = first; first = false;
    if (user && user.email) { adoptOnce(user).catch(() => {}); return; }
    // 沒有登入：這個瀏覽器裡留著的身分是前一次的，不能再用
    adopting = null;
    const had = S.me();
    if (had) { S._cloud.setMe(null); if (!wasFirst || document.readyState !== 'loading') { location.reload(); return; } }
    setState('out'); S._cloud.fire();
  });
})();
