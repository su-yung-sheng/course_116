/* W4 只存樣式與秒數。三句文字一律讀取 W2，兩種片長各有一份時間設定。 */
window.CaptionLab = (() => {
  const names = ['開場句', '特色句', '收尾標語'];
  const keys = ['open','feat','end'];
  const samples = ['你以為它只是一張椅子？','單手一提，想去哪就去哪','想坐哪裡，就坐哪裡'];
  const looks = ['精品極簡','電影預告','搞笑綜藝','電玩像素','清新生活','潮流動感'];
  const colors = ['#ffffff','#ffe257','#90ffdb','#ffb2ca','#162335'];
  const defaults = [0,0,1,2,0,1];
  const options = values => values.map((s,i) => `<option value="${i}">${s}</option>`).join('');
  function plan(version, w4) {
    const saved = w4.captions?.[version.sec];
    const standard = keys.map(k => version.at[k].match(/\d+/g).map(Number));
    const times = standard.map((pair, i) => pair.map((n,j) => {
      const value = saved?.[i]?.[j];
      return typeof value === 'number' && Number.isFinite(value) ? value : n;
    }));
    return { standard, times };
  }
  function timingIssue(times, sec) {
    for (let i = 0; i < times.length; i++) {
      const [a,b] = times[i];
      if (![a,b].every(Number.isFinite) || a < 0 || b > sec || a >= b)
        return names[i] + '的出現時間要早於消失時間，兩者都要在 0～' + sec + ' 秒內。';
      if (i && a < times[i-1][1]) return names[i] + '和前一句重疊了，請把開始時間往後移。';
    }
    if (Math.round((times[2][1] - times[2][0])*1000) < 2000) return '收尾標語至少要留 2 秒。';
    return '';
  }
  function summary(version, w4) {
    const {times,standard} = plan(version, w4);
    const list = timingIssue(times, version.sec) ? standard : times;
    return list.map((range,i) => names[i] + ' ' + range.join('–') + ' 秒').join('、');
  }
  function timestamp(seconds) {
    const ms = Math.round(seconds * 1000);
    return '00:00:' + String(Math.floor(ms/1000)).padStart(2,'0') + ',' + String(ms%1000).padStart(3,'0');
  }
  function mount(root, w1, w2, w4, version, deck) {
    const {sec} = version;
    const pane = root.querySelector('#cc-panel');
    const text = root.querySelector('#cc-text');
    const get = id => root.querySelector('#cc-' + id);
    const lines = keys.map(k => String(w2.lines?.[k] || '').trim());
    const complete = lines.every(Boolean);
    const voice = w2.mode === '旁白';
    const {standard, times} = plan(version,w4);
    const saved = w4.captions || {};
    const suggested = ['電影預告','神祕懸疑','運動熱血'].includes(w1.style) ? 1 :
      ({一本正經搞笑:2, 電玩闖關:3, 自然生活:4, 溫暖療癒:4, 青春活力:5, 潮流嘻哈:5})[w1.style] || 0;
    pane.innerHTML = `
      <div class="row between"><b>從 W2 帶入 · ${UI.esc(w2.mode || '字幕')}</b><a href="#W2" class="small">回 W2 改文案</a></div>
      ${complete ? '' : '<p class="small note warn">缺少的句子先用範例預覽，不會寫進作品。請回 W2 補齊。</p>'}
      ${voice ? '<p class="small">你選了旁白。可用下方文字練習念稿，錄音請到剪輯軟體。勾選「顯示字幕」可試看加字效果。</p>' : ''}
      <p class="tiny soft mt1">按句子看畫面。複製後，到剪輯軟體貼上。</p>
      <div class="cc-cards">${lines.map((line,i) => `
        <div class="cc-row"><button type="button" data-jump="${i}" class="cc-line">
        <small>${names[i]} · <span id="cc-range${i}"></span>${line ? '' : ' · 範例'}</small>
        <strong>${UI.esc(line || samples[i])}</strong></button>
        <button class="btn sm" type="button" data-copy-line="${i}" aria-label="複製${names[i]}" ${line ? '' : 'disabled'}>複製</button></div>`).join('')}</div>
      <div class="cc-design">
        <label>樣式<select class="input" id="cc-look">${options(looks)}</select></label>
        <label>大小<select class="input" id="cc-size">${options(['小','中','大'])}</select></label>
        <label>位置<select class="input" id="cc-place">${options(['上方','中間','下方'])}</select></label>
        <label>字色<select class="input" id="cc-color">${options(['白色','亮黃','薄荷綠','粉紅','深藍'])}</select></label>
      </div>
      <div class="row small mt1"><label><input type="checkbox" id="cc-show"> 顯示字幕</label>
        <label><input type="checkbox" id="cc-fade"> 淡入淡出</label></div>
      <details id="cc-settings" class="mt1"><summary class="small bold">調整每句出現與消失的時間</summary>
        <div class="cc-times tiny"><span>秒數</span><b>出現</b><b>消失</b>
        ${times.map((range,i) => `<b>${names[i]}</b>` + range.map((v,j) =>
          `<input class="input" type="number" step="0.1" min="0" max="${sec}" id="cc-t${i}${j}" value="${v}" aria-label="${names[i]}${j ? '消失' : '出現'}秒數">`).join('')).join('')}</div>
        <div class="row ml-tools mt1"><button class="btn sm" type="button" id="cc-align">標語對齊配樂卡點</button>
        <button class="btn sm" type="button" id="cc-reset">恢復建議時間</button></div>
      </details>
      <div id="cc-warning" role="alert" class="small"></div>
      <div class="row ml-tools mt1">
        <button id="cc-start" class="btn sm primary" type="button">▶ 從頭看三句</button>
        <button id="cc-srt" class="btn sm" type="button">下載字幕 SRT</button>
      </div>
      <p id="cc-info" role="status" class="small mt1"></p>
      <p class="tiny soft">SRT 只含文字和時間。樣式請在剪輯軟體套用，iMovie 可逐句複製。</p>`;
    const look = get('look'), size = get('size'), place = get('place'), color = get('color');
    const fade = get('fade'), show = get('show');
    for (const [field, key, fallback] of [[look,'look',suggested],[size,'size',1],[place,'place',2],[color,'color',null]]) {
      field.selectedIndex = Number.isInteger(saved[key]) && saved[key] >= 0 && saved[key] < field.length ? saved[key] : (fallback ?? defaults[+look.value]);
    }

    fade.checked = !!saved.fade;
    show.checked = saved.mode === w2.mode && typeof saved.show === 'boolean' ? saved.show : !voice;
    const tell = s => {get('info').textContent = s;};
    const issue = () => timingIssue(times, sec);
    const rows = [...pane.querySelectorAll('[data-jump]')];
    function render(t, playing) {
      const active = times.findIndex(([a,b]) => t >= a && t < b);
      const visible = show.checked && active >= 0;
      text.hidden = !visible;
      rows.forEach((row,i) => row.classList.toggle('current', i === active));
      if (!visible) return;
      const line = lines[active] || samples[active];
      if (text.textContent !== line) text.textContent = line;
      const [a,b] = times[active];
      text.style.opacity = fade.checked && playing ? Math.max(0,Math.min(1,(t-a)/.3,(b-t)/.3)) : 1;
    }
    function update(save) {
      text.className = 'cc-look-' + look.value;
      text.dataset.place = place.value;
      text.style.setProperty('--cc-size', [4.4,5.3,6.4][+size.value] + 'cqw');
      text.style.color = colors[+color.value];
      text.classList.toggle('dark', +color.value === 4);
      times.forEach(([a,b],i) => {
        get('range'+i).textContent = [a,b].map(n => Number.isFinite(n) ? n : '…').join('–') + ' 秒';
      });
      const msg = issue();
      const warning = get('warning');
      warning.textContent = msg || (times.some(([a,b],i) => a < standard[i][0] || b > standard[i][1]) ?
        '已調整到建議時段之外，請核對 W3 分鏡和評分規準。' : '');
      warning.className = warning.textContent ? 'small note warn mt1' : 'small';
      get('srt').disabled = !!msg || !complete;
      get('start').disabled = !!msg;
      if (save) {
        document.getElementById('w4-msg').replaceChildren();
        const captions = {...saved, look:+look.value, size:+size.value, place:+place.value, color:+color.value,
          show:show.checked, mode:w2.mode, fade:fade.checked};
        if (!msg) {
          saved[sec] = times.map(pair => pair.slice());
          captions[sec] = saved[sec];
        } else warning.textContent += ' 會保留上次有效的秒數。';
        STORE.saveLevel('W4', {extra:{captions}, pending:true, autosave:true});
      }
      render(deck.time());
    }
    function jump(i) {
      if (issue()) { get('settings').open = true; return; }
      const [a,b] = times[i];
      const ok = deck.jump(a + Math.min(.4,(b-a)/2));
      tell(ok ? (show.checked ? '' : '目前隱藏字幕，勾選「顯示字幕」即可試看。') : '影片或音樂太短。請移除短片或換較長的素材再看這一句。');
    }
    rows.forEach((row,i) => {
      row.onclick = () => jump(i);
      pane.querySelector('[data-copy-line="' + i + '"]').onclick = () =>
        UI.copy(lines[i], ok => tell(ok ? '已複製' + names[i] + '，可以貼到剪輯軟體。' : '請手動選取文字複製。'));
    });
    pane.onchange = event => {
      const input = event.target;
      if (input === look) color.value = defaults[+look.value];
      if (!input.id.startsWith('cc-t')) {
        update(true);
        if (show.checked && text.hidden) jump(0);
      }
    };
    function readTimes() {
      times.forEach((pair,i) => pair.forEach((_,j) => {
        const field = get('t'+i+j);
        pair[j] = field.validity.stepMismatch ? NaN : field.valueAsNumber;
      }));
      update(true);
    }
    get('settings').oninput = readTimes;
    get('reset').onclick = () => {
      standard.forEach((pair,i) => pair.forEach((n,j) => { get('t'+i+j).value = n; }));
      readTimes();
      tell('已恢復 ' + sec + ' 秒版的建議時間。');
    };
    get('align').onclick = () => {
      const beat = document.getElementById('w4-beat').valueAsNumber;
      if (!Number.isFinite(beat)) return tell('先選用配樂，或在下方填入卡點秒數。');
      const start = Math.round(beat*10)/10;
      if (start < times[1][1] || start > sec - 2) return tell('卡點要在特色句結束後，並為標語保留至少 2 秒。請先調整卡點或特色句。');
      get('t20').value = start;
      get('t21').value = sec;
      readTimes();
      jump(2);
    };
    get('start').onclick = () => {
      tell(deck.limit() < sec - .05 ? '素材較短，預覽會提早停止。可移除影片或改用課程配樂。' : '');
      deck.restart();
    };
    get('srt').onclick = () => {
      const srt = times.map(([a,b],i) =>
        [i+1,timestamp(a) + ' --> ' + timestamp(b),lines[i]].join('\r\n')).join('\r\n\r\n');
      UI.download('廣告字幕-' + sec + '秒.srt', '\uFEFF' + srt + '\r\n', 'application/x-subrip;charset=utf-8');
    };
    update(false);
    return {render, issue, reveal: () => { get('settings').open = true; get('warning').scrollIntoView({block:'center'}); }};
  }
  return {mount, summary};
})();
