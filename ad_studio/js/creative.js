/* 影片賞析與創意設計。進度跟著暱稱儲存，影片與參考圖由網站本機讀取。 */
window.Creative = (function () {
  const esc = UI.esc;
  const chapters = [
    { start: 3, end: 19, title: '藏起主角', image: 'leg',
      question: '你從哪個細節猜出主角？', tip: '先看邊角、紋路和圓孔。試著遮住物品的一半，還認得出來嗎？' },
    { start: 19, end: 40, title: '平凡變精品', image: 'color',
      question: '哪個畫面讓你覺得它很高級？', tip: '留意設計圖、光線和色彩命名。換成桌上的鉛筆，你會怎麼拍？' },
    { start: 40, end: 65, title: '聽出氣氛', image: 'wide',
      question: '關掉聲音再看一次，感覺差在哪裡？', tip: '用播放器的靜音鍵比較兩次。注意音樂、低沉的聲音和停頓。' },
    { start: 65, end: 103, title: '認真製造笑點', image: 'frame',
      question: '哪個動作或哪句話讓你想笑？為什麼？', tip: '看他花了多久才坐下。觀察手指碰觸椅面、透過開孔取景的效果。' },
    { start: 103, end: 149, title: '留下品牌記憶', image: 'seat',
      question: '你想用 iPad 學哪一招？要怎麼拍？', tip: '「沒有靠背」怎麼變成一句關於依靠的話？留意最後幾秒的品牌和留白。' }
  ];
  const techniques = [
    { id: 'texture', name: '極近特寫', time: '00:14', tip: '靠近拍清楚表面紋路。', size: '特寫' },
    { id: 'leg', name: '局部揭曉', time: '00:08', tip: '只露一角，讓人猜主角。', size: '特寫' },
    { id: 'corner', name: '側光勾邊', time: '00:04', tip: '靠窗拍，讓邊緣亮起來。', size: '特寫' },
    { id: 'plan', name: '俯拍排列', time: '00:22', tip: '由上往下拍桌面的排列。', size: '近景', angle: '俯拍' },
    { id: 'touch', name: '手部互動', time: '01:27', tip: '拍下手指接觸物品的瞬間。', size: '特寫' },
    { id: 'low', name: '低角度仰拍', time: '01:30', tip: '把 iPad 放低，讓主角有氣勢。', size: '中景', angle: '仰拍' },
    { id: 'frame', name: '框中框', time: '01:36', tip: '透過孔洞拍另一樣東西。', size: '近景' },
    { id: 'wide', name: '環境遠景', time: '00:46', tip: '取景時把桌面和窗邊一起拍進去。', size: '遠景' },
    { id: 'end', name: '品牌定格', time: '02:27', tip: '在物品旁留空間放標語。', size: '中景' }
  ];
  const styles = [
    ['精品奢華', '限量發表的收藏品', '讓側光勾出邊緣，慢慢推近。', 'corner'],
    ['未來科技', '剛發表的新發明', '架穩 iPad，再伸手展示功能。', 'plan'],
    ['電影預告', '拯救危機的英雄', '由下往上拍，讓主角登場。', 'low'],
    ['運動熱血', '準備破紀錄的選手', '從起跑動作切到移動全景。', 'touch'],
    ['神祕懸疑', '破解謎題的關鍵線索', '先讓觀眾看局部，再揭曉全貌。', 'leg'],
    ['溫暖療癒', '陪我度過每一天的老朋友', '拍下手指輕輕碰到它的瞬間。', 'touch'],
    ['一本正經搞笑', '接受專訪的大明星', '用嚴肅的語氣介紹一個小動作。', 'frame'],
    ['皇室古典', '國王每天都要用的寶物', '把物品放在書本上，從低處拍它登場。', 'low'],
    ['電玩闖關', '闖關時拿到的升級道具', '從正上方拍，讓手把道具一個個排進畫面。', 'plan'],
    ['潮流嘻哈', '走上伸展台的潮流明星', '架穩 iPad，讓物品跟著節奏換方向。', 'touch'],
    ['青春活力', '下課後的好夥伴', '拍一隻手快速拿起物品，再切到使用畫面。', 'touch'],
    ['自然生活', '日常裡安靜的風景', '用遠景拍它和周遭環境的關係。', 'wide']
  ];

  function clock(seconds) {
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }
  function picked() {
    const review = STORE.level('W0')?.extra?.review;
    return techniques.filter(t => Array.isArray(review?.tips) && review.tips.includes(t.id));
  }
  function review(root, saved) {
    const answers = chapters.map((_, i) => saved?.answers?.[i] || '');
    const chosen = picked().map(t => t.id);
    let active = -1;
    root.innerHTML = `
      <div class="row between"><h3>廣告偵探 · 影片賞析</h3><span id="watch-count" class="small soft"></span></div>
      <p class="small soft mb1">點「從頭看全片」或選一張劇照。每段看完寫一句發現，再按「下一題」。筆記和選招都可選填。</p>
      <div class="screening">
        <div class="cinema">
          <video controls playsinline preload="metadata" poster="${AD_MEDIA}cover.jpg" src="${AD_MEDIA}demo.mp4" aria-label="示範影片，如何拍一支地道的奢侈品大片"></video>
          <div class="row between"><button class="btn sm" id="watch-all">從頭看全片</button>
          <span class="tiny" id="watch-status" role="status">全片 02:29 · 片頭標示使用剪映 AI 製作</span></div>
        </div>
        <div class="chapters">${chapters.map((c, i) => `
          <button data-chapter="${i}" aria-pressed="false"><img src="${AD_MEDIA}${c.image}.jpg" alt="">
          <span><b>${c.title}</b><small>${clock(c.start)} – ${clock(c.end)}</small></span>
          <span class="answered"></span></button>`).join('')}</div>
      </div>
      <div class="watch-task mt1">
        <label class="field"><span id="watch-question"></span><textarea class="input" rows="2" maxlength="180" placeholder="我注意到……"></textarea></label>
        <div class="row between"><details><summary class="small">觀察提示</summary><p class="small soft" id="watch-tip"></p></details>
        <button class="btn sm" id="watch-next">下一題 →</button></div>
      </div>
      <div class="row between mt2"><h4>挑兩招帶去拍</h4><span id="pick-count" class="small" role="status"></span></div>
      <div class="tech-grid">${techniques.map(t => `
        <button data-tech="${t.id}" aria-pressed="false"><img src="${AD_MEDIA}${t.id}.jpg" alt="">
        <span><b>${t.name}</b> <small>${t.time}</small><small>${t.tip}</small></span></button>`).join('')}</div>
      <p class="tiny soft mt1">賞析與選招會自動儲存。接下來試著用自己的物品實拍。</p>`;
    const video = root.querySelector('video');
    const status = root.querySelector('#watch-status');
    const input = root.querySelector('textarea');
    const buttons = root.querySelectorAll('[data-chapter]');
    let question = 0;
    function showProgress() {
      const count = answers.filter(a => a.trim()).length;
      root.querySelector('#watch-count').textContent = '觀察筆記 ' + count + ' / 5';
      buttons.forEach((b, i) => { b.querySelector('.answered').textContent = answers[i].trim() ? '✓' : ''; });
      root.querySelector('#pick-count').textContent = chosen.length + ' / 2' + (chosen.length === 2 ? ' · 再按一次可取消' : '');
      root.querySelectorAll('[data-tech]').forEach(b => {
        const on = chosen.includes(b.dataset.tech);
        b.setAttribute('aria-pressed', on);
        b.disabled = chosen.length === 2 && !on;
      });
    }
    function save() {
      STORE.saveLevel('W0', { extra: { review: { answers, tips: chosen } }, autosave: true });
      showProgress();
    }
    function select(i) {
      question = i;
      root.querySelector('#watch-question').textContent = (i + 1) + '. ' + chapters[i].question;
      root.querySelector('#watch-tip').textContent = chapters[i].tip;
      root.querySelector('details').open = false;
      root.querySelector('#watch-next').textContent = i === chapters.length - 1 ? '去挑拍法 ↓' : '下一題 →';
      input.value = answers[i];
      buttons.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    }
    function unavailable() {
      status.textContent = '影片無法播放。可看右側或下方劇照作答，請老師確認 media/demo.mp4。';
    }
    video.onerror = unavailable;
    if (video.error) unavailable();
    function play(i) {
      if (i >= 0 && window.innerWidth <= 760) {
        buttons[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      if (video.error) return unavailable();
      active = i;
      status.textContent = i < 0 ? '全片 02:29' : chapters[i].title + ' · 片段結束會暫停';
      video.currentTime = i < 0 ? 0 : chapters[i].start;
      video.play().catch(err => {
        if (err.name !== 'AbortError') status.textContent = '請按播放器的播放鍵，或改用支援 MP4 的瀏覽器。';
      });
    }
    video.ontimeupdate = function () {
      if (active >= 0 && video.currentTime >= chapters[active].end) {
        video.pause();
        active = -1;
        status.textContent = '這段看完了，按播放可繼續。';
      }
    };
    video.onended = function () { active = -1; status.textContent = '全片播放完畢'; };
    buttons.forEach((b, i) => b.onclick = () => { select(i); play(i); });
    root.querySelector('#watch-all').onclick = () => { select(0); play(-1); };
    root.querySelector('#watch-next').onclick = () => {
      video.pause();
      if (question === chapters.length - 1) {
        root.querySelector('#pick-count').scrollIntoView({ block: 'start' });
        return;
      }
      select(question + 1);
      play(question);
    };
    input.oninput = () => { answers[question] = input.value; save(); };
    root.querySelectorAll('[data-tech]').forEach(b => b.onclick = () => {
      const i = chosen.indexOf(b.dataset.tech);
      if (i >= 0) chosen.splice(i, 1);
      else if (chosen.length < 2) chosen.push(b.dataset.tech);
      save();
    });
    select(Math.max(0, answers.findIndex(a => !a.trim())));
    showProgress();
  }

  function styleOf(w1) { return styles.find(s => s[0] === w1.style); }
  function design(w1) {
    return `<section class="concept mt2">
      <h4>設計反差 · 把它拍成什麼？（選填）</h4>
      <p class="small soft">挑一種風格看拍法，再替主角想一個新身分。再按同一種風格可取消。</p>
      <div class="style-grid mt1">${styles.map(([name, role]) =>
        `<button type="button" data-style="${name}" aria-pressed="${name === w1.style}"><b>${name}</b><small>${role}</small></button>`).join('')}</div>
      <div class="row mt1"><span class="small" id="style-tip"></span><button class="btn sm" type="button" id="try-role">試用這個身分</button></div>
      <label class="field mt1">我想把它拍成……<input id="w1-role" class="input" maxlength="36" value="${esc(w1.role || '')}" placeholder="例：讓錯字消失的魔術師"></label>
      <div class="note mt1" id="w1-pre" aria-live="polite"></div>
    </section>`;
  }
  function concept(w1) {
    const core = w1.feats?.[w1.core];
    const style = styleOf(w1);
    const method = style ? '用' + style[0] + '風格，' : '';
    return '大家覺得' + (w1.obj || '＿＿') + (w1.usual || '＿＿') + '。我想' + method +
      (w1.role || !style ? '把它拍成「' + (w1.role || '＿＿') + '」，' : '') + '拍出「' + (core || '＿＿') + '」，讓' +
      (w1.who || '＿＿') + '感到' + (w1.feel || '驚喜') + '。';
  }
  function direction(w1) {
    const tips = picked().map(t => t.name);
    const parts = [];
    if (w1.style || w1.role) parts.push(concept(w1));
    if (tips.length) parts.push('想試的技巧：' + tips.join('、') + '。');
    return parts.join(' ');
  }
  function wireDesign(body, update) {
    const buttons = body.querySelectorAll('[data-style]');
    const use = body.querySelector('#try-role');
    const role = body.querySelector('#w1-role');
    function refresh() {
      const choice = styleOf({ style: body.querySelector('[data-style][aria-pressed="true"]')?.dataset.style });
      body.querySelector('#style-tip').textContent = choice ? choice[2] : '也可以直接寫下自己的點子。';
      use.hidden = !choice;
      use.onclick = () => {
        if (role.value && !confirm('用範例取代你寫的新身分嗎？')) return;
        role.value = choice[1];
        update();
        role.focus();
      };
    }
    buttons.forEach(b => b.onclick = () => {
      const wasOn = b.getAttribute('aria-pressed') === 'true';
      buttons.forEach(item => item.setAttribute('aria-pressed', item === b && !wasOn));
      refresh();
      update();
    });
    refresh();
  }
  return { review, design, wireDesign, direction, concept, techniques, picked, styleOf, clock };
})();
