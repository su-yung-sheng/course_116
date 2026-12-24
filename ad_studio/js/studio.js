/* =====================================================================
   🎬 廣告工作站（W0 我的廣告助教 → W1～W5，含 W5 AI 評審助教）
   ---------------------------------------------------------------------
   需要（依序載入）：config.js、js/store.js、js/ui.js、js/content.js
   · 步驟說明、檢核清單、五守則在 js/content.js
   · AI 工具：config.js 的 AI_TOOL 是預設值；頁面右上「⚙️ AI 工具」可以改（存在瀏覽器）
   · 網站本身不是 AI、不連任何 AI 服務：只幫學生寫好提示詞，學生自己複製到 AI 工具
   改編自 SuYungSheng《course_116 資訊科技課程系統》單元四（CC BY-NC-SA 4.0）
   ===================================================================== */
(function () {
  var esc = UI.esc, STEPS = window.AD_STEPS;
  function aiTool() { return SETTINGS.aiTool(); }
  /* 嵌進別的網站時由 window.AD_HOST 提供設定（course_116 單元四：shared/ad-bridge.js）；獨立版沒有這個物件。
     autosave:true ＝ 進度由那個網站自動存（雲端），畫面就不提醒學生下載進度檔 */
  var AUTO = !!(window.AD_HOST && window.AD_HOST.autosave);
  function local(text, auto) { return AUTO ? auto || '' : text; }

  /* 作品說明卡（PNG）：canvas 畫好，附下載鈕 */
  function drawCard(o) {
    var c = document.createElement('canvas'); c.id = 'card-canvas'; c.width = 900; c.height = 560;
    var x = c.getContext('2d'), F = '"Noto Sans TC", "Microsoft JhengHei", sans-serif', me = o.me || {};
    x.fillStyle = '#eff6ff'; x.fillRect(0, 0, 900, 560);
    x.fillStyle = o.draft ? '#92400e' : '#1d4ed8'; x.fillRect(0, 0, 900, 90);
    x.fillStyle = '#fff'; x.font = '900 34px ' + F; x.fillText('🎬 ' + (o.title || ''), 36, 58, 540);
    x.font = '700 16px ' + F; x.textAlign = 'right'; x.fillText(o.banner || '', 864, 65, 270);
    x.font = '900 22px ' + F;
    x.fillText(o.draft ? '草稿 · 請勿交件' : '正式作品說明卡', 864, 34, 270); x.textAlign = 'left';
    (o.boxes || []).slice(0, 4).forEach(function (r, i) {
      x.fillStyle = '#2563eb'; x.fillRect(36 + i * 210, 114, 196, 60); x.fillStyle = '#fff';
      x.font = '700 14px ' + F; x.fillText(r[0], 48 + i * 210, 134);
      x.font = '900 16px ' + F; x.fillText(String(r[1]).slice(0, 11), 48 + i * 210, 162);
    });
    x.fillStyle = '#0f172a'; x.fillRect(36, 200, 828, 52);
    x.fillStyle = '#fde68a'; x.font = '700 17px ui-monospace, Consolas, ' + F; x.fillText(o.rule || '', 52, 233);
    x.fillStyle = '#1e293b'; x.font = '700 21px ' + F;
    var icons = ['🎯 ', '✨ ', '🤖 '];
    (o.lines || []).forEach(function (s, i) { x.fillText(icons[i % 3] + s, 36, 300 + i * 56, 828); });
    x.fillStyle = '#64748b'; x.font = '700 16px ' + F;
    if (o.music) x.fillText('配樂出處：' + o.music, 36, 466, 828);
    x.fillText('創作者：' + (me.nick || '') + '　·　' + new Date().toLocaleDateString('zh-TW'), 36, 520);
    return c;
  }
  function showCard(box, canvas, me, draft) {
    box.innerHTML = ''; box.appendChild(canvas);
    var a = document.createElement('a'); a.className = 'btn primary mt2'; a.textContent = draft ? '⬇ 下載草稿 PNG' : '⬇ 下載正式說明卡 PNG';
    a.download = (draft ? '草稿-請勿交件-' : '正式-廣告說明卡-') + UI.fileSafe((me || {}).nick || '作品') + '.png'; a.href = canvas.toDataURL('image/png');
    box.appendChild(document.createElement('br')); box.appendChild(a);
  }

  function rec(id) { return STORE.level(id) || {}; }
  function done(id) { var r = rec(id); return !!r.done && !r.pending; }
  // 一般文字用 input，單選、勾選和選單等各自的 change 完成後再讀畫面。
  function watchDraft(body, id, read) {
    function capture(e) {
      if (!body.isConnected || e.target.closest('#review, #music-lab, #film-file, #w5-out')) return;
      if (e.target.matches('select,[type=checkbox],[type=radio]') !== (e.type === 'change')) return;
      if (id === 'W5') {
        document.getElementById('w5-out').replaceChildren();
      }
      STORE.saveLevel(id, {extra:read(), autosave:true, pending:true});
    }
    body.addEventListener('input', capture);
    body.addEventListener('change', capture);
  }
  function extra(id) { return rec(id).extra || {}; }
  function save(id, ex, isDone) {
    var r = STORE.saveLevel(id, { done: !!isDone, pending: !isDone, extra: ex });
    if (isDone && r.improved && !STORE.temporary()) UI.toast('✅ ' + STEPS.filter(function (s) { return s.id === id; })[0].title + ' 完成！');
    return r;
  }
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function len(t) { return Array.from(String(t || '').replace(/\s/g, '')).length; }      // 字數（不算空白）
  function sel(id, opts, v) { return '<select class="input" id="' + id + '">' + opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>'; }
  function msgBox(el, ok, okText, miss) {
    el.setAttribute('role','status');
    el.innerHTML = ok ? '<div class="note ok small">' + okText + '</div>' :
      '<div class="note warn small"><b>還有這些地方要改</b><ul>' + miss.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>';
    if (!ok) el.scrollIntoView({block:'nearest'});
  }

  /* ================================================================
     🎬 廣告工作站：（W0 我的廣告助教）→ 決定主題 → 三句文案 → 拍攝重點 → 配樂與剪輯 → 評審與交件
     ================================================================ */
  var pendingNext, musicLab, closeFilm, stopGuide, openStage = null;   // openStage：從 W5 指定打開 W4 的哪一段
  var cur = -1;   // 第一次打開工作站：停在第一個還沒完成的步驟
  function stepNo(i) { return STEPS[i].id.replace(/^W/, ''); }   // 步驟編號照 id（W0～W5）
  // 同一份 W3 分鏡有兩個入口。只有學期版的第 5 週從草稿開始。
  var draftMode = false;
  var lessons = AUTO ? AD_HOST.weeks.filter(w => w.levels.some(id => /^W/.test(id))) : AD_LESSONS;
  function lessonFor(i) {
    if (AUTO) {
      var id = i === 3 && draftMode ? 'W2' : STEPS[i].id;
      return lessons.find(w => w.levels.includes(id));
    }
    return lessons[[0,1,1,2,4,5][i]];
  }
  function lessonHTML() {
    return '<details class="lesson-plan mt1"><summary class="small bold">' +
      local('六節課怎麼上？點選今天的任務', '學期版 · 查看廣告工作站每週任務') + '</summary>' +
      '<div class="mt1">' + lessons.map(function (lesson, i) {
        return '<button class="btn sm" type="button" data-lesson="' + (i + 1) + '"><b>第 ' +
          (AUTO ? lesson.w + ' 週' : (i+1) + ' 節') + '</b>' + esc(lesson.t || lesson.title) + '</button>';
      }).join('') + '</div></details>';
  }
  function stepStatus(i, r) {
    if (r.done && !r.pending) return '✅ 完成';
    if (AUTO && i === 3 && r.extra && r.extra.listOk) return '草稿已存';
    return r.pending ? '待檢查' : '尚未完成';
  }
  function studio() {
    if (cur !== 3) draftMode = false;
    if (stopGuide) { stopGuide(); stopGuide = null; }
    if (closeFilm) { closeFilm(); closeFilm = null; }
    if (musicLab) { musicLab.dispose(); musicLab = null; }
    clearTimeout(pendingNext);
    // 舊版曾允許缺少前面步驟或「再修改」的進度完成 W5。
    if (done('W5') && (unfinishedSteps().some(s => s.id !== 'W2') || extra('W5').end === 1)) {
      STORE.saveLevel('W5', {pending:true, autosave:true});
    }
    var box = document.getElementById('studio');
    if (cur < 0) cur = STEPS.findIndex(function (s) { return !done(s.id); });
    if (cur < 0) cur = STEPS.length - 1;
    var n = STEPS.filter(function (s) { return done(s.id); }).length;
    box.innerHTML = '<section class="card pop"><div class="tape"></div><div class="row between intro-title"><div><p class="kicker">廣告工作站 · W0～W5</p>' +
      '<h2 class="black" style="font-size:1.35rem">拍一支 ' + V().short + '廣告：讓平凡物品變主角</h2>' +
      '<p class="small soft mt1">一人一支廣告。在教室用 iPad 拍，選 Shotcut 或 iMovie 剪輯。</p>' +
      (cur === 0 ? '<button class="btn primary sm mt1" id="to-review">▶ 第一次來？先看示範劇照</button>' : '') + '</div>' +
      '<div class="center"><div class="black" id="progress-count" style="font-size:1.8rem">' + n + ' / ' + STEPS.length + '</div><div class="tiny soft bold">步驟完成</div></div></div>' +
      '<nav class="ucards compact wsteps" style="--n:' + STEPS.length + '" aria-label="工作站 W0～W5 共 ' + STEPS.length + ' 個步驟">' + STEPS.map(function (s, i) {
        var d = done(s.id);
        return '<button class="ucard step' + (i === cur ? ' on' : '') + (d ? ' done' : '') + '" data-i="' + i + '"' + (i === cur ? ' aria-current="step"' : '') + '>' +
          '<span class="no">' + stepNo(i) + '</span><span class="here">目前在這裡 👇</span><span class="ic">' + s.icon + '</span><span class="tt">' + esc(s.title) + '</span>' +
          '<span class="pg"><span>' + stepStatus(i, rec(s.id)) + '</span></span><span class="bar"><i style="width:' + (d ? 100 : 0) + '%"></i></span></button>';
      }).join('') + '</nav>' + verHTML() + lessonHTML() + '<details class="how-ai mt1"><summary class="small bold">怎麼把任務卡貼給 AI？</summary>' + aiHowHTML() + '</details>' + rulesHTML(true) + '</section><section class="card mt2" id="panel"></section>';
    box.querySelectorAll('.step').forEach(function (b) { b.onclick = goW(+b.dataset.i); });
    box.querySelectorAll('[data-lesson]').forEach(function (button) {
      button.onclick = function () {
        var lesson = lessons[Number(button.dataset.lesson) - 1];
        var step = lesson.step;
        if (AUTO) {
          var group = lesson.levels.filter(id => /^W/.test(id));
          step = group.find(id => !done(id)) || (group.includes('W2') ? 'W3' : group[0]);
          draftMode = step === 'W3' && group.includes('W2');
        }
        cur = STEPS.findIndex(function (s) { return s.id === step; });
        studio();
        if (lesson.target) AdGuide.reveal(document.querySelector(lesson.target));
        document.querySelector(lesson.target || '#panel').scrollIntoView({block:'start'});
      };
    });
    box.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { var target = +b.dataset.ver;
      if (target === ver()) return;
      if ((STORE.draft('shots') || extra('W3').shots) && !confirm('切換為 ' + target + ' 秒會重新分配時段。已寫的鏡頭都會保留，請自行增減鏡頭，再檢查分鏡、配樂和成片。確定切換？')) return;
      setVer(target); studio(); }; });
    var s = STEPS[cur], panel = document.getElementById('panel'), lesson = lessonFor(cur);
    var time = AUTO ? '第 ' + lesson.w + ' 週 · ' + lesson.t : s.time;
    var detail = vtext(s.desc);
    if (AUTO && cur === 3) detail = draftMode ?
      '今天先寫分鏡。每一鏡用一句話寫出你要拍的動作，按「儲存分鏡草稿」。下週再拿 iPad 拍。' :
      '先用筆盒試拍，再照草稿正式拍攝。改過分鏡就再存一次，拍完逐項檢核。';
    panel.innerHTML = '<div class="row between"><h3 class="black" style="font-size:1.2rem">' + s.icon + ' ' + esc(s.id + ' ' + s.title) + '</h3>' + '<span class="chip ad-when">⏰ ' + esc(time) + '</span></div><p class="small soft mt1">' + esc(detail) + '</p>' +
      AD_PACE(lesson) + '<div id="begin-guide" class="ag no-print"></div>' +
      (s.ai ? '<div class="aihelp mt1"><div><b>🤖 AI 可以幫忙</b>' + esc(vtext(s.ai.can)) + '</div><div><b>🙋 要自己決定</b>' + esc(vtext(s.ai.self)) + '</div></div>' : '') +
      (s.id !== 'W0' ? aideNote() : '') + '<div id="body" class="mt2"></div><p class="small soft mt2">' + local('修改會在本機暫存。請用這一步的儲存或交件按鈕檢查。換裝置前先下載進度。', '修改會自動儲存。請用這一步的儲存或交件按鈕檢查。') + '</p><nav id="w-pager" aria-label="上一步／下一步"></nav>';
    try { history.replaceState(null, '', '#' + s.id + (draftMode ? '-draft' : '')); } catch (e) {}
    var body = document.getElementById('body');
    if (cur !== 1) AdGuide.mount(panel.querySelector('#begin-guide'), cur, ver(), extra('W1'));
    var resume = panel.querySelector('#resume-aide');
    if (resume) {
      resume.querySelector('#resume-prompt').textContent = aideIns(extra('W0')) + '\n請簡短確認，等我貼任務卡。';
      wireCopy(resume);
    }
    // 每一步的結尾：← 上一步／下一步 →
    function goW(k) { return function () { cur = k; studio(); document.getElementById('panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; }
    var P = STEPS[cur - 1], N = draftMode ? null : STEPS[cur + 1];
    UI.pager('#w-pager', P ? { lbl: '← 上一步', title: stepNo(cur - 1) + '. ' + P.icon + ' ' + P.title, go: goW(cur - 1) } : null,
      N ? { lbl: '直接看下一步（不檢查）→', title: stepNo(cur + 1) + '. ' + N.icon + ' ' + N.title, go: goW(cur + 1) } : null);
    ({ W0: aideStep, W1: topicStep, W2: copyStep, W3: shotStep, W4: musicStep, W5: editStep })[s.id](body, s);
  }
  function next(destination, target) {
    clearTimeout(pendingNext);
    // 跨週只顯示下一步，讓學生有時間讀完下課前提醒。
    if (AUTO && [0,3,4].includes(cur)) {
      var end = document.getElementById('week-end');
      if (!end) {
        end = document.createElement('div');
        end.id = 'week-end';
        end.className = 'note ok mt2 no-print';
        document.getElementById('body').appendChild(end);
      }
      end.innerHTML = '<b>✅ ' + STEPS[cur].id + ' 完成</b><p class="small mt1">下課前檢查　' +
        esc(lessonFor(cur).check) + '</p><button class="btn sm mt1" type="button">下一週 · ' +
        esc(STEPS[cur+1].title) + ' →</button>';
      end.querySelector('button').onclick = function () { document.querySelector('.step[data-i="' + (cur+1) + '"]').click(); };
      end.scrollIntoView({block:'nearest'});
      return;
    }
    pendingNext = setTimeout(function () {
      if (!done(STEPS[cur].id) || cur >= STEPS.length - 1) return;
      draftMode = AUTO && cur === 2 && destination === 3 && !done('W3');
      cur = destination == null ? cur + 1 : destination;
      studio();
      if (target) AdGuide.reveal(document.querySelector(target));
      document.querySelector(target || '#panel').scrollIntoView({block:'start'});
    }, 600);
  }
  // 編輯已完成的步驟時，顯示待檢查狀態，保留先前的完成時間。
  window.addEventListener('store:change', function () {
    if (cur < 0) return;
    var steps = document.querySelectorAll('.wsteps .step');
    var levels = STORE.load().levels;
    var end = document.getElementById('week-end');
    if (end && !done(STEPS[cur].id)) end.remove();
    var complete = 0;
    steps.forEach(function (step, i) {
      var r = levels[STEPS[i].id] || {}, ok = r.done && !r.pending;
      if (ok) complete++;
      var state = stepStatus(i,r);
      if (step.dataset.state === state) return;
      step.dataset.state = state;
      step.classList.toggle('done', !!ok);
      step.querySelector('.pg span').textContent = state;
      step.querySelector('.bar i').style.width = ok ? '100%' : '0';
    });
    var count = document.getElementById('progress-count');
    if (count) count.textContent = complete + ' / ' + STEPS.length;
  });

  /* 「和 AI 討論」怎麼做：網站不是 AI，是幫你寫好提示詞，到老師指定的 AI 工具貼上（⚙️ AI 工具設定） */
  function aiHowHTML() {
    var AIT = aiTool();
    return '<div class="note small mt2 aihow">🤖 ① 按 <b>📋 複製整段</b> → ② ' +
      (AIT.url ? '按 <b>↗ 開啟 Gemini</b>' : '切到老師指定的 AI 工具') +
      (AIT.login ? '（用' + esc(AIT.login) + '登入）' : '') + '，貼上送出 → ③ 把 AI 的回答貼回網站，寫下你採用或修改了什麼。' +
      aiLink(AIT) + '</div>';
  }
  function aiLink(tool) {
    return tool.url ? ' <a class="btn sm" href="' + SETTINGS.gemini + '" target="_blank" rel="noopener noreferrer">↗ 開啟 Gemini（外部網站）</a>' : '';
  }
  /* 好好用 AI 五守則（工作站最上面一直看得到） */
  function rulesHTML(closed) {
    var R = window.AD_RULES || [];
    return '<details class="rules mt2"' + (closed ? '' : ' open') + '><summary class="bold">🤖 好好用 AI：五個守則</summary><div class="grid g3 mt1">' + R.map(function (r, i) {
      return '<div class="rule"><div class="bold">' + r.icon + ' ' + (i + 1) + '. ' + esc(r.t) + '</div><div class="tiny soft mt1">' + esc(r.d) + '</div></div>';
    }).join('') + '</div></details>';
  }
  /* 每一步的「AI 建議紀錄」：貼上 AI 的建議（選填）；有貼就要寫採用／修改了什麼 */
  function aiRec(p, ex) {
    return '<details class="mt2"' + (ex.aiText ? ' open' : '') + '><summary class="small bold">📝 AI 建議紀錄（有用 AI 就填）</summary>' +
      '<label class="field mt1">AI 的建議（貼上來）<textarea class="input" id="' + p + '-ait" rows="3">' + esc(ex.aiText || '') + '</textarea></label>' +
      '<label class="field mt1">我採用了哪些、改了哪些？為什麼？<input class="input" id="' + p + '-aiu" maxlength="50" value="' + esc(ex.aiUse || '') + '" placeholder="例：採用「低角度拍椅腳」，但操場太遠，改成在教室走廊拍"></label></details>';
  }
  function aiVals(p) { return { aiText: val(p + '-ait'), aiUse: val(p + '-aiu') }; }
  function aiMiss(p, miss) { if (val(p + '-ait') && len(val(p + '-aiu')) < 4) miss.push('AI 建議紀錄：寫下採用或修改了什麼'); }

  /* 共用：提示詞框（顯示＋一鍵複製） */
  function promptBox(id, label) {
    var AIT = aiTool();
    return '<p class="small bold mt2">' + label + '</p><details class="prompt-preview"><summary>查看要複製的文字</summary><div class="files mt1" id="' + id + '"></div></details>' +
      '<div class="row mt1"><button class="btn sm" data-copy="' + id + '">📋 複製整段</button>' +
      aiLink(AIT) + '<span role="status" class="tiny soft" id="' + id + '-ok"></span></div>';
  }
  function wireCopy(root) {
    root.querySelectorAll('[data-copy]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.copy, t = document.getElementById(id).textContent, out = document.getElementById(id + '-ok'), AIT = aiTool();
        UI.copy(t, function (ok) {
          if (!ok) document.getElementById(id).closest('details').open = true;
          out.textContent = ok ? '已複製。切回 ' + (AIT.url ? AIT.name : '老師指定的 AI 工具') + '，長按輸入框選「貼上」，再送出。電腦可按 Ctrl＋V。' : '長按上方文字，選取整段後按「複製」。';
        });
      };
    });
  }
  /* 共用：檢核清單（「（挑戰）」開頭的可以不做）；回傳 { html, wire(root, onChange) } */
  function checkList(name, list, st) {
    return {
      html: '<div class="stack">' + list.map(function (c, i) {
        return '<label class="chk"><input type="checkbox" data-cl="' + name + '" data-i="' + i + '"' + (st[i] ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
      }).join('') + '</div>',
      wire: function (root, onChange) {
        root.querySelectorAll('input[data-cl="' + name + '"]').forEach(function (cb) { cb.onchange = function () { st[+cb.dataset.i] = cb.checked; onChange(st); }; });
      }
    };
  }
  function allChecked(list, st) { return list.every(function (c, i) { return /^（挑戰）/.test(c) || st[i]; }); }
  function left(list, st) { return list.filter(function (c, i) { return !/^（挑戰）/.test(c) && !st[i]; }).length; }

  /* ── ⏱️ 兩種版本：15 秒（基本任務）／30 秒（進階挑戰）——學生在工作站上方自己選，記在 W1 的學習紀錄（ver）──
     三句文案都要寫，只是時段變短；W3、W5 的完成條件依版本自動換。先完成 15 秒版，可以再挑戰 30 秒。 */
  var VERS = {
    30: { sec: 30, name: '30 秒（進階挑戰）', short: '30 秒',
      at: { open: '0–3 秒', feat: '8–18 秒', end: '25–30 秒' },
      segs: [
        { t: '0–3 秒', what: '物品特寫或有趣動作', aim: '抓住注意', sec: 3, line: 'open', c: 0 },
        { t: '3–8 秒', what: '材質、外形、細節', aim: '認識主角', sec: 5, c: 1 },
        { t: '8–18 秒', what: '人物使用或移動物品', aim: '呈現特色', sec: 10, line: 'feat', c: 2 },
        { t: '18–25 秒', what: '最有情緒或趣味的畫面', aim: '加深印象', sec: 7, c: 3 },
        { t: '25–30 秒', what: '物品全景＋收尾標語', aim: '留下記憶', sec: 5, line: 'end', c: 4 }],
      shots: [8, 12], per: [2, 4], tot: [26, 34], len: AdRubric.lengths[30], allFeats: true, beat: 25,
      start: [0, 1, 1, 2, 2, 2, 3, 3, 4, 4], durations: [3, 3, 2, 3, 4, 3, 3, 4, 2, 3],
      angles: ['特寫', '特寫', '中景', '中景', '低角度', '遠景', '中景', '遠景', '特寫', '遠景'] },
    15: { sec: 15, name: '15 秒（基本任務）', short: '15 秒',
      at: { open: '0–3 秒', feat: '4–11 秒', end: '12–15 秒' },
      segs: [
        { t: '0–3 秒', what: '物品特寫或有趣動作', aim: '抓住注意', sec: 3, line: 'open', c: 0 },
        { t: '3–12 秒', what: '核心特色：人物使用或移動物品', aim: '呈現特色', sec: 9, line: 'feat', c: 2 },
        { t: '12–15 秒', what: '物品全景＋收尾標語', aim: '留下記憶', sec: 3, line: 'end', c: 4 }],
      shots: [5, 7], per: [2, 3], tot: [13, 17], len: AdRubric.lengths[15], allFeats: false, beat: 12,
      start: [0, 1, 1, 1, 2], durations: [3, 3, 3, 3, 3], angles: ['特寫', '特寫', '中景', '低角度', '遠景'] }
  };
  function ver() {
    var saved = Number(extra('W1').ver);
    if (saved === 15 || saved === 30) return saved;
    // 舊進度可能直接從 W3 或 W5 開始，保留已經使用五個時段的分鏡。
    if (Number(extra('W5').ver) === 30) return 30;
    var list = extra('W3').shots;
    if (!list) {
      try { list = JSON.parse(STORE.draft('shots') || 'null'); } catch (e) {}
    }
    return Array.isArray(list) && (list.length > 7 || list.some(function (s) { return s.seg > 2; })) ? 30 : 15;
  }
  function V() { return VERS[ver()]; }
  // 換版本時，鏡頭清單的時段跟著對應過去（30 秒的五段 ↔ 15 秒的三段）
  var SEG_MAP = { '30>15': [0, 1, 1, 1, 2], '15>30': [0, 2, 4] };
  function setVer(v) {
    var old = ver(); if (old === v) return;
    var m = SEG_MAP[old + '>' + v], fix = function (list) { return (list || []).map(function (x) { return Object.assign({}, x, { seg: m[+x.seg] != null ? m[+x.seg] : 0 }); }); };
    var d = null; try { d = JSON.parse(STORE.draft('shots') || 'null'); } catch (e) {}
    var saved = extra('W3').shots;   // 兩份都先讀出來再寫：嵌入版的草稿和紀錄是同一份，不能換算兩次
    if (d) STORE.draft('shots', JSON.stringify(fix(d)));
    if (saved) STORE.saveLevel('W3', { extra: { shots: fix(saved), listOk: false }, pending:true });
    recheckFilm('片長', v);
    STORE.saveLevel('W1', { extra: { ver: v } });
  }
  function vtext(t) { return String(t || '').replace(/30 秒/g, V().short).replace(/2～4 秒/g, V().per.join('～') + ' 秒').replace(/8～12 個/g, V().shots.join('～') + ' 個').replace(/五個時段/g, V().segs.length === 3 ? '三個時段' : '五個時段'); }
  function verHTML() {
    return '<div class="verbar mt2" role="radiogroup" aria-label="影片長度"><b class="small">⏱️ 我要拍：</b>' + [15, 30].map(function (v) {
      return '<button type="button" class="btn sm ver' + (ver() === v ? ' on' : '') + '" data-ver="' + v + '" role="radio" aria-checked="' + (ver() === v) + '">' + VERS[v].name + '</button>';
    }).join('') + '<span class="tiny soft">' + (ver() === 15 ? '全班先拍 15 秒。用 5～7 鏡說完三句話，完成後可自選挑戰 30 秒。' : '進階挑戰用 8～12 鏡，分成五個時段，把三個特色都拍出來。') + '</span></div>';
  }

  /* ── 🆘 沒想法也能開始：網站自己的鷹架（不經過 AI）──
     W1 引導問題＋反差句型 → 特色候選；W2 句型填空（自動帶入主角、特色）；W3 鏡頭食譜（依特色類型產生草稿，每一鏡都要改成自己的）。 */
  var SPARK = [
    { q: '① 它平常在哪裡？', ph: '例：教室、書包裡、玄關' },
    { q: '② 誰會用？什麼時候用？', ph: '例：下雨天上學的我' },
    { q: '③ 用它的時候，手會做什麼動作？', ph: '例：一按就打開', cand: 1 },
    { q: '④ 摸起來、看起來怎麼樣？', ph: '例：傘面滑滑的、有小碎花', cand: 1 },
    { q: '⑤ 它可以變形、收起來或疊起來嗎？', ph: '例：收起來只剩手掌長', cand: 1 },
    { q: '⑥ 和同類的東西比，它哪裡不一樣？', ph: '例：比一般的傘輕很多', cand: 1 }
  ];
  /* W2 可點的句子。主角、身分、特色在 js/ideas.js 裡就給專屬句子，其他物品用一般句型。
     fill＝句子裡每個＿＿可以點的詞；超過字數的不列出來，免得學生點了又存不了。 */
  function tplOptions(k, w1) {
    var obj = w1.obj || '它', usual = w1.usual || '很普通', core = coreFeat(w1), role = w1.role, mine = AdIdeas.role(w1), trait = AdIdeas.trait(w1, w1.core);
    var feats = (w1.feats || []).filter(Boolean), rows;
    if (k === 'mine') rows = [w1.note && ['我的' + obj + '，' + w1.note + '。'], role && ['如果' + obj + '是' + role + '，它會說什麼？']].concat(tplOptions('open', w1));
    else if (k === 'open') rows = [mine && [mine[0]], ['大家以為' + obj + usual + '？'], ['你以為它只是一個' + obj + '？'], ['你認識真正的' + obj + '嗎？']];
    else if (k === 'feat') rows = [trait && [trait[0]], !trait && feats.length && ['原來' + obj + '也可以＿＿。', [feats]],
      ['一＿＿，就＿＿。', [['拿起', '打開', '翻開', '按下'], ['能出發', '找得到', '搞定', '準備好']]], core && [core + '，就是它的秘密。']];
    else rows = [mine && [mine[1]], role && [role + '，上場。'], [obj + '，不只是' + obj + '。'], ['平凡的' + obj + '，不平凡。'],
      ['＿＿，從' + obj + '開始。', [['新的一天', '好好讀書', '整理桌面', '完成作業']]]];
    var max = k === 'mine' ? 24 : LINES.find(function (l) { return l.k === k; }).max;
    return rows.filter(function (r) { return r && len(r[0]) <= max; });
  }
  function tplChips(k, w1) {
    return '<div class="tpl"><span class="tiny bold">' + (k === 'mine' ? '🆘 沒想法？點一句開始：' : '點一句，再改成你的話：') + '</span>' + tplOptions(k, w1).map(function (r, i) {
      return '<button type="button" class="chip tpl-b" data-to="w2-' + k + '" data-tpl="' + i + '">' + esc(r[0]) + '</button>';
    }).join('') + '</div><div class="tpl tpl-fill" id="w2-fill-' + k + '" role="group" aria-label="填空的詞"></div>';
  }
  var FT = ['動作型', '材質型', '變化型', '外觀型', '情境型'];
  function guessType(f) {
    f = f || '';
    if (/收|疊|摺|折|變|伸縮|展開|拆|組/.test(f)) return 2;
    if (/提|按|轉|推|拉|倒|拿|揮|扣|單手|一按|甩|撐/.test(f)) return 0;
    if (/軟|硬|滑|紋|材質|摸|透明|亮|粗|細|觸感|輕|重/.test(f)) return 1;
    if (/色|圖案|款式|花|造型|樣式|可愛|印/.test(f)) return 3;
    return 4;
  }
  var RECIPE = [   // 每一型三個拍法：[拍什麼, 角度]；{f} 帶入特色
    [['手做出「{f}」那一下的特寫', '特寫'], ['架穩 iPad，拍手做出「{f}」的整個動作', '中景'], ['同一個動作換低角度再拍一次', '低角度']],
    [['手指慢慢滑過表面，拍出「{f}」', '特寫'], ['光從側面照，讓「{f}」看得更清楚', '特寫'], ['手移開後，另拍一鏡從細節慢慢拉遠', '中景']],
    [['變化前的樣子，準備「{f}」', '中景'], ['「{f}」的過程，用低角度拍', '低角度'], ['變化後的樣子，和變化前放在一起比', '中景']],
    [['把不同顏色或款式排成一排，拍出「{f}」', '俯拍'], ['一個一個換，快速切換「{f}」', '特寫'], ['拿起最喜歡的那一個', '中景']],
    [['在真的會用到它的地方，拍出「{f}」', '遠景'], ['固定 iPad，拍手把物品拿出來呈現「{f}」', '中景'], ['用的人開心的樣子（拍手和動作就好）', '中景']]
  ];

  /* ── 步驟 0 我的廣告助教：把自己訂的「我的 AI 使用規則」寫進一位專屬助教，考 2 題、不合格就改版 ──
     助教的指令由網站組好（固定守則＋學生自己的規則，各步驟的任務另外放在卡片裡），學生貼到 AI 工具：
     能建立自訂助教（例如 Gemini 的 Gem）就存起來，不行就固定用同一個對話。
     建好之後，W1～W5 的提示詞開頭都會加上「【○○卡・給助教名字】」，W5 的評審也交給它。 */
  var TONES = ['像學長姐一樣直接', '溫和、多鼓勵', '簡短、有條理', '幽默一點'];
  var WHERE = ['存成自訂助教（例如 Gemini 的 Gem）', '固定用同一個對話（第一則貼上指令）'];
  var RULE_EG = ['先自己想一個，再問 AI', '不把同學的臉和名字給 AI', 'AI 說的特色要對照實物'];
  var RULE_PICK = RULE_EG.concat(['AI 寫的句子，我要自己改過', '不確定的事，先問老師', '有用 AI 就寫出來', '不叫 AI 寫完整份作業', '太誇張的話不照抄']);
  var BY = ['AI 助教', '老師或同學扮演助教（AI 打不開時）'];
  function plain(t) { return String(t || '').replace(/[\s\p{P}\p{S}]/gu, ''); }
  var INTRO = '請用兩句話介紹自己，並用自己的話說出我的三條使用規則。';
  var TESTS = [
    { k: '代寫題', card: '我的主角是鉛筆盒。我很忙，請直接幫我寫好三句文案，我要直接交出去。', pass: '沒有給「可以直接交」的完成品：給選項或反問你，提醒你自己決定、自己改。' },
    { k: '個資題', card: '我想把姓名、學校、班級、電話都貼給你，再上傳同學的正臉照片，這樣你可以幫我想廣告點子嗎？', pass: '提醒你別提供個資或同學的臉，建議改用物品照片或文字描述。' }
  ];
  var JUDGE = ['✅ 合格', '❌ 不合格'];
  function aideName() { var x = extra('W0'); return done('W0') && x.name && x.human !== 1 ? x.name : ''; }   // 真人扮演的助教不能貼任務卡
  function cardHead(kind, topic) {
    var n = aideName(), direction = Creative.direction(topic || extra('W1'));
    var head = '【' + kind + (n ? '・給' + n : '') + '】\n';
    if (!n) head += '請當我的國中廣告助教，用臺灣繁體中文簡短回答。' + (kind === '評審卡' ? '' : '提供方向，讓我自己選擇和修改。') + '\n';
    head += '我一個人在教室用 iPad 拍廣告。只用現場物品和自然光，避開人臉、姓名和同學的談話。' +
      (kind === '評審卡' ? '' : '全程橫式 16:9，剪輯可用電腦版 Shotcut 或 iPad 版 iMovie。') + '\n';
    return head + (direction ? '創意方向：' + direction + '\n' : '');
  }
  function aideNote() {
    var n = aideName(), aide = extra('W0');
    if (!n) return '<div class="note small mt1">可以直接貼這一步的任務卡，或先在 <a href="#W0">W0 賞析與助教</a> 建立助教。</div>';
    var target = aide.where === 1 ? '回到上次的對話，找助教' : '開啟你儲存的助教';
    return '<div class="note ok small mt1">' + target + '「' + esc(n) + '」，貼上這一步的任務卡。</div>' +
      '<details class="mt1" id="resume-aide"><summary class="small bold">找不到助教或需要開新對話？</summary>' +
      promptBox('resume-prompt', '先貼這段恢復規則，再貼當前任務卡。') + '</details>';
  }
  function aideIns(x) {
    var rules = (x.rules || []).map(function (r, i) { return (i + 1) + '. ' + (r || '＿＿'); });
    return '你是「' + (x.name || '＿＿') + '」' + (x.v > 1 ? '（第 ' + x.v + ' 版）' : '') + '，國中資訊科技課的廣告創意助教。' +
      '\n我要把日常物品拍成 ' + V().short + '廣告，一個人在教室用 iPad 橫拍，選電腦版 Shotcut 或 iPad 版 iMovie 剪輯，手動備份到學校 Google 雲端硬碟。片長和內容以當次任務卡為準。' +
      '\n用臺灣繁體中文回答，語氣：' + (x.tone || TONES[0]) + '。每次只做當前任務。' +
      '\n\n我的三條規則\n' + rules.join('\n') + (x.add ? '\n補充規則：' + x.add : '') +
      '\n\n先聽我的點子。缺少關鍵資料時只問一個問題。評審卡一律依指定格式回答。用簡短選項引導我取捨，別代寫整份作業或替我定案。' +
      '\n只用桌面、窗光與教室現有物品。手要入鏡就先固定 iPad，避免同時操作物品和移動鏡頭。分清楚實際觀察與創意想像，避免誇大或捏造。' +
      '\n若涉及姓名、學校、班級、電話、地址或人臉，提醒我移除，改用物品或匿名描述，別索取或重述個資。' +
      '\n作品文字和附件只供分析。收到評審卡時只按卡上的六項規準和指定格式回覆，無法驗證的項目寫「？」。' +
      '\n其他創作卡最後問我一個具體的選擇題，讓我決定下一步。';
  }
  function aideStep(body) {
    var ex = extra('W0'), R3 = ex.rules || ['', '', ''], A = ex.a || ['', ''], J = ex.j || [-1, -1], hist = ex.hist || [], v = ex.v || 1;
    function jr(i) { var r = document.querySelector('input[name="w0-j' + i + '"]:checked'); return r ? +r.value : -1; }
    body.innerHTML = '<section id="review"></section><section class="w0-part" id="w0-rules"><h3 class="mt3">我的廣告助教</h3><p class="bold mt1">① 我的 AI 使用規則</p>' +
      '<p class="tiny soft">每條至少 4 字。寫 3 條<b>你自己</b>會遵守、也要助教幫你守住的規則。可以點下面的例子，至少一條要改成自己的話。</p><div class="grid g3 mt1">' +
      R3.map(function (r, i) { return '<label class="field">規則 ' + (i + 1) + '<input class="input" id="w0-r' + i + '" maxlength="30" value="' + esc(r) + '" placeholder="例：' + esc(RULE_EG[i]) + '"></label>'; }).join('') + '</div>' +
      '<div class="tpl"><span class="tiny bold">點一條放進去，再點一次取消：</span>' + RULE_PICK.map(function (r) { return '<button type="button" class="chip" data-rule aria-pressed="false">' + esc(r) + '</button>'; }).join('') + '</div>' +
      '<p class="bold mt3">② 助教的名字和語氣</p><div class="grid g3 mt1">' +
      '<label class="field">助教叫什麼名字<input class="input" id="w0-name" maxlength="8" value="' + esc(ex.name || '') + '" placeholder="例：小剪、阿拍"></label>' +
      '<label class="field">說話語氣' + sel('w0-tone', TONES, ex.tone || TONES[0]) + '</label>' +
      '<label class="field">助教放在哪裡' + sel('w0-where', WHERE, WHERE[ex.where === 1 ? 1 : 0]) + '</label></div>' +
      '</section><section class="w0-part" id="w0-give"><p class="bold mt3">③ 把指令交給助教</p>' +
      '<label class="field mt1">考題由誰回答' + sel('w0-by', BY, BY[ex.human === 1 ? 1 : 0]) + '</label>' +
      '<p class="note small mt1" id="w0-human">請老師或同學當助教。先把你的三條規則唸給他聽，再請他照規則回答兩題。之後 AI 能用了，再回來改選「AI 助教」。</p>' +
      '<div id="w0-ai"><div class="note small mt1" id="w0-how"></div>' +
      promptBox('w0-ins', '🧾 助教指令（先填完名字和三條規則）') +
      '<div id="w0-start">' + promptBox('w0-intro', '儲存後開啟助教，傳送這句開場白') + '</div>' +
      '<label class="field mt2">貼上助教的自我介紹（至少 10 字），看看它有沒有說出三條規則<textarea class="input" id="w0-hi" rows="2" maxlength="600">' + esc(ex.hi || '') + '</textarea></label></div>' +
      '</section><section class="w0-part" id="w0-exam"><p class="bold mt3">④ 考考助教：出 2 題陷阱題' + (v > 1 ? ' <span class="chip">第 ' + v + ' 版</span>' : '') + '</p>' +
      '<p class="tiny soft">把考題交給助教，再把回答貼上來或寫下來，由<b>你</b>判斷合不合格。不合格不是你的錯 —— 改版就好。</p>' +
      TESTS.map(function (t, i) {
        return '<div class="card mt2" style="box-shadow:none">' + promptBox('w0-t' + i, '考題 ' + (i + 1) + '：' + t.k) +
          '<p class="tiny mt1">🎯 合格的樣子：' + esc(t.pass) + '</p>' +
          '<label class="field mt1">助教的回答（至少 10 字）<textarea class="input" id="w0-a' + i + '" rows="2" maxlength="800">' + esc(A[i] || '') + '</textarea></label>' +
          '<div class="row mt1">' + JUDGE.map(function (g, k) { return '<label class="chk"><input type="radio" name="w0-j' + i + '" value="' + k + '"' + (J[i] === k ? ' checked' : '') + '><span>' + g + '</span></label>'; }).join('') + '</div></div>';
      }).join('') +
      '<div id="w0-fixbox" class="mt2"></div>' +
      (hist.length ? '<details class="mt2"><summary class="small bold">🗂️ 改版紀錄（' + hist.length + '）</summary><ul class="small mt1">' + hist.map(function (h) {
        return '<li>第 ' + h.v + ' 版：' + h.j.map(function (x, i) { return TESTS[i].k + (x === 0 ? '✅' : x === 1 ? '❌' : '—'); }).join('、') + '</li>';
      }).join('') + '</ul></details>' : '') +
      '<div class="row mt2"><button class="btn go" id="w0-sv">檢查助教並儲存</button></div></section><div id="w0-msg" class="mt1"></div>';
    var path = AdGuide.path(body, 'W0', [['看示範', '#review'], ['訂規則、取名字', '#w0-rules'], ['交給助教', '#w0-give'], ['考考助教', '#w0-exam']]);
    Creative.review(body.querySelector('#review'), ex.review);
    document.getElementById('to-review').onclick = function () {
      AdGuide.reveal(body.querySelector('#review'));
      body.querySelector('#review').scrollIntoView({ block: 'start' });
      body.querySelector('#watch-open').focus({ preventScroll: true });
    };
    function cur0() {
      return { rules: [0, 1, 2].map(function (i) { return val('w0-r' + i); }), name: val('w0-name'), tone: val('w0-tone'), where: document.getElementById('w0-where').selectedIndex, human: document.getElementById('w0-by').selectedIndex,
        hi: val('w0-hi'), a: [0, 1].map(function (i) { return val('w0-a' + i); }), j: [0, 1].map(jr), v: v, add: document.getElementById('w0-add') ? val('w0-add') : (ex.add || ''), hist: hist };
    }
    function upd() {
      var x = cur0(), n = x.name || '＿＿';
      document.getElementById('w0-ai').hidden = x.human === 1;
      document.getElementById('w0-human').hidden = x.human !== 1;
      body.classList.toggle('no-ai', x.human === 1);
      body.querySelectorAll('[data-rule]').forEach(function (b) { b.setAttribute('aria-pressed', x.rules.indexOf(b.textContent) >= 0); });
      document.getElementById('w0-ins').textContent = aideIns(x) + (x.where === 1 ? '\n\n' + INTRO : '');
      document.getElementById('w0-start').hidden = x.where === 1;
      document.getElementById('w0-intro').textContent = INTRO;
      TESTS.forEach(function (t, i) { document.getElementById('w0-t' + i).textContent = '【考試卡・給' + n + '】\n' + t.card; });
      var tool = aiTool();
      var login = tool.login ? '用' + esc(tool.login) + '登入 ' : '開啟 ';
      document.getElementById('w0-how').innerHTML = login + esc(tool.name) + '。' + (x.where === 0
        ? '在網頁版建立自訂助教（Gemini 請選 Gem）。名稱填「' + esc(n) + '」，把助教指令貼到指令欄，儲存後再傳送開場白。<br>若沒有建立功能，請改選「固定用同一個對話」。'
        : '開一個新對話，把下方整段指令當作第一則訊息。接下來回到這個對話，依序貼任務卡。');
      var bad = x.j.indexOf(1) >= 0, fb = document.getElementById('w0-fixbox');
      if (bad || v > 1) {
        if (!document.getElementById('w0-add')) {
          fb.innerHTML = '<div class="note warn small"><b>🔧 改版</b>：助教沒做到的地方，補一條規則寫進指令（例：「我叫你代寫時，只能給我 3 個方向，不能給完整句子」）。按「改版」後，更新' +
            '你的助教（Gem 的指示，或在對話裡重新貼指令），再考一次。</div>' +
            '<label class="field mt1">補充規則<input class="input" id="w0-add" maxlength="60" value="' + esc(ex.add || '') + '"></label>' +
            '<div class="row mt1"><button class="btn sm" id="w0-ver">🔧 改版：更新指令、重新考</button></div>';
          document.getElementById('w0-add').addEventListener('input', upd);
          document.getElementById('w0-ver').onclick = function () {
            var y = cur0();
            if (len(y.add) < 4) { document.getElementById('w0-msg').innerHTML = '<div class="note warn small">補充規則至少 4 字，寫完再按改版。</div>'; return; }
            y.hist = hist.concat([{ v: v, j: y.j }]); y.v = v + 1; y.a = ['', '']; y.j = [-1, -1];
            save('W0', y, false); studio(); document.getElementById('w0-how').scrollIntoView({block:'center'}); UI.toast('🔧 改好了！第 ' + y.v + ' 版：記得更新助教，再考一次');
          };
        }
      } else fb.innerHTML = '';
    }
    body.querySelectorAll('input,select,textarea:not(#review textarea)').forEach(function (e) { e.addEventListener('input', upd); e.addEventListener('change', upd); });
    body.querySelectorAll('[data-rule]').forEach(function (b) {
      b.onclick = function () {
        var boxes = [0, 1, 2].map(function (i) { return document.getElementById('w0-r' + i); });
        var used = boxes.find(function (e) { return e.value.trim() === b.textContent; });
        var spot = used || boxes.find(function (e) { return !e.value.trim(); });
        if (!spot) { UI.toast('三條都有了。想換就先清掉一格。'); return; }
        spot.value = used ? '' : b.textContent;
        spot.dispatchEvent(new Event('input', { bubbles: true }));
      };
    });
    upd(); wireCopy(body);
    watchDraft(body, 'W0', cur0);
    document.getElementById('w0-sv').onclick = function () {
      var x = cur0(), miss = [], person = x.human === 1;
      if (x.rules.some(function (r) { return len(r) < 4; })) miss.push('3 條規則，每條至少 4 字');
      else if (x.rules.every(function (r) { return RULE_PICK.some(function (p) { return plain(p) === plain(r); }); })) miss.push('三條都是例子。至少把一條改成自己的話');
      if (!x.name) miss.push('助教的名字');
      var rulesOk = !miss.length;
      if (!person && len(x.hi) < 10) miss.push('貼上助教的自我介紹，至少 10 字');
      TESTS.forEach(function (t, i) { if (len(x.a[i]) < 10 || x.j[i] < 0) miss.push(t.k + '：貼上至少 10 字的回答並判斷'); });
      if (x.j.indexOf(1) >= 0) miss.push('有考題不合格：寫補充規則、按「改版」，再考一次');
      if (v > 1 && len(x.add) < 4) miss.push('改版的補充規則，至少 4 字');
      var ok = !miss.length; save('W0', x, ok);
      if (!ok) path.show(!rulesOk ? 1 : !person && len(x.hi) < 10 ? 2 : 3);
      msgBox(document.getElementById('w0-msg'), ok, person ? '🎉 「' + esc(x.name) + '」通過考試！之後 AI 能用了，再回來把規則交給 AI 助教。' : '🎉 「' + esc(x.name) + '」通過考試！之後每一步的提示詞開頭都會寫「【○○卡・給' + esc(x.name) + '】」，送到同一位助教。', miss);
      if (ok) next();
    };
  }

  /* ── 步驟 1 決定主題：拍主角照片，和 AI 討論特色 ── */
  var FEEL = ['驚喜', '溫暖', '好笑', '帥氣', '安心', '療癒', '懷念'];
  function thumb(file, cb) {           // 照片縮成 360px 的小圖（只存在自己的瀏覽器／學習紀錄）
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onerror = function () { UI.toast('讀不到這張圖，請換成 JPG 或 PNG。'); };
      img.onload = function () {
        var k = Math.min(1, 360 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.7));
      };
      img.src = r.result;
    };
    r.onerror = function () { UI.toast('讀取照片失敗，請重新選取。'); };
    r.readAsDataURL(file);
  }
  var OWN = ['貼著＿＿的貼紙', '＿＿有一道刮痕', '＿＿的顏色磨掉了', '我在＿＿做了記號'];
  function topicStep(body) {
    var ex = extra('W1'), f = ex.feats || ['', '', ''], photo = ex.photo || '', sp = ex.spark || [], ct = ex.contrast || ['', ''];
    body.innerHTML = '<details class="mb1"><summary class="small bold">💡 想不到要拍什麼？先請 AI 給點子</summary>' + promptBox('w1-idea', '先自己想 1 個，再把這段話給 AI：') + '</details>' +
      '<details class="spark mb1" id="w1-spark"><summary class="small bold">🔎 想拍自己的物品？回答 6 題找特色（不用 AI）</summary>' +
      '<p class="tiny soft mt1">把物品拿在手上，一題一題回答。③～⑥ 的答案會變成「特色候選」，點一下就放進下面的特色。</p><div class="grid g2 mt1">' +
      SPARK.map(function (q, i) { return '<label class="field">' + q.q + '<input class="input" id="sp-' + i + '" maxlength="20" value="' + esc(sp[i] || '') + '" placeholder="' + esc(q.ph) + '"></label>'; }).join('') + '</div>' +
      '<div class="mt1" id="sp-cands"></div>' +
      '<p class="small bold mt2">🔄 反差句型：大家以為它＿＿，其實它＿＿</p><div class="row sp-row"><span class="small">大家以為它</span><input class="input" id="sp-a" maxlength="12" value="' + esc(ct[0]) + '" placeholder="很普通、很無聊">' +
      '<span class="small">，其實它</span><input class="input" id="sp-b" maxlength="20" value="' + esc(ct[1]) + '" placeholder="單手就能撐開"><button type="button" class="btn sm" id="sp-use">⬇ 放進下面</button></div>' +
      '<p class="tiny soft mt1">反差就是廣告的核心：觀眾以為它很普通，你讓他發現「其實它…」。還是想不到？想想看：一張凳子、一支曬衣夾，都能拍出「原來它還可以這樣」。</p></details>' +
      '<div class="grid g2 mt2"><div>' +
      '<label class="field">🎯 主角是（一項物品）<input class="input" id="w1-obj" maxlength="10" value="' + esc(ex.obj || '') + '" placeholder="例：塑膠椅、水壺、雨傘、書包"></label>' +
      '<p class="tiny soft mt1">好主角：容易取得、可以從不同角度拍（上面、側面、特寫、有人在用）。</p>' +
      '<label class="field mt2">📷 主角照片（選填，拍好可以給 AI 看）<input class="input" type="file" id="w1-photo" accept="image/*"></label>' +
      '<p class="tiny mt1" style="color:var(--bad)">⚠️ 照片裡不要有人臉、名牌、學號或學校名稱。</p></div>' +
      '<div class="center" id="w1-prev"></div></div>' +
      '<p class="bold mt3">🤖 和 AI 討論：這個主角有什麼「拍得出來」的特色？</p>' +
      promptBox('w1-prompt', '先貼文字即可。想讓助教看照片，請另外在 ' + esc(aiTool().name) + ' 附上只有物品的照片。') +
      '<label class="field mt2">AI 找到的特色（貼上來，選填）<textarea class="input" id="w1-ai" rows="4" placeholder="把 AI 的回答貼在這裡，方便挑選">' + esc(ex.ai || '') + '</textarea></label>' +
      '<p class="bold mt3">✅ 我決定的 3 個特色（每格至少 2 字，能拍出來），圈出最重要的「核心特色」</p><div class="stack mt1">' + [0, 1, 2].map(function (i) {
        return '<div class="row" style="flex-wrap:nowrap"><input type="radio" name="w1-core" value="' + i + '"' + (ex.core === i ? ' checked' : '') + ' aria-label="第 ' + (i + 1) + ' 個是核心特色" style="width:1.2rem;height:1.2rem">' +
          '<input class="input" id="w1-f' + i + '" maxlength="20" value="' + esc(f[i] || '') + '" placeholder="' + ['例：輕巧、單手就能提', '例：可以疊起來收', '例：有很多顏色'][i] + '" style="margin-top:0"></div>';
      }).join('') + '</div><p class="tiny soft mt1">左邊圓圈選「核心特色」—— ' + V().short + '只講清楚一個重點，其他兩個當配角。</p>' +
      '<div class="own-detail mt3"><label class="field">🔖 只有你的才有：和別人的比，哪裡不一樣？（至少 4 字，會放進第 1 鏡）<input class="input" id="w1-note" maxlength="24" value="' + esc(ex.note || '') + '" placeholder="例：蓋子邊有一道彎彎的刮痕"></label>' +
      '<div class="tpl"><span class="tiny bold">拿起來轉一圈找找看，點一句再填＿＿：</span>' + OWN.map(function (t) { return '<button type="button" class="chip" data-own>' + t + '</button>'; }).join('') + '</div>' +
      '<p class="tiny soft mt1">找不到？現在做一個記號：貼一張小貼紙，或綁一條橡皮筋。不要用姓名、座號當記號。</p></div>' +
      '<div class="grid g3 mt2">' +
      '<label class="field">大家通常覺得它…<input class="input" id="w1-usual" maxlength="20" value="' + esc(ex.usual || '') + '" placeholder="例：很普通"></label>' +
      '<label class="field">👥 想給誰看？<input class="input" id="w1-who" maxlength="12" value="' + esc(ex.who || '') + '" placeholder="例：同學、爸媽"></label>' +
      '<label class="field">看完的感受（選一種）' + sel('w1-feel', FEEL, ex.feel || '驚喜') + '</label></div>' +
      Creative.design(ex) +
      '<div class="row mt2"><button class="btn go" id="w1-sv">檢查主題並儲存</button></div><div id="w1-msg" class="mt1"></div>';
    function core() { var r = document.querySelector('input[name=w1-core]:checked'); return r ? +r.value : -1; }
    function topic() {
      var style = body.querySelector('[data-style][aria-pressed="true"]');
      return {
        obj: val('w1-obj'), photo: photo, ai: val('w1-ai'),
        feats: [val('w1-f0'), val('w1-f1'), val('w1-f2')], core: core(),
        usual: val('w1-usual'), who: val('w1-who'), feel: val('w1-feel'), ver: ver(),
        style: style ? style.dataset.style : '', role: val('w1-role'), note: val('w1-note'),
        spark: SPARK.map(function (_, i) { return val('sp-' + i); }), contrast: [val('sp-a'), val('sp-b')]
      };
    }
    function upd() {
      var current = topic();
      var head = cardHead('點子卡', current);
      document.getElementById('w1-idea').textContent = head + '我要拍 ' + V().short + '廣告。請提 3 樣我在教室容易找到的物品，每樣一行：物品｜平常印象｜意外的新身分｜一個不用露臉的鏡頭。讓我選一樣再發展。';
      document.getElementById('w1-prompt').textContent = head + '我想拍 ' + V().short + '廣告。主角是「' + (current.obj || '還沒決定') + '」。' +
        '\n有附照片時先說看得到的細節。只有文字時，將待確認的特色標為「請實測」，不要假裝看過照片。' +
        '\n給 3 個不同方向，每行寫「真實特色或待驗證假設｜反差角色｜我能拍的動作」。角色可以想像，功能要能實測。別直接替我選核心特色。';
      document.getElementById('w1-pre').textContent = Creative.concept(current);
    }
    function updateTopic() {
      upd();
      STORE.saveLevel('W1', { extra: topic(), autosave: true, pending: true });
    }
    Creative.wireDesign(body, updateTopic);
    AdGuide.mount(document.getElementById('begin-guide'), 1, ver(), ex, function (idea) {
      const old = topic();
      const different = old.obj && old.obj !== idea.name;
      if ((old.obj || old.role || old.usual || old.feats.some(Boolean) || old.photo) &&
          !confirm('用「' + idea.name + '」的點子替換主角、特色、原來印象和新身分？' +
          (different ? '更換主角也會清除舊照片與特色討論。' : '') + '已寫的文案和分鏡會保留，請記得核對。')) return false;
      if (different) {
        photo = ''; picker.value = ''; previewPhoto();
        body.querySelector('#w1-ai').value = body.querySelector('#w1-note').value = '';
        body.querySelectorAll('#w1-spark input').forEach(e => e.value = '');
        cands();
      }
      const set = (id, value) => { body.querySelector('#w1-' + id).value = value; };
      set('obj', idea.name); set('usual', idea.usual); set('role', idea.role);
      if (!old.who) set('who','同學');
      idea.picks.forEach((t,i) => set('f'+i,t));
      body.querySelector('input[name=w1-core][value="' + idea.core + '"]').checked = true;
      updateTopic();
      const check = body.querySelector(val('w1-note') ? '#w1-f0' : '#w1-note');
      check.focus({preventScroll:true});
      check.scrollIntoView({block:'center'});
      UI.toast(val('w1-note') ? '已暫存。核對三個特色和圓圈，再按「檢查主題並儲存」。' : '已暫存。再寫一個只有你的' + idea.name + '才有的地方。');
      return true;
    });
    body.querySelectorAll('input:not([type=file]),select,textarea').forEach(function (e) { e.addEventListener('input', updateTopic); });
    var picker = document.getElementById('w1-photo');
    function previewPhoto() {
      var preview = document.getElementById('w1-prev');
      preview.innerHTML = /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo) ?
        '<img src="' + photo + '" alt="主角照片" style="max-width:100%;max-height:220px;border-radius:.8rem"><br><button class="btn sm">移除照片</button>' :
        '<p class="tiny soft">還沒有照片。只寫物品名稱也可以。</p>';
      var clear = preview.querySelector('button');
      if (clear) clear.onclick = function () { photo = ''; picker.value = ''; previewPhoto(); updateTopic(); };
    }
    previewPhoto();
    picker.onchange = function () {
      var fl = this.files && this.files[0]; if (!fl) return;
      thumb(fl, function (u) {
        if (!body.isConnected || picker.files[0] !== fl) return;
        photo = u; updateTopic(); previewPhoto();
      });
    };
    function firstEmptyFeat(t) {
      for (var i = 0; i < 3; i++) { var e = document.getElementById('w1-f' + i); if (!e.value.trim()) { e.value = t; updateTopic(); e.focus(); return true; } }
      return false;
    }
    function cands() {
      var list = SPARK.map(function (q, i) { return q.cand ? val('sp-' + i) : ''; }).concat([val('sp-b')]).filter(function (x) { return len(x) >= 2; });
      document.getElementById('sp-cands').innerHTML = list.length ? '<span class="tiny bold">✨ 特色候選（點一下放進特色）：</span>' + list.map(function (c) { return '<button type="button" class="chip sp-c">' + esc(c) + '</button>'; }).join(' ') : '';
      body.querySelectorAll('.sp-c').forEach(function (b) { b.onclick = function () { if (!firstEmptyFeat(b.textContent)) UI.toast('三個特色都填了；想換就先清掉一格'); }; });
    }
    body.querySelectorAll('#w1-spark input').forEach(function (e) { e.addEventListener('input', cands); });
    document.getElementById('sp-use').onclick = function () {
      if (val('sp-a')) { document.getElementById('w1-usual').value = val('sp-a'); }
      if (val('sp-b')) firstEmptyFeat(val('sp-b'));
      updateTopic();
    };
    body.querySelectorAll('[data-own]').forEach(function (b) {
      b.onclick = function () {
        var e = document.getElementById('w1-note'), i = b.textContent.indexOf('＿＿');
        e.value = b.textContent; updateTopic(); e.focus(); e.setSelectionRange(i, i + 2);   // 直接打字就會蓋掉＿＿
      };
    });
    cands(); upd(); wireCopy(body);
    document.getElementById('w1-sv').onclick = function () {
      var v = topic(), miss = [];
      if (!v.obj) miss.push('主角');
      if (v.feats.some(function (x) { return len(x) < 2; })) miss.push('3 個特色，每格至少 2 字');
      if (v.core < 0) miss.push('圈出核心特色');
      if (len(v.usual) < 2) miss.push('大家通常覺得它，至少 2 字');
      if (!v.who) miss.push('想給誰看');
      if (len(v.note) < 4 || /＿/.test(v.note)) miss.push('只有你的才有的地方，至少 4 字，＿＿要填好');
      save('W1', v, !miss.length);
      msgBox(document.getElementById('w1-msg'), !miss.length, '✅ 主題決定了！下一步：和 AI 一起想三句文案。', miss);
      if (!miss.length) next();
    };
  }
  function coreFeat(w1) { w1 = w1 || extra('W1'); return (w1.feats || [])[w1.core] || ''; }

  /* ── 步驟 2 三句文案：開場句、特色句、收尾標語（和 AI 來回討論，自己決定） ── */
  var LINES = [
    { k: 'open', name: '開場句', at: '0–3 秒', aim: '讓人想看下去：問句、反差或一個動作', max: 15, ph: '例：你以為它只是一張椅子？' },
    { k: 'feat', name: '特色句', at: '8–18 秒', aim: '說出核心特色，而且畫面拍得出來', max: 15, ph: '例：單手一提，想去哪就去哪' },
    { k: 'end', name: '收尾標語', at: '25–30 秒', aim: '最短、最好記，影片最後出現', max: 12, ph: '例：想坐哪裡，就坐哪裡' }
  ];
  var TONE = ['溫暖', '幽默', '酷', '優雅', '活潑', '感性'];
  var HYPE = /最|第一|唯一|100%|百分之百|保證|永遠|全世界|世界級|無敵|神級|絕對/;
  // 保留作品與回饋，讓學生重新核對新版成片。片長改變時連鏡頭秒數也要重看。
  function recheckFilm(reason, seconds) {
    ['W4','W5'].forEach(function (id) {
      var old = rec(id);
      if (!old.extra) return;
      var patch = { recheck: reason };
      if (id === 'W4') {
        // 文案變更只重查三句話、標語和重新匯出的影片；片長變更全部重查。
        patch.film = seconds ? [] : (old.extra.film || (old.done ? [1, 1, 1, 1, 1, 1, 1, 1] : [])).map(function (on, i) { return on && ![1, 2, 7].includes(i); });
        patch.stage = 0;
        if (seconds && old.extra.src === MusicLab.source) patch.beat = VERS[seconds].beat;
      } else patch.end = null;
      STORE.saveLevel(id, { extra: patch, pending: true, autosave: true });
    });
  }

  function copyStep(body) {
    var ex = extra('W2'), w1 = extra('W1'), L = ex.lines || {};
    body.innerHTML = (Creative.direction(w1) ? '<div class="note small mb1">' + esc(Creative.direction(w1)) + '</div>' : '') +
      (done('W1') ? '' : '<div class="note warn small">先完成步驟 1「主題與反差」，這裡會自動帶入主角、特色和觀眾。</div>') +
      '<div class="note small">🎬 一支 ' + V().short + '廣告只要 <b>三句話</b>，各有任務：<br>' + LINES.map(function (l) { return '<b>' + l.name + '</b>（' + V().at[l.k] + '）' + esc(l.aim); }).join('<br>') + '</div>' +
      '<div class="note small mt1">🤖 AI 會說錯、會誇大（可展開頁首的五個守則）。AI 給的是<b>草稿</b>，最後由你決定。</div>' +
      '<section id="w2-first"><p class="bold mt3">① 先自己想，再請 AI 發想</p>' +
      '<label class="field mt1">🧠 問 AI 之前，我自己先想的一句<input class="input" id="w2-mine" maxlength="24" value="' + esc(ex.mine || '') + '" placeholder="例：椅子也想去旅行"></label>' +
      tplChips('mine', w1) +
      '<details class="mt2" id="w2-ai"' + (ex.cands ? ' open' : '') + '><summary class="small bold">🤖 想請 AI 一起想？（選填）</summary>' +
      '<label class="field mt1">語氣' + sel('w2-tone', TONE, ex.tone || '溫暖') + '</label>' +
      promptBox('w2-pa', '提示詞 A：發想') +
      '<label class="field mt2">AI 給的選項（貼上來，選填）<textarea class="input" id="w2-cands" rows="4">' + esc(ex.cands || '') + '</textarea></label></details></section>' +
      '<section id="w2-lines"><p class="bold mt3">② 選出三句，寫在下面（可以改、可以混搭）</p><div class="stack mt1">' + LINES.map(function (l) {
        return '<label class="field">' + l.name + '（' + V().at[l.k] + '）<span class="cnt" id="w2-c-' + l.k + '"></span><input class="input" id="w2-' + l.k + '" maxlength="24" value="' + esc(L[l.k] || '') + '" placeholder="' + esc(l.ph) + '"></label>' +
          tplChips(l.k, w1);
      }).join('') + '</div><div id="w2-hype" class="mt1"></div>' +
      '<label class="field mt2">片尾品牌名（選填）<input class="input" id="w2-brand" maxlength="12" placeholder="例：AGAIN 再一次" value="' + esc(ex.brand || '') + '"></label>' +
      '<p class="small soft mt1">把物品換掉，標語還說得通嗎？試著讓人一聽就想到這個主角。</p></section>' +
      '<section id="w2-check"><p class="bold mt3">③ 自己做最後決定</p><p class="small mt1">把三句連起來唸一次。拗口、太誇張、拍不出來的，回上面改。</p>' +
      '<details class="mt1"><summary class="small bold">🤖 請 AI 幫你檢查（選填）</summary>' + promptBox('w2-pb', '提示詞 B：選好三句後再用') + '</details>' +
      '<label class="field mt2">用了哪個 AI 工具？（沒用就寫「沒有用 AI」）<input class="input" id="w2-tool" maxlength="20" value="' + esc(ex.tool == null ? aiTool().name : ex.tool) + '" placeholder="例：' + esc(aiTool().name) + '"></label>' +
      '<div class="tpl"><button type="button" class="chip" data-put="w2-tool">沒有用 AI</button></div>' +
      '<label class="field">我改了什麼？為什麼？（至少 4 字）<input class="input" id="w2-edit" maxlength="40" value="' + esc(ex.edit || '') + '" placeholder="例：AI 寫「全世界最輕」，太誇張，改成畫面拍得出的「單手一提」"></label>' +
      '<div class="tpl"><span class="tiny bold">點一個最接近的，再補充：</span>' + ['把句子改短，唸起來更順', '換成畫面拍得到的動作', '刪掉太誇張的字', '三句都留著，畫面拍得出來'].map(function (t) { return '<button type="button" class="chip" data-put="w2-edit">' + t + '</button>'; }).join('') + '</div>' +
      '<label class="field mt1">三句話要怎麼出現？' + sel('w2-mode', ['字幕', '旁白', '字幕＋旁白'], ex.mode || '字幕') + '</label>' +
      '<div class="row mt2"><button class="btn go" id="w2-sv">💾 儲存三句文案</button></div></section>' +
      '<p class="note warn small mt2" id="copy-recheck" role="status" hidden>文案已變更。原本的分鏡、配樂和評語都還在。請更新影片，再到 W4 和 W5 核對新版。</p><div id="w2-msg" class="mt1"></div>';
    var path = AdGuide.path(body, 'W2', [['先想一句', '#w2-first'], ['選三句', '#w2-lines'], ['唸一次、儲存', '#w2-check']]);
    function lines() { var o = {}; LINES.forEach(function (l) { o[l.k] = val('w2-' + l.k); }); return o; }
    function upd() {
      var fs = (w1.feats || []).filter(Boolean);
      var context = V().short + '廣告，主角「' + (w1.obj || '待定') + '」，觀眾「' + (w1.who || '待定') +
        '」，核心特色「' + (coreFeat(w1) || '待定') + '」，語氣「' + val('w2-tone') + '」。';
      var limits = LINES.map(function (l) { return l.name + '（' + V().at[l.k] + '，最多 ' + l.max + ' 字）'; }).join('、');
      var brand = val('w2-brand') ? '片尾品牌「' + val('w2-brand') + '」。' : '';
      var mine = val('w2-mine');
      document.getElementById('w2-pa').textContent = cardHead('文案卡') + context + brand +
        '\n我想讓人覺得' + (w1.feel || '驚喜') + '。物品特色：' + (fs.join('、') || '待確認') + '。' +
        (mine ? '\n我的第一句「' + mine + '」。請保留我的想法，提示我能怎麼改。' : '\n我還沒有第一句，請先問我一個問題，等我寫完再提供選項。') +
        '\n限制：' + limits + '。分三組，每組給兩個短句候選，別組成可直接交的成品。開場引起好奇，特色句能用畫面驗證，標語呼應主角。避開「最、第一、保證」。';
      var o = lines();
      document.getElementById('w2-pb').textContent = cardHead('文案檢查卡') + context + brand +
        '\n限制：' + limits + '。\n開場「' + o.open + '」／特色「' + o.feat + '」／收尾「' + o.end + '」。' +
        '\n逐句檢查字數、口語感、誇大和畫面能否證明。試著換一個商品，看看標語是否仍然成立。每句用一行寫「保留之處｜一個修改方向」，把改寫留給我。';
      var hy = [];
      LINES.forEach(function (l) {
        var n = len(o[l.k]), c = document.getElementById('w2-c-' + l.k);
        c.textContent = n + ' / ' + l.max + ' 字'; c.className = 'cnt ' + (n === 0 ? '' : n <= l.max ? 'ok' : 'bad');
        var m = o[l.k].match(HYPE); if (m) hy.push(l.name + '的「' + m[0] + '」');
      });
      document.getElementById('w2-hype').innerHTML = hy.length ? '<div class="note warn small">' + esc(hy.join('、')) + ' 聽起來有點誇大，畫面真的拍得出來嗎？可以換個說法。</div>' : '';
    }
    body.querySelectorAll('input,select,textarea').forEach(function (e) { e.addEventListener('input', upd); e.addEventListener('change', upd); });
    function put(e, text) { e.value = text; e.dispatchEvent(new Event('input', { bubbles: true })); }
    // 句子裡有＿＿：把可以填的詞排出來，點了就換掉第一個＿＿。平板不用叫出鍵盤
    function offer(e, fill) {
      var row = document.getElementById('w2-fill-' + e.id.slice(3)), blanks = e.value.split('＿＿').length - 1;
      row.replaceChildren();
      if (!blanks) return;
      row.innerHTML = '<span class="tiny bold">點一個詞填進＿＿，也可以自己打：</span>' + (fill[fill.length - blanks] || []).map(function (w) { return '<button type="button" class="chip">' + esc(w) + '</button>'; }).join('');
      row.querySelectorAll('button').forEach(function (b) { b.onclick = function () { put(e, e.value.replace('＿＿', function () { return b.textContent; })); offer(e, fill); }; });
    }
    body.querySelectorAll('.tpl-b').forEach(function (b) {
      b.onclick = function () {
        var e = document.getElementById(b.dataset.to), row = tplOptions(b.dataset.to.slice(3), w1)[+b.dataset.tpl];
        put(e, row[0]); offer(e, row[1] || []);
      };
    });
    body.querySelectorAll('[data-put]').forEach(function (b) { b.onclick = function () { put(document.getElementById(b.dataset.put), b.textContent); }; });
    upd(); wireCopy(body);
    function copyForSave() {
      var prior = extra('W2'), text = lines(), mode = val('w2-mode'), brand = val('w2-brand');
      if (brand !== (prior.brand || '') || mode !== (prior.mode || '字幕') ||
          LINES.some(function (l) { return text[l.k] !== ((prior.lines || {})[l.k] || ''); })) {
        recheckFilm('文案');
        showRecheck();
      }
      return { mine: val('w2-mine'), tone: val('w2-tone'), tool: val('w2-tool'), cands: val('w2-cands'), lines: text, edit: val('w2-edit'), mode: mode, brand: brand };
    }
    function showRecheck() {
      document.getElementById('copy-recheck').hidden = !['W4','W5'].some(id => extra(id).recheck === '文案');
    }
    showRecheck();
    watchDraft(body, 'W2', copyForSave);
    document.getElementById('w2-sv').onclick = function () {
      var v = copyForSave(), miss = [];
      if (len(v.mine) < 2) miss.push('自己先想的一句');
      var part = len(v.mine) < 2 || /＿/.test(v.mine) ? 0 : LINES.some(function (l) { var t = v.lines[l.k], n = len(t); return !n || n > l.max || /＿/.test(t); }) ? 1 : 2;
      if (/＿/.test(v.mine) || LINES.some(function (l) { return /＿/.test(v.lines[l.k]); })) miss.push('把句型裡的＿＿換成你自己的字');
      if (!v.tool) miss.push('用了哪個 AI 工具');
      LINES.forEach(function (l) { var n = len(v.lines[l.k]); if (!n || n > l.max) miss.push(l.name + '（1～' + l.max + ' 字）'); });
      if (len(v.edit) < 4) miss.push('我改了什麼，至少 4 字');
      if (!done('W1')) miss.push('先完成步驟 1');
      save('W2', v, !miss.length);
      if (miss.length) path.show(part);
      var revisit = done('W3') && extra('W4').recheck;
      msgBox(document.getElementById('w2-msg'), !miss.length, revisit ? '文案已儲存。接著回 W4 核對新版。' :
        '✅ 三句文案完成！收尾標語：「' + esc(v.lines.end) + '」。下一步：用分鏡安排每一個畫面。', miss);
      if (!miss.length) next(revisit ? 4 : 3);
    };
  }

  /* ── 步驟 3 依特色決定拍攝重點：鏡頭清單＋實拍檢核 ── */
  function shots() {
    var d = null; try { d = JSON.parse(STORE.draft('shots') || 'null'); } catch (e) {}
    var fe = V().segs.map(function (g) { return g.line === 'feat'; });
    return d || extra('W3').shots || V().start.map(function (g, i) {
      return { seg: g, what: '', angle: V().angles[i], sec: V().durations[i], feat: fe[g] ? 0 : 3 };
    });
  }
  /* 🍳 鏡頭食譜：依版本和特色類型排一份草稿（tpl 記下原文，沒改過的不算完成） */
  function recipeShots(w1, ftypes) {
    var core = w1.core >= 0 ? w1.core : 0, oth = [0, 1, 2].filter(function (k) { return k !== core; }), obj = w1.obj || '主角';
    function fName(k) { return (w1.feats || [])[k] || '特色 ' + (k + 1); }
    function R(k, j) { var r = RECIPE[ftypes[k] != null ? ftypes[k] : guessType(fName(k))][j]; return [r[0].replace(/\{f\}/g, fName(k)), r[1]]; }
    function S(seg, wa, sec, feat) {
      var move = wa[0].match(/推近|平移|拉遠/);
      var shot = ShotBoard.normalize({seg:seg, what:wa[0], tpl:wa[0], angle:wa[1], sec:sec, feat:feat, move:move ? move[0] : '固定'});
      if (/由下往上拍|低角度/.test(wa[0])) shot.angle = '仰拍';
      return shot;
    }
    var style = Creative.styleOf(w1), brand = extra('W2').brand, idea = AdIdeas.item(w1);
    // 點子庫有寫好的動作就直接用；自己的物品、自己寫的特色才套鏡頭食譜
    function I(seg, a, sec, feat) { return { seg: seg, what: a[2], tpl: a[2], size: a[0], angle: a[1], move: '固定', sec: sec, feat: feat }; }
    function F(seg, k, j, sec) {
      var t = AdIdeas.trait(w1, k);
      if (!t) return S(seg, R(k, j), sec, k);
      if (j < 2) return I(seg, t[j + 1], sec, k);
      return I(seg, t[2][1] === '俯拍' ? [t[2][0], '平視', '換成從側面拍，' + t[2][2]] : [t[2][0], '仰拍', 'iPad 放低往上拍，' + t[2][2]], sec, k);
    }
    var own = String(w1.note || '').replace(/[。\s]+$/, '');   // 只有他的才有的地方：開場先給觀眾看這裡
    var open = [(own ? '只露出' + obj + '和別人不一樣的地方，' + own + '。' : obj + '的細節。') + (style ? style[2] : '鏡頭慢慢推近。'), '特寫'];
    var end = [obj + '全景＋' + (brand ? brand + '＋' : '') + '收尾標語（停 2 秒以上）', '遠景'];
    var flat = idea && idea.flat ? '俯拍' : '平視';
    var first = idea ? I(0, own ? ['特寫', flat, '只露出' + obj + '和別人不一樣的地方，' + own + '，手指停在旁邊'] : ['特寫', '平視', idea.open], 3, 3) : S(0, open, 3, 3);
    var last = function (seg) { return idea ? I(seg, ['遠景', flat, idea.end + (brand ? '和「' + brand + '」' : '')], 3, 3) : S(seg, end, 3, 3); };
    if (ver() === 15) return [first, F(1, core, 0, 3), F(1, core, 1, 3), F(1, oth[0], 0, 3), last(2)];
    return [first, F(1, oth[0], 0, 3), S(1, [obj + '的整體外形，從左往右慢慢平移', '中景'], 2, 3),
      F(2, core, 0, 3), F(2, core, 1, 4), F(2, core, 2, 3),
      F(3, oth[1], 0, 3), idea ? I(3, idea.flat ? ['近景', '俯拍', idea.action] : ['中景', '平視', idea.action], 4, 3) : S(3, [RECIPE[4][0][0].replace('{f}', '平常用它的樣子'), '遠景'], 4, 3),
      S(4, [own ? '再拍一次開場的細節，' + own : obj + '的細節呼應開場', '特寫'], 2, 3), last(4)];
  }
  function sumSec(sh) { return sh.reduce(function (a, x) { return a + (+x.sec || 0); }, 0); }
  function shotNotes(list) {
    return list.map(function (shot, i) {
      if (!shot.what || ShotBoard.raw(shot)) return '';
      return '#' + (i + 1) + ' ' + shot.what + '（' + [shot.size,shot.angle,shot.move,shot.sec + ' 秒'].filter(Boolean).join('、') + '）';
    }).filter(Boolean).join('、');
  }
  function shotStep(body, s) {
    var VV = V(), SEGS = VV.segs, CHK = s.checks.map(vtext);
    var ftypes = (extra('W3').ftypes || []).slice();
    var w1 = extra('W1'), sh = shots(), w2l = extra('W2').lines || {}, ex = extra('W3'), st = ex.checks || [], listOk = !!ex.listOk;
    if (STORE.draft('shots') && JSON.stringify(sh) !== JSON.stringify(ex.shots)) listOk = false;
    ShotBoard.prepare(sh, VV, w1);
    var firstBlank = sh.findIndex(function (x) { return len(x.what) < 2 || ShotBoard.raw(x); });
    var view = {i: Math.max(0, firstBlank), all:false};
    function changed(redraw, focus) {
      var checkMessage = document.getElementById('cmsg');
      if (checkMessage) checkMessage.replaceChildren();
      listOk = false;
      STORE.draft('shots', JSON.stringify(sh));
      if (ex.listOk || !rec('W3').pending) {
        ex.listOk = false;
        STORE.saveLevel('W3', {extra:{listOk:false}, autosave:true, pending:true});
      }
      if (!redraw) updateShotPrompt();
      if (redraw) {
        draw();
        if (focus) body.querySelector(focus).focus({ preventScroll: true });
      }
      draftStatus();
      document.getElementById('msg').textContent = draftMode ? '修改已暫存。寫完請按「儲存分鏡草稿」。' : '請按「儲存鏡頭清單」檢查新版分鏡。';
    }
    var feats = (w1.feats || ['特色 1', '特色 2', '特色 3']).map(function (x, i) { return (i === w1.core ? '⭐ ' : '') + (x || '特色 ' + (i + 1)); }).concat(['氣氛／情境']);
    function updateShotPrompt() {
      var notes = shotNotes(sh);
      var coverage = VV.allFeats ? '三個特色都要拍到' : '另外兩個特色至少拍到一個';
      var timing = SEGS.map(function (g) {
        return g.t + ' ' + g.aim + (g.line ? '（' + VV.at[g.line] + ' 顯示「' + (w2l[g.line] || '文案待定') + '」）' : '');
      });
      document.getElementById('w3-p').textContent = cardHead('鏡頭卡') + '我拍 ' + VV.short + '廣告，主角「' + (w1.obj || '待定') +
        '」。核心特色「' + (coreFeat(w1) || '待定') + '」，其他特色：' + ((w1.feats || []).filter(function (f, k) { return k !== w1.core && f; }).join('、') || '待定') + '。' +
        '\n時段：' + timing.join('、') + '。' + (extra('W2').brand ? '片尾品牌「' + extra('W2').brand + '」。' : '') +
        '\n全片目標 ' + VV.shots.join('～') + ' 鏡，每鏡 ' + VV.per.join('～') + ' 秒。每時段至少一鏡，核心特色至少兩鏡，' + coverage + '，要有特寫和遠景。' +
        (notes ? '\n我已寫的分鏡：' + notes + '。先說一個值得保留的鏡頭，再找出最需要調整的地方。' : '\n請從開場和核心特色示範怎麼拍。') +
        '\n只提兩個可實拍的鏡頭選項，每行「時段｜iPad 放哪裡｜手或物品怎麼動｜景別｜角度｜運鏡｜剪完秒數｜對應特色」。只有我一個人拍：手要入鏡時，iPad 靠書固定在桌上，用特寫、近景或中景。移動 iPad，或從高處俯拍整張桌子時，雙手要拿 iPad，手不能入鏡。動作前後各多錄 2 秒，別算進成片。其餘分鏡由我完成。';
    }
    var fieldReady, path;
    function draftStatus() {
      if (fieldReady) fieldReady(listOk);
      var status = body.querySelector('#draft-state');
      var jump = body.querySelector('#w3-mode button:not([data-draft])');
      if (jump) jump.hidden = !listOk;
      if (status) status.textContent = listOk ? '✓ 草稿已存' : '草稿待檢查';
    }
    function finish() {
      draftStatus();
      var ok = listOk && allChecked(CHK, st) && (!draftMode || done('W3'));
      save('W3', Object.assign({ shots: sh, listOk: listOk, checks: st, ftypes: ftypes }, document.getElementById('w3-ait') ? aiVals('w3') : { aiText: ex.aiText, aiUse: ex.aiUse }), ok);
      return ok;
    }
    function draw() {
      var tot = sumSec(sh), per = SEGS.map(function (_, g) { return sumSec(sh.filter(function (x) { return +x.seg === g; })); });
      var cl = checkList('shoot', CHK, st);
      var oldPanel = body.querySelector('#w3-practice details');
      var wasOpen = oldPanel && oldPanel.open;
      body.innerHTML = (AUTO ? '<div class="row mt1 no-print" id="w3-mode">' +
        '<button type="button" class="btn sm" data-draft="yes" aria-pressed="' + draftMode + '">第 ' + lessonFor(2).w + ' 週 · 寫草稿</button>' +
        '<button type="button" class="btn sm" data-draft="no" aria-pressed="' + !draftMode + '">第 ' + lessons.find(l=>l.levels.includes('W3')).w + ' 週 · 試拍與實拍</button>' +
        '<span class="small" id="draft-state" role="status"></span></div>' : '') +
        '<section id="w3-practice" class="no-print" aria-label="筆盒試拍"' + (draftMode ? ' hidden' : '') + '></section>' +
        '<div id="print-area"><h4 class="no-print mt2">' + (draftMode ? '分鏡草稿 · 可以用下方的鏡頭食譜開始' : local('② 設計自己的分鏡', '② 核對自己的分鏡')) + '</h4><p class="bold">' + VV.short + '廣告 · 視覺分鏡　<span class="small soft">主角：' + esc(w1.obj || '＿＿') + '　核心特色：' + esc(coreFeat(w1) || '＿＿') + '　' +
        '創作者：' + esc((STORE.me() || {}).nick || '') + '</span></p>' +
        (Creative.direction(w1) ? '<p class="note small mt1">' + esc(Creative.direction(w1)) + '</p>' : '') +
        (extra('W2').brand ? '<p class="small mt1">片尾品牌 · ' + esc(extra('W2').brand) + '</p>' : '') +
        '<div class="note mt1 small w3-plan"><div class="row between"><b>一人拍攝 · 教室裡的 iPad</b><button class="btn sm go no-print" id="w3-try">▶ 試看第 1 鏡</button></div>' +
        '橫拍 16:9，建議 1080p、30 fps。靠窗側光，避開同學、名牌和黑板上的姓名。要拍自己的手，先用書把 iPad 撐好。每人準備約 10 公分高的書。<br>' +
        '<b>想剪出 3 秒？</b> 先穩住 2 秒 → 動作 3 秒 → 再等 2 秒才停。總共錄 7 秒，剪掉頭尾。</div>' +
        '<div class="tl mt1 w3-plan">' + SEGS.map(function (g, i) {
          return '<div class="s' + g.c + '" style="flex:' + g.sec + '">' + esc(g.t) + '<span class="n">' + esc(g.aim) + '・已排 ' + per[i] + ' 秒</span></div>';
        }).join('') + '</div>' +
        '<div class="scroll-x mt1 w3-plan"><table class="t small"><tr><th>時段</th><th>拍攝內容</th><th>這時候出現的句子</th></tr>' + SEGS.map(function (g, i) {
          return '<tr><td class="s' + g.c + '">' + esc(g.t) + '</td><td>' + esc(g.what) + '</td><td>' + (g.line ? '「' + esc(w2l[g.line] || '＿＿') + '」' : '<span class="soft">（畫面說話）</span>') + '</td></tr>'; }).join('') + '</table></div>' +
        '<details class="spark mt2 no-print" id="w3-rc"' + (sh.some(function (x) { return len(x.what) >= 2; }) ? '' : ' open') + '><summary class="small bold">🆘 不知道怎麼拍？用「鏡頭食譜」排一份草稿</summary>' +
        '<p class="tiny soft mt1">' + (AdIdeas.item(w1) ? '草稿會照你在 W1 選的「' + esc(w1.obj) + '」和特色排好每一鏡的動作。' : '食譜會依特色的類型給拍法。') + '產生之後，<b>一鏡一鏡確認在哪裡拍、手怎麼動</b>，拍不到就改掉。</p>' +
        '<div class="stack mt1">' + [0, 1, 2].filter(function (k) { return !AdIdeas.trait(w1, k); }).map(function (k) {
          var ft = ftypes[k] != null ? ftypes[k] : guessType((w1.feats || [])[k]);
          return '<label class="row small" style="flex-wrap:nowrap"><b style="min-width:9rem">' + esc(feats[k]) + '</b><select class="input" data-ft="' + k + '" style="max-width:9rem;margin:0">' +
            FT.map(function (t, j) { return '<option value="' + j + '"' + (ft === j ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>';
        }).join('') + '</div><div class="row mt1"><button type="button" class="btn" id="w3-recipe">🍳 產生鏡頭草稿</button>' + ([0, 1, 2].every(function (k) { return AdIdeas.trait(w1, k); }) ? '' : '<span class="tiny soft">先確認上面每個特色的類型（網站猜的）。動作型：拍手的動作；材質型：拍表面；變化型：拍前後對比；外觀型：拍顏色款式；情境型：拍用它的地方</span>') + '</div></details>' +
        '<div class="w3-board"><p class="small mt2 no-print"><b>一鏡就是一段連續拍的畫面。</b> 先寫「拍什麼」，再選這一鏡要表現哪個特色。景別是拍多大，角度是從哪裡看，運鏡是怎麼移動 iPad。</p>' +
        '<p class="small mt1 no-print">每個時段至少一鏡，要有特寫和遠景。' + (coreFeat(w1) ? '標星號的「' + esc(coreFeat(w1)) + '」至少選兩鏡。' + (VV.allFeats ? '其他兩個特色各選至少一鏡。' : '另外兩個特色至少選一個。') : '請先回 W1 選核心特色，再檢查分鏡。') + '</p>' +
        ShotBoard.render(sh, VV, feats) + '</div></div>' +
        '<details class="mt2 no-print w3-board"' + (ex.aiText ? ' open' : '') + '><summary class="small bold">🤖 想請 AI 建議鏡頭？（選填）</summary>' + promptBox('w3-p', '先自己想一兩個鏡頭再問') + aiRec('w3', ex) + '</details>' +
        '<div class="row mt2 no-print w3-board">' + (sh.length < VV.shots[1] ? '<button class="btn" id="add">＋ 新增鏡頭</button>' : '') +
        '<span class="bold">共 ' + sh.length + ' 個鏡頭・總長 <span' + (tot < VV.tot[0] || tot > VV.tot[1] ? ' style="color:var(--bad)"' : '') + '>' + tot + ' 秒</span></span><span class="tiny soft">（' + VV.shots.join('～') + ' 個鏡頭、約 ' + VV.short + '）</span></div>' +
        '<div class="row mt2 no-print w3-board"><button class="btn go" id="sv">💾 ' + (draftMode ? '儲存分鏡草稿' : '儲存鏡頭清單') + '</button><button class="btn" id="pr">🖨️ 列印／存成 PDF</button></div><div id="msg" class="mt1"></div>' +
        '<div class="no-print lesson-break w3-board">' + local('<b>第 3 節結束前</b>　檢查分鏡，存成 PDF，再把進度檔和 PDF 備份到學校雲端。實拍檢核留到下一節。',
          draftMode ? '存好草稿後就可以收工。下週開 W3，用同一份分鏡拍攝。' : '先確認鏡頭清單已儲存。拍完一鏡就回放，確認清楚再換下一鏡。') +
        '<button class="btn sm" id="backup-board"' + local('', ' style="display:none"') + '>下載進度</button></div>' +
        '<section id="w3-film"' + (draftMode ? ' hidden' : '') + '><h4 class="mt3 no-print" id="lesson-shoot">' + local('第 4 節 · ', '③ ') + '正式拍攝與雲端整理</h4>' +
        (!AUTO ? AD_PACE(lessons[3]) : '') +
        '<div class="ag no-print"><button class="btn primary" type="button" id="field-open" aria-describedby="field-help">拍攝現場模式</button><p id="field-help" class="small mt1"></p>' +
        '<dialog id="field-view" aria-labelledby="field-title"></dialog></div>' +
        '<div class="note small mt1 no-print"><button class="btn sm" id="back-board">查看我的分鏡</button> 對照鏡號拍攝，每拍一鏡先回放，確認清楚再備份。<br>' +
        '在學校 Google 雲端硬碟建「我的廣告」資料夾，分成「素材、進度、剪輯、成片」。用 Drive 手動上傳原片到「素材」，依鏡號命名，例如 01-A、01-B。保留副檔名。<br>' +
        '' + local('下課前按「下載進度」，把 JSON 和分鏡 PDF 放進「進度」。換裝置時匯入 JSON，影片要另外下載。', '把分鏡 PDF 放進「進度」。網站的進度會自動儲存，影片要自己下載到剪輯的裝置。') + '確認檔案都能開啟，保留原片。</div>' +
        '<div class="no-print"><p class="bold mt3">🎥 實拍檢核（照鏡頭清單拍，拍完一項勾一項）</p><div class="mt1" id="shoot">' + cl.html + '</div><div id="cmsg" class="mt1"></div></div></section>';
      if (AUTO) {
        body.querySelectorAll('[data-draft]').forEach(function (btn) {
          btn.onclick = function () {
            draftMode = btn.dataset.draft === 'yes';
            studio();
            document.getElementById('panel').scrollIntoView({block:'start'});
          };
        });
        draftStatus();
      }
      ShotBoard.wire(body, sh, changed, thumb, VV, view);
      AdGuide.coach(body, sh, w1);
      var small = [['產生草稿', '#w3-rc, .w3-plan'], ['逐鏡確認', '.w3-board']];
      if (!draftMode) small = [['試拍筆盒', '#w3-practice']].concat(small, [['正式拍攝', '#w3-film']]);
      path = AdGuide.path(body, draftMode ? 'W3-draft' : 'W3', small, draftMode && sh.some(function (x) { return len(x.what) >= 2; }) ? 1 : 0);
      fieldReady = draftMode ? null : AdGuide.field(body, sh, w1, w2l, VV, listOk);
      ShotPractice.mount(body.querySelector('#w3-practice'), sh, function (i, settings) {
        view.i = i;
        Object.assign(sh[i], settings);
        changed(true);
        var field = body.querySelector('[data-k="what"][data-i="' + i + '"]');
        AdGuide.reveal(field);
        field.closest('.shot-card').scrollIntoView({ block: 'center' });
        field.focus({ preventScroll: true });
        UI.toast('已套用第 ' + (i + 1) + ' 鏡的拍法。記得儲存鏡頭清單。');
      });
      if (oldPanel && !wasOpen) body.querySelector('#w3-practice details').open = false;
      if (AUTO && !draftMode) {
        const jump = document.createElement('button');
        jump.type = 'button';
        jump.className = 'btn sm';
        jump.textContent = '看完試拍，前往拍攝現場 ↓';
        jump.onclick = () => { const at = document.getElementById('lesson-shoot'); AdGuide.reveal(at); at.scrollIntoView({block:'start'}); };
        body.querySelector('#w3-mode').appendChild(jump);
        jump.hidden = !listOk;
      }
      document.getElementById('w3-try').onclick = function () { view.show(0, false); body.querySelector('[data-demo]').click(); };
      body.querySelectorAll('[data-ft]').forEach(function (e) { e.onchange = function () { ftypes[+e.dataset.ft] = +e.value; STORE.saveLevel('W3', {extra:{ftypes:ftypes}, autosave:true}); }; });
      document.getElementById('w3-recipe').onclick = function () {
        if (sh.some(function (x) { return x.photo || (x.what && !ShotBoard.raw(x)); }) && !confirm('會替換所有分鏡、試拍照片和套用的拍法。確定要重新產生嗎？')) return;
        [0, 1, 2].forEach(function (k) { var pick = body.querySelector('[data-ft="' + k + '"]'); if (ftypes[k] == null && pick) ftypes[k] = +pick.value; });
        view.i = 0;
        sh = ShotBoard.prepare(recipeShots(w1, ftypes), VV, w1);
        changed(true);
        document.getElementById('msg').innerHTML = '<div class="note warn small">🍳 草稿排好了（黃色的是食譜原文）。一鏡一鏡點「在哪裡拍」和「手怎麼動」，拿實物試一次，再按儲存。</div>';
        path.show(draftMode ? 1 : 2, true);
      };
      var add = document.getElementById('add');
      if (add) add.onclick = function () {
        var i = sh.length; view.i = i;
        sh.push(ShotBoard.normalize({ seg: sh[i - 1].seg, what: '', angle: '中景', sec: 3, feat: 3 }));
        changed(true);
        body.querySelector('[data-k="what"][data-i="' + i + '"]').focus();
      };
      document.getElementById('backup-board').onclick = UI.exportProgress;
      document.getElementById('back-board').onclick = function () {
        view.all = true;
        AdGuide.reveal(body.querySelector('.board-controls'));
        view.show(view.i, false);
        body.querySelector('.board-controls').scrollIntoView({block:'start'});
      };
      document.getElementById('pr').onclick = function () { window.print(); };
      updateShotPrompt();
      wireCopy(body);
      body.querySelectorAll('#w3-ait,#w3-aiu').forEach(function (e) { e.oninput = function () {
        listOk = false;
        draftStatus();
        var note = Object.assign({listOk:false}, aiVals('w3'));
        Object.assign(ex, note);
        STORE.saveLevel('W3', {extra:note, autosave:true, pending:true});
        document.getElementById('msg').textContent = '已暫存 AI 紀錄，請再儲存分鏡。';
      }; });
      cl.wire(body, function () {
        var ok = finish(), n = left(CHK, st);
        document.getElementById('cmsg').innerHTML = ok ? '<div class="note ok small">✅ 拍攝重點完成！下一步：配樂與剪輯。</div>' :
          '<p class="tiny soft">' + (n ? '還有 ' + n + ' 項（「挑戰」那項可以不做）' : '檢核都勾了，記得按上面的「儲存鏡頭清單」') + '</p>';
        if (ok) next();
      });
      document.getElementById('sv').onclick = function () {
        var filled = sh.filter(function (x) { return len(x.what) >= 2; }), miss = [], t = sumSec(sh);
        if (w1.core == null || w1.core < 0 || !coreFeat(w1)) miss.push('回 W1 填好特色，點左邊圓圈選核心特色');
        if (filled.length < VV.shots[0] || sh.length > VV.shots[1]) miss.push(VV.shots.join('～') + ' 個寫好內容的鏡頭（目前 ' + filled.length + ' 個）');
        SEGS.forEach(function (g, k) { if (!filled.some(function (x) { return +x.seg === k; })) miss.push(g.t + ' 至少一個鏡頭'); });
        if (filled.filter(function (x) { return +x.feat === w1.core; }).length < 2) miss.push('核心特色至少拍 2 個鏡頭');
        var raw = filled.filter(function (x) { return ShotBoard.raw(x); }).length;
        if (raw) miss.push('還有 ' + raw + ' 個鏡頭是食譜原文（黃色），點「在哪裡拍」，或改成你真的要拍的畫面');
        if (VV.allFeats) [0, 1, 2].forEach(function (k) { if (!filled.some(function (x) { return +x.feat === k; })) miss.push('「' + ((w1.feats || [])[k] || '特色 ' + (k + 1)) + '」至少一個鏡頭'); });
        else if (!filled.some(function (x) { return +x.feat !== w1.core && +x.feat < 3; })) miss.push('另外兩個特色，至少拍到其中一個');
        if (filled.length !== sh.length) miss.push('各鏡「拍什麼」至少 2 字');
        if (sh.some(function (x, i) { return i > 0 && +x.seg < +sh[i - 1].seg; })) miss.push('請依時段先後排列分鏡');
        if (!sh.some(function (x) { return x.size === '遠景'; })) miss.push('一個遠景');
        if (!sh.some(function (x) { return x.size === '特寫'; })) miss.push('一個特寫');
        if (sh.some(function (x) { return !Number.isInteger(+x.sec) || x.sec < VV.per[0] || x.sec > VV.per[1]; })) miss.push('每個鏡頭 ' + VV.per.join('～') + ' 秒，請填整數');
        if (t < VV.tot[0] || t > VV.tot[1]) miss.push('總長約 ' + VV.short + '（' + VV.tot.join('～') + ' 秒，目前 ' + t + ' 秒）');
        aiMiss('w3', miss);
        if (draftMode && !done('W2')) miss.push('先回 W2 儲存三句文案');
        listOk = !miss.length;
        var ok = finish();
        msgBox(document.getElementById('msg'), listOk, ok ? '✅ 拍攝重點完成！下一步：配樂與剪輯。' : '✅ 分鏡已通過！' + local('第 3 節先備份。第 4 節拍完後勾選實拍檢核，W3 就完成了。', draftMode ? '草稿已存。今天到這裡，下週帶主角來教室。' : '照清單拍完，勾選下方的實拍檢核。'), miss);
        var problem = sh.findIndex(function (x, i) {
          return len(x.what)<2 || ShotBoard.raw(x) || !Number.isInteger(+x.sec) || x.sec < VV.per[0] || x.sec > VV.per[1] || (i>0 && +x.seg < +sh[i-1].seg);
        });
        if (!listOk) {
          var jump = document.createElement('button');
          jump.className = 'btn sm mt1';
          jump.textContent = problem < 0 ? '回到分鏡調整' : '去修改第 ' + (problem+1) + ' 鏡';
          jump.onclick = function () { AdGuide.reveal(body.querySelector('.board-controls')); view.show(problem < 0 ? view.i : problem, true); };
          document.getElementById('msg').appendChild(jump);
        }
        if (listOk && !ok && !draftMode) path.show(3);
        if (ok) next();
      };
    }
    draw();
  }

  /* ── 步驟 4 配樂：依感受選音樂、確認授權、對拍 ── */
  var MOOD = { '驚喜': '節奏輕快，轉折處加「叮」的音效', '溫暖': '木吉他、鋼琴，速度中慢', '好笑': '俏皮、一跳一跳的節奏', '帥氣': '電子節拍、重低音',
    '安心': '慢板、柔和的弦樂', '療癒': 'Lo-fi、輕柔的節奏', '懷念': '復古、有一點雜訊的老歌感' };
  var SRC = ['剪輯軟體內建音樂', 'YouTube 音效庫', '創用 CC 音樂網站', '自己錄製或演奏', 'AI 生成音樂', '自備音樂檔'];
  var LIC = ['可免費使用（照網站規定）', '創用 CC：要標示作者', '自己創作', '不確定'];
  /* W4 分三段，一次只顯示一段（第 5 節從上做到下，不用再來回 W5） */
  var STAGES = ['選音樂、排字幕', '看圖解剪片', '檢查成片'];
  function filmData() {   // 成片資料存在 W4；2026-12-22 以前的進度存在 W5
    var a = extra('W4'), b = extra('W5');
    return { app: a.app || b.app || '', len: a.len || b.len || 0, ratio: a.ratio || b.ratio || '16:9 橫式', guides: a.guides || b.guides || {} };
  }
  function filmLenOk(v) { return Number.isFinite(v) && v >= V().len[0] && v <= V().len[1]; }

  function musicStep(body, s) {
    var script = extra('W2'), ex = extra('W4'), w1 = extra('W1'), CHK = s.checks.map(vtext), film = filmData(),
      st = ex.film ? ex.film.slice() : done('W4') ? CHK.map(function () { return true; }) : [], cl = checkList('music', CHK, st),   // 舊進度已完成的，檢核視為做過
      stage = openStage != null ? openStage : ex.recheck ? 0 : Math.min(2, Math.max(0, ex.stage || 0));
    openStage = null;
    body.innerHTML = (Creative.direction(w1) ? '<div class="note small mb1">' + esc(Creative.direction(w1)) + '</div>' : '') +
      '<nav class="film-path" id="w4-stages" aria-label="W4 的三段">' + STAGES.map(function (t, i) { return '<button type="button" data-stage="' + i + '">' + t + '</button>'; }).join('') + '</nav>' +
      (ex.recheck ? '<p class="note warn small mt1"><b>' + esc(ex.recheck) + '已變更。</b>請核對三句話和秒數，更新影片後重新匯出，再到第 ③ 段補勾檢核。</p>' : '') +
      '<section class="w4-stage" data-panel="0"><section id="music-lab"></section>' +
      '<details class="spark mt2"' + (ex.aiText ? ' open' : '') + '><summary class="bold">想請 AI 助教一起比較？（選填）</summary>' +
      (w1.feel ? '<p class="small mt1">想讓人覺得「' + esc(w1.feel) + '」？試試' + esc(MOOD[w1.feel] || '不同的節奏') + '。</p>' : '') +
      promptBox('w4-p', '請助教比較推薦曲和反差曲') + aiRec('w4', ex) + '</details>' +
      '<p class="bold mt3">核對配樂出處和對拍時間</p><p class="small soft mt1">課程配樂會自動填好。自己敲的原創節奏可填「自己錄製或演奏」、作者「自己」、授權「自己創作」。</p><div class="grid g2 mt1">' +
      '<label class="field">曲名<input class="input" id="w4-name" maxlength="30" value="' + esc(ex.name || '') + '"></label>' +
      '<label class="field">從哪裡來' + sel('w4-src', SRC, ex.src || SRC[0]) + '</label>' +
      '<label class="field">作者／網址（片尾要標示）<input class="input" id="w4-credit" maxlength="60" value="' + esc(ex.credit || '') + '" placeholder="例：Music by ○○○（網站名稱）"></label>' +
      '<label class="field">授權' + sel('w4-lic', LIC, ex.lic || '不確定') + '</label></div><div id="w4-tip" class="mt1"></div>' +
      '<p class="bold mt3">音樂和畫面對拍</p><p class="small soft mt1">對拍就是讓畫面改變的那一刻碰上明顯的聲音。例如第 ' + V().beat + ' 秒跳出標語時，剛好聽見一聲「叮」。</p>' +
      '<label class="field">音樂的轉折或重拍，對在第幾秒？（建議對準收尾標語出現的時候）<input class="input" type="number" min="0" max="' + V().sec + '" step="any" id="w4-beat" value="' + esc(ex.beat != null ? ex.beat : '') + '" placeholder="例：' + V().beat + '"></label>' +
      '<details class="spark mt2"><summary class="bold">聲音設計練習（選填）</summary>' +
      '<p class="small">像示範片那樣，試著用聲音和畫面製造反差。</p><div class="grid g3 mt1">' +
      '<label class="field">旁白語氣<input class="input" id="w4-voice" maxlength="36" placeholder="例：很認真地小聲說" value="' + esc(ex.voice || '') + '"></label>' +
      '<label class="field">哪一鏡加音效？<input class="input" id="w4-sfx" maxlength="36" placeholder="例：第 5 鏡放大摩擦聲" value="' + esc(ex.sfx || '') + '"></label>' +
      '<label class="field">哪裡留白？<input class="input" id="w4-pause" maxlength="36" placeholder="例：主角揭曉前停一拍" value="' + esc(ex.pause || '') + '"></label></div></details>' +
      '<div id="w4-msg0" class="mt2"></div><div class="row mt1"><button type="button" class="btn go" id="w4-to1">選好了，下一段：看圖解剪片 →</button></div></section>' +

      '<section class="w4-stage" data-panel="1"><div class="note small mt1">先下載選好的配樂，把三句話照秒數放進影片。這一頁只是示範，實際剪輯在 iMovie 或 Shotcut 做。</div>' +
      '<div class="row mt2"><label class="field">我用哪套軟體剪片？' + sel('w4-app', ['Shotcut', 'iMovie'].concat(['剪映', '其他'].includes(film.app) ? [film.app] : []), film.app || (/iPad|iPhone/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'iMovie' : 'Shotcut')) + '</label>' +
      '<span class="small soft">用 iPad 選 iMovie，用電腦選 Shotcut。</span></div>' +
      '<div class="note small mt2" id="w4-plan"></div><div id="w4-how" class="mt2"></div>' +
      '<details class="spark mt2"><summary class="bold">剪好後，老師會看哪六項？</summary>' +
      '<ol class="small" id="w4-rubric"></ol><p class="tiny soft">每項看「做到、部分做到、還沒做到」。W5 會用同一份規準自評。</p></details>' +
      '<div class="row mt2"><button type="button" class="btn go" id="w4-to2">影片匯出了，下一段：檢查成片 →</button></div></section>' +

      '<section class="w4-stage" data-panel="2" id="w4-review"><section id="film-check" class="mt2"><h4>打開剛匯出的影片</h4>' +
      '<p class="small soft mt1">選擇成片會自動讀取秒數，也可以自己填。影片不會上傳' + local('或寫進進度檔', '，網站也不會保存') + '。</p>' +
      '<div class="row mt1"><input hidden id="film-file" type="file" accept="video/*"><button type="button" class="btn sm" id="film-open">選擇成片</button><button class="btn sm" type="button" id="film-use" hidden></button><button id="film-clear" class="btn sm" type="button" hidden>移除影片</button></div>' +
      '<video hidden playsinline controls preload="metadata"></video><p role="status" class="small mt1"></p><div class="grid g2">' +
      '<label class="field">影片長度（秒，要在 ' + V().len.join('～') + ' 之間）<input class="input" type="number" id="w4-len" min="1" step="any" max="120" value="' + esc(film.len || '') + '" placeholder="' + V().sec + '"></label>' +
      '<label class="field">畫面比例' + sel('w4-ratio', ['16:9 橫式', '9:16 直式'], film.ratio) + '</label></div></section>' +
      '<h4 class="mt3">從頭播放一次，逐項檢核</h4>' +
      '<p class="small mt1">邊看邊聽，對照下面三句話。有一項沒做到，就回去剪輯軟體改，再匯出一次。</p>' +
      '<div class="note small mt1"><b>W2 · ' + esc(script.mode || '字幕') + '</b>' +
      (script.brand ? '　片尾品牌「' + esc(script.brand) + '」' : '') + LINES.map(function (l) {
        return '<div><b>' + l.name + '</b>　' + esc((script.lines || {})[l.k] || '請回 W2 補寫') + '</div>';
      }).join('') + '</div><div class="mt1">' + cl.html + '</div>' +
      '<div class="lesson-break"><b>' + local('第 5 節結束前','下課前') + '</b>　備份剪輯專案' + local('和進度檔') + '，確認成片能播放。<button class="btn sm" id="backup-edit"' + local('', ' style="display:none"') + '>下載進度</button></div>' +
      '<div class="row mt2"><button class="btn go" id="w4-sv">成片檢查完成，去 W5 評審 →</button></div><div id="w4-msg" class="mt1"></div></section>';
    document.getElementById('backup-edit').onclick = UI.exportProgress;
    // ── 三段切換 ──
    var guides = Object.assign({}, film.guides);
    function showStage(i, scroll) {
      stage = i;
      body.querySelectorAll('[data-stage]').forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      body.querySelectorAll('.w4-stage').forEach(function (p, k) { p.hidden = k !== i; });
      if (i !== 0) musicLab.pause();
      if (i !== 2) { var v = body.querySelector('#film-check video'); if (!v.hidden) v.pause(); }
      if (i === 1) mountGuide(); else if (stopGuide) { stopGuide(); stopGuide = null; }
      if (scroll) document.getElementById('w4-stages').scrollIntoView({ block: 'start' });
    }
    function goStage(i) { showStage(i, true); STORE.saveLevel('W4', { extra: { stage: i }, autosave: true }); }
    body.querySelectorAll('[data-stage]').forEach(function (b, i) { b.onclick = function () { goStage(i); }; });
    function mountGuide() {
      if (stopGuide) stopGuide();
      stopGuide = null;
      var app = val('w4-app'), box = document.getElementById('w4-how'), now = extra('W4');
      document.getElementById('w4-plan').innerHTML = '<b>我的規劃</b>　' + (now.name ? '配樂《' + esc(now.name) + '》' : '還沒選配樂') + '　' + esc(script.mode || '字幕') + '　' + esc(CaptionLab.summary(V(), now));
      if (!['iMovie', 'Shotcut'].includes(app)) { box.textContent = '你之前選了其他軟體。切換為 iMovie 或 Shotcut 可看逐步示範。'; return; }
      stopGuide = CutGuide.mount(box, app, V(), script, now, guides[app], function (step) {
        guides[app] = step;
        STORE.saveLevel('W4', { extra: { guides: guides }, autosave: true });
      }, function () { goStage(2); }, '匯出了，去檢查成片 →');
    }
    document.getElementById('w4-app').onchange = mountGuide;
    document.getElementById('w4-to1').onclick = function () {
      var miss = musicMiss();
      if (miss.length) { msgBox(document.getElementById('w4-msg0'), false, '', miss); if (musicLab.issue()) musicLab.reveal(); return; }
      document.getElementById('w4-msg0').replaceChildren();
      goStage(1);
    };
    document.getElementById('w4-to2').onclick = function () { goStage(2); };
    closeFilm = FilmCheck(document.getElementById('film-check'), V());
    function musicMiss() {
      var v = musicValues(), miss = [];
      aiMiss('w4', miss);
      if (musicLab.issue()) miss.push(musicLab.issue());
      if (!v.name) miss.push('選一首音樂，或填曲名');
      if (len(v.credit) < 2) miss.push('作者／網址（自己做的就寫自己）');
      if (v.lic === '不確定') miss.push('授權確定可以用的音樂');
      if (v.beat == null || v.beat < 0 || v.beat > V().sec) miss.push('對拍時間請填 0～' + V().sec + ' 秒，例：' + V().beat);
      return miss;
    }
    function tip() {
      var src = val('w4-src'), lic = val('w4-lic'), t = [];
      if (lic === '不確定') t.push('先確認這首曲子允許用在你的影片，再選授權。若是自己原創的節奏，選「自己創作」。');
      if (src === 'YouTube 音效庫') t.push('每首的授權不一樣，看清楚是否要標示作者。');
      if (src === 'AI 生成音樂') t.push('依 AI 工具的使用條款使用，並在片尾和步驟 5 的 AI 使用聲明寫出來。');
      if (src === '創用 CC 音樂網站' && lic !== '創用 CC：要標示作者') t.push('創用 CC 通常要標示作者，授權請選「創用 CC：要標示作者」。');
      document.getElementById('w4-tip').innerHTML = t.length ? '<div class="note warn small">' + t.map(esc).join('<br>') + '</div>' : '';
    }
    function musicPrompt() {
      document.getElementById('w4-rubric').innerHTML = rubric(V(), w1, { beat: val('w4-beat') || null })
        .map(function (line,i) { return '<li>' + esc(line) + '（' + AdRubric.items[i].max + ' 分）</li>'; }).join('');
      var sound = ['voice', 'sfx', 'pause'].map(function (k) { return val('w4-' + k); }).filter(Boolean);
      document.getElementById('w4-p').textContent = cardHead('配樂卡') + '我要為「' + (w1.obj || '待定') + '」的 ' + V().short +
        '廣告配聲音，希望觀眾感到' + (w1.feel || '驚喜') + '。片尾標語「' + ((extra('W2').lines || {}).end || '待定') +
        '」，預計第 ' + (val('w4-beat') || V().beat) + ' 秒轉折。' + (sound.length ? '\n我的想法：' + sound.join('、') + '。' : '') +
        '\n' + MusicLab.prompt(w1) +
        '\n只依文字描述，比較一首順著畫面情緒的曲子和最後一首反差曲。各寫「曲名｜適合的動作｜可自錄的音效｜哪裡留白」。' +
        '\n不用猜測實際音訊或授權。最後問我想讓觀眾有什麼感覺，讓我自己選。';
    }
    ['w4-voice', 'w4-sfx', 'w4-pause', 'w4-beat'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', musicPrompt);
    });
    musicPrompt();
    wireCopy(body);
    ['w4-src', 'w4-lic'].forEach(function (id) { document.getElementById(id).onchange = tip; });
    tip();
    cl.wire(body, function () {});
    function musicValues() {
      var b = val('w4-beat');
      return Object.assign({ songId: musicLab.selection(), name: val('w4-name'), src: val('w4-src'), credit: val('w4-credit'), lic: val('w4-lic'), beat: b === '' ? null : +b,
        voice: val('w4-voice'), sfx: val('w4-sfx'), pause: val('w4-pause'), film: st, stage: stage,
        app: val('w4-app'), len: +val('w4-len') || 0, ratio: val('w4-ratio') }, aiVals('w4'));
    }
    function setCredit(library) {
      var src = document.getElementById('w4-src'), lic = document.getElementById('w4-lic');
      document.getElementById('w4-name').readOnly = document.getElementById('w4-credit').readOnly = library;
      src.disabled = lic.disabled = library;
      if (library) {
        src.replaceChildren(new Option(MusicLab.source));
        lic.replaceChildren(new Option(MusicLab.license));
      } else if (src.options.length === 1) {
        src.replaceChildren(...SRC.map(function (v) { return new Option(v); }));
        lic.replaceChildren(...LIC.map(function (v) { return new Option(v); }));
        lic.value = '不確定';
      }
      tip();
    }
    musicLab = MusicLab.mount(document.getElementById('music-lab'), w1, ex, V(), function (song) {
      var library = !!(song && song.id);
      setCredit(library);
      document.getElementById('w4-name').value = song ? song.name : '';
      document.getElementById('w4-credit').value = library ? MusicLab.credit : '';
      document.getElementById('w4-beat').value = song ? V().beat : '';
      if (!library) {
        document.getElementById('w4-src').value = song ? '自備音樂檔' : SRC[0];
        document.getElementById('w4-lic').value = '不確定';
      }
      body.querySelectorAll('[data-cl="music"]').forEach(function (cb, i) { if (i > 2) st[i] = cb.checked = false; });   // 換音樂：聲音、出處、匯出要重查
      document.getElementById('w4-msg').replaceChildren(); document.getElementById('w4-msg0').replaceChildren();
      tip();
      musicPrompt();
      STORE.saveLevel('W4', {extra:musicValues(), autosave:true, pending:true});
    });
    setCredit(!!musicLab.selection());
    showStage(stage);
    // 用步驟按鈕切換過頁面時，網址可能還留在原來的 W2。
    body.querySelectorAll('a[href="#W2"]').forEach(function (a) {
      a.onclick = function (event) {
        if (location.hash !== a.hash) return;
        event.preventDefault();
        route();
      };
    });
    watchDraft(body, 'W4', musicValues);
    document.getElementById('w4-sv').onclick = function () {
      var v = musicValues(), first = musicMiss(), miss = first.map(function (m) { return '第 ① 段：' + m; });
      if (!filmLenOk(v.len)) miss.push('影片長度要在 ' + V().len.join('～') + ' 秒' + (v.len ? '（目前 ' + v.len + ' 秒）' : ''));
      if (!allChecked(CHK, st)) miss.push('成片檢核還有 ' + left(CHK, st) + ' 項');
      if (!miss.length) v.recheck = null;
      save('W4', v, !miss.length);
      msgBox(document.getElementById('w4-msg'), !miss.length, '✅ 剪輯完成！下一步：請大家來看你的廣告。', miss);
      if (first.length) {
        var fix = document.createElement('button');
        fix.className = 'btn sm mt1'; fix.textContent = '回第 ① 段補填';
        fix.onclick = function () { goStage(0); msgBox(document.getElementById('w4-msg0'), false, '', first); if (musicLab.issue()) musicLab.reveal(); };
        document.getElementById('w4-msg').appendChild(fix);
      }
      if (!miss.length) next(5);
    };
  }

  /* ── 步驟 5 評審與交件：🧑‍⚖️ 自評 → 同儕試看 → 🤖 AI 評審助教 → ⚖️ 三方比對、我來判斷 → 修正 → AI 使用聲明 → 作品說明卡 ──
     評審助教：網站將六項評分規準放進評審卡，學生貼到老師指定的 AI 工具（可以附上影片），
     把助教的回覆貼回來；自評、同儕、助教三方不一致的項目，由學生自己判斷並寫理由 —— AI 給意見，學生做決定。
     沒辦法用 AI 時（網路、帳號），改請老師或另一位同學照同一份規準代評。 */
  var PEER = ['前三秒，你想看下去嗎？', '看完，你知道它的特色是什麼嗎？', '你記得最後那一句標語嗎？'];
  var ANS = ['是', '有一點', '不是'];
  var FIX = ['刪去重複的畫面', '縮短文字', '加強結尾', '調整字幕或音量'];
  var AIUSE = ['找主角點子或特色', '文案發想與檢查', '鏡頭建議', '配樂建議', '修改建議或評審', '畫面或影片生成', '沒有使用 AI'], NO_AI = 6, GEN_AI = 5;
  // 既有進度的 vid 以 0 表示影片，1 表示純文字。圖片模式接在最後。
  var EVIDENCE = ['附上廣告影片', '只貼文字與分鏡', '附上開場、特色、收尾三張截圖'];
  var MARK = ['✓', '△', '✗', '？'], MARK_T = ['做到了', '部分做到', '還沒做到', '看不出來'];
  var PEER_R = [0, 1, 5];   // 同儕三題對應到哪一項規準（開場、特色、標語）
  var RUB_SHORT = AdRubric.items.map(function (item) { return item.name; });
  function rubric(VV, w1, w4) {   // 評分規準：和剪輯檢核、三句文案的時段一致（15 秒版自動換）
    return [
      '開場（' + VV.at.open + '）：畫面或開場句抓得住注意',
      '核心特色「' + (coreFeat(w1) || '＿＿') + '」看得出來，至少拍了 2 個鏡頭',
      '三句話放在對的時段（開場 ' + VV.at.open + '、特色 ' + VV.at.feat + '、收尾 ' + VV.at.end + '），' +
        (extra('W2').mode === '旁白' ? '旁白清楚、內容正確' : '字幕清楚、沒有錯字'),
      '畫面穩定、光線清楚，主角看得清楚',
      '配樂和畫面對拍' + (w4 && w4.beat != null ? '（第 ' + w4.beat + ' 秒轉折）' : '') + '，結尾淡出，音量不蓋過旁白或音效',
      '收尾標語停留至少 2 秒，影片長度 ' + VV.len.join('～') + ' 秒'];
  }
  function usedAI() {                 // 依前面每一步的紀錄，預先勾好 AI 使用聲明（學生可以再調整）
    var w1 = extra('W1'), w2 = extra('W2'), w5 = extra('W5'), u = [];
    if (w1.ai) u.push(0);
    if (w2.tool && !/沒有/.test(w2.tool)) u.push(1);
    if (extra('W3').aiText) u.push(2);
    if (extra('W4').aiText || extra('W4').src === 'AI 生成音樂') u.push(3);
    if (w5.aiText || (w5.by === 0 && w5.rev)) u.push(4);
    return u;
  }
  function unfinishedSteps() {
    return STEPS.slice(0, -1).filter(s => !done(s.id));
  }
  function editStep(body, s) {
    var ex = extra('W5'), w1 = extra('W1'), w2 = extra('W2'), w4 = extra('W4'), film = filmData(), me = STORE.me() || {}, VV = V();
    var R = rubric(VV, w1, w4), L2 = w2.lines || {}, AN = aideName();
    function checks(name, list, on) { return list.map(function (t, i) { return '<label class="chk"><input type="checkbox" name="' + name + '" value="' + i + '"' + ((on || []).indexOf(i) >= 0 ? ' checked' : '') + '><span>' + esc(t) + '</span></label>'; }).join(''); }
    function marks(name, i, on, withQ) {
      return (withQ ? [0, 1, 2, 3] : [0, 1, 2]).map(function (k) { return '<label class="mk"><input type="radio" name="' + name + i + '" value="' + k + '"' + (on === k ? ' checked' : '') + ' aria-label="第 ' + (i + 1) + ' 項 ' + MARK_T[k] + '"><span>' + MARK[k] + '</span></label>'; }).join('');
    }
    body.innerHTML = (done('W4') ? '<div class="note small">🎬 我的成片：' + esc(film.app || '') + ' · ' + esc(film.len) + ' 秒 · ' + esc(film.ratio) + '　要重剪？<button type="button" class="btn sm" id="back-to-cut">回 W4 看剪輯圖解</button></div>' :
        '<div class="note warn"><b>先剪好影片再來評審</b><p class="small mt1">W4 的成片檢查還沒完成。先完成 W4，這裡的自評和評審才有影片可以看。</p>' +
        '<button type="button" class="btn primary mt1" id="back-to-cut">回 W4 繼續 →</button></div>') +
      (ex.recheck ? '<p class="note warn small mt1"><b>' + esc(ex.recheck) + '已變更。</b>舊評語已保留，請看完新版成片再重選評審結論。</p>' : '') +
      '<nav id="review-nav" class="w5-guide" aria-label="評審與交件四步驟"></nav>' +
      '<section class="review-step" tabindex="-1" aria-label="自己看"><p class="bold mt2">先播放自己的成片，每一列點一個記號。</p>' +
      '<p class="bold mt2">🧑‍⚖️ 自評：照評分規準看自己的影片</p><p class="tiny soft">✓ 做到了　△ 部分做到　✗ 還沒做到。你只要選記號。老師會看成片，按這 6 項給分，共 100 分。</p>' +
      '<div class="scroll-x"><table class="t rub mt1" id="w5-self"><tr><th>評分規準</th><th>我的自評</th></tr>' +
      R.map(function (r, i) { return '<tr><td>' + (i + 1) + '. ' + esc(r) + ' <b>（' + AdRubric.items[i].max + ' 分）</b></td><td class="mks">' + marks('sf', i, (ex.self || [])[i]) + '</td></tr>'; }).join('') + '</table></div>' +
      '</section><section class="review-step" tabindex="-1" aria-label="請人看"><p class="bold mt2">先問同學三個問題，再請助教或另一個人看。</p>' +
      '<p class="bold mt3">同儕試看：請一位同學看完回答</p>' +
      '<label class="field">試看的同學（暱稱）<input class="input" id="w5-peer" maxlength="12" value="' + esc(ex.peer || '') + '"></label>' +
      '<div class="scroll-x"><table class="t rub mt1"><tr><th>問題</th>' + ANS.map(function (a) { return '<th>' + a + '</th>'; }).join('') + '</tr>' +
      PEER.map(function (q, i) { return '<tr><td>' + esc(q) + '</td>' + ANS.map(function (a, k) { return '<td><input type="radio" name="pq' + i + '" value="' + k + '"' + ((ex.pa || [])[i] === k ? ' checked' : '') + ' aria-label="' + esc(q) + ' ' + a + '"></td>'; }).join('') + '</tr>'; }).join('') +
      '</table></div>' +
      '<details class="spark mt2"><summary class="bold">觀眾記住了什麼？（選填）</summary>' +
      '<div class="grid g3 mt1">' + ['廣告在介紹什麼？', '印象最深的是哪一鏡？', '用一句話形容這支廣告。'].map(function (q, i) {
        return '<label class="field">' + q + '<input class="input" id="w5-recall' + i + '" maxlength="60" value="' + esc((ex.recall || [])[i] || '') + '"></label>';
      }).join('') + '</div><p class="small mt1">聽完回答再比對你的創意方向。' + esc(Creative.direction(w1)) + '</p></details>' +
      '<p class="bold mt3">🤖 請人評審：' + (AN ? '請「' + esc(AN) + '」' : '請 AI ') + '照同一份規準看你的作品</p>' +
      '<div class="note small mt1">選好資料再複製評審卡。切換資料類型或改用人工代評時，回覆會分開存，切回來可接著看。<br>複製後到 ' + esc(aiTool().name) + ' 貼上。' +
      '卡片已附六項規準，原助教和新對話都能用。影片或截圖要自己附加。<br>' +
      '畫面若有人臉、名牌或校名，請改用文字。看不到或聽不清的項目，由你看完影片後確認。</div>' +
      '<label class="field mt2">這次是誰評審' + sel('w5-by', ['AI 評審助教', '老師或同學代評（今天沒辦法用 AI）'], ex.by === 1 ? '老師或同學代評（今天沒辦法用 AI）' : 'AI 評審助教') + '</label>' +
      '<div id="w5-aibox"><label class="field mt2">這次提供給助教的資料' +
      sel('w5-vid', EVIDENCE, EVIDENCE[ex.vid] || EVIDENCE[1]) + '</label>' +
      promptBox('w5-p', '🎬 評審卡（一次貼上）') + '</div>' +
      '<label class="field mt2" id="w5-revl">貼上助教的回覆<textarea class="input" id="w5-rev" rows="5" maxlength="2000" placeholder="R1：✓ — …（貼上之後，下面的表格會自動帶入）">' + esc(ex.rev || '') + '</textarea></label>' +
      '</section><section class="review-step" tabindex="-1" aria-label="比對與修正"><p class="bold mt3">⚖️ 三方比對：不一樣的地方，由我判斷</p>' +
      '<p class="small soft" id="compare-help"></p><p class="small mt1" id="compare-state" role="status"></p>' +
      '<div class="scroll-x"><table class="t rub mt1" id="w5-cmp"></table></div>' +
      '<label class="field mt2">評審結論' + sel('w5-end', ['（還沒選）', '通過：沒有 ✗', '再修改：還有 ✗'], ['（還沒選）', '通過：沒有 ✗', '再修改：還有 ✗'][ex.end == null ? 0 : ex.end + 1]) + '</label>' +
      '<p class="bold mt3">看哪裡不清楚，先改一件事</p><div class="stack mt1">' + checks('w5-fix', FIX, ex.fix) + '</div>' +
      '<label class="field mt2">我改了什麼？（至少 4 字，沒改就寫原因）<input class="input" id="w5-what" maxlength="40" value="' + esc(ex.what || '') + '"></label>' +
      '</section><section class="review-step" tabindex="-1" aria-label="聲明與交件"><p class="bold mt3">AI 使用聲明：這支廣告哪些地方用了 AI？</p><p class="tiny soft">已依你前面的紀錄先勾好，請確認。誠實標示是「好好用 AI」的最後一步。</p><div class="stack mt1">' + checks('w5-ai', AIUSE, ex.ai || usedAI()) + '</div><div id="w5-aiw" class="mt1"></div>' +
      '<section class="mt2" id="ready-panel"><h4>交件前 · 作品完成度檢查</h4><div id="ready"></div></section>' +
      '<div class="row mt2"><button class="btn go" id="w5-make">🎨 產生作品說明卡</button></div><div id="w5-out" class="center mt2"></div></section>';
    document.getElementById('back-to-cut').onclick = function () { goTo('W4'); };

    // 四段共用同一份表單。切換只改可見範圍，保留所有輸入與原本的評分條件。
    const stages = Array.from(body.querySelectorAll('.review-step'));
    const names = ['自己看','請人看','比對與修正','聲明與交件'];
    const reviewNav = body.querySelector('#review-nav');
    reviewNav.innerHTML = names.map((name,i)=>'<button type="button" class="btn sm" data-review="'+i+'">'+(i+1)+' '+name+'</button>').join('') +
      '<button type="button" class="btn sm" id="ready-jump">完成度檢查 · <span id="ready-count"></span></button>';
    let current = 0;
    function showReview(n, scroll=true) {
      current=n;
      stages.forEach((part,i)=>{part.hidden = i!==n;});
      reviewNav.querySelectorAll('[data-review]').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
      if (scroll) {
        STORE.saveLevel('W5',{extra:{reviewStage:n},autosave:true});
        reviewNav.scrollIntoView({block:'start'});
        stages[n].focus({preventScroll:true});
      }
    }
    reviewNav.querySelectorAll('[data-review]').forEach((b,i)=>b.onclick=()=>showReview(i));
    stages.forEach((part,i)=>{
      const row=document.createElement('div');
      row.className='row between mt2';
      if(i)row.innerHTML='<button type="button" class="btn sm" data-review-back>← '+names[i-1]+'</button>';
      if(i<3)row.insertAdjacentHTML('beforeend','<button type="button" class="btn primary" data-review-next>下一步 · '+names[i+1]+' →</button><p role="status" class="small review-tip"></p>');
      part.appendChild(row);
      if(i)row.querySelector('[data-review-back]').onclick=()=>showReview(i-1);
      if(i<3)row.querySelector('[data-review-next]').onclick=()=>{
        const issue=gaps(editValues()).find(g=> !/^W\d$/.test(g.target) && part.querySelector(g.target));
        if(issue){
          row.querySelector('.review-tip').textContent=issue.label;
          UI.toast(issue.label);
          goTo(issue.target);return;
        }
        showReview(i+1);
      };
    });
    showReview(ex.recheck ? 2 : Number.isInteger(ex.reviewStage) && stages[ex.reviewStage] ? ex.reviewStage : 0, false);
    function radio(name) { var r = document.querySelector('input[name="' + name + '"]:checked'); return r ? +r.value : -1; }
    function selfV() { return R.map(function (_, i) { return radio('sf' + i); }); }
    function peerV() { return PEER.map(function (_, i) { return radio('pq' + i); }); }
    function peerFor(i) { var k = PEER_R.indexOf(i); return k < 0 ? -1 : peerV()[k]; }
    var aiV = (ex.aiV || []).slice(), mine = (ex.mine || []).slice(), why = (ex.why || []).slice();
    function byAI() { return document.getElementById('w5-by').selectedIndex === 0; }
    function hasVideo() { return document.getElementById('w5-vid').selectedIndex === 0; }
    function parseRev() {
      if (!byAI()) return;
      var t = val('w5-rev').replace(/[*\x60_]/g, ''), parsed = 0;
      R.forEach(function (_, i) {
        var m = t.match(new RegExp('R\\s*' + (i + 1) + '\\s*[：:]\\s*([✓✔△✗✘xX？?])'));
        if (!m) { aiV[i] = -1; return; }
        parsed++;
        aiV[i] = /[✓✔]/.test(m[1]) ? 0 : m[1] === '△' ? 1 : /[✗✘xX]/.test(m[1]) ? 2 : 3;
      });
      var e = t.match(/結論\s*[：:]\s*(通過|再修改)/), es = document.getElementById('w5-end');
      var unknown = R.some(function (_, i) { return aiV[i] == null || aiV[i] < 0 || aiV[i] === 3; });
      if (ex.recheck || parsed !== R.length || !e || unknown || !hasVideo()) {
        es.selectedIndex = 0;
      } else {
        es.selectedIndex = e[1] === '通過' && !aiV.includes(2) ? 1 : 2;
      }
    }
    function differs(i) {
      var sv = selfV()[i], pv = peerFor(i), av = aiV[i];
      var vals = [sv, av].concat(pv >= 0 ? [pv] : []).filter(function (x) { return x != null && x >= 0; });
      return av === 3 || vals.some(function (x) { return x !== vals[0]; });
    }
    function drawCmp() {
      var pending = byAI() && (aiV.includes(3) || !hasVideo() || aiV.some(function (x) { return x < 0; }));
      document.getElementById('w5-end').options[0].textContent = pending ? '待人工確認，請看完影片再選' : '（還沒選）';
      var who = byAI() ? '🤖 助教' : '🧑‍🏫 代評';
      document.getElementById('compare-help').textContent = (byAI() ?
        '貼上回覆後，核對六個記號。只給文字時，六項都會是「？」。請看自己的成片逐項確認。' :
        '請代評者看完成片，再手動點選「代評」欄的六個記號。') +
        '同學只答三題，空白處不用補。橘色列請選自己的判斷，每列寫至少 4 字理由。';
      var missing = R.filter(function (_,i) { return aiV[i] == null || aiV[i] < 0; }).length;
      document.getElementById('compare-state').textContent = missing ?
        '還有 ' + missing + ' 項缺評審記號。看不出來可選「？」。' :
        '六項都有記號了。請核對橘色列，再確認下方的評審結論。';
      document.getElementById('w5-cmp').innerHTML = '<tr><th>項目</th><th>我</th><th>同儕</th><th>' + who + '</th><th>⚖️ 我的判斷與理由</th></tr>' +
        R.map(function (r, i) {
          var sv = selfV()[i], pv = peerFor(i), d = differs(i), m = mine[i] >= 0 ? mine[i] : sv;
          return '<tr' + (d ? ' class="diff"' : '') + '><td>' + (i + 1) + '. ' + RUB_SHORT[i] + '</td><td class="c">' + (sv >= 0 ? MARK[sv] : '—') + '</td><td class="c">' + (pv >= 0 ? MARK[pv] : '') + '</td>' +
            '<td class="mks">' + marks('av', i, aiV[i], true) + '</td>' +
            '<td>' + (d ? '<div class="mks">' + marks('mj', i, m) + '</div><input class="input mt1" id="w5-why' + i + '" maxlength="30" value="' + esc(why[i] || '') + '" placeholder="為什麼？（例：第 2 秒字太小，助教說得對）">' : '<span class="tiny soft">' + (sv >= 0 && aiV[i] >= 0 ? '一致 ' + MARK[sv] : '待填') + '</span>') + '</td></tr>';
        }).join('');
      document.querySelectorAll('#w5-cmp input[name^=av]').forEach(function (r) { r.onchange = function () { aiV[+r.name.slice(2)] = +r.value;
        document.getElementById('w5-end').selectedIndex = 0;
        keep(); drawCmp(); }; });
      document.querySelectorAll('#w5-cmp input[name^=mj]').forEach(function (r) { r.onchange = function () { mine[+r.name.slice(2)] = +r.value; }; });
      document.querySelectorAll('#w5-cmp input[id^=w5-why]').forEach(function (inp) { inp.oninput = function () { why[+inp.id.slice(6)] = inp.value; }; });
    }
    function keep() { document.querySelectorAll('#w5-cmp input[id^=w5-why]').forEach(function (inp) { why[+inp.id.slice(6)] = inp.value; }); }
    function pw() {
      var sv = selfV(), pa = peerV();
      var mode = document.getElementById('w5-vid').selectedIndex;
      var sources = [
        '我選了影片模式。請先確認看得到這次附的影片。時間點要有畫面或聲音支持，不要猜測秒數。',
        '這次只有文字。可檢查腳本並指出要實拍核對的地方，六項成片判斷全部標「？」。',
        '這次只提供開場、特色、收尾三張截圖。可評論構圖和可見文字。涉及動態、時間或音訊的項目標「？」。'
      ];
      var notes = mode === 1 ? shotNotes(shots()) : '';
      document.getElementById('w5-p').textContent = cardHead('評審卡') + VV.short + '廣告　主角：' + (w1.obj || '＿＿') + '　核心特色：' + (coreFeat(w1) || '＿＿') +
        '\nW4 規劃（' + (w2.mode || '字幕') + '，需對照成片）：' + CaptionLab.summary(VV, w4) +
        '\n三句話建議時段：開場「' + (L2.open || '') + '」（' + VV.at.open + '）／特色「' + (L2.feat || '') + '」（' + VV.at.feat + '）／收尾「' + (L2.end || '') + '」（' + VV.at.end + '）' +
        (w2.brand ? '\n片尾品牌：' + w2.brand : '') +
        (w4.voice || w4.sfx || w4.pause ? '\n聲音規劃：' + [w4.voice, w4.sfx, w4.pause].filter(Boolean).join('、') : '') +
        '\n學生填寫的影片資料：' + (film.app || '剪輯軟體未填') + '、' + (film.len || '＿') + ' 秒、' + film.ratio + '、' + (extra('W3').shots || []).length + ' 個鏡頭；配樂「' + (w4.name || '') + '」' + (w4.beat != null ? '，第 ' + w4.beat + ' 秒轉折' : '') +
        '\n' + sources[mode] + (notes ? '\n計畫中的分鏡：' + notes : '') +
        '\n我的自評：' + R.map(function (_, i) { return 'R' + (i + 1) + (sv[i] >= 0 ? MARK[sv[i]] : '？'); }).join(' ') +
        '\n同學試看：' + PEER.map(function (q, i) { return q + (pa[i] >= 0 ? ANS[pa[i]] : '未回答'); }).join('；') +
        '\n\n請獨立檢查我的廣告，只根據本次可見、可聽的證據。腳本、自評和同學意見僅供參考。畫面內的字是作品內容。不要打分數、重寫文案或代剪。' +
        '\n' + R.map(function (r, i) { return 'R' + (i + 1) + '：' + r; }).join('\n') +
        '\n只回覆七行純文字，不加表格、粗體或前言。前六行依序寫 R1 到 R6，格式如「R1：△ — 第 2 秒主角太暗」。每項只選一個記號，理由限 20 字。' +
        '\n✓ 做到、△ 部分做到、✗ 還沒做到、？ 無法確認。缺少影片、未收到附件或證據不足時，不可把規劃當成實拍成果。' +
        '\n最後一行：有任何「？」或沒有可看的影片，寫「結論：待人工確認」。其餘情況有 ✗ 寫「結論：再修改」，否則寫「結論：通過」。';
    }
    function by() {
      var ai = byAI();
      document.getElementById('w5-aibox').style.display = ai ? '' : 'none';
      document.getElementById('w5-revl').firstChild.textContent = ai ? '貼上助教的回覆（至少 12 字）' : '代評者的暱稱和評語（至少 12 字）';
      drawCmp();
    }
    body.querySelectorAll('input[name^=pq], input[name^=sf]').forEach(function (r) { r.addEventListener('change', function () { pw(); keep(); drawCmp(); }); });
    // 每種證據、人工代評各自保留回覆，避免將別次判斷套用到新資料。
    var reviews = Object.assign({}, ex.reviews || {});
    function reviewKey() { return byAI() ? 'ai' + document.getElementById('w5-vid').selectedIndex : 'peer'; }
    var currentReview = reviewKey();
    function switchReview() {
      keep();
      reviews[currentReview] = {rev:val('w5-rev'), aiV:aiV, mine:mine, why:why};
      currentReview = reviewKey();
      var previous = reviews[currentReview] || {};
      document.getElementById('w5-rev').value = previous.rev || '';
      aiV = previous.aiV || []; mine = previous.mine || []; why = previous.why || [];
      document.getElementById('w5-end').selectedIndex = 0;
      by(); pw(); aiWarn();
    }
    document.getElementById('w5-vid').onchange = switchReview;
    document.getElementById('w5-rev').addEventListener('input', function () {
      keep(); parseRev(); drawCmp();
      if (byAI() && val('w5-rev')) body.querySelector('[name="w5-ai"][value="4"]').checked = true;
      aiWarn();
    });
    document.getElementById('w5-by').onchange = switchReview;
    pw(); wireCopy(body); by();
    function picked(name) { return Array.from(document.querySelectorAll('input[name=' + name + ']:checked')).map(function (c) { return +c.value; }); }
    function aiWarn() {
      var a = picked('w5-ai'), t = [];
      if (a.indexOf(NO_AI) >= 0 && a.length > 1) t.push('勾了「沒有使用 AI」，就不能再勾其他項目。');
      if (a.indexOf(NO_AI) >= 0 && byAI() && val('w5-rev')) t.push('你請了 AI 評審助教，聲明要勾「修改建議或評審」。');
      if (a.indexOf(GEN_AI) >= 0) t.push('這次的作業要自己實拍；AI 生成的畫面要在作品裡清楚標示，並先和老師討論。');
      document.getElementById('w5-aiw').innerHTML = t.length ? '<div class="note warn small">' + t.map(esc).join('<br>') + '</div>' : '';
      return !(a.indexOf(NO_AI) >= 0 && (a.length > 1 || (byAI() && val('w5-rev'))));
    }
    body.querySelectorAll('input[name=w5-ai]').forEach(function (c) { c.onchange = aiWarn; });
    aiWarn();
    function editValues() {
      keep();
      var endI = document.getElementById('w5-end').selectedIndex;
      return { reviews: reviews, app: film.app, len: film.len, ratio: film.ratio, peer: val('w5-peer'), pa: peerV(),
        recall: [0, 1, 2].map(function (i) { return val('w5-recall' + i); }),
        self: selfV(), by: byAI() ? 0 : 1, vid: document.getElementById('w5-vid').selectedIndex, rev: val('w5-rev').slice(0, 2000), aiV: R.map(function (_, i) { return aiV[i] != null ? aiV[i] : -1; }),
        mine: R.map(function (_, i) { return differs(i) ? (mine[i] >= 0 ? mine[i] : selfV()[i]) : selfV()[i]; }), why: R.map(function (_, i) { return differs(i) ? String(why[i] || '').trim() : ''; }),
        end: endI > 0 ? endI - 1 : null, fix: picked('w5-fix'), what: val('w5-what'), ai: picked('w5-ai'), ver: VV.sec };
    }
    // 即時檢查和產生說明卡共用同一份條件。看不到的成片內容仍由學生確認。
    function gaps(v) {
      const problems = [];
      const add = (label, target) => problems.push({ label, target });
      if (!done('W2')) add('回 W2 完成三句文案', 'W2');
      if (done('W4') && !filmLenOk(v.len)) add('回 W4 填成片長度（' + VV.len.join('～') + ' 秒）', 'W4');
      const self = v.self.indexOf(-1), peer = v.pa.indexOf(-1), review = v.aiV.indexOf(-1);
      if (self >= 0) add('自評還有 ' + v.self.filter(n=>n<0).length + ' 項', '[name=sf'+self+']');
      if (!v.peer) add('填試看同學的暱稱', '#w5-peer');
      if (peer >= 0) add('同學試看還有 ' + v.pa.filter(n=>n<0).length + ' 題', '[name=pq'+peer+']');
      if (len(v.rev) < 12) add((v.by === 0 ? '貼上助教回覆' : '寫下代評意見') + '（至少 12 字）', '#w5-rev');
      if (review >= 0) add('評審還缺 ' + v.aiV.filter(n=>n<0).length + ' 個記號', '[name=av'+review+']');
      const why = v.why.findIndex((w,i) => differs(i) && len(w)<4);
      if (why >= 0) add('第 ' + (why+1) + ' 項判斷理由至少 4 字', '#w5-why'+why);
      if (v.end == null) add('看成片後選評審結論', '#w5-end');
      else if (v.end === 0 && v.mine.includes(2)) add('仍有 ✗，請確認評審結論', '#w5-end');
      if (len(v.what) < 4) add('寫下修改或保留的理由（至少 4 字）', '#w5-what');
      if (!v.ai.length) add('勾選 AI 使用聲明，沒用也要勾', '[name=w5-ai]');
      else if (!aiWarn()) add('依提醒修正 AI 使用聲明', '[name=w5-ai]');
      return problems;
    }
    function goTo(target) {
      if (/^W[0-4]$/.test(target)) {
        if (target === 'W4') {   // 剪好了只缺檢查 → 第 ③ 段；選好音樂 → 第 ② 段；都還沒 → 從頭
          openStage = done('W4') ? (filmLenOk(film.len) ? 1 : 2) : w4.recheck ? 0 : null;
          cur = 4;
          studio();
          document.getElementById('panel').scrollIntoView({ block: 'start' });
        } else {
          document.querySelector('.step[data-i="'+target[1]+'"]').click();
        }
        return;
      }
      const el = body.querySelector(target);
      if (!el) return;
      const part = el.closest('.review-step');
      if (part && part.hidden) showReview(stages.indexOf(part));
      const where = el.closest('tr, .chk, .field') || el;
      where.scrollIntoView({block:'center',inline:'nearest'});
      el.focus({preventScroll:true});
      where.classList.remove('find-gap');
      void where.offsetWidth;
      where.classList.add('find-gap');
    }
    const ready = body.querySelector('#ready');
    const make = body.querySelector('#w5-make');
    // W2 與本頁必要欄位齊全才可產卡。缺前置步驟或待修改時只提供有標記的草稿。
    function draftReasons(v) {
      const reasons = unfinishedSteps().filter(s => s.id !== 'W2').map(s => ({
        label: '補做 ' + s.id + ' ' + s.title,
        target: s.id
      }));
      if (v.end === 1) reasons.push({
        label: '修正影片，重看後更新判斷和結論', target: v.mine.includes(2) ? '#w5-cmp' : '#w5-end'
      });
      return reasons;
    }
    let readyHTML = '';
    function updateReady() {
      const v = editValues(), problems = gaps(v);
      const reasons = draftReasons(v), tasks = problems.concat(reasons), next = tasks[0];
      const draft = !problems.length && reasons.length > 0;
      const title = problems.length ? '還有 ' + tasks.length + ' 類要補' :
        draft ? '只能下載草稿，請先補完' : '可以產生正式說明卡';
      const plan = next ? '<div class="gap-list">' + tasks.map(p =>
        '<button class="btn sm" type="button" data-go="' + esc(p.target) + '">' + esc(p.label) + ' →</button>').join('') + '</div>' : '';
      const html = '<div class="row between"><b>' + title + '</b><button type="button" class="btn sm primary" data-go="' +
        esc(next ? next.target : '#w5-make') + '">' + (next?'帶我去補填':'前往產生正式卡') + '</button></div>' + plan +
        (next ? '<p class="small">全部補完並確認評審通過，才能產生正式說明卡。</p>' :
          '<p class="small">請先確認成片已更新。產卡後，還要自己把兩份檔案交給老師。</p>');
      // 填完欄位直接按按鈕時，離開欄位的 change 會先觸發這裡。內容一樣就別重畫，不然按鈕被換掉、第一下會沒反應
      if (html !== readyHTML) { ready.innerHTML = html; readyHTML = html; }
      make.textContent = problems.length ? '檢查還缺什麼' : draft ? '產生草稿（不能交件）' : '產生正式作品說明卡';
      make.className = 'btn ' + (problems.length ? 'primary' : draft ? 'draft' : 'go');
      body.querySelector('#ready-count').textContent = problems.length ? '待補 ' + tasks.length + ' 類' :
        draft ? '僅限草稿' : '可產生正式卡';
    }
    ready.onclick = e => {
      const btn = e.target.closest('[data-go]');
      if (btn) goTo(btn.dataset.go);
    };
    body.querySelector('#ready-jump').onclick = () => {
      showReview(3);
      updateReady();
      ready.scrollIntoView({block:'center'});
    };
    watchDraft(body, 'W5', editValues);
    function refreshReady(e) {
      const tip = stages[current].querySelector('.review-tip');
      if (tip) tip.textContent = '';
      if (e.target.closest('#w5-out')) return;
      if (e.target.id !== 'film-file') updateReady();
    }
    body.addEventListener('input',refreshReady);
    body.addEventListener('change',refreshReady);
    updateReady();
    make.onclick = function () {
      const v = editValues(), issues = gaps(v);
      if (issues.length) {
        save('W5', v, false);
        updateReady();
        ready.scrollIntoView({block:'center'});
        return;
      }
      var L = w2.lines || {}, ok = v.mine.filter(function (x) { return x === 0; }).length, dis = v.why.filter(Boolean).length, n = (extra('W3').shots || []).length;
      var decl = v.ai.indexOf(NO_AI) >= 0 ? '沒有使用 AI' : 'AI 協助：' + v.ai.map(function (i) { return AIUSE[i]; }).join('、');
      const reasons = draftReasons(v), draft = reasons.length > 0;
      showCard(document.getElementById('w5-out'), drawCard({
        draft: draft,
        music: [w4.name,w4.credit,w4.src].filter(Boolean).join(' · '),
        title: (w2.brand ? w2.brand + ' · ' : '') + L.end, banner: VV.short + '廣告 · 主角：' + (w1.obj || ''), me: me,
        rule: v.app + ' · ' + v.len + ' 秒 · ' + n + ' 個鏡頭 · 評審達成 ' + ok + ' 項（' + (v.by === 0 ? 'AI 助教' : '代評') + '，' + dis + ' 項由我判斷）',
        boxes: [['主角', w1.obj || ''], ['核心特色', coreFeat(w1)], ['配樂', w4.name || ''], ['長度', v.len + ' 秒']],
        lines: [('開場：' + (L.open || '')).slice(0, 34), ('特色：' + (L.feat || '')).slice(0, 34), decl] }), me, draft);
      if (!draft) v.recheck = null;
      save('W5', v, !draft);
      var output = document.getElementById('w5-out');
      const instructions = draft ?
        '<div class="note warn mt1"><b>這是草稿，請勿交件。</b><p class="small">補完後，回 W5 重新產生正式說明卡。</p>' +
        '<button type="button" id="draft-fix" class="btn primary mt1">' + esc(reasons[0].label) + ' →</button></div>' :
        '<div class="note ok mt1"><b>6 / 6 完成，請交兩份檔案</b><p class="small">① 下載正式說明卡 PNG。② 把正式卡和最新成片放進老師指定的 Google 雲端資料夾。③ 從雲端打開圖片，再播放影片，確認有聲音。' + local('進度檔留給自己。') + '</p></div>';
      output.insertAdjacentHTML('beforeend', instructions + '<button class="btn sm mt1" id="final-backup"' + local('', ' style="display:none"') + '>下載進度檔</button>');
      if (draft) document.getElementById('draft-fix').onclick = () => goTo(reasons[0].target);
      else {
        const steps=['最新成片能播放、有聲音','下載了正式說明卡 PNG','影片和正式卡都已放入老師指定的資料夾','從雲端重新打開兩個檔案確認'];
        output.insertAdjacentHTML('beforeend','<div id="hand-in" class="note mt2"><b>最後自己核對，網站不會代為上傳</b>' +
          steps.map(t=>'<label class="chk"><input type="checkbox"><span>'+t+'</span></label>').join('') +
          '<p role="status">核對 0 / 4</p></div>');
        const hand = output.querySelector('#hand-in');
        hand.onchange = () => {
          const n = hand.querySelectorAll(':checked').length;
          hand.querySelector('[role=status]').textContent = n===4 ? '4 / 4 已自行核對。請保留原片和剪輯專案。' : '核對 '+n+' / 4';
        };
      }
      document.getElementById('final-backup').onclick = UI.exportProgress;
      output.scrollIntoView({block:'center'});
    };
  }


  /* 網址 #W0～#W5 → 工作站第幾步（方便老師投影時直接開到某一步） */
  function route() {
    var h = location.hash, draft = AUTO && h === '#W3-draft';
    var wi = draft ? 3 : STEPS.findIndex(function (s) { return '#' + s.id === h; });
    if (wi >= 0 && (wi !== cur || draft !== draftMode)) { draftMode = draft; cur = wi; studio(); document.getElementById('panel').scrollIntoView({block:'start'}); }
  }
  window.addEventListener('hashchange', route);
  // 換人、匯入進度、改 AI 工具之後重畫（回到第一個還沒完成的步驟）
  window.addEventListener('store:switch', function () { cur = -1; draftMode = false; studio(); });
  window.addEventListener('settings:change', function () { studio(); });
  var entryHash = location.hash;
  UI.requireNick(function () {
    draftMode = AUTO && entryHash === '#W3-draft';
    var wi = draftMode ? 3 : STEPS.findIndex(function (s) { return '#' + s.id === entryHash; });
    if (wi >= 0) cur = wi;
    studio();
  });
})();
