/* 每張分鏡卡對應原本的一筆 shots。舊版的 angle 同時記錄景別、視角和運鏡。 */
window.ShotBoard = (function () {
  const esc = UI.esc;
  const sizes = ['特寫', '近景', '中景', '遠景'];
  const angles = ['平視', '俯拍', '仰拍'];
  const moves = ['固定', '推近', '拉遠', '平移', '跟拍'];
  const techniques = Creative.techniques;

  function normalize(shot) {
    if (!shot.size) {
      const old = shot.angle;
      shot.size = sizes.includes(old) ? old : '中景';
      shot.angle = old === '低角度' ? '仰拍' : old === '俯拍' ? '俯拍' : '平視';
      shot.move = moves.includes(shot.move) ? shot.move : old === '跟拍' ? '跟拍' : '固定';
    }
    return shot;
  }
  // 還是食譜原文嗎？只加句號、空格或換行不算改過
  function raw(shot) {
    const plain = s => String(s || '').replace(/[\s\p{P}\p{S}]/gu, '');
    return !!shot.tpl && plain(shot.what) === plain(shot.tpl);
  }
  function defaultRef(shot, segment) {
    if (segment.line === 'end') return 'end';
    if (shot.angle === '俯拍') return 'plan';
    if (shot.angle === '仰拍') return 'low';
    if (shot.size === '遠景') return 'wide';
    if (segment.line === 'open') return 'leg';
    if (shot.size === '特寫') return segment.line === 'feat' ? 'touch' : 'texture';
    return segment.line === 'feat' ? 'touch' : 'corner';
  }
  function prepare(list, version, w1) {
    const wanted = Creative.picked();
    const style = Creative.styleOf(w1);
    if (style && !wanted.some(t => t.id === style[3])) wanted.push(techniques.find(t => t.id === style[3]));
    list.forEach(shot => normalize(shot));
    const available = list.filter(s => !s.ref && !s.photo);
    wanted.forEach(t => {
      if (list.some(s => s.ref === t.id)) return;
      const slot = available.find(s => defaultRef(s, version.segs[s.seg]) === t.id) ||
        available.find(s => s.size === t.size && !version.segs[s.seg].line) ||
        available.find(s => version.segs[s.seg].line !== 'end');
      if (slot) {
        slot.ref = t.id;
        available.splice(available.indexOf(slot), 1);
      }
    });
    return list;
  }
  function options(list, current) {
    return list.map((name, i) => {
      const value = typeof current === 'number' ? i : name;
      return `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(name)}</option>`;
    }).join('');
  }
  function preview(shot, seg) {
    const ref = techniques.find(t => t.id === shot.ref) || techniques.find(t => t.id === defaultRef(shot, seg));
    const own = /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(shot.photo || '');
    const source = own ? shot.photo : AD_MEDIA + ref.id + '.jpg';
    return { source, ref, own };
  }
  // 卡片上只寫怎麼架；一個人拍不到時才展開原因和修正按鈕
  function rigNote(shot, i) {
    const g = ShootDemo.rig(shot);
    return `<p>一個人這樣架　<b>${g.title}</b></p>` + (g.warn ? `<p class="rig-warn"><b>一個人拍不到。</b>${g.warn}可以請同學幫忙拿，或
      <button type="button" class="btn sm" data-rigfix="${i}">${g.fixText}</button></p>` : '');
  }
  function card(shot, i, list, version, features) {
    const seg = version.segs[shot.seg];
    const { source, ref, own } = preview(shot, seg);
    const start = list.slice(0, i).reduce((total, s) => total + Number(s.sec), 0);
    const time = Creative.clock(start) + ' – ' + Creative.clock(start + Number(shot.sec));
    const title = '第 ' + (i + 1) + ' 鏡';
    const original = raw(shot);
    const select = (label, key, names, current) => `<label>${label}<select class="input" data-k="${key}" data-i="${i}">${options(names, current)}</select></label>`;
    return `<article class="shot-card${original ? ' unfinished' : ''}" aria-label="${title}">
      <div class="shot-head s${seg.c}"><b>#${i + 1}　${seg.aim}</b><span>${time}</span></div>
      <div class="shot-image">
        <img alt="${own ? '我的試拍' : ref.name + '參考圖'}" src="${source}">
        <span>${own ? '我的試拍' : '參考構圖 · ' + ref.name}</span>
      </div>
      <div class="shot-form no-print">
        <div class="frame-tools">
          ${own ? `<button class="btn sm" data-clear="${i}">移除試拍</button>` :
            `<select class="input" aria-label="${title}參考構圖" data-k="ref" data-i="${i}">
            ${techniques.map(t => `<option value="${t.id}"${ref.id === t.id ? ' selected' : ''}>${t.name} · ${t.time}</option>`).join('')}</select>`}
          <label class="btn sm upload">＋ 試拍照<input type="file" accept="image/*" data-upload="${i}" aria-label="${title}試拍照"></label>
        </div>
        ${own ? '' : `<p class="soft">${ref.tip}</p>`}
        <label>拍什麼（至少 2 字）<textarea class="input" rows="2" maxlength="180" data-k="what" data-i="${i}" placeholder="例：窗邊的桌上，手指輕按筆盒扣子。">${esc(shot.what)}</textarea></label>
        <div class="shot-fields">
          ${select('時段', 'seg', version.segs.map(s => s.t), +shot.seg)}
          ${select('拍出哪個特色', 'feat', features, +shot.feat)}
          <label>秒數<input class="input" type="number" step="1" min="${version.per[0]}" max="${version.per[1]}" data-k="sec" data-i="${i}" value="${esc(shot.sec)}"></label>
        </div>
        <div class="shot-fields">
          ${select('景別', 'size', sizes, shot.size)}
          ${select('角度', 'angle', angles, shot.angle)}
          ${select('運鏡', 'move', moves, shot.move)}
        </div>
        <button type="button" class="btn sm" data-demo="${i}" aria-label="▶ 看怎麼拍 · ${esc(shot.move)}，${title}">▶ 看怎麼拍 · ${esc(shot.move)}</button>
        <div class="shot-rig" data-rig="${i}">${rigNote(shot, i)}</div>
        <div class="shot-tools">
          <button class="btn sm" data-shift="-1" data-index="${i}" aria-label="← 前移，${title}" ${i === 0 ? 'disabled' : ''}>← 前移</button>
          <button class="btn sm" data-shift="1" data-index="${i}" aria-label="後移 →，${title}" ${i === list.length - 1 ? 'disabled' : ''}>後移 →</button>
          <button class="btn sm" data-del="${i}" aria-label="刪除第 ${i + 1} 個鏡頭" ${list.length === 1 ? 'disabled' : ''}>刪除</button>
        </div>
      </div>
      <div class="shot-print"><b>${esc(shot.what || '＿＿')}</b>
        <p>${esc([features[shot.feat], shot.size, shot.angle, shot.move, shot.sec + ' 秒'].join(' · '))} · <span style="white-space:nowrap">實錄 ${Number(shot.sec) + 4} 秒</span></p></div>
    </article>`;
  }
  function render(list, version, features) {
    const strip = list.map((shot, i) => {
      const segment = version.segs[shot.seg];
      const { source } = preview(shot, segment);
      return `<button class="s${segment.c}" data-jump="${i}" aria-label="#${i + 1} · ${esc(shot.sec)} 秒，編輯這一鏡">
        <img alt="" src="${source}"><span>#${i + 1} · ${esc(shot.sec)} 秒</span></button>`;
    }).join('');
    return `<div class="row between mt2"><h4>視覺分鏡</h4><span class="small bold">${list.length} 鏡 · ${list.reduce((sum, s) => sum + Number(s.sec), 0)} 秒</span></div>
      <nav class="filmstrip no-print" aria-label="點縮圖編輯分鏡">${strip}</nav>
      <p class="tiny soft no-print">按「看怎麼拍」比較機位與畫面。上圖是構圖參考，實拍以你選的設定為準。換劇照會帶入景別與角度。可換成自己的試拍照或手繪圖，避開人臉和個資。移動卡片後，記得核對時段。</p>
      <div class="board-controls no-print">
        <button class="btn sm" id="board-prev">← 上一鏡</button>
        <b id="board-position" class="small" role="status"></b>
        <button class="btn sm" id="board-next">下一鏡 →</button>
        <button class="btn sm" id="board-all"></button>
      </div>
      <div class="shot-board">${list.map((s, i) => card(s, i, list, version, features)).join('')}</div>`;
  }
  function wire(root, list, changed, thumb, version, view) {
    const cards = Array.from(root.querySelectorAll('.shot-card'));
    const strip = root.querySelector('.filmstrip');
    const jumps = Array.from(strip.querySelectorAll('[data-jump]'));
    const prev = root.querySelector('#board-prev'), next = root.querySelector('#board-next');
    const toggle = root.querySelector('#board-all');
    function position() {
      const written = list.filter(s => Array.from((s.what || '').replace(/\s/g,'')).length >= 2 && !raw(s)).length;
      root.querySelector('#board-position').textContent = (view.all ? '全部' : '第 ' + (view.i+1) + ' 鏡') + ' · 已寫 ' + written + '/' + list.length;
    }
    view.show = function (index, scroll) {
      view.i = Math.max(0, Math.min(index, list.length-1));
      const selected = jumps[view.i];
      cards.forEach((card,i) => {
        card.classList.toggle('off-camera', !view.all && i !== view.i);
        jumps[i].setAttribute('aria-pressed', !view.all && i === view.i);
      });
      prev.disabled = view.i === 0;
      next.disabled = view.i === list.length-1;
      prev.hidden = next.hidden = view.all;
      toggle.textContent = view.all ? '一次看一鏡' : '看全部';
      position();
      strip.scrollLeft += selected.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth-selected.offsetWidth)/2;
      if (scroll) (view.all ? cards[view.i] : prev.parentElement).scrollIntoView({block:'start'});
    };
    prev.onclick = () => view.show(view.i-1, true);
    next.onclick = () => view.show(view.i+1, true);
    toggle.onclick = () => { view.all = !view.all; view.show(view.i, false); };
    view.show(view.i, false);
    root.querySelectorAll('[data-demo]').forEach(button => button.onclick = () => {
      const i = Number(button.dataset.demo);
      const shot = list[i];
      const {ref} = preview(shot, version.segs[shot.seg]);
      ShootDemo.open(root, shot, i + 1, ref, version.per, settings => {
        if (Object.keys(settings).every(k => settings[k] === shot[k])) return;
        Object.assign(shot, settings);
        changed(true, '[data-demo="' + i + '"]');
      });
    });
    root.querySelectorAll('[data-rig]').forEach(box => box.onclick = e => {
      if (!e.target.closest('[data-rigfix]')) return;
      const i = +box.dataset.rig;
      Object.assign(list[i], ShootDemo.rig(list[i]).fix);
      changed(true, '[data-demo="' + i + '"]');
    });
    root.querySelectorAll('[data-jump]').forEach(button => button.onclick = () => {
      view.show(+button.dataset.jump, true);
    });
    root.querySelectorAll('[data-k]').forEach(el => {
      const key = el.dataset.k;
      const shot = list[+el.dataset.i];
      el.oninput = () => {
        shot[key] = ['sec', 'seg', 'feat'].includes(key) ? Number(el.value) : el.value;
        if (key === 'ref') {
          const guide = techniques.find(t => t.id === shot.ref);
          shot.size = guide.size;
          shot.angle = guide.angle || '平視';
        }
        if (key === 'what') {
          const card = el.closest('.shot-card');
          position();
          card.classList.toggle('unfinished', raw(shot));
          card.querySelector('.shot-print b').textContent = el.value || '＿＿';
          card.querySelector('[data-rig]').innerHTML = rigNote(shot, +el.dataset.i);
        }
        changed(false);
      };
      if (key !== 'what') el.onchange = () => {
        const focus = '[data-k="' + key + '"][data-i="' + el.dataset.i + '"]';
        changed(true, focus);
      };
    });
    root.querySelectorAll('[data-shift]').forEach(b => b.onclick = () => {
      const i = +b.dataset.index;
      const dest = i + Number(b.dataset.shift);
      list.splice(dest, 0, list.splice(i, 1)[0]);
      view.i = dest;
      changed(true, '[data-k="what"][data-i="' + dest + '"]');
    });
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      const i = +b.dataset.del;
      if ((list[i].photo || list[i].what) && !confirm('刪除第 ' + (i + 1) + ' 鏡和這一鏡的資料？')) return;
      list.splice(i, 1);
      changed(true);
    });
    root.querySelectorAll('[data-upload]').forEach(el => el.onchange = () => {
      const file = el.files[0];
      if (!file) return;
      const shot = list[+el.dataset.upload];
      thumb(file, data => {
        if (!root.isConnected || !list.includes(shot)) return;
        shot.photo = data;
        changed(true);
      });
    });
    root.querySelectorAll('[data-clear]').forEach(b => b.onclick = () => {
      delete list[+b.dataset.clear].photo;
      changed(true);
    });
  }
  return { normalize, prepare, render, wire, raw };
})();
