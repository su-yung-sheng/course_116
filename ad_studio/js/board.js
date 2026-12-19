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
      shot.move = old === '跟拍' ? '跟拍' : '固定';
    }
    return shot;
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
    const source = own ? shot.photo : 'media/' + ref.id + '.jpg';
    return { source, ref, own };
  }
  function card(shot, i, list, version, features) {
    const seg = version.segs[shot.seg];
    const { source, ref, own } = preview(shot, seg);
    const start = list.slice(0, i).reduce((total, s) => total + Number(s.sec), 0);
    const time = Creative.clock(start) + ' – ' + Creative.clock(start + Number(shot.sec));
    const title = '第 ' + (i + 1) + ' 鏡';
    const original = shot.tpl && shot.what === shot.tpl;
    const select = (label, key, names, current) => `<label>${label}<select class="input" data-k="${key}" data-i="${i}">${options(names, current)}</select></label>`;
    return `<article class="shot-card${original ? ' unfinished' : ''}" aria-label="${title}">
      <div class="shot-head s${seg.c}"><b>#${i + 1}　${seg.aim}</b><span>${time}</span></div>
      <div class="shot-image">
        <img alt="${own ? '我的試拍' : ref.name + '參考圖'}" src="${source}">
        <span>${own ? '我的試拍' : '示範 · ' + ref.name}</span>
      </div>
      <div class="shot-form no-print">
        <div class="frame-tools">
          ${own ? `<button class="btn sm" data-clear="${i}">移除試拍</button>` :
            `<select class="input" aria-label="${title}參考構圖" data-k="ref" data-i="${i}">
            ${techniques.map(t => `<option value="${t.id}"${ref.id === t.id ? ' selected' : ''}>${t.name} · ${t.time}</option>`).join('')}</select>`}
          <label class="btn sm upload">＋ 試拍照<input type="file" accept="image/*" data-upload="${i}" aria-label="${title}試拍照"></label>
        </div>
        ${own ? '' : `<p class="soft">${ref.tip}</p>`}
        <label>拍什麼<textarea class="input" rows="2" maxlength="180" data-k="what" data-i="${i}" placeholder="在哪裡拍？手怎麼動？">${esc(shot.what)}</textarea></label>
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
        <div class="shot-tools">
          <button class="btn sm" data-shift="-1" data-index="${i}" aria-label="${title}往前移" ${i === 0 ? 'disabled' : ''}>← 前移</button>
          <button class="btn sm" data-shift="1" data-index="${i}" aria-label="${title}往後移" ${i === list.length - 1 ? 'disabled' : ''}>後移 →</button>
          <button class="btn sm" data-del="${i}" aria-label="刪除第 ${i + 1} 個鏡頭" ${list.length === 1 ? 'disabled' : ''}>刪除</button>
        </div>
      </div>
      <div class="shot-print"><b>${esc(shot.what || '＿＿')}</b>
        <p>${esc([features[shot.feat], shot.size, shot.angle, shot.move, shot.sec + ' 秒'].join(' · '))}</p></div>
    </article>`;
  }
  function render(list, version, features) {
    const strip = list.map((shot, i) => {
      const segment = version.segs[shot.seg];
      const { source } = preview(shot, segment);
      return `<button class="s${segment.c}" data-jump="${i}" aria-label="編輯第 ${i + 1} 鏡">
        <img alt="" src="${source}"><span>#${i + 1} · ${esc(shot.sec)} 秒</span></button>`;
    }).join('');
    return `<div class="row between mt2"><h4>視覺分鏡</h4><span class="small bold">${list.length} 鏡 · ${list.reduce((sum, s) => sum + Number(s.sec), 0)} 秒</span></div>
      <nav class="filmstrip no-print" aria-label="點縮圖編輯分鏡">${strip}</nav>
      <p class="tiny soft no-print">選劇照會帶入建議景別與角度，還能自行調整。可換成自己的試拍照或手繪圖，避開人臉和個資。移動卡片後，記得核對時段。</p>
      <div class="shot-board">${list.map((s, i) => card(s, i, list, version, features)).join('')}</div>`;
  }
  function wire(root, list, changed, thumb) {
    root.querySelectorAll('[data-jump]').forEach(button => button.onclick = () => {
      const field = root.querySelector('[data-k="what"][data-i="' + button.dataset.jump + '"]');
      field.focus({ preventScroll: true });
      field.closest('.shot-card').scrollIntoView({ block: 'center' });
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
          card.classList.toggle('unfinished', !!shot.tpl && shot.what === shot.tpl);
          card.querySelector('.shot-print b').textContent = el.value || '＿＿';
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
  return { normalize, prepare, render, wire };
})();
