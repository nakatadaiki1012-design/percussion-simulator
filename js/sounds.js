// 音の設計図。すべての音を Web Audio で合成する（録音素材なし）。
// 各音は fn(context, 出力, 開始時刻, 強さ0..1) で作られ、起動時に先に書き出して
// （プリレンダリング）おくので、叩いた瞬間は再生するだけ＝遅延が最小になる。
'use strict';
const SND = (() => {
  let NOISE = null;
  const setNoise = b => { NOISE = b; };
  // 円形の膜（ドラムヘッド）の振動モード比
  const MEM = [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501];
  // タブラは墨（シャヒ）のおかげで倍音が整数比になる
  const HARM = [1, 2, 3, 4, 5, 6];

  function env(c, t, a, p, d) {
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(p, t + a);
    g.gain.setTargetAtTime(0, t + a, d);
    return g;
  }

  function tone(c, o, t, { f, type = 'sine', a = 0.001, p = 1, d = 0.2, drop = 0, dt = 0.04, glide = 0, gt = 0.3, det = 0 }) {
    const s = c.createOscillator();
    s.type = type;
    if (det) s.detune.value = det;
    s.frequency.setValueAtTime(f * (1 + drop), t);
    if (drop) s.frequency.exponentialRampToValueAtTime(f, t + dt);
    if (glide) s.frequency.linearRampToValueAtTime(f * (1 + glide), t + (drop ? dt : 0) + gt);
    const g = env(c, t, a, p, d);
    s.connect(g); g.connect(o);
    s.start(t); s.stop(t + a + d * 8 + 0.05);
  }

  function modes(c, o, t, { f, r = MEM, amp, dec, dk = 0, p = 1, ...rest }) {
    amp.forEach((A, i) => {
      if (!A || r[i] === undefined) return;
      const d = Array.isArray(dec) ? dec[i] : dec / (1 + i * dk);
      tone(c, o, t, { ...rest, f: f * r[i], p: p * A, d });
    });
  }

  function noise(c, o, t, { type = 'bandpass', f = 1000, q = 0.7, a = 0.001, p = 1, d = 0.05, hp = 0, lp = 0 }) {
    const s = c.createBufferSource();
    s.buffer = NOISE; s.loop = true;
    let n = c.createBiquadFilter();
    n.type = type; n.frequency.value = f; n.Q.value = q;
    s.connect(n);
    if (hp) { const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; n.connect(h); n = h; }
    if (lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; n.connect(l); n = l; }
    const g = env(c, t, a, p, d);
    n.connect(g); g.connect(o);
    s.start(t, Math.random() * 2.5);
    s.stop(t + a + d * 8 + 0.05);
  }

  // シンバル・ハイハット用の金属音（非整数比の矩形波の束）
  const MF = [205.3, 304.4, 369.6, 522.7, 540, 800];
  function metal(c, o, t, { k = 1, a = 0.001, p = 1, d = 0.05, bp = 10000, hp = 7000, q = 0.7 }) {
    const sum = c.createGain(); sum.gain.value = 0.3;
    const stop = t + a + d * 8 + 0.05;
    MF.forEach(fr => {
      const s = c.createOscillator(); s.type = 'square'; s.frequency.value = fr * k;
      s.connect(sum); s.start(t); s.stop(stop);
    });
    const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = bp; b.Q.value = q;
    const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp;
    const g = env(c, t, a, p, d);
    sum.connect(b); b.connect(h); h.connect(g); g.connect(o);
  }

  const D = {};
  // id, 長さ(秒), 合成関数, {rv:残響量, trim:音量補正, group:止め合うグループ, cutOnly:止めるだけ}
  const def = (id, dur, fn, o = {}) => { D[id] = { id, dur, fn, rv: 0.2, trim: 1, ...o }; };

  // ───────── ドラムセット ─────────
  def('kit.kick', 1.2, (c, o, t, v) => {
    tone(c, o, t, { f: 50, drop: 1.6 + 1.4 * v, dt: 0.05, d: 0.2 });
    tone(c, o, t, { f: 80, drop: 1, dt: 0.03, p: 0.2, d: 0.05 });
    noise(c, o, t, { f: 2800, p: 0.5 * v, d: 0.006 });
    noise(c, o, t, { type: 'lowpass', f: 600, p: 0.35, d: 0.02 });
  }, { rv: 0.06 });
  const snare = (c, o, t, v, f, wires, rim, tight = 1) => {
    modes(c, o, t, { f, amp: [1, 0.7, 0.5, 0.45, 0.35, 0.25], dec: [0.075, 0.05, 0.045, 0.04, 0.035, 0.03].map(x => x * tight), drop: 0.15, dt: 0.02, p: rim ? 0.95 : 0.75 });
    noise(c, o, t, { type: 'highpass', f: 1800, lp: 5000 + 6000 * v, p: 0.75 * wires, d: 0.1 });
    noise(c, o, t, { f: 4500, q: 0.9, p: 0.5 * v, d: 0.008 });
    if (rim) { noise(c, o, t, { f: 1300, q: 3, p: 0.8, d: 0.012 }); tone(c, o, t, { f: f * 4.1, p: 0.25, d: 0.03 }); }
  };
  def('kit.snare', 1, (c, o, t, v) => snare(c, o, t, v, 190, 1, 0), { rv: 0.15 });
  def('kit.rim', 1, (c, o, t, v) => snare(c, o, t, v, 190, 0.9, 1), { rv: 0.15 });
  def('kit.xstick', 0.5, (c, o, t) => {
    modes(c, o, t, { f: 480, r: [1, 2.31, 3.9, 5.3], amp: [1, 0.6, 0.4, 0.2], dec: 0.03, dk: 0.4, p: 0.9 });
    noise(c, o, t, { f: 2600, q: 3, p: 0.6, d: 0.006 });
  }, { rv: 0.15, trim: 0.7 });
  def('kit.hhC', 0.5, (c, o, t, v) => {
    metal(c, o, t, { d: 0.025 + 0.015 * v, p: 0.9 });
    noise(c, o, t, { type: 'highpass', f: 7000, p: 0.35, d: 0.02 });
  }, { group: 'hh', trim: 0.5, rv: 0.08 });
  def('kit.hhO', 3, (c, o, t) => {
    metal(c, o, t, { d: 0.32, p: 0.8, hp: 6500 });
    noise(c, o, t, { type: 'highpass', f: 6500, p: 0.35, d: 0.3 });
  }, { group: 'hh', trim: 0.5, rv: 0.1 });
  def('kit.hhP', 0.4, (c, o, t) => {
    metal(c, o, t, { a: 0.002, d: 0.018, p: 0.5 });
    noise(c, o, t, { type: 'highpass', f: 7000, a: 0.002, p: 0.25, d: 0.015 });
    noise(c, o, t, { type: 'lowpass', f: 500, p: 0.15, d: 0.01 });
  }, { group: 'hh', trim: 0.35, rv: 0.08 });
  const tom = (f, k) => (c, o, t, v) => {
    modes(c, o, t, { f, amp: [1, 0.5, 0.35, 0.3, 0.2, 0.15], dec: [0.28 * k, 0.12 * k, 0.1, 0.08, 0.06, 0.05], drop: 0.3, dt: 0.1, p: 0.9 });
    noise(c, o, t, { f: 2200, q: 0.8, p: 0.35 * v, d: 0.012 });
    noise(c, o, t, { type: 'lowpass', f: 400, p: 0.25, d: 0.04 });
  };
  def('kit.tom1', 2, tom(215, 1), { rv: 0.18 });
  def('kit.tom2', 2.2, tom(158, 1.2), { rv: 0.18 });
  def('kit.tom3', 2.8, tom(100, 1.6), { rv: 0.18 });
  def('kit.crash', 5, (c, o, t, v) => {
    metal(c, o, t, { k: 1.35, p: 0.55, d: 0.9, bp: 9000, hp: 4500, q: 0.5 });
    noise(c, o, t, { type: 'highpass', f: 4000, lp: 15000, p: 0.55, d: 0.8 });
    noise(c, o, t, { f: 7000, q: 0.6, p: 0.45 * v, d: 0.05 });
  }, { rv: 0.3, trim: 0.55 });
  def('kit.ride', 5, (c, o, t, v) => {
    metal(c, o, t, { k: 1.1, p: 0.3, d: 0.9, bp: 8000, hp: 5000 });
    noise(c, o, t, { type: 'highpass', f: 6000, lp: 13000, p: 0.18, d: 0.6 });
    tone(c, o, t, { f: 3150, p: 0.12, d: 0.5 });
    tone(c, o, t, { f: 4420, p: 0.08, d: 0.4 });
    noise(c, o, t, { f: 6000, q: 2, p: 0.35 * v, d: 0.006 });
  }, { rv: 0.25, trim: 0.45 });
  def('kit.bell', 5, (c, o, t, v) => {
    modes(c, o, t, { f: 760, r: [1, 1.48, 2.06, 2.71, 3.39, 4.37], amp: [1, 0.8, 0.6, 0.5, 0.35, 0.25], dec: 0.9, dk: 0.15, p: 0.35 });
    metal(c, o, t, { k: 1.1, p: 0.15, d: 0.4, bp: 8000, hp: 5000 });
    noise(c, o, t, { f: 6000, q: 2, p: 0.3 * v, d: 0.006 });
  }, { rv: 0.25, trim: 0.45 });

  // ───────── タブラ（右：ダヤン D4 / 左：バーヤン）─────────
  const DAY = 294;
  def('tabla.na', 2, (c, o, t, v) => {
    modes(c, o, t, { f: DAY, r: HARM, amp: [0.45, 1, 0.55, 0.4, 0.25, 0.12], dec: [0.28, 0.5, 0.32, 0.22, 0.14, 0.09], drop: 0.01, dt: 0.02 });
    noise(c, o, t, { f: 3200, q: 1, p: 0.35 * v, d: 0.006 });
  }, { rv: 0.15, trim: 0.85 });
  def('tabla.tin', 2.5, (c, o, t, v) => {
    modes(c, o, t, { f: DAY, r: HARM, a: 0.002, amp: [0.25, 1, 0.2, 0.45, 0.15, 0.1], dec: [0.45, 0.9, 0.35, 0.35, 0.18, 0.12] });
    noise(c, o, t, { f: 2500, p: 0.15 * v, d: 0.005 });
  }, { rv: 0.15, trim: 0.8 });
  def('tabla.tun', 3, (c, o, t) => {
    modes(c, o, t, { f: DAY, r: HARM, a: 0.004, amp: [1, 0.35, 0.12, 0.06, 0.03], dec: [0.9, 0.45, 0.2, 0.15, 0.1] });
    noise(c, o, t, { type: 'lowpass', f: 1200, p: 0.15, d: 0.01 });
  }, { rv: 0.15, trim: 0.9 });
  def('tabla.te', 0.5, (c, o, t) => {
    modes(c, o, t, { f: DAY, r: HARM, amp: [0.6, 0.5, 0.4, 0.35, 0.25, 0.2], dec: [0.035, 0.028, 0.022, 0.018, 0.015, 0.012] });
    noise(c, o, t, { f: 1400, q: 0.9, p: 0.55, d: 0.018 });
  }, { rv: 0.12, trim: 0.8 });
  def('tabla.ge', 3, (c, o, t, v) => {
    tone(c, o, t, { f: 98, a: 0.003, d: 0.65, glide: 0.05, gt: 0.35 });
    tone(c, o, t, { f: 196, p: 0.12, d: 0.3, glide: 0.05, gt: 0.35 });
    tone(c, o, t, { f: 98 * 1.59, p: 0.18, d: 0.15 });
    tone(c, o, t, { f: 98 * 2.14, p: 0.08, d: 0.1 });
    noise(c, o, t, { type: 'lowpass', f: 350, p: 0.45 * v, d: 0.025 });
  }, { rv: 0.18, group: 'bayan' });
  def('tabla.ka', 0.6, (c, o, t) => {
    noise(c, o, t, { f: 650, q: 0.8, p: 0.9, d: 0.03 });
    tone(c, o, t, { f: 125, p: 0.4, d: 0.035 });
    noise(c, o, t, { f: 2000, p: 0.3, d: 0.008 });
  }, { rv: 0.12, group: 'bayan', trim: 0.85 });

  // ───────── ジェンベ / ドゥンドゥン ─────────
  def('djembe.bass', 1.6, (c, o, t, v) => {
    tone(c, o, t, { f: 72, drop: 0.35, dt: 0.03, d: 0.25 });
    tone(c, o, t, { f: 72 * 1.59, p: 0.2, d: 0.07 });
    noise(c, o, t, { type: 'lowpass', f: 380, p: 0.45 * (0.5 + v / 2), d: 0.03 });
  }, { rv: 0.14 });
  def('djembe.tone', 1.2, (c, o, t, v) => {
    modes(c, o, t, { f: 340, amp: [1, 0.55, 0.45, 0.35, 0.25, 0.18], dec: [0.13, 0.085, 0.07, 0.06, 0.05, 0.04], drop: 0.04, dt: 0.02, p: 0.85 });
    tone(c, o, t, { f: 72, p: 0.2, d: 0.12 });
    noise(c, o, t, { f: 1500, q: 0.8, p: 0.25 * v, d: 0.01 });
  }, { rv: 0.14 });
  def('djembe.slap', 0.9, (c, o, t, v) => {
    modes(c, o, t, { f: 340, amp: [0.35, 0.5, 0.6, 0.6, 0.55, 0.5, 0.45, 0.4], dec: 0.05, dk: 0.1, p: 0.7 });
    noise(c, o, t, { f: 3200, q: 0.7, p: 0.85, d: 0.045 });
    noise(c, o, t, { type: 'highpass', f: 2500, p: 0.6 * v, d: 0.008 });
  }, { rv: 0.14, trim: 0.9 });
  const dun = k => (c, o, t, v) => {
    modes(c, o, t, { f: 82, amp: [1, 0.5, 0.4, 0.3, 0.2, 0.15], dec: [0.5, 0.22, 0.16, 0.12, 0.1, 0.08].map(x => x * k), drop: 0.06, dt: 0.03 });
    noise(c, o, t, { f: 2500, p: 0.4 * v, d: 0.008 });
  };
  def('djembe.dunO', 3, dun(1), { rv: 0.16, group: 'dun' });
  def('djembe.dunM', 0.8, dun(0.18), { rv: 0.12, group: 'dun' });
  def('djembe.bell', 2, (c, o, t) => {
    modes(c, o, t, { f: 1320, r: [1, 1.5, 2.65, 3.8], amp: [1, 0.6, 0.4, 0.2], dec: [0.25, 0.18, 0.1, 0.06], type: 'triangle' });
    noise(c, o, t, { f: 5000, q: 2, p: 0.5, d: 0.004 });
  }, { rv: 0.18, trim: 0.5 });

  // ───────── ティンバレス ─────────
  const timb = (f, rim) => (c, o, t, v) => {
    modes(c, o, t, { f, amp: [1, 0.65, 0.5, 0.45, 0.35, 0.28], dec: [0.38, 0.26, 0.22, 0.2, 0.17, 0.14], drop: 0.05, dt: 0.015, p: 0.8 });
    tone(c, o, t, { f: f * 3.9, p: 0.07, d: 0.45 });
    tone(c, o, t, { f: f * 5.7, p: 0.05, d: 0.35 });
    noise(c, o, t, { f: 3800, q: 0.8, p: 0.45 * v, d: 0.007 });
    if (rim) { noise(c, o, t, { f: 2200, q: 2.5, p: 0.9, d: 0.02 }); tone(c, o, t, { f: f * 2.7, p: 0.25, d: 0.1 }); }
  };
  def('timb.hi', 2.5, timb(420, 0), { rv: 0.22 });
  def('timb.lo', 2.5, timb(315, 0), { rv: 0.22 });
  def('timb.hiRim', 2.5, timb(420, 1), { rv: 0.22 });
  def('timb.loRim', 2.5, timb(315, 1), { rv: 0.22 });
  def('timb.paila', 0.5, (c, o, t) => {
    noise(c, o, t, { f: 2900, q: 5, p: 0.8, d: 0.025 });
    tone(c, o, t, { f: 1950, p: 0.35, d: 0.03 });
    tone(c, o, t, { f: 3150, p: 0.25, d: 0.025 });
    tone(c, o, t, { f: 820, p: 0.15, d: 0.02 });
  }, { rv: 0.2, trim: 0.75 });
  const bell = (f, k = 1) => (c, o, t) => {
    tone(c, o, t, { f, type: 'triangle', p: 0.6, d: 0.28 * k });
    tone(c, o, t, { f: f * 1.48, type: 'triangle', p: 0.5, d: 0.22 * k });
    tone(c, o, t, { f: f * 2.4, p: 0.2, d: 0.12 * k });
    noise(c, o, t, { f: 3000, q: 2, p: 0.35, d: 0.006 });
  };
  def('timb.bellL', 2, bell(560), { rv: 0.2, trim: 0.55 });
  def('timb.bellH', 2, bell(760), { rv: 0.2, trim: 0.5 });

  // ───────── コンガ / ボンゴ ─────────
  const congaOpen = (f, k = 1) => (c, o, t, v) => {
    modes(c, o, t, { f, amp: [1, 0.45, 0.32, 0.25, 0.18, 0.12], dec: [0.24, 0.11, 0.085, 0.07, 0.055, 0.045].map(x => x * k), drop: 0.03, dt: 0.02, p: 0.9 });
    noise(c, o, t, { f: 1800, p: 0.2 * v, d: 0.008 });
  };
  const congaSlap = f => (c, o, t, v) => {
    modes(c, o, t, { f, amp: [0.3, 0.45, 0.55, 0.55, 0.5, 0.45, 0.4], dec: 0.045, dk: 0.1, p: 0.65 });
    noise(c, o, t, { f: 3000, q: 0.7, p: 0.8, d: 0.04 });
    noise(c, o, t, { type: 'highpass', f: 3000, p: 0.5 * v, d: 0.006 });
  };
  const congaBass = f => (c, o, t) => {
    tone(c, o, t, { f: f * 0.42, drop: 0.2, p: 0.9, d: 0.1 });
    noise(c, o, t, { type: 'lowpass', f: 300, p: 0.5, d: 0.03 });
  };
  [['q', 370], ['c', 290], ['t', 215]].forEach(([k, f]) => {
    def(`conga.${k}O`, 1.6, congaOpen(f), { rv: 0.15 });
    def(`conga.${k}S`, 0.8, congaSlap(f), { rv: 0.15, trim: 0.9 });
    def(`conga.${k}B`, 0.8, congaBass(f), { rv: 0.12 });
  });
  [['m', 640], ['h', 440]].forEach(([k, f]) => {
    def(`bongo.${k}O`, 1, congaOpen(f, 0.5), { rv: 0.15, trim: 0.9 });
    def(`bongo.${k}S`, 0.6, congaSlap(f), { rv: 0.15, trim: 0.85 });
  });

  // ───────── カホン ─────────
  def('cajon.bass', 1, (c, o, t, v) => {
    tone(c, o, t, { f: 82, drop: 0.25, dt: 0.03, d: 0.13 });
    tone(c, o, t, { f: 165, p: 0.3, d: 0.05 });
    noise(c, o, t, { type: 'lowpass', f: 500, p: 0.5, d: 0.03 });
    noise(c, o, t, { f: 2800, p: 0.12 * v, d: 0.05 });
  }, { rv: 0.14 });
  def('cajon.slap', 0.9, (c, o, t, v) => {
    noise(c, o, t, { f: 2300, q: 0.8, p: 0.85, d: 0.045 });
    noise(c, o, t, { type: 'highpass', f: 2200, lp: 9000, p: 0.55 * (0.6 + 0.4 * v), d: 0.11 });
    modes(c, o, t, { f: 310, r: [1, 1.7, 2.5], amp: [0.4, 0.3, 0.2], dec: 0.035, p: 0.6 });
  }, { rv: 0.14, trim: 0.85 });
  def('cajon.ghost', 0.6, (c, o, t) => {
    noise(c, o, t, { f: 2000, p: 0.35, d: 0.03 });
    noise(c, o, t, { type: 'highpass', f: 2500, lp: 9000, p: 0.25, d: 0.08 });
  }, { rv: 0.14, trim: 0.5 });

  // ───────── 大太鼓・小太鼓・合わせシンバル（吹奏楽/オーケストラ）─────────
  def('orch.bd', 5, (c, o, t) => {
    modes(c, o, t, { f: 46, amp: [1, 0.55, 0.42, 0.35, 0.28, 0.22], dec: [1.1, 0.7, 0.55, 0.5, 0.42, 0.35], drop: 0.04, dt: 0.05, a: 0.008 });
    noise(c, o, t, { type: 'lowpass', f: 180, p: 0.25, d: 0.06 });
  }, { rv: 0.4, group: 'obd' });
  def('orch.bdEdge', 4, (c, o, t) => {
    modes(c, o, t, { f: 46, amp: [0.45, 0.7, 0.6, 0.5, 0.45, 0.4], dec: [0.8, 0.6, 0.5, 0.45, 0.4, 0.35], a: 0.005 });
    noise(c, o, t, { f: 800, q: 0.5, p: 0.1, d: 0.02 });
  }, { rv: 0.4, group: 'obd' });
  def('orch.bdMute', 0.3, (c, o, t) => { noise(c, o, t, { type: 'lowpass', f: 200, p: 0.15, d: 0.02 }); }, { group: 'obd', rv: 0.1, trim: 0.3 });
  def('orch.sn', 1, (c, o, t, v) => snare(c, o, t, v, 225, 1.15, 0, 0.8), { rv: 0.3, trim: 0.9 });
  def('orch.snRim', 1, (c, o, t, v) => snare(c, o, t, v, 225, 1, 1, 0.8), { rv: 0.3, trim: 0.9 });
  def('orch.cym', 6, (c, o, t, v) => {
    metal(c, o, t, { k: 1.1, p: 0.5, d: 1.3, bp: 7000, hp: 3000, q: 0.4 });
    metal(c, o, t, { k: 1.23, p: 0.35, d: 1.1, bp: 9000, hp: 4000, q: 0.4 });
    noise(c, o, t, { type: 'highpass', f: 2500, lp: 14000, p: 0.6, d: 1.2 });
    noise(c, o, t, { f: 5000, p: 0.5 * v, d: 0.06 });
  }, { rv: 0.4, trim: 0.55, group: 'ocym' });
  def('orch.cymMute', 0.3, (c, o, t) => { noise(c, o, t, { type: 'highpass', f: 5000, p: 0.2, d: 0.015 }); }, { group: 'ocym', trim: 0.3 });

  // ───────── 和太鼓 ─────────
  const fuchi = f0 => (c, o, t) => {
    tone(c, o, t, { f: f0, p: 0.7, d: 0.028 });
    tone(c, o, t, { f: f0 * 1.62, p: 0.5, d: 0.022 });
    tone(c, o, t, { f: f0 * 2.6, p: 0.3, d: 0.015 });
    noise(c, o, t, { f: f0 * 2.3, q: 4, p: 0.7, d: 0.01 });
  };
  def('wa.odaiko', 6, (c, o, t, v) => {
    modes(c, o, t, { f: 52, amp: [1, 0.5, 0.4, 0.33, 0.25, 0.2], dec: [1.2, 0.6, 0.45, 0.4, 0.3, 0.25], drop: 0.2, dt: 0.05, a: 0.003 });
    noise(c, o, t, { f: 900, q: 0.6, p: 0.35 * v, d: 0.025 });
    noise(c, o, t, { type: 'lowpass', f: 140, p: 0.35, d: 0.35 });
  }, { rv: 0.5 });
  def('wa.odaikoEdge', 5, (c, o, t, v) => {
    modes(c, o, t, { f: 58, amp: [0.55, 0.7, 0.55, 0.45, 0.35, 0.3], dec: [0.8, 0.45, 0.35, 0.3, 0.25, 0.2], drop: 0.12, dt: 0.04 });
    noise(c, o, t, { f: 1400, p: 0.4 * v, d: 0.015 });
  }, { rv: 0.5 });
  def('wa.odaikoFuchi', 0.6, fuchi(900), { rv: 0.4, trim: 0.75 });
  def('wa.nagado', 4, (c, o, t, v) => {
    modes(c, o, t, { f: 82, amp: [1, 0.5, 0.38, 0.3, 0.22, 0.16], dec: [0.6, 0.32, 0.26, 0.2, 0.15, 0.12], drop: 0.18, dt: 0.04, a: 0.002 });
    noise(c, o, t, { f: 1300, p: 0.45 * v, d: 0.018 });
    noise(c, o, t, { type: 'lowpass', f: 180, p: 0.3, d: 0.2 });
  }, { rv: 0.4 });
  def('wa.nagadoEdge', 3, (c, o, t, v) => {
    modes(c, o, t, { f: 92, amp: [0.55, 0.7, 0.55, 0.45, 0.35, 0.3], dec: [0.35, 0.25, 0.2, 0.16, 0.12, 0.1], drop: 0.1, dt: 0.03 });
    noise(c, o, t, { f: 1800, p: 0.4 * v, d: 0.012 });
  }, { rv: 0.4 });
  def('wa.nagadoFuchi', 0.6, fuchi(1000), { rv: 0.35, trim: 0.75 });
  def('wa.shime', 1.2, (c, o, t, v) => {
    modes(c, o, t, { f: 560, amp: [1, 0.65, 0.55, 0.45, 0.38, 0.3], dec: [0.11, 0.08, 0.065, 0.055, 0.045, 0.035], drop: 0.1, dt: 0.012, p: 0.8 });
    noise(c, o, t, { type: 'highpass', f: 2500, lp: 10000, p: 0.55 * v, d: 0.012 });
    noise(c, o, t, { f: 1200, p: 0.2, d: 0.02 });
  }, { rv: 0.35, trim: 0.85 });
  def('wa.shimeFuchi', 0.5, fuchi(1400), { rv: 0.3, trim: 0.65 });
  const kane = k => (c, o, t) => {
    modes(c, o, t, { f: 1720, r: [1, 1.52, 2.33, 2.98, 3.86, 4.9], amp: [0.6, 1, 0.7, 0.5, 0.35, 0.2], dec: [0.5, 0.38, 0.3, 0.25, 0.2, 0.15].map(x => x * k), p: 0.45 });
    noise(c, o, t, { f: 6000, q: 1.5, p: 0.4, d: 0.004 });
  };
  def('wa.kane', 3, kane(1), { rv: 0.3, trim: 0.45, group: 'kane' });
  def('wa.kaneMute', 0.5, kane(0.1), { rv: 0.25, trim: 0.45, group: 'kane' });

  // ───────── 小物打楽器 ─────────
  def('perc.hyoshigi', 0.6, (c, o, t) => {
    modes(c, o, t, { f: 1500, r: [1, 1.65, 2.45, 3.4], amp: [1, 0.6, 0.4, 0.25], dec: [0.055, 0.04, 0.03, 0.02] });
    noise(c, o, t, { f: 3000, q: 2.5, p: 0.6, d: 0.008 });
  }, { rv: 0.5, trim: 0.6 });
  const TRI_R = [1, 2.02, 2.95, 3.98, 5.03, 5.97, 7.1, 8.2, 9.4];
  const TRI_A = [0.5, 0.8, 0.6, 0.7, 0.45, 0.4, 0.3, 0.25, 0.2];
  const TRI_D = [2.6, 2.3, 2, 1.8, 1.6, 1.4, 1.2, 1, 0.9];
  const triangle = k => (c, o, t, v) => {
    TRI_R.forEach((r, i) => {
      tone(c, o, t, { f: 1250 * r, p: TRI_A[i] * 0.5, d: TRI_D[i] * k });
      tone(c, o, t, { f: 1250 * r, det: 4, p: TRI_A[i] * 0.35, d: TRI_D[i] * k * 0.9 });
    });
    noise(c, o, t, { type: 'highpass', f: 6000, p: 0.3 * v, d: 0.004 });
  };
  def('perc.tri', 6, triangle(1), { rv: 0.3, trim: 0.4, group: 'tri' });
  def('perc.triMute', 0.6, triangle(0.03), { rv: 0.2, trim: 0.4, group: 'tri' });
  const jingle = (c, o, t, a, p, d) => {
    noise(c, o, t, { f: 7500, q: 1.2, a, p: 0.8 * p, d });
    metal(c, o, t, { k: 2, bp: 9000, hp: 6000, a, p: 0.4 * p, d: d * 0.85 });
  };
  def('perc.tambHit', 1.2, (c, o, t) => {
    tone(c, o, t, { f: 230, p: 0.4, d: 0.04 });
    jingle(c, o, t, 0.001, 1, 0.14);
    jingle(c, o, t + 0.014, 0.002, 0.5, 0.1);
  }, { rv: 0.2, trim: 0.6 });
  def('perc.tambShake', 1, (c, o, t) => {
    jingle(c, o, t, 0.015, 0.75, 0.15);
    jingle(c, o, t + 0.05, 0.01, 0.45, 0.1);
  }, { rv: 0.2, trim: 0.55 });
  def('perc.shakeA', 0.4, (c, o, t) => {
    noise(c, o, t, { f: 5200, q: 1.3, a: 0.018, p: 0.8, d: 0.035 });
    noise(c, o, t, { type: 'highpass', f: 8000, a: 0.01, p: 0.3, d: 0.02 });
  }, { rv: 0.15, trim: 0.45 });
  def('perc.shakeB', 0.4, (c, o, t) => {
    noise(c, o, t, { f: 6000, q: 1.3, a: 0.01, p: 0.7, d: 0.045 });
    noise(c, o, t, { type: 'highpass', f: 8500, a: 0.008, p: 0.3, d: 0.025 });
  }, { rv: 0.15, trim: 0.45 });
  def('perc.cowbell', 2, bell(590), { rv: 0.2, trim: 0.5 });
  def('perc.cowbellM', 0.6, bell(590, 0.25), { rv: 0.2, trim: 0.5 });
  def('perc.claves', 0.6, (c, o, t) => {
    tone(c, o, t, { f: 2500, p: 0.9, d: 0.055 });
    tone(c, o, t, { f: 2500 * 2.7, p: 0.12, d: 0.02 });
    noise(c, o, t, { f: 3000, q: 3, p: 0.3, d: 0.004 });
  }, { rv: 0.25, trim: 0.5 });
  const wood = f => (c, o, t) => {
    tone(c, o, t, { f, p: 0.8, d: 0.045 });
    tone(c, o, t, { f: f * 2.4, p: 0.3, d: 0.025 });
    tone(c, o, t, { f: f * 3.9, p: 0.15, d: 0.015 });
    noise(c, o, t, { f: f * 2, q: 3, p: 0.5, d: 0.006 });
  };
  def('perc.wbHi', 0.5, wood(980), { rv: 0.25, trim: 0.6 });
  def('perc.wbLo', 0.5, wood(700), { rv: 0.25, trim: 0.6 });
  def('perc.guiroTick', 0.15, (c, o, t) => {
    noise(c, o, t, { f: 3600, q: 3, p: 0.7, d: 0.004 });
    tone(c, o, t, { f: 1500, p: 0.15, d: 0.006 });
  }, { rv: 0.15, trim: 0.45 });
  def('perc.guiroLong', 0.8, (c, o, t) => {
    for (let i = 0; i < 24; i++) {
      const tt = t + i * 0.018, p = 0.25 + 0.6 * Math.sin(Math.PI * (i + 0.5) / 24);
      noise(c, o, tt, { f: 3400, q: 3, p, d: 0.004 });
      tone(c, o, tt, { f: 1500 + i * 8, p: p * 0.15, d: 0.006 });
    }
  }, { rv: 0.15, trim: 0.6 });
  const agogo = f => (c, o, t) => {
    modes(c, o, t, { f, r: [1, 2.42, 3.7, 5.1], amp: [1, 0.5, 0.3, 0.15], dec: [0.45, 0.25, 0.15, 0.08] });
    noise(c, o, t, { f: 4000, q: 2, p: 0.3, d: 0.004 });
  };
  def('perc.agogoHi', 2, agogo(1050), { rv: 0.25, trim: 0.5 });
  def('perc.agogoLo', 2, agogo(790), { rv: 0.25, trim: 0.5 });
  const GONG_R = [1, 1.47, 1.97, 2.43, 2.89, 3.38, 3.91, 4.47, 5.1, 5.6, 6.3, 7.2];
  const gong = bright => (c, o, t) => {
    GONG_R.forEach((r, i) => tone(c, o, t, { f: 110 * r, a: 0.01, p: (bright ? 0.6 + 0.4 * Math.sin(i) ** 2 : 1 / (1 + i * 0.35)) * 0.5, d: 5 / (1 + i * 0.12) * (bright ? 0.7 : 1) }));
    noise(c, o, t, { f: 1500, q: 0.3, a: 0.2, p: 0.1, d: 1.5 });
    noise(c, o, t, { type: 'lowpass', f: 300, p: 0.3, d: 0.05 });
  };
  def('perc.gong', 9, gong(0), { rv: 0.5, trim: 0.7, group: 'gong' });
  def('perc.gongEdge', 8, gong(1), { rv: 0.5, trim: 0.6, group: 'gong' });
  def('perc.gongMute', 0.3, (c, o, t) => { noise(c, o, t, { type: 'lowpass', f: 400, p: 0.1, d: 0.02 }); }, { group: 'gong', trim: 0.3 });
  [1760, 1975, 2217, 2637, 2960, 3322, 3520, 3951].forEach((f, i) => {
    def('perc.ch' + i, 3, (c, o, t) => {
      modes(c, o, t, { f, r: [1, 2.76, 5.4], amp: [1, 0.35, 0.15], dec: [1.6, 0.7, 0.3] });
      noise(c, o, t, { f: 6000, q: 2, p: 0.15, d: 0.003 });
    }, { rv: 0.45, trim: 0.3 });
  });

  // ───────── サンバ：クイーカ（中の棒をこすって鳴らす。音程が上下する「ウォッ」） ─────────
  const cuica = (f0, f1, len, bright) => (c, o, t, v) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.9, t + 0.025);
    g.gain.setValueAtTime(0.85, t + len * 0.55);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    g.connect(o);
    const glide = fr => { fr.setValueAtTime(f0, t); fr.exponentialRampToValueAtTime(f1, t + len * 0.45); fr.exponentialRampToValueAtTime(f1 * 0.94, t + len); };
    const s1 = c.createOscillator(); s1.type = 'sine'; glide(s1.frequency);
    const s2 = c.createOscillator(); s2.type = 'sawtooth'; glide(s2.frequency);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(f0 * 2, t); bp.frequency.exponentialRampToValueAtTime(f1 * 2.2, t + len * 0.45);
    const k = c.createGain(); k.gain.value = bright * (0.6 + 0.4 * v);
    // こすれのゆらぎ（少しだけ音程が揺れる）
    const lfo = c.createOscillator(); lfo.frequency.value = 23; const lg = c.createGain(); lg.gain.value = f0 * 0.012;
    lfo.connect(lg); lg.connect(s1.frequency); lg.connect(s2.frequency);
    s1.connect(g); s2.connect(bp); bp.connect(k); k.connect(g);
    [s1, s2, lfo].forEach(x => { x.start(t); x.stop(t + len + 0.05); });
    noise(c, o, t, { f: f0 * 3, q: 2, p: 0.12, d: 0.03 });
  };
  def('sb.cuicaHi', 0.5, cuica(520, 980, 0.26, 0.55), { rv: 0.2, trim: 0.55 });
  def('sb.cuicaLo', 0.6, cuica(330, 235, 0.3, 0.4), { rv: 0.2, trim: 0.6 });

  // ───────── 日本：おりん（お椀の形の鐘。うなりながら長く響く） ─────────
  const RIN_R = [1, 2.71, 5.06, 8.0, 11.6];
  const rin = (f0, len) => (c, o, t, v) => {
    RIN_R.forEach((r, i) => {
      const d = len / (1 + i * 1.35), p = [1, 0.55, 0.3, 0.16, 0.08][i] * (i ? 0.6 + 0.5 * v : 1);
      // 少しずれた2つの音を重ねて「ウォンウォン」とうならせる
      tone(c, o, t, { f: f0 * r, a: 0.002, p: p * 0.5, d });
      tone(c, o, t, { f: f0 * r * (1 + 0.0035 / (1 + i)), a: 0.002, p: p * 0.5, d: d * 0.95 });
    });
    noise(c, o, t, { f: f0 * 6, q: 2, p: 0.25 * v, d: 0.004 });
  };
  def('jp.rinL', 12, rin(520, 2.4), { rv: 0.35, trim: 0.5, group: 'rinL' });
  def('jp.rinS', 9, rin(980, 1.7), { rv: 0.35, trim: 0.42, group: 'rinS' });
  def('jp.rinMute', 0.3, (c, o, t) => { noise(c, o, t, { type: 'lowpass', f: 800, p: 0.05, d: 0.02 }); }, { group: 'rinL', trim: 0.3 });
  def('jp.rinMuteS', 0.3, (c, o, t) => { noise(c, o, t, { type: 'lowpass', f: 800, p: 0.05, d: 0.02 }); }, { group: 'rinS', trim: 0.3 });

  return { D, setNoise };
})();
