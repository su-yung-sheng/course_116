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
    const limit = () => Math.min(sec, audio.duration || sec, video.src ? video.duration || sec : sec);
    const matched = () => current && current.url === selected();
    const cue = () => matched() && input.value !== '' && input.validity.valid ? +input.value : beat;
    function redraw() {
      seek.max = limit();
      seek.value = Math.min(limit(), audio.currentTime);
      el('ml-time').textContent = (+seek.value).toFixed(1) + ' / ' + (+seek.max).toFixed(1) + ' 秒';
      const at = cue();
      const marker = el('ml-marker');
      marker.hidden = at > limit();
      marker.style.left = Math.min(100, 100 * at / limit()) + '%';
      el('ml-at').textContent = (matched() && input.value !== '' && input.validity.valid ? '卡點 ' : '建議 ') + at + ' 秒';
      el('ml-at').classList.toggle('hit', Math.abs(audio.currentTime - at) < .31);
      el('ml-mark').disabled = !matched() || !audio.readyState;
      el('ml-check').disabled = !current || !audio.readyState || at > limit();
      toggle.textContent = playing ? 'Ⅱ 暫停' : '▶ 播放';
    }
    function pause() {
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
      audio.currentTime = t;
      sync(true);
      redraw();
    }
    function failed(message) {
      pause();
      status.textContent = message;
    }
    function play() {
      if (!current) return;
      if (audio.currentTime >= limit() - .025) seekTo(0);
      const token = ++run;
      playing = true;
      redraw();
      status.textContent = video.src ? '比較看看，換一首，主角給你的感覺有什麼不同？' : '目前只播放音樂。加入影片就能一起看。';
      const tasks = [audio.play()];
      if (video.src) tasks.push(video.play());
      Promise.all(tasks).then(() => {
        if (token === run) sync(false);
      }).catch(() => {
        if (token === run) failed('播放失敗。請再按播放，或換用 MP3 音樂、MP4 影片。');
      });
    }
    function preview(song) {
      pause();
      current = song;
      if (audio.getAttribute('src') !== song.url) audio.src = song.url;
      el('ml-now').textContent = song.name;
      toggle.disabled = seek.disabled = false;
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
      if (playing && audio.currentTime >= Math.min(stopAt, limit())) pause();
      else if (playing) sync(false);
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
      el('ml-view').hidden = !src;
      el('ml-caption').textContent = title || '';
      if (current) seekTo(0);
      status.textContent = src ? '影片原聲已靜音，選一首試聽。影片較短時會一起停下。' : '選一首試聽。';
    }
    el('ml-demo').onclick = () => setVideo('media/demo.mp4', '課堂示範片');
    el('ml-remove').onclick = () => setVideo('');
    el('ml-film').onchange = e => {
      const file = e.target.files[0];
      if (file) setVideo(URL.createObjectURL(file), file.name);
      e.target.value = '';
    };
    function local(file) {
      pause();
      if (current?.id === 0) {
        audio.removeAttribute('src');
        audio.load();
        current = null;
        toggle.disabled = seek.disabled = true;
        el('ml-now').textContent = '請按試聽';
      }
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
    return { preview, update, local, dispose };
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
    const url = song => 'media/music/' + String(song.id).padStart(2, '0') + '-' + sec + '.mp3';
    const download = song => `<a class="btn sm" href="${url(song)}" target="_blank" rel="noopener" download="${song.name}-${sec}秒.mp3" aria-label="下載${song.name}，${sec}秒 MP3">下載 MP3</a>${location.protocol === 'file:' ? '<span class="tiny">離線版若開啟播放器，可另存音訊或直接使用 ' + url(song) + '</span>' : ''}`;
    root.innerHTML = `
      <div class="row between"><h4>① 配樂反差實驗室</h4><b class="chip">${sec} 秒版 · 第 ${beat} 秒出標語</b></div>
      <p class="small mt1">先聽兩首，再按「選用」。想看效果？挑一段影片，換曲時會從頭重播。</p>
      <div class="row ml-tools mt1">
        <button type="button" class="btn sm" id="ml-demo">用示範片</button>
        <button type="button" class="btn sm" id="ml-add">＋ 加入我的試拍影片</button>
        <input hidden type="file" id="ml-film" accept="video/*">
        <button type="button" class="btn sm" id="ml-remove" hidden>移除影片</button>
      </div>
      <div class="ml-layout mt1">
        <div class="ml-console">
          <div id="ml-view" hidden><video playsinline muted preload="metadata" id="ml-video" hidden></video>
          <p class="tiny" id="ml-caption"></p></div>
          <audio preload="none" id="ml-audio"></audio>
          <div class="ml-line"><button type="button" class="btn sm" id="ml-toggle" disabled>▶ 播放</button>
          <strong id="ml-now">請按試聽</strong></div>
          <div class="ml-timeline"><span id="ml-marker"></span><input id="ml-seek" type="range" min="0" value="0" max="${sec}" step=".01" aria-label="試聽位置（秒）" disabled></div>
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
      </div>
      <div class="row mt1 ml-choice" id="ml-result" role="status"></div>
      <p class="tiny soft mt1">自備檔案只在這台裝置預覽，不會上傳或放進進度檔。離開 W4 後要重新選檔。合成影片請用 iMovie 或 Shotcut。</p>
      <details class="spark mt1"><summary class="small bold">選好後，怎麼加進影片？</summary>
        <p class="small mt1">課程配樂先按「下載 MP3」，自備配樂直接用原檔。把音樂備份到 Google 雲端硬碟。</p>
        <p class="small mt1"><b>iPad · iMovie</b>　把白線移到影片開頭 → 按「＋」→「檔案」→ 點音樂。若瀏覽器直接播放，請用分享選單儲存到「檔案」。</p>
        <p class="small mt1"><b>電腦 · Shotcut</b>　把音樂和影片放在同一個資料夾 → 時間軸選單 ☰ → 新增音訊軌 → 把音樂拖到 A1 開頭。</p>
        <p class="small mt1">在這裡「試聽」並「選用」，按「用目前秒數」可記下卡點。剪輯時手動移動標語或裁切鏡頭，讓畫面跟著重拍切換。聽不清旁白就調小音樂，結尾加淡出。</p>
      </details>`;
    const deck = player(root, version, () => chosen?.id ? url(chosen) : chosen?.url);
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
            <button type="button" class="btn sm" data-use="${s.id}" aria-label="選用${esc(s.name)}" aria-pressed="${active}">${active ? '✓ 已選' : '選用'}</button>
          </div></article>`;
      }).join('');
      el('result').innerHTML = chosen ? `<b>✓ 已選《${esc(chosen.name)}》</b>${chosen.id ? download(chosen) : '使用原檔，請填下方出處。'}
        <button class="btn sm" type="button" id="ml-replay">試聽已選</button>
        <button class="btn sm" type="button" id="ml-clear">取消選用</button>` : '<span class="small">也可直接在下方填寫其他來源的音樂。</span>';
      if (chosen) {
        el('replay').onclick = () => listen(chosen);
        el('clear').onclick = () => choose(null);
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
    return { dispose: deck.dispose, selection: () => chosen?.id || null };
  }
  return { mount, prompt, source, license, credit };
})();
