// 自動ドラマー：選んだリズムを、今のページの楽器で叩き続ける。
// 「激しさ」で強さと音の種類、「複雑さ」で細かい音（ゴースト）の量が変わる。4小節ごとにフィル（おかず）が入る。
//
// リズムの書き方：1文字 = 1マス（16分音符など）
//   X = アクセント  x = 普通  o = 弱め
//   c = 複雑さ 30% 以上で鳴る  C = 複雑さ 75% 以上で鳴る  g = 複雑さ 55% 以上で鳴る小さな音（ゴースト）
//   - = 休み
// lane の3つ目：{ loud: 激しさ70%以上で替える音, soft: 激しさ35%未満で替える音, minI: この激しさ以上で鳴らす }
'use strict';
const DRUMMER = (() => {
  const KIT_TOMS = { kit: ['kit.tom1', 'kit.tom2', 'kit.tom3'], fort: ['fort.t1', 'fort.t2', 'fort.t3', 'fort.t4', 'fort.t5', 'fort.fl1', 'fort.fl2'] };
  const kitFill = { kind: 'toms', snare: 'kit.snare', kick: 'kit.kick', crash: 'kit.crash' };

  const STYLES = [
    // ── ドラムセット（どのページでも使える） ──
    { id: 'rock8', name: '8ビート（ロック）', pages: ['kit', 'fort', '*'], bpm: 112, fill: kitFill, lanes: [
      ['kit.hhC', 'XgxgXgxgXgxgXgxg', { loud: 'kit.ride' }],
      ['kit.snare', '----X--g-g--X--g'],
      ['kit.kick', 'x-----c-x-x---C-'],
    ] },
    { id: 'beat16', name: '16ビート', pages: ['kit', 'fort', '*'], bpm: 96, fill: kitFill, lanes: [
      ['kit.hhC', 'XoxoXoxoXoxoXoxo', { loud: 'kit.hhO' }],
      ['kit.snare', '----X--g-g--X-g-'],
      ['kit.kick', 'x--c--x-x-c---c-'],
    ] },
    { id: 'funk', name: 'ファンク', pages: ['kit', 'fort', '*'], bpm: 100, fill: kitFill, lanes: [
      ['kit.hhC', 'xgxgXgxgxgxgXgxO'.replace('O', 'g'), {}],
      ['kit.hhO', '--------------c-'],
      ['kit.snare', '-g--X--g-g-gX--g'],
      ['kit.kick', 'x-cx--x---x-c--c'],
    ] },
    { id: 'shuffle', name: 'シャッフル', pages: ['kit', 'fort', '*'], bpm: 92, steps: 12, beat: 3, fill: kitFill, lanes: [
      ['kit.hhC', 'x-xx-xx-xx-x', { loud: 'kit.ride' }],
      ['kit.snare', '---X-g---X-g'],
      ['kit.kick', 'x-----x-c--C'],
    ] },
    { id: 'ballad', name: 'バラード', pages: ['kit', 'fort', '*'], bpm: 72, fill: kitFill, lanes: [
      ['kit.hhC', 'x-o-x-o-x-o-x-o-', { loud: 'kit.ride' }],
      ['kit.snare', '--------X-------', { soft: 'kit.xstick' }],
      ['kit.kick', 'x-----c-x-----C-'],
    ] },
    { id: 'bossa', name: 'ボサノバ', pages: ['kit', 'fort', '*'], bpm: 132, fill: null, lanes: [
      ['kit.hhC', 'xoooxoooxoooxooo', { loud: 'kit.ride' }],
      ['kit.xstick', 'x--x--x---x--x--'],
      ['kit.kick', 'o--oo--oo--oo--o'],
    ] },
    { id: 'metal', name: 'メタル（ツーバス）', pages: ['fort', 'kit'], bpm: 160, fill: kitFill, lanes: [
      ['kit.ride', 'x-x-x-x-x-x-x-x-', { loud: 'fort.china' }],
      ['kit.snare', '----X-------X---'],
      ['kit.kick', 'xxxxxxxxxxxxxxxx'],
      ['fort.splash', '--------------C-'],
    ] },
    // ── サンバ ──
    { id: 'samba', name: 'サンバ（バトゥカーダ）', pages: ['samba'], bpm: 100, fill: { kind: 'call', lanes: [['sb.repi', '--------XxXxX-X-'], ['sb.repiRim', '--------------X-']] }, lanes: [
      ['sb.surdo2', 'X-------X-------'],
      ['sb.surdo2M', '----o-------o---'],
      ['sb.surdo1', '----X-------X---'],
      ['sb.caixa', 'XgxgXgxXXgxgXgxX'],
      ['sb.repi', 'c--x--x-c--x--x-'],
      ['sb.tamb', 'x-xx-x-xx-x-x-x-'],
      ['perc.agogoHi', 'x---x-----x-----'],
      ['perc.agogoLo', '--x---x-x---x-x-'],
      ['sb.ganzaA', 'xoxoxoxoxoxoxoxo'],
    ] },
    // ── ジェンベ ──
    { id: 'kuku', name: 'ククー（西アフリカ）', pages: ['djembe'], bpm: 116, fill: { kind: 'call', lanes: [['djembe.slap', '--------X-X-XXX-']] }, lanes: [
      ['djembe.bass', 'x-------x-------'],
      ['djembe.tone', '---xx-------xx--'],
      ['djembe.slap', '-g----xx-g----x-'],
      ['djembe.dunO', 'x-----x---x-----'],
      ['djembe.dunM', '--c---------c---'],
      ['djembe.bell', 'x-x-x-x-x-x-x-x-'],
    ] },
    // ── コンガ・ボンゴ ──
    { id: 'tumbao', name: 'トゥンバオ（サルサ）', pages: ['conga'], bpm: 96, fill: null, lanes: [
      ['conga.cB', 'o-------o-------'],
      ['conga.cS', '----X-------X---'],
      ['conga.cO', '------xx--------'],
      ['conga.tO', '--------------xx'],
      ['bongo.hS', 'Cg-gC-g-Cg-gC-g-'],
      ['bongo.mO', '--------------c-'],
    ] },
    // ── ティンバレス ──
    { id: 'cascara', name: 'カスカラ', pages: ['timbales'], bpm: 100, fill: { kind: 'call', lanes: [['timb.hi', '--------x-xx----'], ['timb.lo', '------------xxX-']] }, lanes: [
      ['timb.paila', 'X-x-xX-xx-xX-x-x'],
      ['timb.lo', '------c-------xx'],
      ['timb.hiRim', '----x-------x---'],
      ['timb.bellL', 'C-------C-------'],
    ] },
    // ── カホン ──
    { id: 'cajon', name: 'カホン・ポップ', pages: ['cajon'], bpm: 100, fill: null, lanes: [
      ['cajon.bass', 'x-----c-x-x-----'],
      ['cajon.slap', '----X-------X---'],
      ['cajon.ghost', '-g-g-g-g-g-g-g-g'],
    ] },
    // ── タブラ（ティーンタール：16拍） ──
    { id: 'teental', name: 'ティーンタール（16拍）', pages: ['tabla'], bpm: 160, beat: 1, fill: null, lanes: [
      ['tabla.ge', 'XxxXXxxXx----xxX'],
      ['tabla.na', 'X--xx--xx--xx--x'],
      ['tabla.tin', '-xx--xx--xx--xx-'],
      ['tabla.te', '---c---c---c---c'],
    ] },
    // ── 和太鼓 ──
    { id: 'wadaiko', name: '和太鼓（ドンドコ）', pages: ['wa'], bpm: 108, fill: { kind: 'call', lanes: [['wa.nagado', '--------xxxxXxX-'], ['wa.odaiko', '--------------X-']] }, lanes: [
      ['wa.odaiko', 'X-------X-----c-'],
      ['wa.nagado', 'X---X---X-xxX---'],
      ['wa.nagadoFuchi', '--c---c-----c---'],
      ['wa.shime', 'xgxgxgxgxgxgxgxg'],
      ['wa.kane', 'x--x--x-x--x--x-'],
    ] },
    // ── 日本の打楽器（お囃子ふう） ──
    { id: 'hayashi', name: 'お囃子ふう', pages: ['jp'], bpm: 96, fill: null, lanes: [
      ['jp.ookawa', 'X-------X--c----'],
      ['jp.kotsuPon', '----x--x----x-x-'],
      ['jp.chappa', 'x---x---x---x---'],
      ['jp.suzu', 'c-------c-------'],
    ] },
    // ── 大太鼓・小太鼓（マーチ） ──
    { id: 'march', name: 'マーチ', pages: ['orch'], bpm: 116, fill: null, lanes: [
      ['orch.bd', 'X-------x-------'],
      ['orch.sn', 'x-xxx-x-x-xxx-x-'],
      ['orch.cym', 'X-------x-------'],
    ] },
    // ── 小物（ラテン） ──
    { id: 'latin', name: 'ラテン小物', pages: ['perc'], bpm: 104, fill: null, lanes: [
      ['perc.claves', 'x--x---x--x-x---'],
      ['perc.cowbell', 'x-x-x-x-x-x-x-x-'],
      ['perc.shakeA', 'xoxoxoxoxoxoxoxo'],
      ['perc.guiroTick', 'C-cc-C-cc-C-cc-c'],
    ] },
  ];

  const st = Object.assign({ style: 'rock8', bpm: 0, inten: 0.5, cx: 0.4, fills: true }, JSON.parse(localStorage.getItem('drummer') || '{}'));
  const save = () => localStorage.setItem('drummer', JSON.stringify(st));
  let playing = false, timer = null, nextT = 0, step = 0, bar = 0, cur = null, pageId = null;

  const stylesFor = pid => {
    const own = STYLES.filter(s => s.pages.includes(pid));
    const any = STYLES.filter(s => s.pages.includes('*') && !own.includes(s));
    return { own, any };
  };
  const styleById = id => STYLES.find(s => s.id === id) || STYLES[0];
  const tempo = () => st.bpm || styleById(st.style).bpm;

  const VEL = { X: 1, x: 0.78, o: 0.55, c: 0.7, C: 0.7, g: 0.28 };
  function plays(ch) {
    if (ch === '-' || !(ch in VEL)) return false;
    if (ch === 'c') return st.cx >= 0.3;
    if (ch === 'C') return st.cx >= 0.75;
    if (ch === 'g') return st.cx >= 0.55;
    return true;
  }
  const human = v => Math.max(0.05, Math.min(1, v * (1 + (Math.random() - 0.5) * 0.12)));
  const amp = v => human(v * (0.5 + 0.6 * st.inten));

  function laneSound(sid, o) {
    if (o && o.loud && st.inten >= 0.7) return o.loud;
    if (o && o.soft && st.inten < 0.35) return o.soft;
    // 要塞ドラムでは、普通のドラムのタムやシンバルを要塞の楽器に置き換える
    return sid;
  }

  // フィル（おかず）：4小節目の後半
  function fillHits(s, n, at) {
    const f = s.fill, out = [];
    if (!f) return out;
    if (f.kind === 'toms') {
      const toms = KIT_TOMS[pageId] || KIT_TOMS.kit, start = Math.floor(n / 2), len = n - start;
      const dense = st.cx >= 0.5;
      for (let k = start; k < n; k++) {
        if (!dense && (k - start) % 2) continue;
        const pos = (k - start) / len, ti = Math.min(toms.length - 1, Math.floor(pos * toms.length));
        out.push([k, k - start < 2 && !dense ? f.snare : toms[ti], 0.75 + 0.25 * pos]);
      }
      out.push([n - 1, f.kick, 0.8]);
    } else if (f.kind === 'call') {
      f.lanes.forEach(([sid, pat]) => [...pat].forEach((ch, k) => { if (k < n && plays(ch)) out.push([k, sid, VEL[ch]]); }));
    }
    return out.map(([k, sid, v]) => [k, sid, v, at]);
  }

  function tick() {
    const now = Engine.now();
    const s = cur, n = s.steps || 16, per = s.beat || 4;
    const dur = 60 / tempo() / per;
    while (nextT < now + 0.12) {
      const fillBar = st.fills && s.fill && bar % 4 === 3;
      const half = Math.floor(n / 2);
      s.lanes.forEach(([sid, pat, o]) => {
        if (fillBar && step >= half && s.fill.kind === 'toms') return;
        const ch = pat[step % pat.length];
        if (!plays(ch)) return;
        if (o && o.minI && st.inten < o.minI) return;
        APP.hit(laneSound(sid, o), amp(VEL[ch]), nextT + (Math.random() - 0.5) * 0.006);
      });
      if (fillBar) fillHits(s, n).forEach(([k, sid, v]) => { if (k === step) APP.hit(sid, amp(v), nextT); });
      // 区切りの1拍目にクラッシュ（フィルの後・激しいとき）
      if (step === 0 && s.fill && s.fill.crash && ((bar % 4 === 0 && bar > 0 && st.fills) || (st.inten >= 0.85 && bar % 2 === 0))) APP.hit(s.fill.crash, amp(0.9), nextT);
      step++;
      if (step >= n) { step = 0; bar++; }
      nextT += dur;
    }
  }

  async function start() {
    Engine.unlock();
    cur = styleById(st.style);
    const ids = new Set(cur.lanes.flatMap(([sid, , o]) => [sid, o && o.loud, o && o.soft].filter(Boolean)));
    if (cur.fill) {
      if (cur.fill.kind === 'toms') [...(KIT_TOMS[pageId] || KIT_TOMS.kit), cur.fill.snare, cur.fill.kick, cur.fill.crash].forEach(i => ids.add(i));
      else cur.fill.lanes.forEach(([sid]) => ids.add(sid));
    }
    await Engine.preload([...ids]);
    playing = true; step = 0; bar = 0; nextT = Engine.now() + 0.08;
    clearInterval(timer); timer = setInterval(tick, 25);
    render();
  }
  function stop() { playing = false; clearInterval(timer); render(); }

  // ── 画面 ──
  let root;
  function render() {
    if (!root) return;
    root.querySelector('#dr-play').textContent = playing ? '■ 止める' : '▶ 叩かせる';
    root.querySelector('#dr-play').setAttribute('aria-pressed', String(playing));
    root.querySelector('#dr-bpm-o').textContent = tempo();
  }
  function fillStyles() {
    const sel = root.querySelector('#dr-style'), { own, any } = stylesFor(pageId);
    const opt = s => `<option value="${s.id}">${s.name}</option>`;
    sel.innerHTML = (own.length ? `<optgroup label="この楽器のリズム">${own.map(opt).join('')}</optgroup>` : '') + `<optgroup label="ドラムセットのリズム">${any.map(opt).join('')}</optgroup>`;
    if (![...own, ...any].some(s => s.id === st.style)) { st.style = (own[0] || any[0]).id; st.bpm = 0; }
    sel.value = st.style;
  }
  function setPage(pid) {
    const changed = pid !== pageId;
    pageId = pid;
    if (!root) return;
    // ページを移ったら、その楽器用のリズムがあればそれを選ぶ
    const { own } = stylesFor(pid);
    if (changed && own.length && !own.some(x => x.id === st.style)) { st.style = own[0].id; st.bpm = 0; root.querySelector('#dr-bpm').value = tempo(); }
    const before = st.style;
    fillStyles();
    if (playing && st.style !== before) start();
    render();
  }
  function mount() {
    root = document.getElementById('drummer');
    if (pageId) { const p = pageId; pageId = null; setPage(p); }
    const $ = id => root.querySelector(id);
    fillStyles();
    $('#dr-inten').value = st.inten; $('#dr-cx').value = st.cx; $('#dr-fill').checked = st.fills;
    $('#dr-bpm').value = tempo();
    $('#dr-play').addEventListener('click', () => (playing ? stop() : start()));
    $('#dr-style').addEventListener('change', e => { st.style = e.target.value; st.bpm = 0; $('#dr-bpm').value = tempo(); save(); if (playing) start(); render(); });
    $('#dr-bpm').addEventListener('input', e => { st.bpm = +e.target.value; save(); render(); });
    $('#dr-inten').addEventListener('input', e => { st.inten = +e.target.value; save(); });
    $('#dr-cx').addEventListener('input', e => { st.cx = +e.target.value; save(); });
    $('#dr-fill').addEventListener('change', e => { st.fills = e.target.checked; save(); });
    render();
  }
  return { mount, setPage, start, stop, get playing() { return playing; }, STYLES };
})();
