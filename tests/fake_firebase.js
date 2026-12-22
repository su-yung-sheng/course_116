/* 🧪 假的 Firebase（只給 tests/test_cloud.mjs 用；網站只在 localhost 的 ?cloud=fake 才會讀它）
   API 形狀和 Firebase JS SDK v11 的模組版一樣（只做 shared/cloud.js、shared/roster.html 用到的那些）。
   資料庫放在 Node 那邊（window.__fakeDb 由測試用 exposeBinding 提供），換頁、清掉 localStorage（＝還原卡）都還在；
   登入狀態和真的 Firebase 一樣存在瀏覽器裡（這裡用 localStorage，清掉就等於登出）。
   權限由 Node 那邊照 shared/firestore.rules 的規則模擬，擋下時丟 code: 'permission-denied'。 */
(function () {
  const AK = '__fakeAuthUser';
  const listeners = [];
  const err = (code) => { const e = new Error(code); e.code = code; return e; };
  let current = null; try { current = JSON.parse(localStorage.getItem(AK) || 'null'); } catch (e) {}
  const call = async (op, path, payload) => {
    const r = await window.__fakeDb(op, path, payload === undefined ? null : JSON.parse(JSON.stringify(payload)), current ? current.email : null);
    if (r && r.error) throw err(r.error);
    return r;
  };
  function setUser(u) { current = u; try { if (u) localStorage.setItem(AK, JSON.stringify(u)); else localStorage.removeItem(AK); } catch (e) {} listeners.forEach(cb => setTimeout(() => cb(current), 0)); }
  class GoogleAuthProvider { setCustomParameters(p) { this.params = p; } }
  class FieldPath { constructor(...s) { this.segments = s; } }
  const TS = { __ts: true };
  const snap = (path, r) => ({ id: path.split('/').pop(), exists: () => !!(r && r.data), data: () => r && r.data ? r.data : undefined });
  window.__fakeLists = [];   // 測試看「讀了哪些」：[集合, 學號清單或 null（整個集合）]
  const list = async q => { window.__fakeLists.push([q.col, q.ids || null]); const r = await call('list', q.col); if (q.ids) r.docs = r.docs.filter(d => q.ids.includes(d.id)); return r; };
  window.__C116_FAKE_FB = {
    initializeApp: cfg => ({ cfg }),
    getAuth: () => ({ fake: true }),
    getFirestore: () => ({ fake: true }),
    onAuthStateChanged: (auth, cb) => { listeners.push(cb); setTimeout(() => cb(current), 30); return () => {}; },
    GoogleAuthProvider,
    signInWithPopup: async () => {
      const next = window.__FAKE_NEXT_USER || JSON.parse(sessionStorage.getItem('__FAKE_NEXT_USER') || 'null');
      if (!next) throw err('auth/popup-closed-by-user');
      const u = Object.assign({ uid: 'u-' + next.email, emailVerified: true, displayName: '' }, next);
      setUser(u); return { user: u };
    },
    signOut: async () => { setUser(null); },
    doc: (db, col, id) => ({ path: col + '/' + id }),
    collection: (db, col) => ({ col }),
    documentId: () => '__id__',
    where: (f, op, v) => { if (f !== '__id__' || op !== 'in' || !v.length || v.length > 30) throw err('invalid-argument'); return { ids: v }; },   // 真的 Firestore 的 in 最多 30 個
    query: (q, w) => ({ col: q.col, ids: w.ids }),
    FieldPath,
    serverTimestamp: () => TS,
    getDoc: async ref => snap(ref.path, await call('get', ref.path)),
    setDoc: async (ref, data) => { await call('set', ref.path, data); },
    updateDoc: async (ref, ...args) => {
      const pairs = []; for (let i = 0; i < args.length; i += 2) pairs.push([args[i].segments, args[i + 1]]);
      await call('update', ref.path, pairs);
    },
    deleteDoc: async ref => { await call('delete', ref.path); },
    getDocs: async q => { const r = await list(q); return { forEach: f => r.docs.forEach(d => f({ id: d.id, data: () => d.data })), size: r.docs.length }; },
    onSnapshot: (q, cb) => {   // 即時監聽：每 400ms 重新讀一次，有變就通知
      let last = '', stop = false;
      const tick = async () => { if (stop) return; try { const r = await list(q); const k = JSON.stringify(r.docs); if (k !== last) { last = k; cb({ forEach: f => r.docs.forEach(d => f({ id: d.id, data: () => d.data })), size: r.docs.length }); } } catch (e) {} if (!stop) setTimeout(tick, 400); };
      tick(); return () => { stop = true; };
    },
    writeBatch: () => { const ops = []; return { set: (ref, data) => ops.push([ref.path, data]), commit: async () => { for (const o of ops) await call('set', o[0], o[1]); } }; }
  };
})();
