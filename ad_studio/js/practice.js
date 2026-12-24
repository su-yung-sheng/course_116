/* W3 個人試拍。示意圖與計時器在本機播放，不呼叫相機或讀取影片。 */
window.ShotPractice = (function () {
  const tasks = [
    {
      title: '拍開盒動作', size: '中景', angle: '平視',
      set: '讓後鏡頭跟筆盒差不多高，架穩 iPad，畫面上方留空間。',
      action: '慢慢打開筆盒', check: '手沒擋住扣子，盒蓋打開也沒超出畫面。',
      fallback: '沒有支架？用書撐住 iPad 沒有鏡頭的那一端，兩手就能空出來。'
    },
    {
      title: '拍扣子特寫', size: '特寫', angle: '平視',
      set: '先移近，讓扣子或拉鍊占滿畫面，再固定錄影。點一下細節對焦，模糊就退一點。',
      action: '拍清楚紋路', check: '看得清扣子或拉鍊的紋路，背景沒有搶走注意力。'
    },
    {
      title: '低角度仰拍', size: '中景', angle: '仰拍',
      set: '把筆盒放在一本厚書上。後鏡頭靠近桌面，稍微往上仰，固定錄影，避開人臉。',
      action: '保持仰拍', check: '看得見盒身的正面，跟第一鏡比起來，筆盒更高大。'
    }
  ];

  // 左側是機位側視圖，右側是同一個筆盒在三種取景下的樣子。
  function diagram(i) {
    const close = i === 1, low = i === 2;
    const x = close ? 176 : 65, y = low ? 193 : 139;
    const transform = close ? 'translate(-1080 -720.5) scale(5)' :
      low ? 'translate(-66 -62) scale(1.25)' : '';
    const demonstrate = i > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 先示範怎麼擺，再按播放練習固定錄影七秒。
    const transition = (type, from, to) => demonstrate ?
      `<animateTransform attributeName="transform" type="${type}" from="${from}" to="${to}" dur="0.9s" />` : '';
    return `<div class="practice-pair">
      <figure><figcaption>側面看 · iPad 放哪裡</figcaption>
      <svg viewBox="0 0 360 230" aria-hidden="true">
        <rect width="360" height="230" fill="#18314a"/>
        <path d="M0 200H360" stroke="#84a6bc" stroke-width="7"/>
        ${low ? '<rect x="203" y="142" width="145" height="55" rx="5" fill="#e7cb96"/><text x="275" y="178" fill="#433322">厚書</text>' : ''}
        <g transform="translate(0 ${low ? -55 : 0})">
          <rect x="235" y="131" width="90" height="66" rx="9" fill="#13ad99"/>
          <g id="case-side">
            <rect x="235" y="119" width="90" height="17" rx="6" fill="#89efd7"/>
            <rect x="230" y="130" width="11" height="21" rx="3" fill="#ffc44e"/>
          </g>
          <text x="280" y="175" fill="#082f37">筆盒</text>
        </g>
        <path d="M${x} ${y} L230 ${low ? 61 : close ? 126 : 77} V${low ? 146 : close ? 155 : 194}Z" fill="#6ef3da33"/>
        <path d="M${x} ${y} L232 ${low ? 88 : 140}" stroke="#7ff8de" stroke-width="3" stroke-dasharray="6 4"/>
        <g transform="translate(${x} ${y})">
          ${transition('translate', '65 139', x + ' ' + y)}
          <g transform="rotate(${low ? -30 : 0})">
          ${transition('rotate', '0', low ? '-30' : '0')}
          <rect x="-15" y="-86" width="19" height="${low ? 91 : 143}" rx="6" fill="#e3f4ff"/>
          <circle r="6" fill="#152d46" stroke="#95ddfa" stroke-width="2"/>
          </g>
        </g>
        <text x="${x < 90 ? 55 : 168}" y="36" fill="white">iPad</text>
      </svg></figure>
      <figure><figcaption>拍到的畫面 · ${tasks[i].size}／${tasks[i].angle}</figcaption>
      <svg viewBox="0 0 540 304" aria-hidden="true">
        <rect width="540" height="304" fill="#f5e8cd"/>
        <rect x="36" y="${low ? 20 : -28}" width="468" height="162" rx="4" fill="#396361" stroke="#d4b48c" stroke-width="9"/>
        <path d="M54 115h75 M54 100h43" stroke="#ffffff55" stroke-linecap="round" stroke-width="5"/>
        <rect y="${low ? 259 : 203}" width="540" height="160" fill="#ebbf8f"/>
        <g transform="${transform}">
          ${transition('translate', '0 0', close ? '-1080 -720.5' : '-66 -62')}
          ${demonstrate ? `<animateTransform attributeName="transform" type="scale" additive="sum" from="1" to="${close ? 5 : 1.25}" dur="0.9s" />` : ''}
          <ellipse cx="279" cy="232" rx="194" ry="15" fill="#733d242e"/>
          ${low ? '<rect x="55" y="228" width="430" height="91" rx="6" fill="#fff4d5" stroke="#b95437" stroke-width="10"/>' : ''}
          ${i === 0 ? '<path d="M102 167H438L417 134H123Z" fill="#094646"/>' : ''}
          <g id="case-lid">
            <rect x="123" y="32" width="294" height="102" rx="15" fill="#128676"/>
            <rect x="134" y="42" width="272" height="82" rx="10" fill="#6fddbe"/>
            <path d="M164 66H345M187 88H365" stroke="#135f58" stroke-width="6" stroke-linecap="round"/>
          </g>
          ${i === 0 ? '<path d="M120 155H413" stroke="#f8bf41" stroke-width="9"/><path d="M139 145H393" stroke="#f28f80" stroke-width="7"/>' : ''}
          <path d="${low ? 'M113 158H427L448 224Q448 231 437 231H103Q92 231 92 224Z' : 'M102 159H438V218Q438 231 425 231H115Q102 231 102 218Z'}" fill="#0c8b7e"/>
          <path d="M112 220H428" stroke="#056b63" stroke-width="5"/>
          <path d="M129 190H193M129 201H170" stroke="#74dbc1" stroke-width="5" stroke-linecap="round"/>
          <g id="case-top">
            ${low ? '' : '<path d="M102 154L123 132H417L438 154Z" fill="#82e9c9"/>'}
            <rect x="${low ? 111 : 100}" y="150" width="${low ? 318 : 340}" height="20" rx="7" fill="#2ec3ab"/>
            <rect x="234" y="155" width="72" height="39" rx="8" fill="#fdbc40" stroke="#935519" stroke-width="3"/>
            <path d="M249 168H291M249 178H291" stroke="#bc721a" stroke-width="4" stroke-linecap="round"/>
          </g>
        </g>
      </svg></figure>
    </div>`;
  }

  function mount(root, shots, onApply) {
    const saved = STORE.level('W3')?.extra?.practice || {};
    const checked = tasks.map((_, i) => saved.checked?.[i] === true);
    let active = Number.isInteger(saved.active) && tasks[saved.active] ? saved.active : 0;
    let pick = Number.isInteger(saved.pick) && tasks[saved.pick] ? saved.pick : -1;
    const all = () => checked.every(Boolean);
    const ready = () => all() && pick >= 0;
    const editing = shots.some(s => s.photo || s.what);
    // 學期版上週已經寫好分鏡，第一次實拍仍要看得到示範。
    const expanded = !ready() && (window.AD_HOST || checked.some(Boolean) || !editing);
    root.innerHTML = `<details class="practice"${expanded ? ' open' : ''}>
      <summary><b>① 跟著拍一個筆盒 · 5～10 分鐘</b> <span id="practice-count" role="status"></span></summary>
      <p class="small mt1">清空桌面，避開同學和姓名。橫拿 iPad 看示範，再切到「相機」錄影。在「照片」回看後，回到這裡打勾。試拍影片留在 iPad 即可。</p>
      <div class="practice-tabs">${tasks.map((task,i) => `<button class="btn" data-task="${i}"></button>`).join('')}</div>
      <div id="practice-scene"></div>
      <div id="practice-compare" class="mt2" hidden>
        <b>回看這三鏡 · 哪一招想用在自己的廣告？</b>
        <p class="small">哪一鏡最看得懂動作？哪一鏡看得清細節？比一比平視和仰拍的感覺。</p>
        <div class="grid g2 mt1">
          <label class="field">我想用的拍法<select class="input" id="practice-choice">
            <option value="-1">選一招</option>
            ${tasks.map((task,i) => `<option value="${i}">${i+1} · ${task.title}（${task.size}／${task.angle}）</option>`).join('')}
          </select></label>
          <label class="field">套用位置<select class="input" id="practice-target">
            <option value="-1">先記下來，自己設計分鏡</option>
            ${shots.map((_,i) => `<option value="${i}">第 ${i+1} 鏡</option>`).join('')}
          </select></label>
        </div>
        <p class="tiny soft mt1">選鏡號會替換該鏡的景別、角度和運鏡（固定）。照片、文字和秒數都保留。</p>
        <button class="btn go mt1" id="practice-start">開始設計我的分鏡 ↓</button>
      </div>
    </details>`;
    const get = selector => root.querySelector(selector);
    const panel = get('details'), choice = get('#practice-choice'), compare = get('#practice-compare');
    choice.value = String(pick);
    const save = () => STORE.saveLevel('W3', {extra:{practice:{checked, active, pick}}, autosave:true});
    function status() {
      get('#practice-count').textContent = ready() ? '✓ 我選了' + tasks[pick].title : '試拍 ' + checked.filter(Boolean).length + ' / 3';
      root.querySelectorAll('[data-task]').forEach((btn,i) => {
        btn.textContent = (checked[i] ? '✓ ' : (i+1) + ' ') + tasks[i].title;
        btn.setAttribute('aria-pressed', i === active);
      });
      compare.hidden = !all();
      get('#practice-start').disabled = !ready();
    }
    let cancel = () => {};
    function show() {
      cancel();
      const task = tasks[active];
      get('#practice-scene').innerHTML = `
        ${diagram(active)}
        <p class="small mt1">${task.set} ${task.fallback || ''}</p>
        <div class="demo-timing small bold" style="grid-template-columns:2fr 3fr 2fr">
          <span>穩住 2 秒</span><span>${task.action} 3 秒</span><span>再等 2 秒</span>
        </div>
        <div class="practice-player">
          <button class="btn primary sm" id="practice-play">▶ 看 7 秒示範</button>
          <input type="range" id="practice-time" min="0" max="7" step="0.01" value="0" aria-label="試拍示範時間">
          <output class="small" id="practice-clock"></output>
        </div>
        <p class="small"><b>回放看看</b>　${task.check}</p>
        <div class="row between mt1">
          <label class="chk"><input id="practice-check" type="checkbox" ${checked[active] ? 'checked' : ''}>我拍完第 ${active+1} 鏡，也回看了</label>
          <button class="btn sm" id="practice-next"></button>
        </div>`;
      const play = get('#practice-play'), slider = get('#practice-time'), next = get('#practice-next');
      const lid = get('#case-lid'), top = get('#case-top'), side = get('#case-side');
      const stages = root.querySelectorAll('.demo-timing span');
      let frame = 0, time = 0;
      function draw(t) {
        time = Math.min(7, t);
        slider.value = time;
        const phase = time < 2 ? 0 : time < 5 ? 1 : 2;
        stages.forEach((el,i) => el.classList.toggle('current', phase === i));
        get('#practice-clock').textContent = time.toFixed(1) + ' / 7 秒';
        if (active !== 0 && time > 0) return;
        const progress = Math.min(1,Math.max(0,(time-2)/3));
        const angle = progress * Math.PI / 2;
        side.setAttribute('transform', 'rotate(' + (progress * 90) + ' 317 127)');
        lid.setAttribute('transform', 'translate(0 134) scale(1 ' + Math.sin(angle) + ') translate(0 -134)');
        top.setAttribute('transform', 'translate(0 134) scale(1 ' + Math.cos(angle) + ') translate(0 -134)');
      }
      cancel = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        play.textContent = time === 7 ? '↻ 再看一次' : time === 0 ? '▶ 看 7 秒示範' : '▶ 繼續';
      };
      play.onclick = () => {
        if (frame) return cancel();
        const start = performance.now() - (time >= 7 ? 0 : time*1000);
        play.textContent = 'Ⅱ 暫停';
        function tick(now) {
          if (!root.isConnected || !panel.open) return cancel();
          draw(Math.max(0,(now-start)/1000));
          if (time === 7) return cancel();
          frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
      };
      slider.oninput = () => { draw(+slider.value); cancel(); };
      draw(0);
      function refresh() {
        status();
        next.disabled = !checked[active];
        next.textContent = all() ? '比較三鏡 ↓' : '下一鏡 →';
      }
      refresh();
      get('#practice-check').onchange = e => {
        checked[active] = e.target.checked;
        cancel();
        refresh();
        save();
      };
      next.onclick = () => {
        if (all()) { choice.focus(); compare.scrollIntoView({block:'center'}); }
        else go(checked.findIndex(done => !done));
      };
    }
    function go(i) {
      active = i;
      show();
      save();
      get('[data-task="' + i + '"]').focus({preventScroll:true});
      get('.practice-tabs').scrollIntoView({block:'start'});
    }
    root.querySelectorAll('[data-task]').forEach((button,i) => button.onclick = () => go(i));
    choice.onchange = () => { pick = +choice.value; status(); save(); };
    get('#practice-start').onclick = () => {
      if (!ready()) return;
      const target = +get('#practice-target').value;
      const {size, angle} = tasks[pick];
      panel.open = false;
      if (target >= 0 && shots[target]) onApply(target, {size,angle,move:'固定'});
      else document.getElementById('print-area').scrollIntoView({block:'start'});
    };
    panel.ontoggle = () => { if (!panel.open) cancel(); };
    show();
  }
  return {mount};
})();
