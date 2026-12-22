/* 離線剪輯圖解。每按一次只示範一個動作，學生回到自己的剪輯軟體實作。 */
window.CutGuide = (() => {
  const names = ['匯入','剪短','加字','配樂','對拍','匯出'];
  function lessons(ipad, v, w2, w4) {
    const beat = w4.beat ?? v.beat;
    const end = w2.lines?.end || '想坐哪裡，就坐哪裡';
    const music = w4.name || '我的配樂';
    const titleAt = w4.captions?.[v.sec]?.[2]?.[0] ?? v.beat;
    const intro = ipad ? [
      ['＋ 影片','開啟 iMovie，點「開始新計畫案」→「影片」。'],
      ['✓ 選片段','從「照片」選出拍得最好的片段。雲端原片先存回 iPad。'],
      ['製作影片','點「製作影片」。下方一排小圖叫時間列，長按片段可拖動排序。']
    ] : [
      ['開啟檔案','把影片與配樂下載到同一資料夾。開啟 Shotcut，按「開啟檔案」，選第一鏡。'],
      ['拖到 V1','將來源播放器裡的畫面拖到下方時間軸。第一條影片軌叫 V1。'],
      ['接在後面','開啟下一鏡，拖到前一鏡右邊。照鏡號接好，再把專案另存成 .mlt。']
    ];
    const trim = [
      [ipad?'點選片段':'選取 V1 片段', ipad?'在時間列點一下片段。找到兩端的黃色邊框。':'點時間軸的一段影片。把滑鼠移到最左邊，等游標變成可拖動的邊緣。'],
      ['左端往右拖','拖動左邊緣，剪掉手還沒開始動的等待時間。'],
      ['右端往左拖','拖動右邊緣，把多拍的尾巴剪掉。每鏡約 ' + v.per.join('～') + ' 秒。'],
      ['▶ 看一次',ipad?'點播放。若兩鏡之間有不想要的轉場，點中間的轉場圖示選「無」。':'把後一段緊接前一段，避免中間出現黑畫面。按空白鍵播放或暫停。']
    ];
    const titles = [
      [ipad?'剪刀 → 分割':'按 S 分割','先做收尾標語。把播放線移到第 ' + titleAt + ' 秒，選中片段。若落在片段中間，' + (ipad?'點剪刀，再點「分割」。':'按 S 分割。') + '已經是片段開頭就跳過。'],
      [ipad?'T 標題':'濾鏡 → ＋','只選要加字的片段。' + (ipad?'點下方「標題」，選一種簡單的樣式。':'在「濾鏡」按＋，搜尋 Text，選 Text: Simple。')],
      [ipad?'編輯 → 完成':'貼上文字', (ipad?'點畫面上的範例字 →「編輯」→ 貼上 →「完成」。':'把文字欄裡的範例字換掉。') + '試用「' + end + '」。'],
      ['調整位置','移到不擋主角的位置，標語至少保留 2 秒。照同樣做法加開場和特色句。' + (w2.mode?.includes('旁白')?'若用旁白，照三句的秒數錄音。':'')]
    ];
    const audio = ipad ? [
      ['白線移到開頭','先將 MP3 存進「檔案」。拖動時間列，讓垂直白線對齊第一鏡開頭。'],
      ['＋ → 檔案','按「加入媒體」→「檔案」，找到《' + music + '》。'],
      ['點一下音樂','點檔名加入。從頭播放，核對影片下方音樂片段有沒有從 0 秒開始。']
    ] : [
      ['☰ 時間軸','在時間軸左上方找三條線的選單。'],
      ['新增音訊軌','選新增音訊軌（Add Audio Track），在影片下方找到 A1。'],
      ['拖到 A1','把《' + music + '》從資料夾拖到 A1 最左邊，讓影片和配樂從 0 秒一起開始。']
    ];
    const mix = [
      ['第 ' + beat + ' 秒','從重拍前約 2 秒開始聽。第 ' + beat + ' 秒要配上標語或一個明顯動作。'],
      ['移動切換點','太早就加長前一鏡，太晚就縮短。重新確認標語能看足 2 秒。'],
      [ipad?'音訊 → 音量':'Gain / Volume',ipad?'點音樂片段 →「音訊」。向左拖音量滑桿，讓人聲聽得清楚。':'選 A1 的音樂片段，從「濾鏡」加入 Gain / Volume，向左調小音量。'],
      [ipad?'音訊 → 淡化':'右上角往左拖','先把音樂尾端修到和影片一樣長。' + (ipad?'點音樂 →「音訊」→「淡化」，拖曳右側控點。':'滑鼠移到音樂片段右上角，把圓點往左拖。') + '聽最後一秒是否慢慢變小。']
    ];
    const output = ipad ? [
      ['完成 → 分享','回到計畫案詳細資訊，點分享按鈕，選「分享影片」。'],
      ['1080p','在選項選 1080p（若有），再選儲存影片。在「照片」找到影片，播放一次。'],
      ['上傳成片','將可播放影片上傳 Google 雲端硬碟「成片」，從雲端再看一遍，確認有聲音。'],
      ['備份計畫案','回到分享選單，另用「輸出計畫案」存到「檔案」，上傳「剪輯」。下次用這份才能接著剪。']
    ] : [
      ['匯出 Export','先儲存 .mlt 專案。按「匯出」，確認來源是時間軸（Timeline）。'],
      ['匯出檔案','選 H.264 的 MP4 設定，確認 1080p。按「匯出檔案」，取新檔名，等工作完成。'],
      ['上傳成片','開啟剛輸出的 MP4，檢查畫面和聲音。上傳 Google 雲端硬碟「成片」，再從雲端看一次。'],
      ['備份專案','把 .mlt 和所有影片、音樂放在原本的位置，整個資料夾壓成 ZIP，上傳「剪輯」。換電腦先下載解壓。']
    ];
    return [intro,trim,titles,audio,mix,output];
  }

  function mount(root, app, v, w2, w4, start, record, back) {
    root.classList.add('cut-guide');
    const ipad = app === 'iMovie';
    const steps = lessons(ipad,v,w2,w4);
    const esc = UI.esc;
    const hints = [
      '畫面下方看得到依序排列的片段。',
      '從頭播放，沒有多餘的等待或黑畫面。',
      '三句話都在對的時段，文字沒有擋到主角。',
      '影片一開始就有聲音，音樂沒有放到影片軌上。',
      '節拍和動作對上，聽得清人聲，音樂自然收尾。',
      '「成片」有可播放影片，「剪輯」有能繼續修改的備份。'
    ];
    const help = [
      ['找不到拍好的影片？', ipad ? '先從雲端把影片存到 iPad，在「照片」播放一次，再回 iMovie 選片段。' : '先把影片下載到電腦。若拿到 ZIP，請解壓縮後再開啟影片，把畫面拖到 V1。'],
      ['剪完有停頓或黑畫面？', ipad ? '拖短片段開頭和結尾的等待時間。檢查兩鏡之間的轉場，試著選「無」。' : '把後一段往左拖到緊貼前一段。從接縫前一秒開始播放確認。'],
      ['字幕出現得太早或太久？', '在這句話的開始和結束位置分割，只選中間那段加字。' + (ipad ? '點「標題」後，在畫面上點範例字來改文字。' : '在該段加 Text: Simple 濾鏡，換掉範例字。') + '片尾至少留兩秒。'],
      ['音樂沒有從頭播放？', ipad ? '先在「檔案」找到 MP3。將白線移回第一鏡開頭，再加入音樂。' : '檢查音樂是否放到 A1，把左端對齊第一鏡的開頭。'],
      ['旁白被蓋過或音樂突然中斷？', '先選音樂片段，用「' + (ipad ? '音訊 → 音量' : 'Gain / Volume') + '」降低音量，再做結尾淡出。戴耳機聽最後三秒。'],
      ['不知道該交哪一份？', '交能直接播放的影片和正式說明卡 PNG。' + (ipad ? '「分享影片」用來交件，「輸出計畫案」用來續剪。' : '交匯出的 MP4。把 .mlt 和素材一起備份，方便續剪。') + '用學校帳號打開雲端的兩份檔案，確認圖片正確、影片有聲音。']
    ];
    let timer = 0;
    let step = Number.isInteger(start) && steps[start] ? start : 0, frame = 0;
    root.innerHTML = `
      <div class="row between"><b>${ipad ? 'iPad · iMovie' : '電腦 · Shotcut'} 跟著做</b>
      <span class="tiny soft">站內圖解 · 6 步驟</span></div>
      <p class="small soft mt1">這是操作示意圖。看黃色提示，按「下一個動作」或播放這一步，再切到剪輯軟體做一次。按鈕位置會因版本不同。</p>
      <div class="cut-tabs mt1">${names.map((n,i)=>`<button class="btn sm" type="button" data-cut="${i}">${i+1} ${n}</button>`).join('')}</div>
      <div class="cut-layout mt1">
        <div class="cut-stage ${ipad?'pad':'pc'}" aria-hidden="true"></div>
        <div class="cut-side"><div aria-live="polite" class="cut-action"></div>
        <div class="row mt1"><button class="btn sm" type="button" id="cut-prev">上一步</button>
        <button class="btn primary sm" type="button" id="cut-next">下一個動作</button>
        <button class="btn sm" id="cut-again" type="button">重看</button>
        <button class="btn sm" id="cut-play" type="button">▶ 播放這一步</button></div></div>
      </div><div id="cut-lines"></div>
      <details class="cut-help mt1"><summary class="small bold"></summary>
        <p class="small mt1"></p><button type="button" class="btn sm mt1">從這一步重看</button>
      </details>`;
    const get = selector => root.querySelector(selector);
    function scene(label) {
      const last = frame === steps[step].length-1;
      const align = step===4 && frame>=1;
      const at = Math.max(0,Math.min(100,(w4.beat ?? v.beat)/v.sec*100));
      const cursor = step===4 ? at : step===2 ? Math.max(0,Math.min(100,(w4.captions?.[v.sec]?.[2]?.[0] ?? v.beat)/v.sec*100)) : step===1 ? 44 : step===5 ? 96 : 1;
      const trim = step===1 && !last;
      const audio = step>3 || (step===3 && frame===2);
      const end = esc(w2.lines?.end || '想坐哪裡，就坐哪裡');
      const picture = step===2 || step===4;
      const stage = get('.cut-stage');
      stage.dataset.step = step;
      stage.dataset.frame = frame;
      const line = step===2 && frame<2 ? (frame===1?'輸入文字':'') : end;
      const title = step===2 && frame===2 ? 'middle' : 'lower';
      const controls = step===3 && frame===1 ?
        '<div class="cut-pop">' + (ipad ? '＋　檔案　›　♫ '+esc(w4.name||'我的配樂')+'.mp3' : '☰　軌道操作　›　新增音訊軌 A1') + '</div>' :
        step===4 && frame===2 ? '<div class="cut-pop">🔉 <span class="cut-level"></span> 調低音量</div>' :
        step===0 && frame===1 && !ipad ? '<div class="cut-pop">↓ 拖到下方的 V1</div>' : '';
      const track = `<div class="cut-tracks">
        <div class="cut-time"><span>0 秒</span><span>${step===4?'重拍 '+esc(w4.beat ?? v.beat)+' 秒':'播放線'}</span><span>${v.sec} 秒</span></div>
        <div class="cut-lane"><b>${ipad?'影片':'V1'}</b><div class="cut-rail">
        ${trim ? `<div class="cut-trimming trim-${frame}"><b>保留動作</b></div>` :
          (step===0 && !last ? '<span class="cut-empty">把影片放在這裡</span>' :
          ['開場','特色','收尾'].map((s,i)=>`<span class="cut-clip clip-${i} ${step===2 && i===2?'target':''}">${s}</span>`).join(''))}
        ${step===4 ? `<i class="cut-beat" style="left:${align?at:Math.max(6,at-16)}%">◆</i>` : ''}
        <i class="cut-head" style="left:${cursor}%"></i></div></div>
        <div class="cut-lane"><b>${ipad?'音樂':'A1'}</b><div class="cut-rail">
        ${audio ? `<div class="cut-sound ${step===4&&frame>=2?'quiet':''} ${step>4||step===4&&last?'ending':''}">${esc(w4.name||'我的配樂')}</div>` :
        `<span class="cut-empty">${step===3?'從最左邊開始':'音樂位置'}</span>`}
        </div></div></div>`;
      const result = step===5 ? `<div class="cut-file"><b>${['↗','▶','☁','▣'][frame]}</b>
          <strong>${['分享成片','1080p 影片','雲端硬碟 ／ 成片',ipad?'剪輯 ／ 計畫案':'剪輯 ／ 專案.zip'][frame]}</strong></div>` :
        step===0 && !last ? `<div class="cut-tiles">${['color','low','wide'].map((img,i)=>`<span style="background-image:url(${AD_MEDIA}${img}.jpg)">${frame||!ipad?'✓ ':''}${i+1}</span>`).join('')}</div>` :
        `<div class="cut-screen">${picture && line ? `<strong class="${title}">${line}</strong>` : ''}</div>`;
      const button = `<div class="cut-toolbar"><span>${ipad?'iMovie':'Shotcut'}</span><b>${esc(label)}</b></div>`;
      stage.innerHTML = (ipad?'':button) + '<div class="cut-visual">' + result + controls + '</div>' + track + (ipad?button:'');
    }
    function draw() {
      root.querySelectorAll('[data-cut]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.cut===step));
      const [label,copy] = steps[step][frame];
      const last = frame===steps[step].length-1;
      scene(label);
      get('.cut-action').innerHTML = `<p class="kicker">動作 ${frame+1} / ${steps[step].length}</p><h4>${esc(label)}</h4>
        <p class="small mt1">${esc(copy)}</p><p class="tiny soft mt1">做完要看到或聽到什麼？</p><p class="small bold">${hints[step]}</p>`;
      const [question,answer] = help[step];
      get('.cut-help summary').textContent = question;
      get('.cut-help p').textContent = answer;
      const finish = back ? '回配樂與字幕實驗室' :
        document.getElementById('back-to-music') ? '去做 W4 回放檢核' : '去檢查成片 ↓';
      get('#cut-next').textContent = last ? (step===5 ? finish : '下一步 · '+names[step+1]) : '下一個動作 →';
      get('#cut-play').textContent = timer ? 'Ⅱ 暫停示範' : '▶ 播放這一步';
      get('#cut-prev').disabled = !step && !frame;
      get('#cut-lines').innerHTML = step===2 ? `<p class="small mt1">${esc(CaptionLab.summary(v,w4))}</p>
        <div class="row mt1">${['open','feat','end'].map((k,i)=>`<button type="button" class="btn sm" data-line="${k}" ${w2.lines?.[k]?'':'disabled'}>複製${['開場句','特色句','標語'][i]}</button>`).join('')}
        <span class="tiny" role="status">${w2.lines?.end?'':'先到 W2 填文案。'}</span></div>` : '';
      root.querySelectorAll('[data-line]').forEach(btn=>btn.onclick=()=>
        UI.copy(w2.lines[btn.dataset.line],ok=>get('#cut-lines span').textContent=ok?'已複製，可貼到剪輯軟體。':'請回 W4 手動複製。'));
    }
    function stop() {
      clearInterval(timer);
      timer = 0;
    }
    get('#cut-play').onclick = () => {
      if (timer) stop();
      else {
        if (frame === steps[step].length-1) frame = 0;
        timer = setInterval(() => {
          if (!root.isConnected) return stop();
          frame++;
          if (frame === steps[step].length-1) stop();
          draw();
        }, 3400);
      }
      draw();
    };
    function go(i,f=0) {
      stop();
      if (i !== step) record(i);
      step=i;
      frame=f;
      draw();
    }
    root.querySelectorAll('[data-cut]').forEach(btn=>btn.onclick=()=>go(+btn.dataset.cut));
    get('#cut-prev').onclick=()=>frame?go(step,frame-1):go(step-1,steps[step-1].length-1);
    get('#cut-again').onclick=()=>go(step);
    get('.cut-help button').onclick=()=>{
      get('.cut-help').open = false;
      go(step);
      root.scrollIntoView({block:'nearest'});
    };
    get('.cut-help').ontoggle=()=>{ if(get('.cut-help').open && timer) { stop(); draw(); } };
    get('#cut-next').onclick=()=>{
      if (frame+1 < steps[step].length) go(step,frame+1);
      else if (step<5) go(step+1);
      else if (back) back();
      else if (document.getElementById('back-to-music')) document.getElementById('back-to-music').click();
      else document.getElementById('film-check').scrollIntoView({block:'start'});
    };
    draw();
    return stop;
  }
  return {mount};
})();
