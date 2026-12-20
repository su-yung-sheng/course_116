/* 教師名單保留在此分頁記憶體，與學生進度分離。只有老師按下載才會寫出資料。 */
(() => {
  const $ = id => document.getElementById(id);
  const {items, lengths} = AdRubric;
  let records = [], editing = -1, changed = false, dirty = false;
  const total = scores => scores.reduce((a,b) => a+b,0);
  const valid = (n,i) => Number.isFinite(n) && n >= 0 && n <= items[i].max && Number.isInteger(n*2);
  const values = () => fields.map(el => el.valueAsNumber);
  const feedback = msg => { $('feedback').textContent = msg; };
  const notice = msg => { $('records-note').textContent = msg; };
  function key(record) { return record.id.trim().toLowerCase(); }
  $('scores').innerHTML = items.map(({name,max,full,partial},i) => `
    <div class="grade-line">
      <div><b>${i+1}. ${name}</b><p class="small">${full}</p>
      <p class="tiny soft">部分做到的例子 · ${partial}</p></div>
      <div class="row marks">${['做到','部分','未做到'].map((s,j) =>
        `<button class="btn sm" type="button" data-i="${i}" data-n="${max*(2-j)/2}" aria-pressed="false">${s} ${max*(2-j)/2}</button>`).join('')}</div>
      <label><input class="input" type="number" step="0.5" min="0" max="${max}" aria-label="${name}分數" id="score-${i}"> / ${max}</label>
    </div>`).join('');
  const fields = items.map((_,i) => $('score-'+i));
  function display() {
    const scores = values();
    const missing = scores.filter((n,i) => !valid(n,i)).length;
    $('total').textContent = missing ? '還有 ' + missing + ' 項待評' : total(scores) + ' / 100 分';
    fields.forEach((el,i) => el.setAttribute('aria-invalid', el.validity.badInput || (el.value !== '' && !valid(scores[i],i))));
    document.querySelectorAll('[data-n]').forEach(btn =>
      btn.setAttribute('aria-pressed', scores[+btn.dataset.i] === +btn.dataset.n));
    const v = $('version').value;
    $('range-note').textContent = (v === '15' ? '開場 0–3、特色 4–11、收尾 12–15 秒。' : '開場 0–3、特色 8–18、收尾 25–30 秒。') +
      '成片長度 ' + lengths[v].join('～') + ' 秒。';
    $('save').textContent = editing < 0 ? '存入名單' : '更新這筆成績';
    $('editing').textContent = editing < 0 ? '' : '正在修改 ' + records[editing].id;
  }
  function change() { dirty = true; feedback(''); display(); }
  [...fields, $('student'), $('work'), $('version'), $('comment')].forEach(el => el.oninput = change);
  $('scores').onclick = e => {
    const btn = e.target.closest('[data-n]');
    if (!btn) return;
    fields[+btn.dataset.i].value = btn.dataset.n;
    change();
  };
  const media = ['movie','card'];
  function detach(id) {
    const node = $(id);
    if (node.src) URL.revokeObjectURL(node.src);
    node.removeAttribute('src');
    if (id === 'movie') node.load();
    node.hidden = true;
  }
  media.forEach(id => {
    const input = $(id+'-file'), node = $(id);
    $('open-'+id).onclick = () => input.click();
    input.onchange = () => {
      const file = input.files[0];
      if (!file) return;
      input.value = '';
      detach(id);
      $('play-note').textContent = '';
      node.onerror = () => {
        if (!node.getAttribute('src')) return;
        detach(id);
        $('play-note').textContent = '無法顯示，請用其他播放器或圖片檢視器開啟。';
      };
      if (id === 'movie') node.onloadedmetadata = () => {
        $('play-note').textContent = '實際片長約 ' + node.duration.toFixed(1) + ' 秒，請對照片長版本。';
      };
      node.src = URL.createObjectURL(file);
      node.hidden = false;
    };
  });
  function fill(index) {
    editing = index;
    const row = records[index];
    $('student').value = row?.id || '';
    $('work').value = row?.title || '';
    $('comment').value = row?.comment || '';
    $('version').value = row?.version || $('version').value;
    fields.forEach((field,i) => field.value = row?.scores[i] ?? '');
    media.forEach(detach);
    $('play-note').textContent = '';
    dirty = false;
    feedback('');
    display();
  }
  function refresh() {
    $('count').textContent = records.length;
    $('csv').disabled = $('backup').disabled = !records.length;
    $('records').replaceChildren();
    records.forEach((r,i) => {
      const row = document.createElement('div');
      row.className = 'record';
      const name = document.createElement('span'), result = document.createElement('b');
      name.textContent = [r.id,r.title,r.version+' 秒'].filter(Boolean).join(' · ');
      result.textContent = total(r.scores)+' 分';
      row.append(name,result);
      for (const action of ['修改','移除']) {
        const btn = document.createElement('button');
        btn.className = 'btn sm';
        btn.textContent = action;
        btn.onclick = () => {
          if (action === '修改') {
            if (dirty && !confirm('放棄表單中尚未存入的更動嗎？')) return;
            fill(i);
            $('student').focus();
          } else {
            if (!confirm('從名單移除 ' + r.id + ' 的成績嗎？')) return;
            if (editing === i) fill(-1);
            else if (editing > i) editing--;
            records.splice(i,1);
            changed = true;
            notice('已移除，請重新下載備份。');
            refresh();
          }
        };
        row.append(btn);
      }
      $('records').append(row);
    });
  }
  $('reset').onclick = () => {
    if (dirty && !confirm('清空尚未存入名單的表單嗎？')) return;
    fill(-1);
    $('student').focus();
  };
  function problem(msg, field) {
    feedback(msg);
    field.focus();
    field.setCustomValidity(msg);
    field.reportValidity();
    field.setCustomValidity('');
  }
  $('save').onclick = () => {
    const r = {id:$('student').value.trim(),title:$('work').value.trim(),version:$('version').value,
      scores:values(),comment:$('comment').value.trim()};
    if (!r.id) return problem('請填代號或暱稱。',$('student'));
    if (records.some((other,i) => i !== editing && key(other) === key(r)))
      return problem('名單已有這個代號。請按名單中的「修改」，或換一個能區分作品的代號。',$('student'));
    const i = r.scores.findIndex((n,i) => !valid(n,i));
    if (i >= 0) return problem('請補評「' + items[i].name + '」，範圍 0～' + items[i].max + ' 分，可填半分。',fields[i]);
    if (editing < 0) records.push(r);
    else records[editing] = r;
    changed = true;
    fill(-1);
    refresh();
    const msg = '已記錄 ' + r.id + '，共 ' + total(r.scores) + ' 分。名單共 ' + records.length + ' 位，請記得備份。';
    notice(msg);
    feedback(msg);
    $('student').focus();
    $('play-note').textContent = msg;
  };
  function download(name,content,type) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([content],{type}));
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href),3000);
  }
  function ready() {
    if (dirty) notice('表單尚有更動，請先存入名單或清空表單。');
    return !dirty && records.length;
  }
  $('backup').onclick = () => {
    if (!ready()) return;
    download('廣告評分備份.json',JSON.stringify({app:'ad-grade',version:1,records},null,2),'application/json');
    changed = false;
    notice('請確認備份檔已下載，再離開本頁。');
  };
  function cell(value) {
    let text = String(value);
    if (typeof value === 'string' && /^\s*[=+@\-＝＋＠－]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g,'""') + '"';
  }
  $('csv').onclick = () => {
    if (!ready()) return;
    const rows = [['代號或暱稱','作品名稱','片長版本',...items.map(x=>x.name+'（'+x.max+'）'),'總分','評語'],
      ...records.map(r => [r.id,r.title,r.version+' 秒',...r.scores,total(r.scores),r.comment])];
    download('廣告成績.csv','\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
    notice('已匯出名單。要保留可修改的版本，請再下載評分備份。');
  };
  $('load').onclick = () => $('backup-file').click();
  $('backup-file').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'ad-grade' || data.version !== 1 || !Array.isArray(data.records) || !data.records.length) throw Error();
      const next = data.records.map(({id,title,version,scores,comment}) => {
        if (![id,title,comment].every(x=>typeof x==='string') || !id.trim() || id.length>32 || title.length>60 ||
          comment.length>600 || !['15','30'].includes(version) || !Array.isArray(scores) || scores.length!==items.length ||
          !scores.every(valid)) throw Error();
        return {id,title,version,scores,comment};
      });
      if (new Set(next.map(key)).size !== next.length) throw Error();
      if ((records.length || dirty) && !confirm('用備份取代本頁名單及表單嗎？請先備份要保留的資料。')) return;
      records = next;
      changed = false;
      fill(-1);
      refresh();
      notice('已讀入 ' + records.length + ' 筆評分。');
      $('records-note').scrollIntoView({block:'center'});
    } catch { alert('無法讀取。請選擇本頁下載的評分備份 JSON，原名單已保留。'); }
  };
  window.addEventListener('beforeunload',e => {
    if (dirty || changed) { e.preventDefault(); e.returnValue = ''; }
  });
  display();
})();
