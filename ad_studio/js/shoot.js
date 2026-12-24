/* 拍法練習。兩個畫面共用同一組相機與主角座標，試看時不改分鏡。 */
window.ShootDemo = (function () {
  const moves = {
    固定: 'iPad 靠書站好，不移動。',
    推近: '主角不動。雙手橫握 iPad，手肘靠身體，身體慢慢往前傾。模糊就退一點。',
    拉遠: '先對準一個細節，再把雙手慢慢收回胸前，讓桌面出現在畫面裡。',
    平移: '主角不動。雙手把 iPad 從左移到右，鏡頭朝前，不要原地轉方向。',
    跟拍: '讓會自己走的小車往右跑，雙手移動 iPad，讓車留在中央。需要用手推時，改用固定。'
  };
  const sizes = { 特寫: 88, 近景: 140, 中景: 300, 遠景: 510 };
  const angles = {
    平視: '鏡頭降到主角的高度。',
    俯拍: '雙手抬高 iPad，從斜上方往下拍。',
    仰拍: '鏡頭靠近桌面，稍微往上仰。'
  };
  /* 一個人在教室架得起來的位置。手要入鏡，iPad 就得自己站著；雙手拿 iPad，手就不能入鏡。
     回傳 kind（示意圖）、title、steps；一個人拍不到時多給 warn，和一鍵修正 fix。 */
  const handed = text => /手(?!機)|指|掌/.test(text || '');
  function rig(shot) {
    const {size, angle, move} = shot, near = size === '特寫' || size === '近景', hand = handed(shot.what);
    const zoom = size === '特寫' ? '畫面太大就放大到 2 倍。太糊就退一點。' : '';
    if (move !== '固定') return {
      kind: 'move', title: '雙手拿著 iPad 移動',
      steps: [move === '跟拍' ? '主角要會自己動，例如滾動的膠帶或小車。' : '主角先放好，不會動。', '雙手橫握，手肘靠著身體。', angles[angle]],
      warn: hand ? '你的雙手要拿 iPad，沒有手做動作。' : '', fix: {move: '固定'}, fixText: '改成固定，iPad 靠書站好'
    };
    if (angle === '俯拍' && !near) return {
      kind: 'hold', title: '雙手拿著 iPad，站著往下拍',
      steps: ['主角和道具先擺好，不會動。', '站在桌邊，雙手橫握，手肘靠著身體。', '拍的時候停住，不要跟著呼吸晃。'],
      warn: hand ? '這麼高的位置要雙手拿 iPad，沒有手做動作。' : '', fix: {size: '近景'}, fixText: '改成近景，iPad 靠書站好'
    };
    if (angle === '俯拍') return {
      kind: 'lean', title: 'iPad 斜靠書堆，兩手空出來',
      steps: ['書疊到約 10 公分高，放在你和主角中間。', 'iPad 橫放，鏡頭轉到上面那一角。上緣往前靠在書堆，底邊用一本書擋住，不讓它滑。',
        '書只撐沒有鏡頭的那一端。畫面拍到書，就把書往外移。', '主角放在書堆另一側，手從旁邊伸進去。' + zoom]
    };
    if (angle === '仰拍') return {
      kind: 'low', title: '主角墊高，鏡頭貼近桌面',
      steps: ['主角放在兩本厚書上。', 'iPad 橫放立直，鏡頭轉到下面那一角。', '用書撐住沒有鏡頭的那一端。避開後面同學的臉。' + zoom]
    };
    if (near) return {
      kind: 'stand', title: 'iPad 立在主角前面，兩手空出來',
      steps: ['iPad 橫放立直，鏡頭轉到下面那一角。', '用書撐住沒有鏡頭的那一端，不要擋到鏡頭。', 'iPad 底下墊書，墊到鏡頭和要拍的地方一樣高。',
        (size === '特寫' ? '離主角約 15 公分。' : '離主角約 25 公分。') + '手從旁邊伸進畫面。' + zoom]
    };
    return {
      kind: size === '中景' ? 'mid' : 'far', title: size === '中景' ? 'iPad 立在桌子一頭，主角放另一頭' : 'iPad 立在隔壁桌',
      steps: [size === '中景' ? '離主角約 50 公分。桌子不夠長就併桌。' : '離主角約 90 公分，整張桌子都入鏡。', 'iPad 橫放立直，用書撐住沒有鏡頭的那一端。底下墊書，和主角一樣高。',
        hand || size === '遠景' ? '先按錄影，走到主角旁邊，停 2 秒再開始。走路那段會剪掉。' : '手從旁邊伸進畫面，不要擋住主角。']
    };
  }
  const rigHTML = shot => {
    const g = rig(shot);
    return `<b>一個人這樣架　${g.title}</b><ol>${g.steps.map(t => '<li>' + t + '</li>').join('')}</ol>` +
      (g.warn ? `<p class="rig-warn"><b>一個人拍不到。</b>${g.warn}可以請同學幫忙拿，或換位置。</p>` : '');
  };

  // 相機沿桌面左右移動或沿光軸進退。動作前後各留兩秒供剪輯。
  function scene(move, size, angle, progress) {
    const t = progress * progress * (3 - 2 * progress);
    const d = sizes[size];
    const distance = d * (move === '推近' ? 1.52 - .52 * t : move === '拉遠' ? 1 + .52 * t : 1);
    const x = (t - .5) * Math.min(142, d * .52);
    const tilt = angle === '俯拍' ? .69 : angle === '仰拍' ? -Math.asin(22 / distance) : 0;
    return {
      camera: move === '平移' || move === '跟拍' ? x : 0,
      bus: move === '跟拍' || move === '固定' ? x : 0,
      height: 28 + distance * Math.sin(tilt), depth: distance * Math.cos(tilt), tilt
    };
  }

  // 以桌面為 y=0，依鏡頭位置和俯仰角投影。車窗、輪子與背景皆使用同一透視。
  function view(ctx, s) {
    const c = Math.cos(s.tilt), a = Math.sin(s.tilt);
    function project(x, y, z) {
      const up = y - s.height, forward = z + s.depth;
      const f = 458 / Math.max(1, forward * c - up * a);
      return [320 + (x - s.camera) * f, 180 - (up * c + forward * a) * f];
    }
    function face(color, points) {
      ctx.beginPath();
      points.forEach(p => ctx.lineTo(...project(...p)));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    function rect(color, x, y, w, h, z) {
      face(color, [[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]]);
    }
    ctx.fillStyle = '#f6ecd6';
    ctx.fillRect(0,0,640,360);
    rect('#41665e',-290,14,580,222,330);
    rect('#234f49',-282,22,564,206,330);
    rect('#ecdfba',-298,12,596,6,330);
    for (let i = 0; i < 4; i++) rect('#b9e2e4',-265+i*36,32,31,158,322);
    for (let i = 0; i < 3; i++) rect(['#ffcd75','#f39386','#acd5c7'][i],157+i*28,32,23,35,320);
    const edge = project(0,0,230)[1];
    const wood = ctx.createLinearGradient(0,edge,0,360);
    wood.addColorStop(0,'#f5cd92');
    wood.addColorStop(1,'#fceac8');
    ctx.fillStyle = wood;
    ctx.fillRect(0,edge,640,360-edge);
    for (let x = -350; x <= 350; x += 70) {
      face('#c48d5233', [[x,0,230],[x+1,0,230],[x+1,0,-s.depth+5],[x,0,-s.depth+5]]);
    }
    // 桌面上的筆和筆記本，提供固定的背景參照。
    face('#e67854', [[-174,0,18],[-83,0,21],[-90,0,103],[-180,0,100]]);
    face('#fff5d7', [[-166,1,23],[-88,1,26],[-95,1,96],[-172,1,93]]);
    rect('#266799',88,0,100,5,35);
    rect('#ec714d',175,0,13,5,35);
    const b = s.bus;
    face('#6e452444', [[b-56,0,-20],[b+72,0,-20],[b+81,0,22],[b-56,0,22]]);
    const yellow = '#ffba27', navy = '#153750';
    function panel(color,x,y,w,h) { rect(color,b+x,y,w,h,-19); }
    [-56,56].forEach(x => {
      face('#e58022', [[b+x,8,-19],[b+x,8,19],[b+x,55,19],[b+x,55,-19]]);
    });
    face('#ffe89a', [[b-56,55,-19],[b+56,55,-19],[b+56,55,19],[b-56,55,19]]);
    panel(yellow,-56,8,112,47);
    panel('#f0921f',-56,8,112,6);
    panel('#fff8e5',-56,20,112,4);
    for (let x = -50; x <= 40; x += 21) {
      panel(navy,x,29,17,20);
      panel('#90d7e6',x+2,31,13,16);
      panel('#ddf5f3',x+3,32,3,14);
    }
    panel('#ff604d',-56,15,5,5);
    panel('#fffde4',51,15,5,5);
    for (const wheel of [-35,35]) {
      function disc(r, color) {
        face(color, Array.from({length:32}, (_,i) => [b+wheel+r*Math.cos(i*Math.PI/16),11+r*Math.sin(i*Math.PI/16),-20]));
      }
      disc(11,navy);
      disc(6,'#edf4f4');
      disc(3,'#7191a0');
      const spin = b / 11;
      rect(navy,b+wheel+4*Math.sin(spin)-1,10+4*Math.cos(spin),2,2,-20);
    }
  }

  function setup(ctx, s, move) {
    const top = ['固定','平移','跟拍'].includes(move);
    const x = top ? 408 + s.camera * 1.74 : 525 - 16 * Math.sqrt(s.depth);
    const y = top ? 200 + .195 * s.depth : 250 - 6.4 * Math.sqrt(s.height);
    const bx = top ? 408 + s.bus * 1.74 : 525, by = top ? 106 : 218;
    ctx.fillStyle = '#152d46';
    ctx.fillRect(0,0,640,360);
    ctx.fillStyle = '#254760';
    if (top) ctx.fillRect(197,55,425,292);
    else ctx.fillRect(20,250,600,22);
    ctx.font = 'bold 23px sans-serif';
    ctx.fillStyle = '#e5f2ff';
    ctx.fillText('從側面看',24,36);
    if (top) {
      ctx.fillText('從上方看',210,36);
      // 從上方看不出高度，旁邊補上側視圖。
      ctx.fillStyle = '#254760';
      ctx.fillRect(13,55,172,292);
      ctx.fillStyle = '#f4bb4c';
      ctx.fillRect(126,218,47,43);
      ctx.fillStyle = '#aac4d5';
      ctx.fillRect(19,262,160,6);
      const tilt = s.tilt > 0 ? .79 : s.tilt < 0 ? -.18 : 0;
      ctx.save();
      ctx.translate(150 - 108*Math.cos(tilt),239-108*Math.sin(tilt));
      ctx.rotate(tilt);
      ctx.strokeStyle = '#72dfd6';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(108,0); ctx.stroke();
      ctx.fillStyle='#ddf6ff';
      ctx.fillRect(-6,-46,12,49);
      ctx.restore();
      ctx.fillStyle='#fff';
      ctx.fillText(s.tilt>0?'俯拍':s.tilt<0?'仰拍':'平視',75,103);
    }
    function arrow(x1,y1,x2,y2) {
      ctx.save();
      ctx.translate(x1,y1);
      ctx.rotate(Math.atan2(y2-y1,x2-x1));
      const len = Math.hypot(x2-x1,y2-y1);
      ctx.strokeStyle='#8de6da';
      ctx.lineWidth=5;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(len,0);
      ctx.moveTo(len-12,-10);ctx.lineTo(len,0);ctx.lineTo(len-12,10);ctx.stroke();
      ctx.restore();
    }
    if (top) {
      if (move !== '平移') { ctx.fillText('車',285,157); arrow(342,151,474,151); }
      if (move !== '固定') { ctx.fillText('iPad',268,191); arrow(342,184,474,184); }
    } else {
      const dx = 54*Math.cos(s.tilt), dy = 54*Math.sin(s.tilt);
      const sign = move === '推近' ? 1 : -1;
      arrow(291-sign*dx,74-sign*dy,291+sign*dx,74+sign*dy);
    }
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(top ? x-68 : bx, top ? by : by-33);
    ctx.lineTo(top ? x+68 : bx, top ? by : by+33);
    ctx.closePath();
    ctx.fillStyle = '#8eeee842';
    ctx.fill();
    ctx.strokeStyle = '#72dfd6';
    ctx.lineWidth = 3;
    ctx.setLineDash([8,7]);
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(top?x:bx,by); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffbd32';
    ctx.fillRect(bx-56,by-28,112,52);
    ctx.fillStyle = '#163651';
    for (let i=0;i<5;i++) ctx.fillRect(bx-50+i*21,by-22,16,21);
    ctx.fillStyle = '#fff7db';
    ctx.fillRect(bx-56,by+5,112,4);
    if (!top) for (const offset of [-35,35]) {
      ctx.beginPath(); ctx.arc(bx+offset,by+22,11,0,2*Math.PI); ctx.fill();
    }
    ctx.save(); ctx.translate(x,y);
    if (!top) ctx.rotate(Math.atan2(by-y,bx-x));
    ctx.fillStyle='#ddf6ff';
    ctx.fillRect(top?-58:-9,top?-12:-62,top?116:18,top?24:76);
    ctx.fillStyle='#0f2036';
    ctx.beginPath(); ctx.arc(top?0:2,top?-6:0,6,0,2*Math.PI); ctx.fill();
    ctx.restore();
    ctx.textAlign='center'; ctx.fillStyle='#fff';
    ctx.fillText('iPad',x,top?y+41:308);
    ctx.textAlign='left';
  }
  // 固定鏡頭的側面示意。左邊是學生（看得到螢幕），右邊是主角；約 9 px = 1 cm。
  function place(ctx, kind) {
    const desk = 296, long = 162;
    const box = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    const text = (t, x, y, color = '#fff') => { ctx.fillStyle = color; ctx.fillText(t, x, y); };
    const book = (x, y, w, n) => { for (let i = 0; i < n; i++) { box(['#d8786a','#77b2a5','#e2b45d','#8798cf'][i % 4], x, y - 18 * (i + 1), w, 16); } };
    box('#152d46', 0, 0, 640, 360);
    ctx.font = 'bold 23px sans-serif'; ctx.textAlign = 'left';
    text('從側面看', 24, 36, '#e5f2ff');
    if (kind === 'far') { box('#aac4d5', 30, desk, 190, 10); box('#aac4d5', 340, desk, 280, 10); text('隔壁桌', 85, 338); text('主角的桌子', 420, 338); }
    else box('#aac4d5', 20, desk, 600, 10);
    // 每種位置：iPad 底邊、和桌面的夾角、鏡頭離底邊多遠、看往哪裡
    const p = { stand: [230, 84, 14, 400], mid: [90, 84, 14, 500], far: [120, 84, 14, 470], low: [230, 90, 14, 410], lean: [165, 50, 150, 402], hold: [215, 50, 150, 440] }[kind];
    const lift = kind === 'low' || kind === 'lean' ? 0 : kind === 'hold' ? 150 : 36, a = p[1] * Math.PI / 180;
    const base = desk - lift, at = n => [p[0] + n * Math.cos(a), base - n * Math.sin(a)];
    const up = kind === 'low' ? 36 : 0, target = [p[3], desk - up - 26], lens = at(p[2]);
    if (up) book(p[3] - 62, desk, 130, 2);
    if (lift === 36) book(p[0] - 46, desk, 100, 2);
    if (kind !== 'hold') {   // 撐在沒有鏡頭的那一端，畫成半透明表示不在鏡頭正前方
      ctx.globalAlpha = .5; const n = kind === 'lean' ? 5 : 4, h = n * 18, edge = at((kind === 'lean' ? 90 : 72) / Math.sin(a))[0];
      book(edge + 4, base, kind === 'far' ? 60 : 78, n); ctx.globalAlpha = 1;
    }
    if (kind === 'lean') { box('#e2b45d', p[0] - 40, desk - 16, 34, 16); }
    // 取景範圍
    const dir = Math.atan2(target[1] - lens[1], target[0] - lens[0]), d = Math.hypot(target[0] - lens[0], target[1] - lens[1]), spread = Math.min(.34, 60 / d);
    ctx.beginPath(); ctx.moveTo(...lens);
    for (const q of [-spread, spread]) ctx.lineTo(lens[0] + d * Math.cos(dir + q), lens[1] + d * Math.sin(dir + q));
    ctx.closePath(); ctx.fillStyle = '#8eeee842'; ctx.fill();
    ctx.strokeStyle = '#72dfd6'; ctx.lineWidth = 3; ctx.setLineDash([8,7]);
    ctx.beginPath(); ctx.moveTo(...lens); ctx.lineTo(...target); ctx.stroke(); ctx.setLineDash([]);
    box('#ffbd32', p[3] - 46, desk - up - 46, 92, 46);
    text('主角', p[3] - 23, desk - up - 15, '#163651');
    ctx.lineCap = 'round'; ctx.strokeStyle = '#ddf6ff'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(...at(4)); ctx.lineTo(...at(long - 4)); ctx.stroke();
    ctx.fillStyle = '#ff604d'; ctx.beginPath(); ctx.arc(lens[0] + 5, lens[1] + 2, 8, 0, 2 * Math.PI); ctx.fill();
    if (kind === 'hold') {
      ctx.fillStyle = '#f6ad77'; ctx.beginPath(); ctx.arc(...at(30), 17, 0, 2 * Math.PI); ctx.fill();
      text('雙手握穩', 90, 215); text('畫面裡不要有手', 400, 210);
    } else text(kind === 'lean' ? '書疊約 10 公分' : '書撐住一端', kind === 'lean' ? 300 : p[0] + (kind === 'far' ? -100 : 30), kind === 'lean' ? 190 : 105);
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#ff604d'; ctx.beginPath(); ctx.arc(530, 30, 8, 0, 2 * Math.PI); ctx.fill(); text('鏡頭', 546, 38);
  }

  function open(root, shot, number, ref, per, apply) {
    const dialog = document.createElement('dialog');
    dialog.className = 'shoot-demo no-print';
    dialog.setAttribute('aria-labelledby','demo-title');
    const valid = Number.isInteger(shot.sec) && shot.sec >= per[0] && shot.sec <= per[1];
    const sec = valid ? shot.sec : 3;
    const total = sec + 4;
    const field = (key, title, items) => '<label>' + title + '<select class="input" id="demo-' + key + '">' +
      Object.keys(items).map(k => '<option' + (shot[key] === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></label>';
    dialog.innerHTML = `
      <div class="row between"><h3 id="demo-title">第 ${number} 鏡 · 看怎麼拍</h3><button class="btn sm" id="demo-close">關閉</button></div>
      ${shot.what ? `<p class="mt1">這一鏡要拍　<b>${UI.esc(shot.what)}</b></p>` : ''}
      <div class="demo-fields small bold">
        ${field('size','景別 · 拍多大',sizes)}${field('angle','角度 · 放多高',angles)}${field('move','運鏡 · 怎麼動',moves)}
      </div>
      <div class="demo-screens">
        <figure><figcaption>iPad 放哪裡</figcaption><canvas width="640" height="360" aria-label="拍攝位置示意"></canvas></figure>
        <figure><figcaption>拍到的範圍 · 小車代表你的主角</figcaption><canvas width="640" height="360" aria-label="橫式取景模擬"></canvas></figure>
      </div>
      <div class="mt1 small shot-rig" id="demo-tip"></div>
      ${valid ? '' : '<p class="small">這鏡的秒數超出範圍，先示範 3 秒。請回分鏡調整。</p>'}
      <div class="demo-timing small bold" style="grid-template-columns:2fr ${sec}fr 2fr">
        <span>先穩住 2 秒</span><span>保留 ${sec} 秒</span><span>再等 2 秒</span>
      </div>
      <input type="range" min="0" max="${total}" step="0.01" value="0" aria-label="拖曳看動作" id="demo-time">
      <div class="row between">
        <button class="btn go" id="demo-play"></button><output id="demo-clock" class="small bold"></output>
        <button class="btn sm" id="demo-apply">套用到第 ${number} 鏡</button>
      </div>
      <div class="demo-ref mt2">
        <img src="${AD_MEDIA}${ref.id}.jpg" alt="${ref.name}參考圖">
        <div><b>構圖參考 · ${ref.name}</b><p class="small">${ref.tip}</p>
        <p class="tiny soft mt1">示範影片 ${ref.time} 附近有這個鏡頭</p></div>
      </div>
      `;
    root.appendChild(dialog);
    const get = selector => dialog.querySelector(selector);
    const [layout, lens] = Array.from(dialog.querySelectorAll('canvas'), el => el.getContext('2d'));
    const slider = get('#demo-time'), play = get('#demo-play');
    function settings() {
      return {size:get('#demo-size').value, angle:get('#demo-angle').value, move:get('#demo-move').value};
    }
    let frame = 0, time = 0, start;
    function paint(t) {
      time = Math.min(total, t);
      slider.value = time;
      const {size, angle, move} = settings();
      const state = scene(move, size, angle, Math.min(1, Math.max(0, (time-2)/sec)));
      if (move === '固定') place(layout, rig({size, angle, move}).kind); else setup(layout, state, move);
      view(lens, state);
      get('#demo-clock').textContent = time.toFixed(1) + ' / ' + total + ' 秒';
      dialog.querySelectorAll('.demo-timing span').forEach((el,i) => {
        el.classList.toggle('current', i === (time < 2 ? 0 : time < 2+sec ? 1 : 2));
      });
      const label = frame ? 'Ⅱ 暫停' : time >= total ? '↻ 重播' : '▶ 播放';
      if (play.textContent !== label) play.textContent = label;
    }
    function stop(t = time) {
      cancelAnimationFrame(frame);
      frame = 0;
      paint(t);
    }
    function tick(now) {
      if (!dialog.open || !dialog.isConnected) return;
      const t = Math.max(0, (now-start)/1000);
      if (t >= total) return stop(total);
      paint(t);
      frame = requestAnimationFrame(tick);
    }
    function run() {
      start = performance.now() - (time >= total ? 0 : time*1000);
      frame = requestAnimationFrame(tick);
    }
    function refresh() {
      const now = Object.assign({what: shot.what}, settings());
      get('#demo-tip').innerHTML = rigHTML(now) + (now.move === '固定' ? '' : '<p>' + moves[now.move] + '</p>');
      stop(0);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) run();
    }
    play.onclick = () => frame ? stop() : run();
    slider.oninput = () => stop(+slider.value);
    dialog.querySelectorAll('select').forEach(select => select.onchange = refresh);
    get('#demo-close').onclick = () => dialog.close();
    get('#demo-apply').onclick = () => {
      dialog.close();
      apply(settings());
    };
    dialog.onclose = () => {
      cancelAnimationFrame(frame);
      dialog.remove();
    };
    dialog.showModal();
    refresh();
  }
  return { open, rig, rigHTML };
})();
