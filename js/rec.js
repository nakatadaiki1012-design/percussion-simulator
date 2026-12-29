// 録音：叩いたタイミングを記録して、ループで再生する。何回でも重ねて録音できる。
// 時間は「拍」で覚えるので、あとでテンポを変えても崩れない。書き出しは実際に流れる音をそのままファイルにする。
'use strict';
const REC = (() => {
  const st = Object.assign({ bars: 2, metro: true, quant: false }, JSON.parse(localStorage.getItem('rec') || '{}'));
  const save = () => localStorage.setItem('rec', JSON.stringify(st));
  let layers = [];                 // [[{ b: 拍の位置, sid, vel, rate, pan, born }]]
  let cur = null;                  // 録音中の層
  let playing = false, recording = false, exporting = false;
  let loopStart = 0, schedUntil = 0, spbNow = 0.6, timer = null, root = null, countIn = 0;

  const spb = () => 60 / DRUMMER.tempo();
  const L = () => st.bars * 4;     // ループの長さ（拍）
  const cycleOf = t => Math.floor((t - loopStart) / (L() * spbNow));

  // 叩いた音を受け取る（自動ドラマーや再生の音は来ない）
  function capture(sid, vel, o) {
    if (!recording || !cur) return;
    const t = o.when || Engine.now();
    let b = (t - loopStart) / spbNow;
    if (b < 0) { if (b > -0.3) b = 0; else return; }          // カウント中の少し早い音は頭に寄せる
    const cyc = Math.floor(b / L());
    b -= cyc * L();
    if (st.quant) b = Math.round(b * 4) / 4;                   // 16分音符にそろえる
    if (b >= L()) b -= L();
    cur.push({ b, sid, vel, rate: o.rate || 1, pan: o.pan || 0, born: cyc });
    draw();
  }

  function tick() {
    const now = Engine.now(), s = spb();
    if (Math.abs(s - spbNow) > 1e-6) {                         // テンポが変わったら今の位置を保ったまま伸び縮み
      const beat = (now - loopStart) / spbNow;
      spbNow = s; loopStart = now - beat * spbNow;
    }
    const horizon = now + AHEAD(), len = L() * spbNow;
    // メトロノーム（カウントの4拍は必ず鳴らす）
    let k = Math.ceil((schedUntil - loopStart) / spbNow - 1e-9);
    for (let t = loopStart + k * spbNow; t < horizon; k++, t = loopStart + k * spbNow) {
      if (t < schedUntil) continue;
      if (k < 0 || (st.metro && !exporting)) Engine.click(t, ((k % 4) + 4) % 4 === 0);
    }
    // 録音した音
    const c0 = Math.max(0, cycleOf(schedUntil)), c1 = cycleOf(horizon);
    for (let c = c0; c <= c1; c++) {
      const base = loopStart + c * len;
      layers.forEach(ly => ly.forEach(ev => {
        if (ly === cur && ev.born === c) return;               // 今叩いた音をすぐに二重に鳴らさない
        const t = base + ev.b * spbNow;
        if (t >= schedUntil && t < horizon) {
          Engine.play(ev.sid, ev.vel, { when: t, rate: ev.rate, pan: ev.pan, noRec: true });
          APP.flash(ev.sid, ev.vel, t);
        }
      }));
    }
    schedUntil = horizon;
    if (now >= loopStart) drawHead((now - loopStart) / spbNow);
    else drawHead(null, Math.ceil((loopStart - now) / spbNow));
  }

  async function begin(withCount) {
    Engine.unlock();
    if (DRUMMER.playing) DRUMMER.stop();
    await Engine.preload([...new Set(layers.flat().map(e => e.sid))]);
    spbNow = spb();
    const now = Engine.now();
    loopStart = now + 0.1 + (withCount ? 4 * spbNow : 0);
    schedUntil = now + 0.05;
    playing = true;
    clearInterval(timer); timer = setInterval(tick, 25);
    draw();
  }
  function stop() {
    playing = false; recording = false; clearInterval(timer);
    if (cur && !cur.length) layers.pop();
    cur = null;
    draw(); drawHead(-1);
  }
  function record() {
    if (recording) { recording = false; if (cur && !cur.length) layers.pop(); cur = null; draw(); return; }
    cur = []; layers.push(cur); recording = true;
    if (!playing) begin(true); else draw();
  }

  // 書き出し：ループを1回流して、そのままファイルにする
  async function exportFile() {
    if (!layers.some(l => l.length) || exporting) return;
    stop();
    const stream = Engine.stream();
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    if (!type) { msg('この端末では書き出しができません'); return; }
    const mr = new MediaRecorder(stream, { mimeType: type }), chunks = [];
    mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    exporting = true;
    mr.start();
    await begin(false);
    const secs = L() * spbNow + 1.8;
    msg(`書き出し中…（${Math.ceil(secs)}秒）`);
    await new Promise(r => setTimeout(r, secs * 1000));
    stop();
    mr.onstop = () => {
      exporting = false;
      const blob = new Blob(chunks, { type }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `リズム_${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.${type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'}`;
      document.body.appendChild(a); a.click(); a.remove();
      msg('書き出しました（ダウンロードを確認してください）');
      draw();
    };
    mr.stop();
  }

  // ── 画面 ──
  const $ = id => root.querySelector(id);
  function msg(t) { if (root) $('#rc-msg').textContent = t; }
  function draw() {
    if (!root) return;
    $('#rc-rec').textContent = recording ? '● 録音をやめる' : '● 録音';
    $('#rc-rec').setAttribute('aria-pressed', String(recording));
    $('#rc-play').textContent = playing ? '■ 止める' : '▶ 再生';
    const n = layers.reduce((a, l) => a + l.length, 0);
    if (!exporting) msg(recording ? '録音中：叩いた音が重なっていきます' : layers.length ? `${layers.length}回分・${n}音を録音済み` : '「● 録音」を押すと、4拍数えてから録音が始まります');
    $('#rc-undo').disabled = !layers.length; $('#rc-clear').disabled = !layers.length; $('#rc-exp').disabled = !n;
  }
  function drawHead(beat, count) {
    if (!root) return;
    const bar = $('#rc-pos');
    if (beat === null) { bar.style.width = '0%'; $('#rc-count').textContent = count; return; }
    $('#rc-count').textContent = '';
    bar.style.width = beat < 0 ? '0%' : `${((beat % L()) / L()) * 100}%`;
  }
  function mount() {
    root = document.getElementById('drummer');
    Engine.setOnPlay(capture);
    $('#rc-bars').value = st.bars; $('#rc-metro').checked = st.metro; $('#rc-quant').checked = st.quant;
    $('#rc-rec').addEventListener('click', record);
    $('#rc-play').addEventListener('click', () => (playing ? stop() : begin(false)));
    $('#rc-undo').addEventListener('click', () => { if (cur) { recording = false; cur = null; } layers.pop(); draw(); });
    $('#rc-clear').addEventListener('click', () => { if (!confirm('録音を全部消しますか？')) return; stop(); layers = []; draw(); });
    $('#rc-exp').addEventListener('click', exportFile);
    $('#rc-bars').addEventListener('change', e => { st.bars = +e.target.value; save(); draw(); });
    $('#rc-metro').addEventListener('change', e => { st.metro = e.target.checked; save(); });
    $('#rc-quant').addEventListener('change', e => { st.quant = e.target.checked; save(); });
    draw();
  }
  return { mount, stop, get playing() { return playing; } };
})();
