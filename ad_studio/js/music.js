/* W4 配樂庫。曲號對應 media/music/NN-秒數.mp3，請勿任意調換。 */
window.MusicLab = (() => {
  const styles = [
    ["精品奢華","💎",2,"鑽石之光|鋼琴與晶亮高音，慢慢推近","巴黎時尚|輕快切分，跟著鼓點換角度","極簡美學|稀疏琴聲，讓旁白當主角"],
    ["電影預告","🎬",7,"英雄降臨|低音與銅管，從下往上拍","最後倒數|急促鼓點，趕在最後一刻","王者回歸|層層堆疊，主角隆重登場"],
    ["一本正經搞笑","😂",0,"偷偷摸摸|跳動木琴，手悄悄伸進畫面","隆重登場|短促號角，正經介紹小東西","尷尬時刻|故意停拍，留給觀眾反應"],
    ["未來科技","🚀",11,"AI 覺醒|電子脈衝，按下開關","產品發表會|清亮節拍，展示每個功能","星際探索|飄浮長音，慢慢轉動物品"],
    ["神祕懸疑","🔎",9,"消失的線索|低沉撥弦，只露一角","心跳倒數|一聲聲低鼓，愈靠愈近","真相揭曉|高低音交替，最後揭開答案"],
    ["運動熱血","🔥",10,"突破極限|強力和弦，跟著鼓點衝刺","全速前進|快速電子節拍，連續動作","決勝時刻|整齊戰鼓，拍下關鍵一擊"],
    ["皇室古典","👑",8,"皇家舞會|三拍子，展示旋轉的物品","國王駕到|號角進行曲，主角進場","宮廷午後|輕巧撥弦，優雅拿起物品"],
    ["電玩闖關","🎮",6,"冒險開始|復古方波，角色出發","能力升級|向上跳的音階，展示變化","最終魔王|密集低音，挑戰最後一關"],
    ["潮流嘻哈","🎧",6,"街頭態度|彈跳低音，拍出走路的律動","自信登場|厚實重拍，主角定格","節奏玩家|碎拍與短音，跟節奏快剪"],
    ["青春活力","☀️",4,"下課鐘聲|明亮撥弦，收好書包","今天超棒|輕快拍手，拍出好心情","陽光飛揚|跳躍琴聲，快速換場景"],
    ["溫暖療癒","❤️",5,"一直都在|柔和鋼琴，回想陪伴的時光","小小幸福|八音盒，手指輕觸細節","陪伴|溫柔和弦，慢慢拉遠"],
    ["自然生活","🌿",3,"清晨微風|輕柔笛聲，窗邊光影","午後陽光|木吉他分解和弦，日常動作","簡單日常|輕敲木音，留白給環境聲"]
  ];
  const songs = styles.flatMap(([style, icon, contrast, ...titles], group) =>
    titles.map((title, i) => {
      const [name, tip] = title.split('|');
      return { id: group * 3 + i + 1, name, tip, style, icon, group };
    }));
  const source = '課程配樂庫';
  const credit = 'ad_studio（Codex 協作）';
  const license = '課程配樂可用，請標示出處';
  const moods = { 驚喜: 1, 溫暖: 10, 好笑: 2, 帥氣: 3, 安心: 11, 療癒: 10, 懷念: 11 };
  function recommend(w1) {
    let group = styles.findIndex(row => row[0] === w1.style);
    if (group < 0) group = moods[w1.feel] ?? 0;
    const list = songs.filter(song => song.group === group);
    return [...list, songs[styles[group][2] * 3]];
  }
  function prompt(w1) {
    return '我的廣告風格是「' + (w1.style || '還沒決定') + '」。課程推薦以下配樂（最後一首用來製造反差）\n' +
      recommend(w1).map(s => '《' + s.name + '》' + s.style + '，' + s.tip).join('\n');
  }
  // 只用本機媒體元素。以音樂為基準，換曲時讓同一鏡從頭播放。
  function player(root, {sec, beat}, selected) {
    const el = id => root.querySelector('#' + id);
    const video = el('ml-video'), audio = el('ml-audio'), seek = el('ml-seek');
    const toggle = el('ml-toggle'), status = el('ml-status');
    const input = document.getElementById('w4-beat');
    let stopAt = Infinity;
    let current, run = 0, playing = false, videoURL = '', ownURL = '';
    let posterTime = 0, frame = 0, origin = 0;
    let paint = () => {};
    const time = () => current ? audio.currentTime : video.src ? video.currentTime : posterTime;
    const limit = () => Math.min(sec, current && audio.duration || sec, video.src && video.duration || sec);
    function tick() {
      if (!playing) return;
      if (!current && !video.src) posterTime = (performance.now() - origin) / 1000;
      if (time() >= Math.min(stopAt, limit())) {
        const end = Math.min(stopAt, limit());
        pause();
        seekTo(end);
        return;
      }
      if (Math.abs(time() - Number(seek.value)) >= .028) redraw();
      frame = requestAnimationFrame(tick);
    }
    const matched = () => current && current.url === selected();
    const cue = () => matched() && input.value !== '' && input.validity.valid ? +input.value : beat;
    function redraw() {
      seek.max = limit();
      seek.value = Math.min(limit(), time());
      paint(+seek.value, playing);
      el('ml-time').textContent = (+seek.value).toFixed(1) + ' / ' + (+seek.max).toFixed(1) + ' 秒';
      const at = cue();
      const marker = el('ml-marker');
      marker.hidden = at > limit();
      marker.style.left = Math.min(100, 100 * at / limit()) + '%';
      el('ml-at').textContent = (matched() && input.value !== '' && input.validity.valid ? '卡點 ' : '建議 ') + at + ' 秒';
      el('ml-at').classList.toggle('hit', Math.abs(time() - at) < .31);
      el('ml-mark').disabled = !matched() || !audio.readyState;
      el('ml-check').disabled = !current || !audio.readyState || at > limit();
      toggle.textContent = playing ? 'Ⅱ 暫停' : '▶ 播放';
    }
    function pause() {
      cancelAnimationFrame(frame);
      run++;
      stopAt = Infinity;
      playing = false;
      audio.pause();
      video.pause();
      video.playbackRate = 1;
      redraw();
    }
    function sync(force) {
      if (!video.src || video.readyState < 1) return;
      // 長影片反覆跳到關鍵影格會更慢。小誤差只微調靜音畫面的速度，保留原來的音高與節奏。
      const offset = audio.currentTime - video.currentTime;
      if (force || (!video.seeking && Math.abs(offset) > 1)) {
        video.playbackRate = 1;
        video.currentTime = Math.min(video.duration, audio.currentTime);
      } else if (!video.seeking) {
        video.playbackRate = Math.abs(offset) < .018 ? 1 : 1 + Math.max(-.22, Math.min(.22, offset * 1.8));
      }
    }
    function seekTo(t) {
      if (current) {
        audio.currentTime = t;
        sync(true);
      } else if (video.src) video.currentTime = t;
      else {
        posterTime = t;
        origin = performance.now() - t * 1000;
      }
      redraw();
    }
    function failed(message) {
      pause();
      status.textContent = message;
    }
    function play() {
      if (playing) return;
      if (time() >= limit() - .025) seekTo(0);
      origin = performance.now() - time() * 1000;
      const token = ++run;
      playing = true;
      redraw();
      status.textContent = video.src ? '比較看看，換一首，主角給你的感覺有什麼不同？' : '正在用預覽背景播放配樂。也可以加入自己的影片。';
      if (!current) status.textContent = '正在無聲預覽。可到「選配樂」試聽音樂。';
      frame = requestAnimationFrame(tick);
      const tasks = current ? [audio.play()] : [];
      if (video.src) tasks.push(video.play());
      Promise.all(tasks).then(() => {
        if (token === run && current) sync(false);
      }).catch(() => {
        if (token === run) failed('播放失敗。請再按播放，或換用 MP3 音樂、MP4 影片。');
      });
    }
    function prepare(song) {
      if (current?.url === song.url && !audio.error) return;
      pause();
      current = song;
      audio.preload = 'metadata';
      audio.src = song.url;
      el('ml-now').textContent = song.name;
      seekTo(0);
      status.textContent = '按播放或「從頭看三句」，對照字幕和音樂。';
    }
    function preview(song) {
      prepare(song);
      pause();
      seekTo(0);
      play();
    }
    toggle.onclick = () => playing ? pause() : play();
    seek.oninput = () => { stopAt = Infinity; seekTo(+seek.value); };
    input.addEventListener('input', redraw);
    el('ml-mark').onclick = () => {
      pause();
      input.value = Math.min(limit(), audio.currentTime).toFixed(1);
      input.dispatchEvent(new Event('input', {bubbles: true}));
      status.textContent = '已記下第 ' + input.value + ' 秒。剪輯時，把標語或動作移到這一拍。';
    };
    el('ml-check').onclick = () => {
      pause();
      const at = cue();
      stopAt = at + 1.5;
      seekTo(Math.max(0, at - 2));
      play();
      status.textContent = '第 ' + at + ' 秒卡點。看看動作有沒有對上重拍。';
    };
    audio.oncanplay = redraw;
    audio.onloadedmetadata = video.onloadedmetadata = redraw;
    audio.ontimeupdate = () => {
      if (playing && current) sync(false);
      redraw();
    };
    video.onended = audio.onended = pause;
    audio.onerror = () => failed('無法讀取音樂。請換 MP3 或 WAV，或確認配樂檔案已下載。');
    video.onerror = () => {
      if (video.src) {
        setVideo('');
        failed('影片無法播放。請換 MP4（H.264）影片，或先單獨試聽音樂。');
      }
    };
    function setVideo(src, title) {
      pause();
      if (videoURL) URL.revokeObjectURL(videoURL);
      videoURL = src.startsWith('blob:') ? src : '';
      if (src) {
        video.muted = true;
        video.src = src;
      } else {
        video.removeAttribute('src');
        video.load();
      }
      video.hidden = el('ml-remove').hidden = !src;
      el('ml-caption').textContent = title || '字幕預覽背景';
      seekTo(0);
      status.textContent = src ? '影片原聲已靜音，選一首試聽。影片較短時會一起停下。' : '選一首試聽。';
    }
    el('ml-demo').onclick = () => setVideo(AD_MEDIA + 'demo.mp4', '課堂示範片');
    el('ml-remove').onclick = () => setVideo('');
    el('ml-film').onchange = e => {
      const file = e.target.files[0];
      if (file) setVideo(URL.createObjectURL(file), file.name);
      e.target.value = '';
    };
    function silence() {
      pause();
      current = null;
      audio.removeAttribute('src');
      audio.load();
      el('ml-now').textContent = '無聲預覽';
      status.textContent = '目前可以無聲預覽，或選一首試聽。';
      seekTo(0);
    }
    function local(file) {
      pause();
      if (current?.id === 0) silence();
      if (ownURL) URL.revokeObjectURL(ownURL);
      ownURL = URL.createObjectURL(file);
      return ownURL;
    }
    function dispose() {
      pause();
      for (const media of [video, audio]) {
        media.removeAttribute('src');
        media.load();
      }
      if (ownURL) URL.revokeObjectURL(ownURL);
      if (videoURL) URL.revokeObjectURL(videoURL);
    }
    function update() {
      pause();
      status.textContent = matched() ? '拖動時間軸，按「用目前秒數」就能改卡點。' : '按「試聽已選」就能找卡點。';
    }
    function showPlayer() {
      const box = root.querySelector('.ml-console');
      if (box.getBoundingClientRect().top < 0) box.scrollIntoView({block:'start'});
    }
    function jump(t) {
      if (t >= limit()) return false;
      pause();
      seekTo(t);
      showPlayer();
      return true;
    }
    return { prepare, preview, update, pause, silence, local, dispose, time, limit, jump,
      restart() { jump(0); play(); },
      onPaint(fn) { paint = fn; redraw(); }
    };
  }
  function mount(root, w1, ex, version, apply) {
    const { sec, beat } = version;
    const esc = UI.esc;
    const picks = recommend(w1);
    const filterName = w1.style === picks[0].style ? '依 W1 風格' : w1.feel ? '依 W1 想要的感受' : '先試試示範片的風格';
    const favorites = new Set(songs.filter(s => Array.isArray(ex.favorites) && ex.favorites.includes(s.id)).map(s => s.id));
    let chosen = songs.find(s => s.id === ex.songId && ex.src === source);
    let own, mode = 'picks';
    const el = id => root.querySelector('#ml-' + id);
    const url = song => AD_MEDIA + 'music/' + String(song.id).padStart(2, '0') + '-' + sec + '.mp3';
    const download = song => `<a class="btn sm" href="${url(song)}" target="_blank" rel="noopener" download="${song.name}-${sec}秒.mp3" aria-label="下載 MP3：${song.name}，${sec} 秒">下載 MP3</a>${location.protocol === 'file:' ? '<span class="tiny">離線版若開啟播放器，可另存音訊或直接使用 ' + url(song) + '</span>' : ''}`;
    root.innerHTML = `
      <div class="row between"><div class="row ml-tools">
        <button type="button" class="btn" id="ml-music" aria-pressed="true">① 選配樂</button>
        <button type="button" class="btn" id="ml-titles" aria-pressed="false">② 設計字幕</button>
      </div><b class="chip">${sec} 秒版 · 建議第 ${beat} 秒出標語</b></div>
      <p class="small mt1" id="ml-intro">試聽兩首，選用一首，再到「設計字幕」預覽三句文案。也能直接無聲預覽。</p>
      <div class="row ml-tools mt1">
        <button type="button" class="btn sm" id="ml-demo">用示範片</button>
        <button type="button" class="btn sm" id="ml-add">＋ 加入我的試拍影片</button>
        <input hidden type="file" id="ml-film" accept="video/*">
        <button type="button" class="btn sm" id="ml-remove" hidden>移除影片</button>
      </div>
      <div class="ml-layout mt1">
        <div class="ml-console">
          <div id="ml-view"><video playsinline muted preload="metadata" id="ml-video" hidden></video>
          <div id="cc-overlay"><span id="cc-text" hidden></span></div></div>
          <p class="tiny" id="ml-caption">字幕預覽背景</p>
          <audio preload="none" id="ml-audio"></audio>
          <div class="ml-line"><button type="button" class="btn sm" id="ml-toggle">▶ 播放</button>
          <strong id="ml-now">無聲預覽</strong></div>
          <div class="ml-timeline"><span id="ml-marker"></span><input id="ml-seek" type="range" min="0" value="0" max="${sec}" step=".01" aria-label="預覽位置（秒）"></div>
          <div class="row between tiny"><b id="ml-at">建議 ${beat} 秒</b><span id="ml-time">0.0 / ${sec} 秒</span></div>
          <div class="row ml-tools mt1"><button type="button" class="btn sm" id="ml-mark" disabled>用目前秒數</button>
          <button type="button" class="btn sm" id="ml-check" disabled>重播卡點前後</button></div>
          <p class="small mt1" role="status" id="ml-status">可單獨聽音樂，或搭配靜音影片預覽。</p>
        </div>
        <div class="ml-browse">
          <div class="row ml-tools">
            <button class="btn sm" type="button" id="ml-picks">推薦</button>
            <select class="input" aria-label="瀏覽全部配樂或篩選風格" id="ml-style">
              <option value="">12 種風格</option><option value="all">全部 36 首</option>
              ${styles.map(([name, icon], i) => `<option value="${i}">${icon} ${name}</option>`).join('')}
            </select>
            <button class="btn sm" type="button" id="ml-favs">收藏</button>
            <button class="btn sm" type="button" id="ml-local">我的配樂</button>
          </div>
          <div id="ml-own" hidden class="mt1">
            <button type="button" class="btn sm primary" id="ml-file-btn">選擇音樂檔</button>
            <input type="file" accept="audio/*,.mp3,.m4a,.wav" id="ml-file" hidden>
            <p class="small mt1">建議 MP3、M4A 或 WAV。Google 雲端硬碟的檔案可先存到 iPad「檔案」。按「選用」後，請核對曲名、作者、授權和對拍秒數。</p>
          </div>
          <p class="small soft mt1" id="ml-hint"></p>
          <div id="ml-list"></div>
        </div>
        <section id="cc-panel" hidden></section>
      </div>
      <div class="row mt1 ml-choice" id="ml-result" role="status"></div>
      <p class="tiny soft mt1">自備檔案只在這台裝置預覽，不會上傳或放進進度檔。離開 W4 後要重新選檔。合成影片請用 iMovie 或 Shotcut。</p>
      <details class="spark mt1"><summary class="small bold">選好後，怎麼加進影片？（含字幕教學）</summary>
        <p class="small mt1">課程配樂先按「下載 MP3」，自備配樂直接用原檔。把音樂備份到 Google 雲端硬碟。</p>
        <p class="small mt1"><b>iPad · iMovie</b>　把白線移到影片開頭 → 按「＋」→「檔案」→ 點音樂。若瀏覽器直接播放，請用分享選單儲存到「檔案」。</p>
        <p class="small mt1"><b>電腦 · Shotcut</b>　把音樂和影片放在同一個資料夾 → 時間軸選單 ☰ → 新增音訊軌 → 把音樂拖到 A1 開頭。</p>
        <p class="small mt1">在這裡「試聽」並「選用」，按「用目前秒數」可記下卡點。剪輯時手動移動標語或裁切鏡頭，讓畫面跟著重拍切換。聽不清旁白就調小音樂，結尾加淡出。</p>
        <h4 class="mt2">把三句文案加進影片</h4>
        <p class="small mt1">先依分鏡排好影片，剪掉多餘的等待。按「設計字幕」，看好秒數，逐句按「複製」。想讓字只出現在某段，就在這句的起點和終點分割片段。</p>
        <p class="small mt1"><b>iMovie</b>　點時間列中的片段 →「標題」→ 選樣式 → 點畫面上的範例文字 →「編輯」→ 貼上 →「完成」。用手指拖動位置，兩指縮放。<button type="button" class="btn sm" data-guide="iMovie">看 iMovie 加字圖解</button></p>
        <p class="small mt1"><b>Shotcut</b>　點時間軸上的片段 →「濾鏡」→「＋」→ 搜尋 Text → 選 Text: Simple → 貼上文字，拖到合適位置。跨鏡頭時可在上方的透明片段加字。<button type="button" class="btn sm" data-guide="Shotcut">看 Shotcut 加字圖解</button></p>
        <p class="small mt1">從頭看一次，確定三句看得清、沒擋住主角，標語保留至少 2 秒。選旁白時照著秒數錄音，確認人聲清楚。到 W5 看匯出圖解，匯出後回 W4 做第 ④ 項檢核。</p>
      </details>
      <dialog id="ml-guide" aria-label="加字與配樂圖解">
        <div class="row between"><b>留在 W4 看示範</b><button type="button" class="btn sm" id="ml-close">關閉圖解</button></div>
        <div class="mt1"></div>
      </dialog>`;
    const deck = player(root, version, () => chosen?.id ? url(chosen) : chosen?.url);
    const captions = CaptionLab.mount(root, w1, STORE.level('W2')?.extra || {}, ex, version, deck);
    deck.onPaint(captions.render);
    // 直接沿用 W5 的圖解，不離開本頁，也不改動 W5 的剪輯進度。
    const guide = el('guide');
    let stopGuide;
    el('close').onclick = () => guide.close();
    guide.onclose = () => {
      if (stopGuide) stopGuide();
      guide.lastElementChild.replaceChildren();
    };
    root.querySelectorAll('[data-guide]').forEach(btn => btn.onclick = () => {
      deck.pause();
      stopGuide = CutGuide.mount(guide.lastElementChild, btn.dataset.guide, version,
        STORE.level('W2')?.extra || {}, STORE.level('W4')?.extra || {}, 2, () => {}, () => guide.close());
      guide.showModal();
      guide.scrollTop = 0;
    });
    function switchPanel(titles) {
      el('music').setAttribute('aria-pressed', !titles);
      el('titles').setAttribute('aria-pressed', titles);
      root.querySelector('.ml-browse').hidden = titles;
      root.querySelector('#cc-panel').hidden = !titles;
      root.classList.toggle('ml-editing', titles);
      if (titles && chosen) deck.prepare({ ...chosen, url: chosen.id ? url(chosen) : chosen.url });
      el('intro').textContent = titles ?
        '點一句試看，或按「從頭看三句」。影片原聲已靜音，畫面已有的字無法移除。' :
        '比較同一段畫面，換一首音樂，主角給人的感覺有什麼不同？';
    }
    el('music').onclick = () => switchPanel(false);
    el('titles').onclick = () => switchPanel(true);
    function draw() {
      const recommended = mode === 'picks';
      el('own').hidden = mode !== 'local';
      el('style').value = ['picks','favs','local'].includes(mode) ? '' : mode;
      for (const item of ['picks','favs','local']) el(item).setAttribute('aria-pressed', mode === item);
      el('favs').textContent = '收藏 ' + favorites.size;
      let list = songs;
      let hint = '';
      if (recommended) {
        list = picks;
        hint = filterName + ' · ' + picks[0].style + ' × 3，最後一首試反差';
      } else if (mode === 'favs') {
        list = songs.filter(s => favorites.has(s.id));
        if (!list.length) hint = '按曲目旁的 ♡ 就能收藏。';
      } else if (mode === 'local') {
        list = own ? [own] : [];
        hint = '也能直接在 iMovie 用「旁白」錄敲桌節奏，再到下方填曲名和來源。';
      } else if (mode !== 'all') list = songs.filter(s => s.group === +mode);
      el('hint').textContent = hint;
      el('list').innerHTML = list.map((s, i) => {
        const fav = favorites.has(s.id), active = chosen === s;
        return `<article class="ml-song${active ? ' selected' : ''}${recommended && i === 3 ? ' contrast' : ''}">
          <div><b>${s.icon} ${esc(s.name)}</b> <span class="tiny">${recommended && i === 3 ? '試反差 · ' : ''}${s.style}</span>
          <p class="tiny soft">${s.tip}</p></div>
          <div class="ml-actions">
            <button type="button" class="btn sm" data-listen="${s.id}" aria-label="試聽${esc(s.name)}">▶ 試聽</button>
            ${s.id ? `<button type="button" class="btn sm" data-favorite="${s.id}" aria-label="收藏${s.name}" aria-pressed="${fav}">${fav ? '♥' : '♡'}</button>` : ''}
            <button type="button" class="btn sm" data-use="${s.id}" aria-label="${active ? '✓ 已選' : '選用'}${esc(s.name)}" aria-pressed="${active}">${active ? '✓ 已選' : '選用'}</button>
          </div></article>`;
      }).join('');
      el('result').innerHTML = chosen ? `<b>✓ 已選《${esc(chosen.name)}》</b>${chosen.id ? download(chosen) : '使用原檔，請填下方出處。'}
        <button class="btn sm" type="button" id="ml-replay">試聽已選</button>
        <button class="btn sm" type="button" id="ml-clear">取消選用</button>
        <button class="btn sm" type="button" id="ml-next">設計字幕 ↑</button>` : '<span class="small">也可直接在下方填寫其他來源的音樂。</span>';
      if (chosen) {
        el('replay').onclick = () => listen(chosen);
        el('clear').onclick = () => choose(null);
        el('next').onclick = () => { switchPanel(true); root.scrollIntoView({block:'start'}); };
      }
    }
    function listen(s) {
      deck.preview({ ...s, url: s.id ? url(s) : s.url });
      const screen = root.querySelector('.ml-console');
      if (screen.getBoundingClientRect().top < 0) screen.scrollIntoView({block: 'start'});
    }
    function choose(song) {
      if (chosen === song) return;
      chosen = song;
      apply(song);
      deck.update();
      if (song) deck.prepare({ ...song, url: song.id ? url(song) : song.url });
      else deck.silence();
      draw();
      if (song && el('result').getBoundingClientRect().bottom > innerHeight)
        el('result').scrollIntoView({block:'nearest'});
    }
    function browse(value) {
      mode = value || 'picks';
      el('list').scrollTop = 0;
      draw();
    }
    el('add').onclick = () => el('film').click();
    el('file-btn').onclick = () => el('file').click();
    el('file').onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      // 換檔只更新試聽，不清除先前填好的出處。
      if (chosen === own) chosen = undefined;
      own = { id: 0, name: file.name.replace(/\.[^.]+$/, '').slice(0, 30) || '自備配樂',
        icon: '♫', style: '自備配樂', tip: '試聽從音樂開頭開始。', url: deck.local(file) };
      e.target.value = '';
      draw();
    };
    el('style').onchange = e => browse(e.target.value);
    for (const key of ['picks','favs','local']) el(key).onclick = () => browse(key);
    el('list').onclick = e => {
      const button = e.target.closest('button');
      if (!button) return;
      const { listen: id, favorite, use } = button.dataset;
      const song = songs[+(id || favorite || use) - 1] || own;
      if (id) listen(song);
      else if (favorite) {
        if (favorites.has(song.id)) favorites.delete(song.id);
        else favorites.add(song.id);
        STORE.saveLevel('W4', {extra: {favorites: [...favorites]}, autosave: true});
        draw();
        el('list').querySelector('[data-favorite="' + favorite + '"]')?.focus({preventScroll: true});
      } else choose(song);
    };
    draw();
    return { dispose() {
        if (guide.open) guide.close();
        deck.dispose();
      }, selection: () => chosen?.id || null,
      issue: captions.issue, reveal() { switchPanel(true); captions.reveal(); }
    };
  }
  return { mount, prompt, source, license, credit };
})();
