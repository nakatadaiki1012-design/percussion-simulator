// 音を鳴らす仕組み。合成した音を起動時に「書き出し」て保存しておき、
// 叩いた瞬間はそれを再生するだけにして遅延を最小にする。
'use strict';
const Engine = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let ctx = null, master, dry, revIn, revRet, comp, limiter, duck, soft;
  const bufs = new Map();      // 合成音：id -> [柔らかい音, 強い音] または [音]
  const smp = new Map();       // 録音：id -> [強さの段階][別テイク] = {b: AudioBuffer, off: 音の頭の位置}
  // 録音の音量補正（シンバルなど耳に刺さりやすい音は控えめに）
  const STRIM = { 'kit.hhC': 0.55, 'kit.hhO': 0.55, 'kit.hhP': 0.5, 'kit.crash': 0.6, 'kit.ride': 0.5, 'kit.bell': 0.5,
    'perc.tri': 0.45, 'perc.triMute': 0.45, 'perc.chimes': 0.45, 'perc.claves': 0.5, 'perc.cowbell': 0.5, 'perc.cowbellM': 0.5,
    'timb.bellL': 0.5, 'timb.bellH': 0.5, 'perc.agogoHi': 0.5, 'perc.agogoLo': 0.5, 'perc.tambHit': 0.6, 'perc.tambShake': 0.6,
    'perc.shakeA': 0.6, 'perc.shakeB': 0.6, 'perc.wbHi': 0.6, 'perc.wbLo': 0.6, 'perc.guiroTick': 0.55, 'perc.guiroLong': 0.55, 'orch.cym': 0.65,
    'wa.kane': 0.42, 'wa.kaneMute': 0.42, 'wa.odaikoFuchi': 0.7, 'wa.nagadoFuchi': 0.7, 'wa.shimeFuchi': 0.6, 'wa.odaiko': 0.95, 'wa.nagado': 0.9 };
  // 録音がない音は、別の録音の高さを変えて使う
  const ALIAS = { 'kit.tom2': ['kit.tom1', 0.84] };
  const META = { 'perc.chimes': { rv: 0.35 }, 'tabla.re': { rv: 0.12 }, 'tabla.dha': { rv: 0.15 } };
  const lastRR = new Map();
  const pending = new Map();   // id -> Promise
  const rvBus = new Map();
  let voices = [];
  let MAX_VOICES = 32;       // 同時に鳴らす音の上限（多すぎるとスマホで音が途切れる）
  const PER_ID = 3;          // 同じ音が重なってよい数（それより前の響きは自然に消す）
  const st = { volume: 0.9, reverb: 0.35, stable: false };   // stable = 処理落ちしにくくする（少しだけ遅れが増える）
  let NOISE = null;

  function makeNoise(sr) {
    const b = new AudioBuffer({ length: sr * 4, sampleRate: sr, numberOfChannels: 1 });
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  // 人工的なホールの響き（インパルス応答）
  function makeIR(sr, secs, chs = 2) {
    const len = Math.floor(sr * secs), pre = Math.floor(sr * 0.012);
    const b = new AudioBuffer({ length: len, sampleRate: sr, numberOfChannels: chs });
    for (let ch = 0; ch < chs; ch++) {
      const d = b.getChannelData(ch);
      let y = 0;
      for (let i = pre; i < len; i++) {
        const x = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2) * Math.exp(-i / (sr * 0.55));
        const k = 0.85 - 0.7 * (i / len);
        y += k * (x - y);
        d[i] = y;
      }
    }
    return b;
  }

  function init() {
    if (ctx) return;
    // 処理落ちしにくくするとき：音のバッファを大きくして、同時に鳴らす数と残響を軽くする
    if (st.stable) MAX_VOICES = 16;
    // Android は「一番速い」設定だと音をためる余裕が小さすぎて、Bluetooth などでプツプツしやすい。少しだけ余裕を持たせる
    const android = /Android/i.test(navigator.userAgent);
    try { ctx = new AC({ latencyHint: st.stable ? 'playback' : android ? 'balanced' : 'interactive' }); } catch (e) { ctx = new AC(); }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    NOISE = makeNoise(ctx.sampleRate);
    SND.setNoise(NOISE);
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 2.5;
    comp.attack.value = 0.004; comp.release.value = 0.25;
    master = ctx.createGain(); master.gain.value = st.volume;
    dry = ctx.createGain();
    revIn = ctx.createGain();
    const conv = ctx.createConvolver();
    if (st.stable) {
      // 軽い響き：左右をまとめて1つにし、響きの長さも短くする（計算はふだんの約5分の1）
      revIn.channelCount = 1; revIn.channelCountMode = 'explicit'; revIn.channelInterpretation = 'speakers';
      conv.buffer = makeIR(ctx.sampleRate, 0.8, 1);
    } else conv.buffer = makeIR(ctx.sampleRate, 2.0);
    revRet = ctx.createGain(); revRet.gain.value = st.reverb;
    dry.connect(master); revIn.connect(conv); conv.connect(revRet); revRet.connect(master);
    // 最後に「天井」を作り、たくさん重なっても音が割れない（バリバリいわない）ようにする
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.attack.value = 0.001; limiter.release.value = 0.15;
    // たくさん同時に叩いたときだけ、全体を少し下げる（音が上限を超えて割れないように）
    duck = ctx.createGain();
    // それでも超えた分は、角を丸めて逃がす（急に切れる「バリッ」をなくす）
    soft = ctx.createWaveShaper();
    const N = 2048, curve = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * 2 - 1, a = Math.abs(x), k = 0.8;
      curve[i] = Math.sign(x) * (a < k ? a : k + (0.97 - k) * Math.tanh((a - k) / (0.97 - k)));
    }
    soft.curve = curve; soft.oversample = 'none';   // めったに働かないので、計算の軽い方で十分
    master.connect(duck); duck.connect(comp); comp.connect(limiter); limiter.connect(soft); soft.connect(ctx.destination);
  }

  let unlocked = false;
  function unlock() {
    init();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!unlocked) {
      unlocked = true;
      // 古いiOS向け：無音を一度鳴らして音声を有効化
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination); s.start(0);
    }
  }

  function bus(rv) {
    const k = Math.round(rv * 20) / 20;
    if (!rvBus.has(k)) { const g = ctx.createGain(); g.gain.value = k; g.connect(revIn); rvBus.set(k, g); }
    return rvBus.get(k);
  }

  // ── 書き出し（プリレンダリング） ──
  async function renderOne(def, v) {
    const sr = ctx.sampleRate, n = Math.ceil(def.dur * sr);
    const oc = new OAC(1, n, sr);
    def.fn(oc, oc.destination, 0, v);
    const b = await oc.startRendering();
    const d = b.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
    if (!peak || !isFinite(peak)) return b;
    // 余った無音部分を切って容量を節約
    const thr = peak * 0.0008;
    let end = d.length - 1;
    while (end > 0 && Math.abs(d[end]) < thr) end--;
    end = Math.min(d.length, end + Math.floor(sr * 0.01));
    const out = new AudioBuffer({ length: Math.max(end, 1), sampleRate: sr, numberOfChannels: 1 });
    const od = out.getChannelData(0), g = 0.9 / peak, fade = Math.min(Math.floor(sr * 0.005), end);
    for (let i = 0; i < end; i++) od[i] = d[i] * g * (i > end - fade ? (end - i) / fade : 1);
    return out;
  }

  // キットの種類：'kit.snare' などを、選んだキットの同じ楽器（'kitR.snare' など）に置き換える。無い楽器はそのまま
  let kitV = '';
  function srcOf(id) {
    const base = ALIAS[id] ? ALIAS[id][0] : id;
    if (kitV && base.startsWith('kit.')) { const v = kitV + base.slice(3); if (hasRec(v)) return v; }
    return base;
  }

  async function decode(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url + ' ' + r.status);
    const ab = await r.arrayBuffer();
    const b = await new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
    // MP3 の頭に入る無音を飛ばす（遅延を出さないため）
    const d = b.getChannelData(0);
    let pk = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
    let on = 0; while (on < d.length && Math.abs(d[on]) < pk * 0.02) on++;
    return { b, off: Math.max(0, on - Math.floor(b.sampleRate * 0.001)) / b.sampleRate };
  }

  // まとめたファイル：1回読み込んで、テイクごとに「どこから・どれだけ」鳴らすかを決める
  async function decodePack(pk) {
    const r = await fetch(pk.f);
    if (!r.ok) throw new Error(pk.f + ' ' + r.status);
    const ab = await r.arrayBuffer();
    const b = await new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
    const d = b.getChannelData(0), sr = b.sampleRate;
    return pk.t.map(row => row.map(([st, len]) => {
      const a = Math.max(0, Math.floor((st - 0.02) * sr)), e = Math.min(d.length, Math.ceil((st + len + 0.06) * sr));
      let pkv = 0; for (let i = a; i < e; i++) { const v = Math.abs(d[i]); if (v > pkv) pkv = v; }
      let on = a; while (on < e && Math.abs(d[on]) < pkv * 0.02) on++;
      const off = Math.max(a, on - Math.floor(sr * 0.001));
      return { b, off: off / sr, dur: (e - off) / sr };
    }));
  }

  function ensure(id) {
    init();
    const sid = srcOf(id);
    if (typeof SAMPLE_PACK !== 'undefined' && SAMPLE_PACK[sid]) {
      if (smp.has(sid)) return Promise.resolve();
      if (pending.has(sid)) return pending.get(sid);
      const p = decodePack(SAMPLE_PACK[sid]).then(layers => { smp.set(sid, layers); })
        .catch(e => { console.warn('pack load failed', sid, e); SAMPLE_PACK[sid] = null; pending.delete(sid); return ensure(id); });
      pending.set(sid, p);
      return p;
    }
    if (typeof SAMPLES !== 'undefined' && SAMPLES[sid]) {
      if (smp.has(sid)) return Promise.resolve();
      if (pending.has(sid)) return pending.get(sid);
      const p = Promise.all(SAMPLES[sid].map(row => Promise.all(row.map(decode))))
        .then(layers => { smp.set(sid, layers); })
        .catch(e => { console.warn('sample load failed', sid, e); SAMPLES[sid] = null; return ensure(id); });
      pending.set(sid, p);
      return p;
    }
    if (bufs.has(id)) return Promise.resolve();
    if (pending.has(id)) return pending.get(id);
    const def = SND.D[id];
    if (!def) return Promise.resolve();
    const layers = def.dur <= 2 ? [0.45, 1] : [1];
    const p = (async () => {
      const out = [];
      for (const v of layers) out.push(await renderOne(def, v));
      bufs.set(id, out);
    })().catch(e => console.warn('render failed', id, e));
    pending.set(id, p);
    return p;
  }

  // 4つずつ並べて読み込む（1つずつより速い）
  // bg = ほかのページの音を裏で準備するとき。叩いている間は待って、1つずつゆっくり準備する
  // （音の準備はスマホでは重い作業なので、演奏中にやると音がプツプツ途切れる原因になる）
  let lastPlay = 0;
  async function preload(ids, bg) {
    const q = [...new Set(ids)];
    const worker = async () => {
      while (q.length) {
        if (bg) while (performance.now() - lastPlay < 4000) await new Promise(r => setTimeout(r, 500));
        await ensure(q.shift());
        if (bg) await new Promise(r => setTimeout(r, 120));
      }
    };
    await Promise.all((bg ? [0] : [0, 1, 2, 3]).map(worker));
  }
  const hasRec = sid => (typeof SAMPLE_PACK !== 'undefined' && SAMPLE_PACK[sid]) || (typeof SAMPLES !== 'undefined' && SAMPLES[sid]);

  const velAmp = v => 0.08 + 0.92 * Math.pow(Math.max(0, Math.min(1, v)), 1.7);

  // 同時に始まる音が多いほど、全体の音量を少し下げる（1〜2音のときはそのまま）
  let duckLvl = 1;
  function headroom(when) {
    const n = voices.filter(x => !x.dead && Math.abs(x.t - when) < 0.08).length;
    const target = Math.min(1, 1.5 / Math.sqrt(n));
    try {
      // 急に下げると、それ自体が「プツッ」という音になるので、約0.03秒かけてなめらかに下げる
      // （先に予約された音なら、鳴る少し前から下げ始める）
      if (target < duckLvl - 0.02) { duck.gain.cancelScheduledValues(when); duck.gain.setTargetAtTime(target, Math.max(ctx.currentTime, when - 0.02), 0.01); duckLvl = target; }
      duck.gain.setTargetAtTime(1, when + 0.12, 0.35);    // しばらくしたら、ゆっくり元に戻す
      setTimeout(() => { duckLvl = Math.max(duckLvl, 0.98); }, (when - ctx.currentTime + 0.6) * 1000);
    } catch (e) {}
  }

  function fadeOut(vc, when, tc = 0.012) {
    try {
      vc.g.gain.cancelScheduledValues(when);
      vc.g.gain.setValueAtTime(vc.g.gain.value, when);
      vc.g.gain.setTargetAtTime(0, when, tc);
      if (vc.src) vc.src.stop(when + tc * 10);
    } catch (e) {}
    vc.dead = true;
  }

  function cut(group, when) {
    for (const vc of voices) if (vc.group === group && !vc.dead && vc.t < when + 0.001) fadeOut(vc, when);
  }

  let onPlay = null;           // 録音用：叩いた音を知らせる
  function play(id, vel = 0.8, o = {}) {
    init();
    lastPlay = performance.now();
    if (onPlay && !o.noRec) try { onPlay(id, vel, o); } catch (e) {}
    const sid = srcOf(id), S = smp.get(sid);
    if (!S && hasRec(sid)) {
      const t0 = ctx.currentTime;
      ensure(id).then(() => { if (smp.get(sid) && ctx.currentTime - t0 < 0.3) play(id, vel, Object.assign({}, o, { when: 0 })); });
      return null;
    }
    const def = SND.D[id] || (S ? { rv: 0.15, trim: 1, ...(META[sid] || {}), ...(META[id] || {}) } : null);
    if (!def) return null;
    const when = Math.max(o.when || 0, ctx.currentTime);
    if (def.group) cut(def.group, when);
    const g = ctx.createGain();
    g.gain.value = def.trim * velAmp(vel);
    let head = g;
    const b = S ? null : bufs.get(id);
    let take = null;
    if (S) { // 録音：強さで段階を選び、同じテイクが続かないようにする
      const v = Math.max(0, Math.min(0.999, vel)), x = v * S.length, li = Math.floor(x), row = S[li];
      let k = Math.floor(Math.random() * row.length);
      if (row.length > 1 && lastRR.get(sid + li) === k) k = (k + 1) % row.length;
      lastRR.set(sid + li, k);
      take = row[k];
      g.gain.value = (STRIM[id] || STRIM[sid] || 0.85) * (0.72 + 0.28 * (x - li)) * (li === 0 ? 0.6 + 0.4 * v * S.length : 1);
    }
    // 柔らかい音の層がない長い音は、フィルターで弱く聞こえるようにする
    if (b && b.length === 1 && vel < 0.6) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.value = 1500 + 14000 * vel * vel; lp.connect(g); head = lp;
    }
    let out = g;
    if (ctx.createStereoPanner && o.pan && Math.abs(o.pan) > 0.04 && !st.stable) {
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); out = p;
    }
    out.connect(dry);
    if (def.rv) out.connect(bus(S && !/^(wa|jp)\./.test(id) ? def.rv * 0.5 : def.rv)); // 録音には元々部屋の響きがあるので控えめに（和太鼓はホールの響きを残す）
    const vc = { g, group: def.group, t: when, src: null, dead: false };
    if (take) {
      const src = ctx.createBufferSource();
      src.buffer = take.b;
      src.playbackRate.value = (o.rate || 1) * (ALIAS[id] ? ALIAS[id][1] : 1);
      vc.base = src.playbackRate.value;
      src.connect(head);
      if (take.dur) src.start(when, take.off, take.dur); else src.start(when, take.off);
      src.onended = () => { vc.dead = true; try { out.disconnect(); } catch (e) {} };
      vc.src = src;
    } else if (b) {
      const src = ctx.createBufferSource();
      src.buffer = b.length > 1 && vel < 0.62 ? b[0] : b[b.length - 1];
      src.playbackRate.value = o.rate || 1;
      vc.base = src.playbackRate.value;
      src.connect(head);
      src.start(when);
      src.onended = () => { vc.dead = true; try { out.disconnect(); } catch (e) {} };
      vc.src = src;
    } else {
      // まだ書き出しが終わっていない時はその場で合成して鳴らす
      def.fn(ctx, head, when, vel);
      ensure(id);
      setTimeout(() => { vc.dead = true; }, def.dur * 1000 + 500);
    }
    vc.id = id;
    // 同じ音を何度も叩いたら、古い響きから自然に消していく（響きが溜まって新しい音が埋もれないように）
    const same = voices.filter(x => !x.dead && x.id === id && x.t <= when);
    for (let k = 0; k <= same.length - PER_ID; k++) fadeOut(same[k], when, 0.06);
    voices.push(vc);
    voices = voices.filter(x => !x.dead);
    headroom(when);
    // 鳴っている音が多いときは、ずっと前に叩いた響きの残り（ほとんど聞こえない）から静かに消して、計算を軽くする
    if (voices.length > MAX_VOICES * 0.6) {
      const old = voices.filter(x => !x.dead && when - x.t > 1.5);
      old.slice(0, voices.length - Math.floor(MAX_VOICES * 0.6)).forEach(x => fadeOut(x, when, 0.08));
    }
    if (voices.length > MAX_VOICES) fadeOut(voices[0], when, 0.03);
    // 鳴らしてから十分時間がたった音は「終わった」とみなす（onended が来ない場合の保険）
    if (vc.src) setTimeout(() => { vc.dead = true; }, ((take && (take.dur || take.b.duration)) || (b && b[b.length - 1].duration) || 3) * 1000 / ((vc.base) || 1) + 800);
    return vc;
  }

  // メトロノームのクリック音（1拍目は高く）
  function click(when, accent) {
    init();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = accent ? 1760 : 1175;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(accent ? 0.5 : 0.32, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0005, when + 0.05);
    o.connect(g); g.connect(comp);
    o.start(when); o.stop(when + 0.06);
  }
  // 書き出し用：最終的に出ている音をそのまま取り出す
  let tapNode = null;
  function stream() {
    init();
    if (!tapNode) { tapNode = ctx.createMediaStreamDestination(); soft.connect(tapNode); }
    return tapNode.stream;
  }

  function bend(vc, ratio, tc = 0.03) {
    if (!vc || !vc.src || !ctx) return;
    try { vc.src.playbackRate.setTargetAtTime(ratio * (vc.base || 1), ctx.currentTime, tc); } catch (e) {}
  }

  function set(k, v) {
    st[k] = v;
    if (!ctx) return;
    if (k === 'volume') master.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
    if (k === 'reverb') revRet.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
  }

  const now = () => (ctx ? ctx.currentTime : 0);
  const latency = () => ctx ? Math.round(((ctx.baseLatency || 0) + (ctx.outputLatency || 0)) * 1000) : 0;
  const ready = id => id === undefined ? bufs.size + smp.size : (smp.has(srcOf(id)) || bufs.has(id));
  const recorded = () => smp.size;
  // 鍵盤など：録音がない音の高さを、近い録音の高さを変えて作る
  function alias(id, src, rate, meta) { ALIAS[id] = [src, rate]; if (meta) META[id] = meta; }
  function meta(id, m, trim) { META[id] = m; if (trim) STRIM[id] = trim; }

  return { init, unlock, setKit: v => { kitV = v || ''; }, play, click, stream, setOnPlay: f => { onPlay = f; }, bend, preload, ensure, set, now, latency, ready, recorded, alias, meta, st };
})();
