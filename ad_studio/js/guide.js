/* 工作站共用的筆盒示範、物品靈感與逐鏡拍攝。 */
window.AdGuide = (function () {
  const esc = UI.esc;
  const modes = ['完全沒想法，跟著做','給我靈感','我有自己的想法'];
  // 物品、原來的印象、特色、反差角色、示範動作都來自 js/ideas.js
  const items = AD_IDEAS.map(x => [x.name, x.usual, Object.keys(x.traits).join('|'), Object.keys(x.roles).join('|'), x.action]);
  const shots = [
    ['猜猜主角','特寫 · 平視','讓後鏡頭對準拉鍊頭，只露出筆盒一角。','手指靠近拉鍊，停一下。','看得清拉鍊紋路，還看不到整個筆盒。','先讓手指停在拉鍊上，再輕碰一下。'],
    ['打開基地','近景 · 平視','橫放 iPad，架穩在筆盒正前方。','手從左往右拉開拉鍊。','從開始到拉完，手都沒有擋住拉鍊。','把筆盒轉向另一側，反方向拉開。'],
    ['找到目標','中景 · 俯拍','先攤開筆盒，雙手拿穩 iPad 從正上方拍。','讓紅筆在整排文具中間，穩住畫面。','看得到整排筆，一眼能找到紅筆。','紅筆放到最旁邊，留白讓紅色更明顯。'],
    ['紅筆出動','近景 · 仰拍','把 iPad 架在桌面，朝筆盒微微仰拍，避開人臉。','捏住紅筆，向上抽出畫面。','看得出來手一伸就拿到想要的筆。','從側面拍手拿紅筆，最後停在白紙上。'],
    ['留下標語','遠景 · 俯拍','雙手拿穩 iPad，往後退到能拍進整張課桌。','放好筆盒、紅筆和打勾的紙，畫面保持不動。','下方有空間放「一秒出動」，文字能讀完。','筆盒放右上角，左下角留給標語。']
  ];

  // 共用同一個筆盒的五張取景圖，逐鏡示範或依秒數播放。
  function frame(i) {
    const pen = (x,y,c,r=0) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect width="106" height="10" rx="5" fill="${c}"/><path d="M106 0l13 5-13 5" fill="#fff5cb"/><path d="M115 4l5 1-5 2" fill="#28394c"/><path d="M15 0v10" stroke="white" stroke-width="3"/></g>`;
    const zip = `<rect width="208" height="72" rx="19" fill="#104563"/><rect width="208" height="61" rx="18" fill="#167c89"/><path d="M6 17h196" stroke="#092f48" stroke-width="8"/><path d="M6 17h196" stroke="#f6cf83" stroke-width="4" stroke-dasharray="3 3"/><rect x="84" y="35" width="42" height="14" rx="4" fill="#ffdf9a"/>`;
    const open = `<rect x="-4" y="-9" width="192" height="100" rx="16" fill="#113b56"/><rect width="180" height="84" rx="14" fill="#198392"/><rect x="9" y="7" width="162" height="70" rx="9" fill="#c6ece4"/>${pen(22,15,'#2764b1')}${i===2?pen(32,35,'#c23935'):''}${pen(23,56,'#166447')}`;
    const hand = `<path d="M-8 -90v76q3 29 16 10l5 -39q7 -17 13 -1l-3 37q-1 14 11 3l16 -37v-49Z" fill="#f6ad77" stroke="#633f38" stroke-width="2"/>`;
    const pull = `<rect x="-8" y="11" width="16" height="12" rx="3" fill="#ffc354" stroke="#453228"/><rect x="-4" y="17" width="8" height="16" rx="3" fill="#fff3b6" stroke="#453228"/>`;
    const scene = [
      `<g transform="translate(-25 58) scale(2.3)">${zip}<g transform="translate(57)">${pull}</g></g><g data-motion transform="translate(110 75) scale(1.5)">${hand}</g>`,
      `<g transform="translate(53 65)">${zip}</g><g data-motion transform="translate(207 65)">${pull}<g transform="translate(0 17)">${hand}</g></g><path d="M71 47h97l-10 -9m10 9-10 9" stroke="#183b50" stroke-width="5" fill="none"/>`,
      `<g transform="translate(71 39)">${open}</g>`,
      `<g transform="translate(29 102) scale(1.38 .72)">${open}</g><g data-motion transform="translate(86 83) rotate(-19)">${pen(0,0,'#c23935')}<g transform="translate(73 6)">${hand}</g></g><path d="M240 93V34l-10 10m10 -10 10 10" stroke="#183b50" stroke-width="5" fill="none"/>`,
      `<g transform="translate(38 55) rotate(-9) scale(.57)">${open}</g><g transform="translate(168 13) rotate(8)"><rect width="93" height="115" fill="#fffefa"/><path d="M12 22h66M12 38h66M12 54h66" stroke="#bdced6" stroke-width="3"/><path d="M26 77l13 12 24-31" fill="none" stroke="#be3838" stroke-width="5"/></g>${pen(139,117,'#c23935',-61)}`
    ];
    return `<svg viewBox="0 0 320 180" role="img" aria-label="${shots[i][2]}${shots[i][3]}"><rect width="320" height="180" fill="#f3d4a6"/><path d="M0 33H320M0 97H320M0 159H320" stroke="#e9bf8c" stroke-width="3"/>${scene[i]}</svg>`;
  }
  const tips = [
    ['先看一支廣告怎麼排','先猜拉鍊屬於什麼，再看紅筆出動。學兩招就好：「局部揭曉」先藏主角，「手部互動」拍出用途。','輪到你了。往下看劇照，挑兩招。再替助教取名，寫三條自己會守的規則，貼上它真正的回答。'],
    ['把普通物品變成主角','普通的筆盒 → 文具的秘密基地。拉開拉鍊、攤開筆盒、快速找到筆。把「快速找到筆」當成最重要的特色。','拿一樣手邊的物品，挑出三個真的能拍到的特色。'],
    ['把特色寫成三句話','「我的筆盒很好用」太籠統。想像上課急著找紅筆，把「好用」換成看得見的動作。','點輸入框下方的句子就會填進去，有＿＿的再點一個詞。填好後唸一次，改成你會說的話。'],
    ['從一句話拆成五鏡','「找筆很快」怎麼拍？先看到整排筆，再拍手直接抽出紅筆。兩個畫面就能說明特色。','按「產生鏡頭草稿」，再一鏡一鏡點「在哪裡拍」和「手怎麼動」。先拿實物試一次，拍不到就改字。'],
    ['對著時間剪一次','每鏡錄 7 秒，剪掉頭尾各 2 秒。選電影預告風的配樂，第 12 秒切到整張桌子，讓標語一起出現。','圖解沒有聲音。往下選歌試聽，再切到 iMovie 或 Shotcut 剪自己的影片，匯出後播放檢查。'],
    ['看完再改一處','同學說「最後一句來不及讀」。把「隨時準備好完成任務」改成「一秒出動」，停留 3 秒。重看後才決定是否通過。','寫自己的觀察。修過影片要重新匯出。最後交最新成片和正式說明卡 PNG。']
  ];
  const phrases = ['任務來了！','拉開，立刻找到。','一秒出動。'];
  const btn = (key,label,cls='') => `<button type="button" class="btn sm ${cls}" ${key}>${label}</button>`;
  function player(root) {
    root.innerHTML = `<div class="ag-strip">${shots.map((s,i)=>btn(`data-shot="${i}" aria-label="${i+1} ${s[0]}，示範第 ${i+1} 鏡"`,`${frame(i)}${i+1} ${s[0]}`)).join('')}</div>
      <div class="ag-panels"><div><div class="ag-frame"></div>
      <div class="row mt1">${btn('data-play','▶ 播放 15 秒圖解','primary')}<b data-clock></b></div></div>
      <div data-how></div></div><p class="small mt1">拍法　先穩住 2 秒 → 拍動作 3 秒 → 再等 2 秒。回放確認後，剪輯時留中間 3 秒。</p>`;
    let t=0, timer, last=-1, motion, second=-1;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const play=root.querySelector('[data-play]');
    const choices=root.querySelectorAll('[data-shot]');
    function paint(animate=false) {
      const i=Math.min(4, Math.floor(t/3)), s=shots[i];
      if(i!==last || !animate) {
        last=i; second=-1;
        choices.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
        const area=root.querySelector('.ag-frame');
        area.innerHTML=frame(i)+'<span></span>';
        motion=area.querySelector('[data-motion]');
        root.querySelector('[data-how]').innerHTML=`<b>第 ${i+1} 鏡　${s[0]} · ${s[1]}</b><p>${s[2]}</p><p><b>動作　</b>${s[3]}</p><p><b>回放檢查　</b>${s[4]}</p><details><summary>換一種拍法</summary>${s[5]}</details>`;
      }
      if (second!==Math.floor(t)) {
        second=Math.floor(t);
        root.querySelector('.ag-frame span').textContent=t<3?phrases[0]:t<4?'':t<11?phrases[1]:t<12?'':phrases[2];
        root.querySelector('[data-clock]').textContent=second+' / 15 秒';
      }
      if (animate && motion && !reduced.matches) {
        const u=Math.min(1,Math.max(0,(t-i*3-.35)/2.25)), k=u*u*(3-2*u);
        if (i===0) motion.setAttribute('transform','translate(110 '+(12+75*k)+') scale(1.5)');
        if (i===1) motion.setAttribute('transform','translate('+(69+173*k)+' 65)');
        if (i===3) motion.setAttribute('transform','translate(77 '+(127-145*k)+') rotate('+(-18*k)+')');
      }
    }
    function stop() {
      cancelAnimationFrame(timer); timer=null;
      play.textContent=t===15?'↻ 再看一次':t?'▶ 從這裡播放':'▶ 播放 15 秒圖解';
    }
    choices.forEach((b,i)=>b.onclick=()=>{t=i*3;stop();paint();});
    play.onclick=()=>{
      if(timer) return stop();
      if(t===15)t=0;
      play.textContent='暫停';
      const origin=performance.now()-t*1000;
      function tick(now) {
        if(!root.isConnected || !root.getClientRects().length || document.hidden) return stop();
        t=Math.min(15, Math.max(0,(now-origin)/1000)); paint(true);
        if(t===15) stop(); else timer=requestAnimationFrame(tick);
      }
      timer=requestAnimationFrame(tick);
    };
    paint();
    return stop;
  }

  // 課程版用座號和班級（907 → 7 班）；獨立版兩者都沒有，第一次隨機抽，之後固定
  function deal() {
    const me=STORE.me()||{}, seat=Number(me.seat);
    if(seat>0)return AdIdeas.deal(seat,Number(String(me.cls||'').slice(-2))||1);
    let n=Number(STORE.draft('guide-draw'));
    if(!(n>0)){n=1+Math.floor(Math.random()*(items.length-1)*3);STORE.draft('guide-draw',String(n));}
    return AdIdeas.deal(n,1);
  }
  function ideas(root,apply,initial) {
    let selected=-1, role='', picks=[], core='';
    const start=deal(), at=items.findIndex(a=>a[0]===start.name), demo=items.findIndex(a=>a[0]===AdIdeas.demo);
    const turn=(list,k)=>list.slice(k%list.length).concat(list.slice(0,k%list.length));
    // 每個人從自己的起始題目開始排，筆盒放最後；只點第一個按鈕也不會全班一樣
    const order=turn(items.map((_,i)=>i),at).filter(i=>i!==demo).concat(demo);
    root.innerHTML=`<div class="ag-deal"><b>你的起始題目　${start.name} → ${start.role}</b>
        <p class="small">大家的題目會錯開。先看看手邊有沒有${start.name}，沒有或不喜歡就從下面換。</p>${btn('data-deal','就用這個','primary')}</div>
      <p class="mt2"><b>① 或自己選一樣</b>　${btn('data-random','幫我抽一樣')}</p>
      <div class="ag-items">${order.map(i=>btn(`data-object="${i}"`,items[i][0]+(i===demo?'（示範用過，換一樣更好）':''))).join('')}</div>
      <div data-options></div><p class="small mt1">想拍其他東西？直接在下方填主角就好。選好後記得按「帶入主題」，才會暫存。</p>`;
    const box=root.querySelector('[data-options]');
    function choose(i) {
      if(selected===i)return;
      selected=i; role='';picks=[];core='';
      const [name,usual,traits,roles,action]=items[i];
      root.querySelectorAll('[data-object]').forEach(b=>b.setAttribute('aria-pressed',i===Number(b.dataset.object)));
      box.innerHTML=`<p class="mt2"><b>② 大家以為${name}${usual}，其實它是……</b></p>
        <div class="row">${turn(roles.split('|'),start.lap).map(r=>btn('data-role',r)).join('')}</div>
        <p class="small mt1">試著拍　${action}。也可以換成自己的動作。</p>
        <p class="mt2"><b>③ 拿起實物，選三個真的拍得到的特色</b></p>
        <div class="row">${turn(traits.split('|'),start.turn).map(t=>btn('data-feature',t)).join('')}</div>
        <div class="row mt1"><label>自己補一個　<input class="input" maxlength="20" placeholder="例：兩邊都能打開"></label>${btn('data-add-feature','加入')}</div>
        <div data-core></div><div class="row mt1"><span role="status"></span>${btn('data-apply','帶入主題，讓我檢查 ↓','primary')}</div>`;
      const status=box.querySelector('[role=status]');
      function refresh(msg) {
        box.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',role===b.textContent));
        box.querySelectorAll('[data-feature]').forEach(b=>b.setAttribute('aria-pressed',picks.includes(b.textContent)));
        const choices=box.querySelector('[data-core]');
        choices.innerHTML=picks.length===3?`<p class="mt2"><b>④ 最想讓同學記住哪一個？</b></p><div class="row">${picks.map((t,j)=>btn(`data-priority="${j}" aria-pressed="${core===t}"`,esc(t))).join('')}</div>`:'';
        status.textContent=msg||(!role?'先選一個新身分。':picks.length<3?'還要選 '+(3-picks.length)+' 個特色。':!core?'請選一個最重要的特色。':'給同學看，主打「'+core+'」。帶入後都能改。');
        box.querySelector('[data-apply]').disabled=!core||!role;
      }
      box.onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        if(b.hasAttribute('data-role'))role=b.textContent;
        if(b.hasAttribute('data-feature')) {
          const t=b.textContent;
          if(picks.includes(t)){picks=picks.filter(x=>x!==t);if(core===t)core='';}
          else if(picks.length>=3)return refresh('已選三個。再按一次可以取消。');
          else picks.push(t);
        }
        if(b.hasAttribute('data-add-feature')){
          const input=box.querySelector('input'), t=input.value.trim();
          if(Array.from(t).length<2||picks.includes(t))return refresh('寫至少兩個字，不要和已選的重複。');
          if(picks.length===3)return refresh('先取消一個特色，再加自己的。');
          if(!traits.split('|').includes(t) && !Array.from(box.querySelectorAll('[data-feature]')).some(x=>x.textContent===t))
            box.querySelector('[data-feature]').parentNode.insertAdjacentHTML('beforeend',btn('data-feature',esc(t)));
          picks.push(t);input.value='';
        }
        if(b.hasAttribute('data-priority'))core=picks[Number(b.dataset.priority)];
        if(b.hasAttribute('data-apply'))return apply({name,usual,role,picks,core:picks.indexOf(core)});
        refresh();
        if(b.hasAttribute('data-priority'))box.querySelector('[data-priority][aria-pressed=true]').focus({preventScroll:true});
      };
      refresh();
    }
    root.querySelectorAll('[data-object]').forEach(b=>b.onclick=()=>choose(Number(b.dataset.object)));
    root.querySelector('[data-random]').onclick=()=>{const rest=order.filter(i=>i!==selected&&i!==demo);choose(rest[Math.floor(Math.random()*rest.length)]);};
    root.querySelector('[data-deal]').onclick=()=>{
      selected=-1;choose(at);
      Array.from(box.querySelectorAll('[data-role]')).find(b=>b.textContent===start.role).click();
      box.scrollIntoView({block:'nearest'});
    };
    const i=items.findIndex(a=>a[0]===initial);
    if(i>=0)choose(i);
  }

  /* 「跟著做」一次只顯示一小步，另外兩種模式全部攤開。
     parts＝[名稱, 選擇器]，沒列到的內容一直看得到（例如檢查結果）。看到第幾步記在 key，重新整理會回到同一步。 */
  let route=null;
  function path(body,key,parts,first) {
    const groups=parts.map(p=>Array.from(body.querySelectorAll(p[1])));
    const nav=document.createElement('nav'), foot=document.createElement('div');
    nav.className='ag ag-path no-print'; nav.tabIndex=-1; nav.setAttribute('aria-label','這一步分成 '+parts.length+' 小步');
    foot.className='ag ag-foot row between no-print';
    nav.innerHTML=parts.map((p,i)=>btn(`data-part="${i}"`,`${i+1} ${p[0]}`)).join('');
    body.prepend(nav); body.append(foot);
    const saved=STORE.draft('guide-part-'+key);
    let at=saved==null||saved===''?(first||0):Math.min(parts.length-1,Math.max(0,Number(saved)||0));
    const on=()=>body.closest('#panel').dataset.help==='0';
    function refresh() {
      const guided=on();
      nav.hidden=foot.hidden=!guided;
      groups.forEach((g,i)=>g.forEach(el=>el.classList.toggle('ag-off',guided&&i!==at)));
      nav.querySelectorAll('[data-part]').forEach((b,i)=>b.setAttribute('aria-pressed',i===at));
      foot.innerHTML=(at?btn(`data-to="${at-1}"`,'← '+parts[at-1][0]):'<span></span>')+
        (at<parts.length-1?btn(`data-to="${at+1}"`,'下一小步 · '+parts[at+1][0]+' →','primary'):'');
    }
    function show(i,scroll) {
      at=i; STORE.draft('guide-part-'+key,String(i)); refresh();
      const demo=body.closest('#panel').querySelector('.ag-case'); if(i&&demo&&on())demo.open=false;
      if(scroll&&on()){nav.scrollIntoView({block:'start'});nav.focus({preventScroll:true});}
    }
    nav.onclick=foot.onclick=e=>{
      const b=e.target.closest('button'); if(!b)return;
      show(Number(b.dataset.part||b.dataset.to),true);
    };
    route={body,refresh,show,reveal(el){const i=groups.findIndex(g=>g.some(x=>x.contains(el)));if(i>=0&&i!==at)show(i);}};
    refresh();
    return route;
  }
  // 要捲到某個欄位之前先呼叫：它如果在別的小步裡，會先切過去
  function reveal(el) { if(el&&route&&route.body.isConnected)route.reveal(el); }

  function mount(root,step,version,w1,apply) {
    const [title,story,todo]=tips[step];
    const item=items.find(a=>a[0]===w1.obj);
    const lines=phrases.map((s,i)=>`<span><b>${['0–3','4–11','12–15'][i]} 秒</b>${s}</span>`).join('');
    let mode=Number(STORE.draft('guide-mode'));
    if(![0,1,2].includes(mode))mode=0;
    root.innerHTML=`<div class="ag-mode" role="group" aria-label="選擇引導方式">${modes.map((m,i)=>btn(`data-route="${i}"`,m)).join('')}</div>
      <p class="small mt1" data-intro></p>
      <details class="ag-case"><summary>筆盒示範《一秒出動》 · ${title}</summary>
      <p class="mt1">${story}</p><div class="ag-lines">${lines}</div><div data-player></div></details>
      <p class="ag-task" data-todo><b>換你試試</b>　${todo}</p>
      ${step===1?'<details class="ag-start"><summary>從 '+items.length+' 種教室物品找點子</summary><div data-ideas></div></details>':''}
      ${item && step===2?`<p class="small mt1" data-hint>你的${item[0]}可以這樣拍　${item[4]}。試著把動作縮成一句話。</p>`:''}`;
    const example=root.querySelector('.ag-case'), start=root.querySelector('.ag-start');
    const stop=player(root.querySelector('[data-player]'));
    example.ontoggle=()=>{if(!example.open)stop();};
    if(start)ideas(root.querySelector('[data-ideas]'),data=>{
      start.open=false;
      if(!apply(data))start.open=true;
    },w1.obj);
    function change(m){
      mode=m;
      root.querySelectorAll('[data-route]').forEach((b,i)=>b.setAttribute('aria-pressed',m===i));
      root.querySelector('[data-intro]').textContent=[
        (step===0||step===2||step===3?'一次只看一小步，做完按「下一小步」。':'第一次來先跟著做。')+(version===30?'範例是 15 秒，自己的挑戰仍是 30 秒。':'範例不會寫進你的作品。'),
        '點開案例參考一個點子，再改成自己的。','直接往下做。需要提示時，隨時能切回來。'
      ][m];
      example.open=m===0 && step===0;
      root.closest('#panel').dataset.help=String(m);
      if(start)start.open=m!==2;
      root.querySelectorAll('[data-todo],[data-hint]').forEach(n=>n.hidden=m===2);
      if(route&&route.body.isConnected)route.refresh();
    }
    root.querySelectorAll('[data-route]').forEach((b,i)=>b.onclick=()=>{STORE.draft('guide-mode',String(i));change(i);});
    change(mode);
  }

  // 現場記號只幫學生記得拍到哪裡。分鏡改動或換主角時，舊記號不套用到新清單。
  function field(root, list, w1, lines, version, initial) {
    const keys=()=>list.map(s=>JSON.stringify([w1.obj,version.sec,s.what,s.sec,s.seg,s.feat,s.angle,s.size,s.move]));
    let signature=keys();
    const saved=(STORE.level('W3')?.extra||{}).field;
    const marks=list.map((_,i)=>saved?.signature?.[i]===signature[i] && saved.marks?.[i]===true);
    const total=list.length, count=()=>marks.filter(Boolean).length;
    let index=Number.isInteger(saved?.index)&&saved.signature?.[saved.index]===signature[saved.index]&&list[saved.index]?saved.index:Math.max(0,marks.indexOf(false));
    const launch=root.querySelector('#field-open');
    const popup=root.querySelector('#field-view');
    const label=()=>{ launch.textContent=`拍攝現場模式 · 已拍 ${count()} / ${total} →`; };
    function ready(ok){
      if (ok) {
        const now=keys();
        now.forEach((key,i)=>{ if(key!==signature[i]) marks[i]=false; });
        signature=now;
      }
      launch.disabled=!ok;
      root.querySelector('#field-help').textContent=ok?'切到「相機」橫拍，再到「照片」回放。回來後標記進度，影片留在 iPad。':'先儲存並通過鏡頭清單，再開始逐鏡拍攝。';
      label();
    }
    function save(){
      STORE.saveLevel('W3',{extra:{field:{signature,marks:marks.slice(),index}},autosave:true});
      label();
    }
    function draw(focus) {
      const shot=list[index], sec=Number(shot.sec);
      const line=lines[version.segs[shot.seg]?.line];
      const photo=/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(shot.photo||'');
      popup.innerHTML=`<div class="row between"><b id="field-title">拍攝現場 · 第 ${index+1} 鏡／共 ${total} 鏡</b>${btn('data-exit','回分鏡')}</div>
        <div class="ag-marks">${marks.map((done,i)=>btn(`data-pick="${i}" aria-pressed="${i===index}" aria-label="${done?'✓ ':''}${i+1}，第 ${i+1} 鏡${done?'已拍':'待拍'}"`,(done?'✓ ':'')+(i+1))).join('')}</div>
        <div role="status"><b>已拍 ${count()} / ${total}</b>　${marks[index]?'本鏡已拍，可重拍':'本鏡待拍'}</div>
        ${photo?`<img class="ag-photo" alt="這一鏡的試拍" src="${shot.photo}">`:''}
        <h3 tabindex="-1">${esc(shot.what)}</h3>
        <p>${esc([shot.size,shot.angle,shot.move].join(' · '))}</p>
        <div class="shot-rig">${ShootDemo.rigHTML(shot)}</div>
        ${line?`<p class="small">這段文案　${esc(line)}</p>`:''}
        <div class="ag-task"><b>橫拍 ${sec+4} 秒</b>　先等 2 秒 → 動作 ${sec} 秒 → 再等 2 秒。剪輯只留中間 ${sec} 秒。</div>
        <p class="small">去 iPad「相機」錄影。回放時確認畫面穩、動作完整，避開姓名與人臉。此頁只記進度。</p>
        <div class="row mt1">${btn('data-howto','看機位示範')}${btn('data-prev','上一鏡')}${btn('data-next','下一鏡')}${marks[index]?btn('data-retake','取消已拍'):''}</div>
        ${!marks[index]?btn('data-mark','回放確認，拍好了 ✓','go mt1'):''}
        ${count()===total?'<p class="mt1">全部拍好了！把原片備份到雲端「素材」，再完成實拍檢核。</p>'+btn('data-check','回到實拍檢核 →','primary mt1'):''}`;
      popup.querySelector('[data-prev]').disabled=index===0;
      popup.querySelector('[data-next]').disabled=index===total-1;
      popup.scrollTop=0;
      if(focus)popup.querySelector('h3').focus({preventScroll:true});
    }
    popup.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset;
      if('exit' in d)return popup.close();
      if('check' in d){popup.close();root.querySelector('#shoot').scrollIntoView({block:'start'});return;}
      if('howto' in d){
        const demo=root.querySelector(`[data-demo="${index}"]`);
        demo.click();
        return;
      }
      if('pick' in d)index=+d.pick;
      if('prev' in d)index--;
      if('next' in d)index++;
      if('retake' in d)marks[index]=false;
      if('mark' in d){
        marks[index]=true;
        const next=marks.findIndex((x,i)=>i>index&&!x);
        if(count()<total)index=next<0?marks.indexOf(false):next;
      }
      save();draw(true);
    };
    launch.onclick=()=>{draw(false);popup.showModal();};
    ready(initial);
    return ready;
  }
  /* 每一鏡的三種幫忙：一個提問、點選「在哪裡拍／手怎麼動」（併進「拍什麼」，學生仍可改字）、筆盒對照圖 */
  const places=['我的課桌上','窗邊的桌上','教室空桌上','講桌上'];
  const paces=['慢慢做，讓人看清楚。','先停一下，再動手。','一次做完，中間不停。'];
  function split(text) {
    let core=String(text||'').trim();
    const place=places.find(p=>core.startsWith(p+'，'))||'';
    if(place)core=core.slice(place.length+1);
    const pace=paces.find(p=>core.endsWith(p))||'';
    if(pace)core=core.slice(0,-pace.length);
    return {place,pace,core:core.replace(/[。\s]+$/,'')};
  }
  function coach(root,list,w1) {
    const item=items.find(a=>a[0]===w1.obj);
    const prompts=['先露出哪個小細節，讓人猜？','手要怎麼碰到主角？','怎麼讓觀眾一眼看出特色？','這一鏡要換哪個角度或動作？','主角放哪裡？哪裡空著放標語？'];
    root.querySelectorAll('.shot-card').forEach((card,i)=>{
      const final=i===list.length-1;
      const j=i===0?0:final?4:Math.min(3,Math.max(1,Math.round(4*i/(list.length-1))));
      const s=shots[j];
      const hint=document.createElement('details');
      hint.className='ag-coach';
      hint.innerHTML='<summary>不知道怎麼寫？看筆盒第 '+(j+1)+' 鏡</summary>'+
        frame(j)+'<b>'+s[1]+'</b><p>'+s[2]+s[3]+'</p><p>回放時看　'+s[4]+'</p>';
      const area=card.querySelector('[data-k=what]'), el=area.closest('label');
      const lead=document.createElement('p');
      lead.className='ag-question';
      lead.textContent=prompts[j]+(item && j===2 && !list[i].tpl?' 試試看，'+item[4]+'。':'');
      el.before(lead,hint);
      const pick=document.createElement('div');
      pick.className='ag ag-pick';
      const row=(key,label,names)=>`<div role="group" aria-label="${label}，第 ${i+1} 鏡"><b>${label}</b>${names.map(n=>btn(`data-${key}="${n}"`,n.replace(/。$/,''))).join('')}</div>`;
      pick.innerHTML=row('place','在哪裡拍？',places)+(final?'':row('pace','手怎麼動？',paces))+
        btn('data-done',final?'最後一鏡好了，去儲存 ↓':'這一鏡好了，下一鏡 →');
      el.after(pick);
      const mark=()=>{
        const now=split(area.value);
        pick.querySelectorAll('[data-place]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===now.place));
        pick.querySelectorAll('[data-pace]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pace===now.pace));
      };
      area.addEventListener('input',mark); mark();
      pick.onclick=e=>{
        const b=e.target.closest('button'); if(!b)return;
        if('done' in b.dataset){
          if(final)root.querySelector('#sv').scrollIntoView({block:'center'});
          else root.querySelector('#board-next').click();
          return;
        }
        const now=split(area.value);
        if(!now.core)return UI.toast('先寫這一鏡要拍什麼，或回上一小步按「產生鏡頭草稿」。');
        const key='place' in b.dataset?'place':'pace', value=b.dataset[key];
        now[key]=now[key]===value?'':value;
        area.value=(now.place?now.place+'，':'')+now.core+(now.place||now.pace?'。':'')+now.pace;
        area.dispatchEvent(new Event('input',{bubbles:true}));
      };
    });
  }
  return {mount,field,coach,path,reveal};
})();
