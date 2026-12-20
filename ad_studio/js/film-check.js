/* 成片保留在本機。只在學生按下帶入按鈕後寫入長度和畫面方向。 */
window.FilmCheck = function (panel, version) {
  const input = panel.querySelector('[type=file]');
  const video = panel.querySelector('video');
  const message = panel.querySelector('[role=status]');
  const apply = panel.querySelector('#film-use');
  const clear = panel.querySelector('#film-clear');
  const seconds = document.getElementById('w5-len');
  const ratio = document.getElementById('w5-ratio');
  let url;
  function reset() {
    video.pause();
    video.onloadedmetadata = video.onerror = null;
    video.removeAttribute('src');
    video.load();
    if (url) URL.revokeObjectURL(url);
    url = '';
    message.textContent = '';
    apply.hidden = clear.hidden = video.hidden = true;
  }
  function fail() {
    reset();
    message.textContent = '此檔案無法在這裡預覽。請在裝置上看完影片，再手動填入秒數。';
  }
  clear.onclick = reset;
  panel.querySelector('#film-open').onclick = () => input.click();
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    reset();
    input.value = '';
    message.textContent = '讀取成片中…';
    video.onerror = fail;
    video.onloadedmetadata = () => {
      const {videoWidth:w,videoHeight:h,duration:d} = video;
      if (!w || !h || !Number.isFinite(d)) return fail();
      const length = Math.round(d*100)/100;
      const horizontal = Math.abs(w/h - 16/9)<.015, vertical = Math.abs(w/h - 9/16)<.015;
      const checks = [length+' 秒 · '+w+' × '+h,
        length>=version.len[0] && length<=version.len[1] ? '片長符合' : '請剪到 '+version.len.join('～')+' 秒',
        horizontal ? '橫式 16:9' : '請確認本課建議的橫式 16:9',
        Math.min(w,h)<1080 ? '解析度低於 1080p，請回剪輯軟體確認匯出設定' : '短邊至少 1080 像素'];
      message.textContent = checks.join('。')+'。請按播放，自己聽聲音、檢查字幕。';
      apply.textContent = horizontal || vertical ? '帶入秒數和比例' : '帶入秒數';
      apply.hidden = false;
      apply.onclick = () => {
        seconds.value = length;
        if (horizontal || vertical) ratio.selectedIndex = horizontal ? 0 : 1;
        seconds.dispatchEvent(new Event('input',{bubbles:true}));
        apply.textContent = '✓ 已帶入';
      };
    };
    url = URL.createObjectURL(file);
    video.src = url;
    video.hidden = clear.hidden = false;
  };
  return reset;
};
