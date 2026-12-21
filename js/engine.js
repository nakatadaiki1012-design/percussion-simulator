// 音を鳴らす仕組み。合成した音を起動時に「書き出し」て保存しておき、
// 叩いた瞬間はそれを再生するだけにして遅延を最小にする。
'use strict';
const Engine = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let ctx = null, master, dry, revIn, revRet, comp;
  const bufs = new Map();      // id -> [柔らかい音, 強い音] または [音]
  const pending = new Map();   // id -> Promise
  const rvBus = new Map();
  let voices = [];
  const MAX_VOICES = 56;
  const st = { volume: 0.9, reverb: 0.35 };
  let NOISE = null;

  function makeNoise(sr) {
    const b = new AudioBuffer({ length: sr * 4, sampleRate: sr, numberOfChannels: 1 });
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  // 人工的なホールの響き（インパルス応答）
  function makeIR(sr, secs) {
    const len = Math.floor(sr * secs), pre = Math.floor(sr * 0.012);
    const b = new AudioBuffer({ length: len, sampleRate: sr, numberOfChannels: 2 });
    for (let ch = 0; ch < 2; ch++) {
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
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    NOISE = makeNoise(ctx.sampleRate);
    SND.setNoise(NOISE);
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -8; comp.knee.value = 8; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.15;
    master = ctx.createGain(); master.gain.value = st.volume;
    dry = ctx.createGain();
    revIn = ctx.createGain();
    const conv = ctx.createConvolver(); conv.buffer = makeIR(ctx.sampleRate, 2.6);
    revRet = ctx.createGain(); revRet.gain.value = st.reverb;
    dry.connect(master); revIn.connect(conv); conv.connect(revRet); revRet.connect(master);
    master.connect(comp); comp.connect(ctx.destination);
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

  function ensure(id) {
    init();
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

  async function preload(ids) {
    for (const id of ids) await ensure(id);
  }

  const velAmp = v => 0.08 + 0.92 * Math.pow(Math.max(0, Math.min(1, v)), 1.7);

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

  function play(id, vel = 0.8, o = {}) {
    init();
    const def = SND.D[id];
    if (!def) return null;
    const when = Math.max(o.when || 0, ctx.currentTime);
    if (def.group) cut(def.group, when);
    const g = ctx.createGain();
    g.gain.value = def.trim * velAmp(vel);
    let head = g;
    const b = bufs.get(id);
    // 柔らかい音の層がない長い音は、フィルターで弱く聞こえるようにする
    if (b && b.length === 1 && vel < 0.6) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.value = 1500 + 14000 * vel * vel; lp.connect(g); head = lp;
    }
    let out = g;
    if (ctx.createStereoPanner && o.pan) {
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); out = p;
    }
    out.connect(dry);
    if (def.rv) out.connect(bus(def.rv));
    const vc = { g, group: def.group, t: when, src: null, dead: false };
    if (b) {
      const src = ctx.createBufferSource();
      src.buffer = b.length > 1 && vel < 0.62 ? b[0] : b[b.length - 1];
      src.playbackRate.value = o.rate || 1;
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
    voices.push(vc);
    if (voices.length > 80) voices = voices.filter(x => !x.dead);
    const live = voices.filter(x => !x.dead);
    if (live.length > MAX_VOICES) fadeOut(live[0], when, 0.03);
    return vc;
  }

  function bend(vc, ratio, tc = 0.03) {
    if (!vc || !vc.src || !ctx) return;
    try { vc.src.playbackRate.setTargetAtTime(ratio, ctx.currentTime, tc); } catch (e) {}
  }

  function set(k, v) {
    st[k] = v;
    if (!ctx) return;
    if (k === 'volume') master.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
    if (k === 'reverb') revRet.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
  }

  const now = () => (ctx ? ctx.currentTime : 0);
  const latency = () => ctx ? Math.round(((ctx.baseLatency || 0) + (ctx.outputLatency || 0)) * 1000) : 0;
  const ready = () => bufs.size;

  return { init, unlock, play, bend, preload, ensure, set, now, latency, ready, st };
})();
