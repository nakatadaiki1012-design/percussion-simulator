// 追加の楽器ページ：ティンパニ、鍵盤打楽器、カリンバ、ワールド、小物2。
// 絵（SVG）もここで描く。音は samples/ の録音（足りない音の高さは近い録音の高さを変えて作る）。
'use strict';
(() => {
  const A = ART, f = A.f;

  // ── 追加の色 ──
  A.DEFS = A.DEFS.replace('</defs>', `
<linearGradient id="gRosewd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e2412"/><stop offset=".35" stop-color="#9a4a2a"/><stop offset=".6" stop-color="#84391d"/><stop offset="1" stop-color="#4a1a0c"/></linearGradient>
<linearGradient id="gXylo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f5a2c"/><stop offset=".4" stop-color="#d49b5e"/><stop offset=".65" stop-color="#c0854b"/><stop offset="1" stop-color="#7a4920"/></linearGradient>
<linearGradient id="gAlu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d838b"/><stop offset=".3" stop-color="#e9edf1"/><stop offset=".55" stop-color="#b9c0c8"/><stop offset="1" stop-color="#6d737b"/></linearGradient>
<linearGradient id="gGlk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d939c"/><stop offset=".35" stop-color="#ffffff"/><stop offset=".6" stop-color="#cfd5dc"/><stop offset="1" stop-color="#7f858d"/></linearGradient>
<linearGradient id="gTube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5a1c"/><stop offset=".3" stop-color="#f6dc93"/><stop offset=".55" stop-color="#d1ab52"/><stop offset="1" stop-color="#6e4f15"/></linearGradient>
<linearGradient id="gBamboo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b4a22"/><stop offset=".4" stop-color="#b98d4f"/><stop offset="1" stop-color="#5a3c18"/></linearGradient>
<linearGradient id="gTine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a9099"/><stop offset=".45" stop-color="#f3f5f7"/><stop offset="1" stop-color="#868c94"/></linearGradient>
<radialGradient id="gGourd" fx=".4" fy=".35"><stop offset="0" stop-color="#e2b46a"/><stop offset=".7" stop-color="#a66d2c"/><stop offset="1" stop-color="#5e3a14"/></radialGradient>
<radialGradient id="gClay" fx=".4" fy=".35"><stop offset="0" stop-color="#e6c9a0"/><stop offset=".6" stop-color="#b98a55"/><stop offset="1" stop-color="#6e4a26"/></radialGradient>
<radialGradient id="gIron" fx=".38" fy=".33"><stop offset="0" stop-color="#8a8e94"/><stop offset=".6" stop-color="#4a4d52"/><stop offset="1" stop-color="#1f2124"/></radialGradient>
</defs>`);

  // ── 音の高さの計算 ──
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const DOREMI = { C: 'ド', D: 'レ', E: 'ミ', F: 'ファ', G: 'ソ', A: 'ラ', B: 'シ' };
  const midi = n => { const m = /^([A-G]#?)(-?\d)$/.exec(n); return NAMES.indexOf(m[1]) + 12 * (+m[2] + 1); };
  const nameOf = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);
  const sid = n => n.replace('#', 's');
  // prefix の録音（list）から、m の高さの音の名前を作る（録音がなければ近い録音を変速）
  function note(prefix, list, m, meta) {
    let best = list[0], d = 1e9;
    for (const s of list) { const dd = Math.abs(midi(s) - m); if (dd < d || (dd === d && midi(s) < m)) { d = dd; best = s; } }
    const id = `${prefix}.${sid(nameOf(m))}`;
    if (midi(best) !== m) Engine.alias(id, `${prefix}.${sid(best)}`, Math.pow(2, (m - midi(best)) / 12), meta);
    else if (meta) Engine.meta(id, meta);
    return id;
  }
  // パソコンのキーボード（ピアノの並び）：下の段 z〜 と 上の段 q〜
  const LOWK = { 0: 'z', 1: 's', 2: 'x', 3: 'd', 4: 'c', 5: 'v', 6: 'g', 7: 'b', 8: 'h', 9: 'n', 10: 'j', 11: 'm', 12: ',' };
  const HIK = { 0: 'q', 1: '2', 2: 'w', 3: '3', 4: 'e', 5: 'r', 6: '5', 7: 't', 8: '6', 9: 'y', 10: '7', 11: 'u', 12: 'i', 13: '9', 14: 'o', 15: '0', 16: 'p' };

  // ── 鍵盤（マリンバ・シロフォン・ビブラフォン・グロッケン・チューブラーベル・バラフォン） ──
  // o: {prefix, samples, lo, hi, w(1本の幅), Lmax, Lmin, fill, style:'bar'|'tube'|'bala', keyC(キーボードの下の段のド), naturalsOnly}
  function keyboard(o) {
    const lo = midi(o.lo), hi = midi(o.hi), W = o.w, gap = o.gap || 6;
    const nat = [], acc = [];
    for (let m = lo; m <= hi; m++) (NAMES[m % 12].length === 1 ? nat : acc).push(m);
    const N = nat.length, x0 = -(N - 1) / 2 * W;
    const xOf = m => {
      const i = nat.indexOf(m);
      if (i >= 0) return x0 + i * W;
      return x0 + (nat.indexOf(m - 1) + 0.5) * W;
    };
    const t = m => (m - lo) / Math.max(1, hi - lo);
    const len = m => o.Lmax - (o.Lmax - o.Lmin) * Math.pow(t(m), 0.8);
    const tube = o.style === 'tube';
    const natC = tube ? -40 : 140, accC = tube ? -250 : -150; // 列の中心（チューブは上端）
    const kC = midi(o.keyC || 'C4');
    let art = '', zones = [];
    const rails = [[], []];
    const rows = o.naturalsOnly ? [[nat, natC]] : [[acc, accC], [nat, natC]];
    // 下のレール・共鳴管
    if (o.style === 'bala') {
      for (const m of nat) { const L = len(m), r = W * 0.42 * (0.75 + 0.5 * (1 - t(m))); art += `<circle cx="${f(xOf(m))}" cy="${f(natC + L / 2 - r * 0.3)}" r="${f(r)}" fill="url(#gGourd)" opacity=".9"/>`; }
    }
    if (!tube && o.style !== 'bala') {
      for (const [list, c] of rows) for (const m of list) { const L = len(m) * (list === acc ? 0.9 : 1); art += `<rect x="${f(xOf(m) - W * 0.28)}" y="${f(c + L / 2 - 6)}" width="${f(W * 0.56)}" height="${f(30 + 60 * (1 - t(m)))}" rx="${f(W * 0.28)}" fill="${o.res || '#b88a3a'}" opacity=".55"/>`; }
    }
    if (tube) art += `<rect x="${f(x0 - W)}" y="${accC - 36}" width="${f((N + 1) * W)}" height="14" rx="5" fill="#3a2212"/><rect x="${f(x0 - W)}" y="${natC - 30}" width="${f((N + 1) * W)}" height="14" rx="5" fill="#4a2414"/>`;
    for (const [list, c] of rows) {
      const isAcc = list === acc;
      for (const m of list) {
        const x = xOf(m), L = len(m) * (isAcc ? 0.9 : 1), bw = W - gap;
        const id = note(o.prefix, o.samples, m, o.meta);
        const y = tube ? c : c - L / 2;
        if (tube) {
          const tw = bw * 0.72;
          art += `<line x1="${f(x)}" y1="${y - 30}" x2="${f(x)}" y2="${y}" stroke="#777" stroke-width="2"/>`;
          art += `<rect x="${f(x - tw / 2)}" y="${f(y)}" width="${f(tw)}" height="${f(L)}" rx="${f(tw / 2)}" fill="url(#gTube)" stroke="#5a4210" stroke-width="1.5"/>`;
          art += `<rect x="${f(x - tw / 2 - 2)}" y="${f(y)}" width="${f(tw + 4)}" height="14" rx="4" fill="url(#gTube)" stroke="#5a4210"/>`;
        } else {
          art += `<rect x="${f(x - bw / 2)}" y="${f(y)}" width="${f(bw)}" height="${f(L)}" rx="${o.style === 'bala' ? 10 : 5}" fill="${o.fill}" stroke="rgba(0,0,0,.45)" stroke-width="1.5"/>`;
          art += `<rect x="${f(x - bw / 2 + 3)}" y="${f(y + 3)}" width="${f(bw * 0.25)}" height="${f(L - 6)}" rx="3" fill="#fff" opacity=".1"/>`;
          for (const q of [0.22, 0.78]) { rails[q > 0.5 ? 1 : 0].push([x, y + L * q, isAcc]); art += `<circle cx="${f(x)}" cy="${f(y + L * q)}" r="3.4" fill="#222" opacity=".7"/>`; }
        }
        // 叩ける範囲：チューブの後ろの列は、前の列に隠れていない上の部分だけ
        const zy = tube && isAcc ? y : y, zh = tube && isAcc ? Math.min(L, natC - 34 - y) : L;
        const rel = m - kC;
        const k = (rel >= 0 && rel <= 12 && LOWK[rel]) || (rel >= 12 && rel <= 28 && HIK[rel - 12]) || null;
        const nm = NAMES[m % 12];
        zones.push({ r: [f(x - W / 2), f(zy), W, f(zh)], s: id, t: nm.length === 1 ? (nm === 'C' ? `ド${Math.floor(m / 12) - 1}` : DOREMI[nm]) : '', k: k || undefined, nok: !k,
          gliss: 1, roll: 1, pan: f(((x - x0) / (N * W) - 0.5) * 1.1), lp: [x, tube ? y + Math.min(L, 140) * 0.5 + (isAcc ? 0 : 60) : y + L * 0.5] });
      }
    }
    // 弦（ひも）のレール
    if (!tube) for (const side of rails) {
      for (const isAcc of [true, false]) {
        const p = side.filter(r => r[2] === isAcc);
        if (p.length > 1) art += `<polyline points="${p.map(q => `${f(q[0])},${f(q[1])}`).join(' ')}" fill="none" stroke="#c9b48a" stroke-width="2" opacity=".55"/>`;
      }
    }
    // 枠
    const frame = o.style === 'bala'
      ? `<path d="M${f(x0 - W)} ${natC - o.Lmax / 2 - 10} L${f(-x0 + W)} ${natC - o.Lmin / 2 - 10} M${f(x0 - W)} ${natC + o.Lmax / 2 + 10} L${f(-x0 + W)} ${natC + o.Lmin / 2 + 10}" stroke="url(#gBamboo)" stroke-width="16" stroke-linecap="round"/>`
      : tube ? `<rect x="${f(x0 - W - 14)}" y="${accC - 60}" width="20" height="${f(o.Lmax + 260)}" rx="6" fill="#3a2212"/><rect x="${f(-x0 + W - 6)}" y="${accC - 60}" width="20" height="${f(o.Lmax + 260)}" rx="6" fill="#3a2212"/>`
      : `<rect x="${f(x0 - W * 0.9)}" y="${f(accC - o.Lmax * 0.45 - 30)}" width="${f(N * W + W * 0.8)}" height="${f(natC - accC + o.Lmax * 0.95 + 60)}" rx="18" fill="#140d08" opacity=".55"/>`;
    return { art: frame + art, zones, width: (N + 1) * W };
  }

  const SPEC = {};
  function kbPage(id, name, bg, o, extra = {}) {
    SPEC[id] = o;
    const kb = keyboard(o);
    const s = Math.min(1.1, 1480 / kb.width);
    return { id, name, bg, lazy: 1, pieces: [{ id, name, L: [800, o.style === 'tube' ? 520 : 455, s], P: [450, 700, Math.min(1, 1300 / kb.width), 90], art: kb.art, anim: 'still', zones: kb.zones, ...extra }] };
  }

  // ── カリンバ（17キー、ドの調） ──
  function kalimba() {
    const order = ['D6', 'B5', 'G5', 'E5', 'C5', 'A4', 'F4', 'D4', 'C4', 'E4', 'G4', 'B4', 'D5', 'F5', 'A5', 'C6', 'E6'];
    const samples = ['C#4', 'D4', 'D#4', 'F4', 'G4', 'A#4', 'B4', 'C#5', 'E5', 'F#5', 'G#5', 'C#6'];
    const W = 30, n = order.length, x0 = -(n - 1) / 2 * W;
    const keys = 'asdfghjkl;qwertyu'.split('');
    let art = `<path d="M-300 -250 Q-300 -290 -260 -290 L260 -290 Q300 -290 300 -250 L320 330 Q320 370 280 370 L-280 370 Q-320 370 -320 330 Z" fill="url(#gWood)" stroke="#5a3a1a" stroke-width="4"/>`;
    art += `<path d="M-300 -250 Q-300 -290 -260 -290 L260 -290 Q300 -290 300 -250 L320 330 Q320 370 280 370 L-280 370 Q-320 370 -320 330 Z" fill="url(#gShade)" opacity=".6"/>`;
    art += `<circle cx="0" cy="250" r="46" fill="#2a1608"/><circle cx="0" cy="250" r="46" fill="none" stroke="#8a5a2a" stroke-width="4"/>`;
    art += `<rect x="-280" y="-250" width="560" height="22" rx="6" fill="#d8dde2" stroke="#666"/><rect x="-280" y="-196" width="560" height="14" rx="5" fill="url(#gTine)" stroke="#555"/>`;
    const zones = [];
    order.forEach((nm, i) => {
      const m = midi(nm), x = x0 + i * W, L = 150 + 150 * (1 - Math.abs(i - 8) / 8);
      art += `<rect x="${f(x - 10)}" y="-262" width="20" height="${f(L + 30)}" rx="7" fill="url(#gTine)" stroke="#50555c" stroke-width="1.2"/>`;
      if (nm[0] === 'C' || nm[0] === 'E' || nm[0] === 'G') art += `<circle cx="${f(x)}" cy="${f(-262 + L + 10)}" r="3.5" fill="#7a2a1a"/>`;
      zones.push({ r: [f(x - W / 2), -170, W, f(L - 70)], s: note('kal', samples, m, { rv: 0.25 }), t: (DOREMI[nm[0]] || '') + (nm === 'C4' ? '' : ''), k: keys[i], gliss: 1, pan: f((i / (n - 1) - 0.5) * 0.9), lp: [x, -262 + L - 22] });
    });
    return { art, zones };
  }

  // ── ティンパニ（上から見た図：銅の胴） ──
  function timpani(r) {
    let s = `<circle r="${r + 30}" fill="url(#gCopper)"/><circle r="${r + 30}" fill="url(#gShade)"/>`;
    s += `<circle r="${r + 8}" fill="#9aa2ac"/>` + `<circle r="${r}" fill="url(#gHeadW)"/>`;
    for (let i = 0; i < 8; i++) { const a = i * 45 * Math.PI / 180; s += `<rect x="${f((r + 14) * Math.cos(a) - 9)}" y="${f((r + 14) * Math.sin(a) - 9)}" width="18" height="18" rx="4" fill="url(#gChrome)" stroke="#333"/>`; }
    s += `<circle cx="0" cy="${f(r * 0.62)}" r="${f(r * 0.1)}" fill="#e6dbc3" opacity=".7"/>`;
    return s + `<ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.35)}" rx="${f(r * 0.45)}" ry="${f(r * 0.22)}" fill="#fff" opacity=".18" transform="rotate(-32 ${f(-r * 0.3)} ${f(-r * 0.35)})"/>`;
  }

  // ── ダラブッカ（上から：金属のふち） ──
  function darbuka(r) {
    let s = `<circle r="${r + 26}" fill="url(#gClay)"/><circle r="${r + 26}" fill="url(#gShade)"/>`;
    for (let i = 0; i < 24; i++) { const a = i * 15 * Math.PI / 180; s += `<circle cx="${f((r + 13) * Math.cos(a))}" cy="${f((r + 13) * Math.sin(a))}" r="3" fill="#3a2a1a" opacity=".5"/>`; }
    s += `<circle r="${r + 4}" fill="url(#gChrome)"/><circle r="${r}" fill="url(#gHead)"/>`;
    return s + `<ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.35)}" rx="${f(r * 0.45)}" ry="${f(r * 0.22)}" fill="#fff" opacity=".2" transform="rotate(-32 ${f(-r * 0.3)} ${f(-r * 0.35)})"/>`;
  }
  // ── フレームドラム（木の枠・皮） ──
  function frameDrum(r, jingles = 0) {
    let s = `<circle r="${r + 22}" fill="url(#gWood)"/><circle r="${r + 22}" fill="none" stroke="#5a3a1a" stroke-width="3"/><circle r="${r}" fill="url(#gHide)"/>`;
    for (let i = 0; i < jingles; i++) { const a = (i * 360 / jingles + 20) * Math.PI / 180; s += `<circle cx="${f((r + 11) * Math.cos(a))}" cy="${f((r + 11) * Math.sin(a))}" r="9" fill="url(#gBrass)" stroke="#5a3e0e"/>`; }
    return s + `<circle r="${f(r * 0.98)}" fill="none" stroke="#8a6a3a" stroke-width="2" opacity=".4"/><ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.35)}" rx="${f(r * 0.45)}" ry="${f(r * 0.22)}" fill="#fff" opacity=".14" transform="rotate(-32 ${f(-r * 0.3)} ${f(-r * 0.35)})"/>`;
  }
  // ── スリットドラム（木の箱に2枚の舌） ──
  function slitDrum() {
    return `<rect x="-260" y="-110" width="520" height="220" rx="26" fill="url(#gRose)" stroke="#2a0f05" stroke-width="4"/>`
      + `<rect x="-260" y="-110" width="520" height="220" rx="26" fill="url(#gShade)" opacity=".5"/>`
      + `<path d="M-220 -70 H-20 V70 H-220 Z M20 -70 H220 V70 H20 Z" fill="none" stroke="#1a0802" stroke-width="7"/>`
      + `<path d="M-220 0 H-120 M120 0 H220" stroke="#1a0802" stroke-width="7"/>`
      + `<rect x="-246" y="-100" width="492" height="16" rx="8" fill="#fff" opacity=".07"/>`;
  }

  // ── 小物2の絵 ──
  const castanets = () => `<g transform="rotate(-12)"><ellipse cx="-40" cy="0" rx="70" ry="80" fill="url(#gWoodR)" stroke="#2a1206" stroke-width="3"/><ellipse cx="40" cy="8" rx="70" ry="80" fill="url(#gWoodR)" stroke="#2a1206" stroke-width="3"/><path d="M-40 -80 Q0 -120 40 -72" fill="none" stroke="#c0392b" stroke-width="7"/><ellipse cx="-60" cy="-30" rx="22" ry="12" fill="#fff" opacity=".15"/><ellipse cx="20" cy="-22" rx="22" ry="12" fill="#fff" opacity=".15"/></g>`;
  const maraca = (c1, c2) => `<rect x="-11" y="40" width="22" height="130" rx="10" fill="url(#gWood)" stroke="#5a3a1a"/><ellipse cx="0" cy="-30" rx="78" ry="88" fill="${c1}" stroke="#3a1a08" stroke-width="3"/><path d="M-70 -50 Q0 -10 70 -50 M-74 -10 Q0 30 74 -10" stroke="${c2}" stroke-width="10" fill="none"/><ellipse cx="-26" cy="-70" rx="26" ry="14" fill="#fff" opacity=".22"/>`;
  function cabasa() {
    let s = `<rect x="-14" y="70" width="28" height="140" rx="12" fill="url(#gWood)" stroke="#5a3a1a"/><ellipse cx="0" cy="0" rx="120" ry="80" fill="#3d3a36"/>`;
    for (let r = 0; r < 6; r++) for (let i = 0; i < 18; i++) s += `<circle cx="${f(-108 + i * 12.7)}" cy="${f(-58 + r * 23)}" r="5" fill="url(#gChrome)"/>`;
    return s + `<ellipse cx="0" cy="0" rx="120" ry="80" fill="none" stroke="#1a1a1a" stroke-width="5"/>`;
  }
  function sleighBells() {
    let s = `<rect x="-16" y="40" width="32" height="150" rx="12" fill="#5a1a1a" stroke="#2a0a0a"/><path d="M-130 0 Q0 -150 130 0 Q0 60 -130 0Z" fill="#6b1e1e" stroke="#2a0a0a" stroke-width="3"/>`;
    for (let i = 0; i < 9; i++) { const t = i / 8, x = -110 + 220 * t, y = -10 - 70 * Math.sin(Math.PI * t) * 0.9; s += `<circle cx="${f(x)}" cy="${f(y)}" r="22" fill="url(#gBrass)" stroke="#5a3e0e" stroke-width="2"/><path d="M${f(x - 12)} ${f(y + 4)}h24" stroke="#3a2a0a" stroke-width="3"/>`; }
    return s;
  }
  const vibraslap = () => `<path d="M-160 60 Q-160 -110 0 -110 Q120 -110 140 -20" fill="none" stroke="url(#gSteel)" stroke-width="14"/><circle cx="-160" cy="80" r="44" fill="url(#gWoodR)" stroke="#2a1206" stroke-width="3"/><rect x="110" y="-30" width="90" height="70" rx="14" fill="url(#gWoodR)" stroke="#2a1206" stroke-width="3"/><path d="M130 -10h50M130 10h50" stroke="#1a0802" stroke-width="5"/>`;
  const ratchet = () => `<rect x="-16" y="-10" width="32" height="210" rx="12" fill="url(#gWood)" stroke="#5a3a1a"/><rect x="-110" y="-150" width="220" height="110" rx="16" fill="url(#gWoodR)" stroke="#2a1206" stroke-width="3"/><circle cx="0" cy="-95" r="38" fill="#c9a46c" stroke="#5a3a1a" stroke-width="3"/>${Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return `<path d="M${f(38 * Math.cos(a))} ${f(-95 + 38 * Math.sin(a))}L${f(50 * Math.cos(a + 0.13))} ${f(-95 + 50 * Math.sin(a + 0.13))}" stroke="#5a3a1a" stroke-width="5"/>`; }).join('')}`;
  const slapstick = () => `<g transform="rotate(-8)"><rect x="-40" y="-170" width="80" height="320" rx="10" fill="url(#gWood)" stroke="#5a3a1a" stroke-width="3"/><path d="M-40 -170 L-70 120 L-40 150" fill="url(#gWoodR)" stroke="#2a1206" stroke-width="3"/><rect x="-46" y="110" width="92" height="20" rx="4" fill="url(#gChrome)"/><rect x="-14" y="150" width="28" height="70" rx="10" fill="#3a2212"/></g>`;
  const brakeDrum = () => `<circle r="120" fill="url(#gIron)"/><circle r="120" fill="none" stroke="#111" stroke-width="5"/><circle r="72" fill="#2a2c30" stroke="#777" stroke-width="4"/><circle r="30" fill="#111"/>${Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180; return `<circle cx="${f(50 * Math.cos(a))}" cy="${f(50 * Math.sin(a))}" r="8" fill="#888"/>`; }).join('')}<ellipse cx="-40" cy="-50" rx="50" ry="22" fill="#fff" opacity=".12" transform="rotate(-32 -40 -50)"/>`;
  function bellTree() {
    let s = `<rect x="-6" y="-210" width="12" height="40" fill="#666"/>`;
    for (let i = 0; i < 9; i++) { const w = 46 + i * 12, y = -170 + i * 40; s += `<path d="M${-w / 2} ${y + 30} Q${-w / 2} ${y} 0 ${y} Q${w / 2} ${y} ${w / 2} ${y + 30} Z" fill="url(#gBrass)" stroke="#5a3e0e" stroke-width="2"/>`; }
    return s;
  }
  const flexatone = () => `<path d="M-30 180 L-30 -60 Q-30 -120 30 -120 L150 -120" fill="none" stroke="url(#gSteel)" stroke-width="12"/><path d="M-10 -90 Q60 -50 40 60 L-10 140" fill="none" stroke="url(#gRod)" stroke-width="40" stroke-linecap="round" opacity=".9"/><circle cx="-60" cy="-20" r="22" fill="url(#gWoodR)"/><circle cx="80" cy="60" r="22" fill="url(#gWoodR)"/><path d="M-30 -20 H-60 M40 60 H80" stroke="#555" stroke-width="4"/>`;
  const anvil = () => `<path d="M-170 -60 H120 Q190 -60 200 -30 Q150 -20 110 -10 L80 30 H-80 L-110 -10 Q-170 -20 -170 -60Z" fill="url(#gIron)" stroke="#111" stroke-width="4"/><path d="M-60 30 H60 L90 120 H-90Z" fill="url(#gIron)" stroke="#111" stroke-width="4"/><rect x="-170" y="-66" width="370" height="10" rx="4" fill="#9aa0a8" opacity=".55"/>`;

  // ── ページ ──
  const timpPiece = (n, name, r, L, P) => ({ id: `timp${n}`, name, L, P, art: timpani(r), round: r + 30, pan: (L[0] / 1600 - 0.5) * 1.1,
    zones: [{ c: [0, 0, r], s: `timp.${n}`, t: name, h: '上へなぞると音が上がる', roll: 1, bend: 1, lp: [0, r * 0.62] }] });

  PAGES.push(
    { id: 'timp', name: 'ティンパニ', bg: ['#191612', '#090807', '#3a2a18'], lazy: 1,
      pieces: [
        timpPiece(1, '32インチ', 230, [300, 540, 0.82], [270, 1080, 0.85]),
        timpPiece(2, '29インチ', 210, [640, 380, 0.82], [640, 1080, 0.85]),
        timpPiece(3, '26インチ', 190, [980, 380, 0.82], [270, 420, 0.85]),
        timpPiece(5, '23インチ', 170, [1300, 540, 0.82], [640, 420, 0.85]),
      ] },
    kbPage('mar', 'マリンバ', ['#1c1410', '#0a0705', '#4a2414'],
      { prefix: 'mar', samples: ['F2', 'C3', 'G3', 'B3', 'F4', 'C5', 'G5', 'B5', 'F6'], lo: 'C3', hi: 'C6', w: 64, Lmax: 300, Lmin: 170, fill: 'url(#gRosewd)', keyC: 'C4', meta: { rv: 0.3 } }),
    kbPage('xyl', 'シロフォン', ['#1c1610', '#0a0805', '#5a3a1a'],
      { prefix: 'xyl', samples: ['G4', 'C5', 'G5', 'C6', 'G6', 'C7'], lo: 'F4', hi: 'C7', w: 74, Lmax: 260, Lmin: 170, fill: 'url(#gXylo)', keyC: 'C5', meta: { rv: 0.25 } }),
    kbPage('vib', 'ビブラフォン', ['#14161a', '#07080a', '#2a3a4a'],
      { prefix: 'vib', samples: ['C3', 'E3', 'G3', 'B3', 'D4', 'F4', 'A4', 'C5', 'E5'], lo: 'C3', hi: 'F5', w: 74, Lmax: 290, Lmin: 190, fill: 'url(#gAlu)', res: '#c9ced4', keyC: 'C4', meta: { rv: 0.3 } }),
    kbPage('glk', '鉄琴（グロッケン）', ['#16161a', '#08080a', '#3a3a4a'],
      { prefix: 'glk', samples: ['G4', 'C5', 'G5', 'C6', 'G6', 'C7'], lo: 'G4', hi: 'C7', w: 74, Lmax: 230, Lmin: 150, gap: 10, fill: 'url(#gGlk)', res: 'none', keyC: 'C5', meta: { rv: 0.3 } }),
    kbPage('tb', 'チューブラーベル', ['#191612', '#090807', '#4a3a18'],
      { prefix: 'tb', samples: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5'], lo: 'C4', hi: 'F5', w: 110, Lmax: 520, Lmin: 360, style: 'tube', keyC: 'C4', meta: { rv: 0.4 } }),
    kbPage('bal', 'バラフォン', ['#21170d', '#0c0805', '#6a4a1a'],
      { prefix: 'bal', samples: ['C#3', 'F3', 'C4', 'F4', 'C5', 'F5'], lo: 'C3', hi: 'C6', w: 64, Lmax: 300, Lmin: 170, fill: 'url(#gXylo)', style: 'bala', naturalsOnly: 1, keyC: 'C4', meta: { rv: 0.2 } }),
    { id: 'kal', name: 'カリンバ', bg: ['#1f1710', '#0b0806', '#5a3a1a'], lazy: 1,
      pieces: [{ id: 'kalimba', name: 'カリンバ', L: [800, 420, 1.3], P: [450, 700, 1.3], ...kalimba(), anim: 'still' }] },
    { id: 'world', name: 'ダラブッカ・フレームドラム', bg: ['#22170f', '#0d0906', '#6a2a1a'], lazy: 1,
      pieces: [
        { id: 'darbuka', name: 'ダラブッカ', L: [1270, 580, 1], P: [620, 420, 0.9], art: darbuka(150), round: 176, pan: 0.4,
          zones: [
            { c: [0, 0, 176], ring: 118, s: 'dar.tek', t: 'テク', h: 'ふち', roll: 1, lp: [0, -146] },
            { c: [0, 0, 118], ring: 50, s: 'dar.pa', t: 'パ', h: 'はじく' },
            { c: [0, 0, 50], s: 'dar.doum', t: 'ドゥム' },
          ] },
        { id: 'frameL', name: 'フレームドラム（大）', L: [380, 500, 1], P: [300, 900, 0.85], art: frameDrum(230), round: 252, pan: -0.4,
          zones: [
            { c: [0, 0, 252], ring: 180, s: 'fd.Lm', t: 'ふち（ミュート）', lp: [0, -215] },
            { c: [0, 0, 180], s: 'fd.L', t: 'ドン', roll: 1 },
          ] },
        { id: 'frameS', name: 'フレームドラム（小）', L: [830, 680, 0.95], P: [640, 1020, 0.85], art: frameDrum(140, 8), round: 162,
          zones: [
            { c: [0, 0, 162], ring: 100, s: 'fd.Sm', t: 'ふち', lp: [0, -126] },
            { c: [0, 0, 100], s: 'fd.S', t: 'ドン', roll: 1 },
          ] },
        { id: 'slit', name: 'スリットドラム', L: [900, 220, 0.95], P: [450, 1300, 0.75], art: slitDrum(),
          zones: [
            { r: [-230, -80, 220, 160], s: 'slit.lo', t: '低', roll: 1 },
            { r: [10, -80, 220, 160], s: 'slit.hi', t: '高', roll: 1 },
          ] },
      ] },
    { id: 'perc2', name: '小物2', bg: ['#17161a', '#09090b', '#3a2a4a'], lazy: 1,
      pieces: [
        { id: 'cast', name: 'カスタネット', L: [200, 190, 0.75], P: [160, 230, 0.6], art: castanets(), anim: 'shake',
          zones: [{ e: [0, 0, 130, 100], s: 'p2.cast', t: 'カスタネット', roll: 1 }] },
        { id: 'mara', name: 'マラカス', L: [560, 200, 0.7], P: [450, 230, 0.6], art: `<g transform="translate(-75 0) rotate(-14)">${maraca('#c0392b', '#f1c40f')}</g><g transform="translate(75 0) rotate(14)">${maraca('#27ae60', '#f39c12')}</g>`, anim: 'shake',
          zones: [{ r: [-170, -130, 160, 320], s: 'p2.mara', t: '左', roll: 1, h: '長押しで振り続ける' }, { r: [10, -130, 160, 320], s: 'p2.mara2', t: '右', roll: 1 }] },
        { id: 'cabasa', name: 'カバサ', L: [940, 200, 0.7], P: [740, 230, 0.6], art: cabasa(), anim: 'shake',
          zones: [{ e: [0, 0, 124, 84], s: 'p2.cabRub', t: 'こする', scrape: 1, h: 'なぞる' }, { r: [-30, 90, 60, 120], s: 'p2.cabHit', t: 'たたく', lp: [0, 150] }] },
        { id: 'sleigh', name: 'スレイベル（鈴）', L: [1330, 190, 0.75], P: [160, 560, 0.6], art: sleighBells(), anim: 'shake',
          zones: [{ d: 'M-140 10 Q0 -170 140 10 Q0 70 -140 10Z', s: 'p2.sleighShake', t: 'シャン', roll: 1, h: '長押しで振る', lp: [0, -30] }, { r: [-30, 50, 60, 140], s: 'p2.sleighHit', t: 'たたく', lp: [0, 130] }] },
        { id: 'vslap', name: 'ビブラスラップ', L: [210, 480, 0.7], P: [450, 560, 0.6], art: vibraslap(), anim: 'shake',
          zones: [{ c: [-160, 80, 60], s: 'p2.vslap', t: 'カーッ', lp: [-160, 80] }, { r: [100, -40, 110, 90], s: 'p2.vslap', t: '' }] },
        { id: 'ratchet', name: 'ラチェット', L: [560, 470, 0.7], P: [740, 560, 0.6], art: ratchet(), anim: 'shake',
          zones: [{ r: [-110, -150, 220, 110], s: 'p2.ratchetTick', t: 'まわす', scrape: 1, h: 'なぞる' }, { r: [-30, -30, 60, 230], s: 'p2.ratchet', t: 'ガラガラ', lp: [0, 120] }] },
        { id: 'slap', name: 'スラップスティック', L: [940, 480, 0.6], P: [160, 900, 0.6], art: slapstick(), anim: 'shake',
          zones: [{ r: [-80, -180, 160, 400], s: 'p2.slap', t: 'パシッ' }] },
        { id: 'brake', name: 'ブレーキドラム', L: [1330, 480, 0.75], P: [450, 900, 0.6], art: brakeDrum(),
          zones: [{ c: [0, 0, 124], s: 'p2.brake', t: 'カーン' }] },
        { id: 'btree', name: 'ベルツリー', L: [210, 740, 0.5], P: [740, 900, 0.55], art: bellTree(), anim: 'swing',
          zones: [{ r: [-90, -210, 180, 410], s: 'p2.btree', t: 'シャラララ', h: 'さわる' }] },
        { id: 'flex', name: 'フレクサトーン', L: [600, 760, 0.55], P: [160, 1230, 0.55], art: flexatone(), anim: 'shake',
          zones: [{ r: [-90, -130, 200, 320], s: 'p2.flex', t: 'ビヨーン' }] },
        { id: 'anvil', name: '金床（アンビル）', L: [1060, 770, 0.65], P: [450, 1230, 0.6], art: anvil(),
          zones: [{ r: [-170, -70, 370, 200], s: 'p2.anvil', t: 'カーン' }] },
      ] },
  );
  // 録音の音量・響き
  [['p2.cast', 0.6], ['p2.mara', 0.6], ['p2.mara2', 0.6], ['p2.sleighHit', 0.55], ['p2.sleighShake', 0.55], ['p2.btree', 0.5], ['p2.brake', 0.5], ['p2.anvil', 0.45], ['p2.flex', 0.6], ['p2.cabRub', 0.6], ['p2.cabHit', 0.6], ['p2.ratchetTick', 0.6]]
    .forEach(([id, t]) => Engine.meta(id, { rv: 0.2 }, t));
  // 写真モード（scenes.js）でも同じ音の作り方を使う
  window.KBN = { note, midi, nameOf, DOREMI, LOWK, HIK, SPEC, KAL: ['C#4', 'D4', 'D#4', 'F4', 'G4', 'A#4', 'B4', 'C#5', 'E5', 'F#5', 'G#5', 'C#6'] };
  ['timp.1', 'timp.2', 'timp.3', 'timp.5'].forEach(id => Engine.meta(id, { rv: 0.45 }, 0.95));
  ['slit.hi', 'slit.lo', 'fd.L', 'fd.S'].forEach(id => Engine.meta(id, { rv: 0.25 }));
})();
