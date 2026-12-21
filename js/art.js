// 楽器の絵（SVG）。あとで Gemini の画像に差し替え可能（pages.js の img を参照）。
'use strict';
const ART = (() => {
  const f = n => +(+n).toFixed(1);
  const rad = a => a * Math.PI / 180;
  const P = (r, a) => [f(r * Math.cos(rad(a))), f(r * Math.sin(rad(a)))];

  const DEFS = `<defs>
<radialGradient id="gHead" fx=".38" fy=".32"><stop offset="0" stop-color="#fdfcf8"/><stop offset=".72" stop-color="#ece6d6"/><stop offset="1" stop-color="#cfc4ab"/></radialGradient>
<radialGradient id="gHeadW" fx=".38" fy=".32"><stop offset="0" stop-color="#fffdf8"/><stop offset=".8" stop-color="#f1ebdd"/><stop offset="1" stop-color="#d9cfb9"/></radialGradient>
<linearGradient id="gChrome" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfdfd"/><stop offset=".22" stop-color="#9aa2ac"/><stop offset=".45" stop-color="#f4f6f8"/><stop offset=".7" stop-color="#6b737e"/><stop offset="1" stop-color="#e2e6eb"/></linearGradient>
<radialGradient id="gShade"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
<radialGradient id="gGold"><stop offset="0" stop-color="#f7de98"/><stop offset=".25" stop-color="#d6a84c"/><stop offset=".55" stop-color="#ecc771"/><stop offset=".85" stop-color="#bf8a34"/><stop offset="1" stop-color="#94641f"/></radialGradient>
<radialGradient id="gBell" fx=".4" fy=".35"><stop offset="0" stop-color="#fdedb8"/><stop offset="1" stop-color="#c3923f"/></radialGradient>
<radialGradient id="gBronze" fx=".42" fy=".38"><stop offset="0" stop-color="#e5b072"/><stop offset=".5" stop-color="#a8692f"/><stop offset=".8" stop-color="#c58a4a"/><stop offset="1" stop-color="#6e3f17"/></radialGradient>
<radialGradient id="gBrass" fx=".38" fy=".33"><stop offset="0" stop-color="#fff0b5"/><stop offset=".5" stop-color="#d8ac45"/><stop offset="1" stop-color="#8d6514"/></radialGradient>
<radialGradient id="gBlack" fx=".36" fy=".3"><stop offset="0" stop-color="#3b3b3d"/><stop offset="1" stop-color="#0a0a0b"/></radialGradient>
<radialGradient id="gSkin" fx=".42" fy=".38"><stop offset="0" stop-color="#f3dfb8"/><stop offset=".7" stop-color="#e0c18a"/><stop offset="1" stop-color="#b3864a"/></radialGradient>
<radialGradient id="gSkin2" fx=".42" fy=".38"><stop offset="0" stop-color="#e9d6ae"/><stop offset="1" stop-color="#c9ab78"/></radialGradient>
<radialGradient id="gHide" fx=".42" fy=".38"><stop offset="0" stop-color="#f4e5c6"/><stop offset=".65" stop-color="#dcbd88"/><stop offset="1" stop-color="#a77b43"/></radialGradient>
<radialGradient id="gSyahi" fx=".36" fy=".3"><stop offset="0" stop-color="#4a4a4a"/><stop offset=".5" stop-color="#1c1c1c"/><stop offset="1" stop-color="#0c0c0c"/></radialGradient>
<radialGradient id="gCopper" fx=".4" fy=".35"><stop offset="0" stop-color="#eab087"/><stop offset=".6" stop-color="#b5652f"/><stop offset="1" stop-color="#6e3413"/></radialGradient>
<radialGradient id="gWoodR" fx=".45" fy=".4"><stop offset="0" stop-color="#8f5228"/><stop offset=".85" stop-color="#6b3a1c"/><stop offset="1" stop-color="#43210d"/></radialGradient>
<linearGradient id="gWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98450"/><stop offset=".3" stop-color="#ddb582"/><stop offset=".6" stop-color="#cfa06a"/><stop offset="1" stop-color="#a8723f"/></linearGradient>
<linearGradient id="gRose" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a0522d"/><stop offset=".45" stop-color="#6b2b12"/><stop offset="1" stop-color="#3f1808"/></linearGradient>
<linearGradient id="gHinoki" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9b77f"/><stop offset=".5" stop-color="#f1dcae"/><stop offset="1" stop-color="#c9a46c"/></linearGradient>
<linearGradient id="gSteel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2c30"/><stop offset=".35" stop-color="#6c727b"/><stop offset=".6" stop-color="#3b3e44"/><stop offset="1" stop-color="#1c1d20"/></linearGradient>
<linearGradient id="gRod" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".5" stop-color="#8d96a0"/><stop offset="1" stop-color="#e8ecf0"/></linearGradient>
<radialGradient id="gSpot" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#fff2d6" stop-opacity=".16"/><stop offset="1" stop-color="#fff2d6" stop-opacity="0"/></radialGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
</defs>`;

  const gloss = (r, cx = 0, cy = 0, op = 0.16) => {
    const x = f(cx - r * 0.3), y = f(cy - r * 0.35);
    return `<ellipse cx="${x}" cy="${y}" rx="${f(r * 0.5)}" ry="${f(r * 0.26)}" fill="#fff" opacity="${op}" transform="rotate(-32 ${x} ${y})"/>`;
  };
  const around = (r, n, fn, off = 0) => {
    let s = '';
    for (let i = 0; i < n; i++) s += `<g transform="rotate(${f(off + i * 360 / n)}) translate(0 ${f(-r)})">${fn(i)}</g>`;
    return s;
  };
  const lugs = (r, n, w = 14, h = 26, fill = 'url(#gChrome)', off = 0) =>
    around(r, n, () => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="#2b2b2b" stroke-width="1"/>`, off);
  const radial = (r0, r1, n, stroke, w, off = 0) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = off + i * 360 / n, [x0, y0] = P(r0, a), [x1, y1] = P(r1, a);
      s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${stroke}" stroke-width="${w}"/>`;
    }
    return s;
  };
  const wedge = (r, a0, a1) => { const [x0, y0] = P(r, a0), [x1, y1] = P(r, a1); return `M0 0L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z`; };
  // リング状の一部（a0→a1度、0度=右、時計回り）
  const arcBand = (r1, r2, a0, a1) => {
    const L = a1 - a0 > 180 ? 1 : 0, [ax, ay] = P(r2, a0), [bx, by] = P(r2, a1), [cx, cy] = P(r1, a1), [dx, dy] = P(r1, a0);
    return `M${ax} ${ay}A${r2} ${r2} 0 ${L} 1 ${bx} ${by}L${cx} ${cy}A${r1} ${r1} 0 ${L} 0 ${dx} ${dy}Z`;
  };

  // ── ドラム（上から見た図） ──
  function drum(r, { shell = '#7d1426', lugN = 8, head = 'url(#gHead)', hoop = 'url(#gChrome)', strainer = false } = {}) {
    let s = `<circle r="${r + 12}" fill="${shell}"/><circle r="${r + 12}" fill="url(#gShade)"/>`;
    s += lugs(r + 14, lugN, 14, 26);
    if (strainer) s += `<rect x="${r + 8}" y="-22" width="26" height="44" rx="5" fill="url(#gChrome)" stroke="#333"/><rect x="${r + 26}" y="-6" width="16" height="12" rx="3" fill="#333"/>`;
    s += `<circle r="${r + 5}" fill="none" stroke="${hoop}" stroke-width="11"/>`;
    s += `<circle r="${r + 10.5}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="1.5"/>`;
    s += `<circle r="${r}" fill="${head}"/><circle r="${r - 3}" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="6"/>`;
    s += `<circle r="${f(r * 0.3)}" fill="rgba(120,100,70,.06)"/>`;
    return s + gloss(r);
  }

  function cymbal(r, { fill = 'url(#gGold)', bell = 0.23 } = {}) {
    let s = `<circle r="${r}" fill="${fill}"/>`;
    for (let i = 1; i < 18; i++) {
      const rr = r * (bell + (1 - bell) * i / 18);
      s += `<circle r="${f(rr)}" fill="none" stroke="${i % 2 ? 'rgba(90,55,10,.16)' : 'rgba(255,235,180,.14)'}" stroke-width="${f(r / 42)}"/>`;
    }
    [[-70, -35], [110, 145]].forEach(([a, b]) => {
      for (let k = 0; k < 3; k++) { const m = (b - a) * k / 7; s += `<path d="${wedge(r, a + m, b - m)}" fill="#fff" opacity=".08"/>`; }
    });
    s += `<circle r="${f(r * bell)}" fill="url(#gBell)"/><circle r="${f(r * bell)}" fill="none" stroke="rgba(80,50,10,.35)" stroke-width="2"/>`;
    s += `<circle r="${f(r * bell * 0.55)}" fill="none" stroke="rgba(255,240,200,.3)" stroke-width="2"/>`;
    s += `<circle r="11" fill="#222"/><circle r="7" fill="url(#gChrome)"/>`;
    return s + `<circle r="${r}" fill="none" stroke="rgba(70,40,5,.55)" stroke-width="2"/>`;
  }

  function kickFront(R) {
    let s = `<circle r="${R + 20}" fill="#7d1426"/><circle r="${R + 20}" fill="url(#gShade)"/>`;
    s += `<circle r="${R + 14}" fill="none" stroke="url(#gChrome)" stroke-width="3"/>`;
    s += lugs(R + 17, 10, 16, 30);
    s += `<circle r="${R}" fill="url(#gBlack)"/><circle r="${f(R * 0.66)}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="2"/>`;
    s += `<text y="${f(-R * 0.18)}" text-anchor="middle" font-size="${f(R * 0.24)}" font-family="Georgia,serif" font-style="italic" font-weight="700" fill="#efe6d0">Tataku</text>`;
    s += `<text y="${f(R * 0.02)}" text-anchor="middle" font-size="${f(R * 0.08)}" font-family="Georgia,serif" letter-spacing="6" fill="#bfb49c">DRUM WORKS</text>`;
    s += `<circle cx="${f(R * 0.42)}" cy="${f(R * 0.45)}" r="${f(R * 0.15)}" fill="#050505" stroke="url(#gChrome)" stroke-width="4"/>`;
    return s + gloss(R, 0, 0, 0.1);
  }

  function hhPedal() {
    let s = `<rect x="-50" y="-100" width="100" height="200" rx="18" fill="url(#gSteel)" stroke="#111" stroke-width="2"/>`;
    for (let i = 0; i < 9; i++) s += `<rect x="-34" y="${-82 + i * 16}" width="68" height="5" rx="2" fill="rgba(255,255,255,.13)"/>`;
    s += `<rect x="-42" y="68" width="84" height="30" rx="8" fill="#1a1a1a"/>`;
    return s + `<rect x="-14" y="-120" width="28" height="26" rx="6" fill="url(#gChrome)"/>`;
  }

  // ── タブラ ──
  function dayan(r) {
    let s = `<circle r="${r + 32}" fill="url(#gWoodR)"/>`;
    s += radial(r + 6, r + 32, 16, '#2c1a0e', 8);
    s += around(r + 24, 8, () => `<rect x="-9" y="-9" width="18" height="18" rx="4" fill="#3a2414" transform="rotate(45)"/>`, 11.25);
    s += `<circle r="${r + 6}" fill="none" stroke="#4a2f1b" stroke-width="12"/><circle r="${r + 6}" fill="none" stroke="#8a6440" stroke-width="12" stroke-dasharray="5 4"/>`;
    s += `<circle r="${r}" fill="#ecdcb8"/><circle r="${f(r * 0.82)}" fill="url(#gSkin2)"/>`;
    s += `<circle r="${f(r * 0.82)}" fill="none" stroke="rgba(90,60,30,.35)" stroke-width="2"/><circle r="${r}" fill="none" stroke="rgba(90,60,30,.4)" stroke-width="3"/>`;
    s += `<circle r="${f(r * 0.44)}" fill="url(#gSyahi)"/><circle r="${f(r * 0.44)}" fill="none" stroke="#000" stroke-width="2"/>`;
    s += `<circle r="${f(r * 0.3)}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="3"/>`;
    return s + gloss(r * 0.44, 0, 0, 0.12) + gloss(r, 0, 0, 0.1);
  }
  function bayan(r) {
    let s = `<circle r="${r + 30}" fill="url(#gCopper)"/>`;
    s += radial(r + 4, r + 30, 18, 'rgba(50,25,10,.75)', 6);
    s += `<circle r="${r + 5}" fill="none" stroke="#4a2f1b" stroke-width="12"/><circle r="${r + 5}" fill="none" stroke="#8a6440" stroke-width="12" stroke-dasharray="5 4"/>`;
    s += `<circle r="${r}" fill="url(#gSkin2)"/><circle r="${f(r * 0.9)}" fill="none" stroke="rgba(90,60,30,.3)" stroke-width="3"/>`;
    s += `<circle cy="${f(-r * 0.25)}" r="${f(r * 0.36)}" fill="url(#gSyahi)"/><circle cy="${f(-r * 0.25)}" r="${f(r * 0.36)}" fill="none" stroke="#000" stroke-width="2"/>`;
    return s + gloss(r * 0.36, 0, -r * 0.25, 0.12) + gloss(r, 0, 0, 0.1);
  }

  // ── アフリカ ──
  function djembe(r) {
    let s = `<circle r="${r + 44}" fill="#5a3418"/><circle r="${r + 44}" fill="url(#gShade)"/>`;
    s += around(r + 33, 36, () => `<path d="M-7 -11L0 11L7 -11" stroke="#e8dcc0" stroke-width="4" fill="none" stroke-linejoin="round"/>`);
    s += `<circle r="${r + 16}" fill="none" stroke="#d9c9a3" stroke-width="16"/><circle r="${r + 16}" fill="none" stroke="#a8946b" stroke-width="16" stroke-dasharray="3 9"/>`;
    s += `<circle r="${r + 4}" fill="none" stroke="#6e4f2c" stroke-width="9" stroke-dasharray="2 3"/>`;
    s += `<circle r="${r}" fill="url(#gSkin)"/>`;
    [[-0.3, 0.2, 0.22, 0.12], [0.35, -0.1, 0.16, 0.1], [0.05, 0.45, 0.2, 0.09], [-0.2, -0.45, 0.14, 0.08]].forEach(([x, y, a, b]) =>
      s += `<ellipse cx="${f(x * r)}" cy="${f(y * r)}" rx="${f(a * r)}" ry="${f(b * r)}" fill="#7a5226" opacity=".07"/>`);
    return s + gloss(r);
  }
  function dunun(r) {
    let s = `<path d="M-30 ${-r - 40} L-24 ${-r - 6} M30 ${-r - 40} L24 ${-r - 6}" stroke="#555" stroke-width="7"/>`;
    s += `<ellipse cy="${-r - 62}" rx="62" ry="34" fill="#2c2b2a" stroke="#111" stroke-width="2"/><ellipse cy="${-r - 70}" rx="44" ry="16" fill="#4a4846"/>`;
    s += `<circle r="${r + 30}" fill="#7a4a24"/><circle r="${r + 30}" fill="url(#gShade)"/>`;
    s += around(r + 20, 24, () => `<path d="M-6 -9L0 9L6 -9" stroke="#e8dcc0" stroke-width="4" fill="none"/>`);
    s += `<circle r="${r + 6}" fill="none" stroke="#d9c9a3" stroke-width="12"/>`;
    s += `<circle r="${r}" fill="url(#gHeadW)"/><circle r="${f(r * 0.55)}" fill="rgba(140,110,70,.08)"/>`;
    return s + gloss(r);
  }

  // ── ラテン ──
  function timbal(r) {
    let s = `<circle r="${r + 20}" fill="url(#gChrome)"/><circle r="${r + 20}" fill="url(#gShade)"/>`;
    s += lugs(r + 22, 6, 14, 24, '#dde1e6');
    s += `<circle r="${r + 5}" fill="none" stroke="#a9b0b8" stroke-width="10"/><circle r="${r + 10}" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="1.5"/>`;
    return s + `<circle r="${r}" fill="url(#gHeadW)"/>` + gloss(r);
  }
  function cowbell(w = 60, h = 150) {
    let s = `<rect x="-10" y="${-h / 2 - 34}" width="20" height="40" rx="4" fill="#444"/>`;
    s += `<path d="M${-w * 0.6} ${-h / 2} L${w * 0.6} ${-h / 2} L${w} ${h / 2} L${-w} ${h / 2} Z" fill="url(#gSteel)" stroke="#0d0d0d" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<path d="M${-w * 0.3} ${-h / 2 + 8} L${-w * 0.45} ${h / 2 - 6}" stroke="rgba(255,255,255,.22)" stroke-width="7" stroke-linecap="round"/>`;
    return s + `<path d="M${-w} ${h / 2} L${w} ${h / 2}" stroke="#9aa0a8" stroke-width="5" stroke-linecap="round"/>`;
  }
  function conga(r) {
    let s = `<circle r="${r + 26}" fill="#8a4a20"/>` + radial(r + 8, r + 26, 14, 'rgba(0,0,0,.35)', 2) + `<circle r="${r + 26}" fill="url(#gShade)"/>`;
    s += lugs(r + 20, 6, 16, 30);
    s += `<circle r="${r + 5}" fill="none" stroke="url(#gChrome)" stroke-width="11"/>`;
    return s + `<circle r="${r}" fill="url(#gSkin)"/><circle r="${f(r * 0.4)}" fill="rgba(110,70,30,.08)"/>` + gloss(r);
  }
  function bongos() {
    const h = (x, r) => `<g transform="translate(${x} 0)"><circle r="${r + 18}" fill="#7b3f1b"/><circle r="${r + 18}" fill="url(#gShade)"/>${lugs(r + 16, 4, 14, 24, 'url(#gChrome)', 45)}<circle r="${r + 4}" fill="none" stroke="url(#gChrome)" stroke-width="9"/><circle r="${r}" fill="url(#gSkin)"/>${gloss(r)}</g>`;
    return `<rect x="-40" y="-24" width="80" height="48" rx="8" fill="#5a2e12"/>` + h(-115, 85) + h(125, 108);
  }
  function cajon(w = 420, h = 560) {
    let s = `<rect x="${-w / 2 - 16}" y="${-h / 2 - 16}" width="${w + 32}" height="${h + 32}" rx="16" fill="#3b2412"/>`;
    s += `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="8" fill="url(#gWood)"/>`;
    for (let i = 0; i < 16; i++) {
      const x = -w / 2 + 14 + i * (w - 28) / 15, k = (i % 3 - 1) * 14;
      s += `<path d="M${f(x)} ${-h / 2 + 4} C${f(x + k)} ${-h / 6}, ${f(x - k)} ${h / 6}, ${f(x + k / 2)} ${h / 2 - 4}" stroke="rgba(120,70,30,.16)" stroke-width="2" fill="none"/>`;
    }
    [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [-0.5, -1], [0.5, -1]].forEach(([a, b]) =>
      s += `<circle cx="${f(a * (w / 2 - 16))}" cy="${f(b * (h / 2 - 16))}" r="6" fill="url(#gChrome)" stroke="#555"/>`);
    return s + `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="8" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="3"/>`;
  }

  // ── 吹奏楽 ──
  function concertBD(R) {
    let s = `<path d="M${-R * 0.55} ${R * 0.6} L${-R * 0.85} ${R + 50} M${R * 0.55} ${R * 0.6} L${R * 0.85} ${R + 50}" stroke="#1c1c1c" stroke-width="16" stroke-linecap="round"/>`;
    s += `<circle r="${R + 28}" fill="#4a2414"/><circle r="${R + 28}" fill="url(#gShade)"/>`;
    s += lugs(R + 24, 16, 14, 36);
    s += `<circle r="${R + 10}" fill="none" stroke="#6b3a1f" stroke-width="18"/><circle r="${R + 10}" fill="none" stroke="rgba(255,220,180,.15)" stroke-width="2"/>`;
    return s + `<circle r="${R}" fill="url(#gHead)"/><circle r="${f(R * 0.5)}" fill="rgba(120,100,70,.05)"/>` + gloss(R);
  }
  function crashPair() {
    const strap = x => `<g transform="translate(${x} 0)"><path d="M-8 -6 L-30 -40 M8 -6 L30 -40" stroke="#3a2a1a" stroke-width="9" stroke-linecap="round"/><circle r="12" fill="#3a2a1a"/></g>`;
    return `<g transform="translate(-95 0)">${cymbal(120, { bell: 0.26 })}</g>${strap(-95)}<g transform="translate(95 0)">${cymbal(120, { bell: 0.26 })}</g>${strap(95)}`;
  }

  // ── 和太鼓 ──
  function taiko(r, { body = 44, tacks = 36 } = {}) {
    let s = `<circle r="${r + body}" fill="#6a3418"/>`;
    for (let i = 1; i < 5; i++) s += `<circle r="${f(r + 16 + (body - 16) * i / 5)}" fill="none" stroke="rgba(0,0,0,.14)" stroke-width="2"/>`;
    s += `<circle r="${r + body}" fill="url(#gShade)"/><circle r="${r + body}" fill="none" stroke="#2a1206" stroke-width="3"/>`;
    s += `<circle r="${r + 26}" fill="#b98a55"/><circle r="${r + 26}" fill="none" stroke="rgba(60,30,10,.4)" stroke-width="2"/>`;
    const tr = Math.max(4, r / 38);
    const tack = () => `<circle r="${f(tr)}" fill="url(#gBrass)" stroke="rgba(60,40,0,.6)" stroke-width="1"/>`;
    s += around(r + 9, tacks, tack) + around(r + 20, tacks, tack, 180 / tacks);
    return s + `<circle r="${r}" fill="url(#gHide)"/><circle r="${f(r * 0.32)}" fill="#8a5a2a" opacity=".07"/>` + gloss(r);
  }
  function shime(r) {
    let s = `<circle r="${r + 34}" fill="#141414"/><circle r="${r + 34}" fill="none" stroke="#3a3a3a" stroke-width="2"/>`;
    const pts = [];
    const n = 20;
    for (let i = 0; i <= 2 * n; i++) { const [x, y] = P(i % 2 ? r + 30 : r + 6, i * 180 / n - 90); pts.push(`${x},${y}`); }
    s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#d9a441" stroke-width="7" stroke-linejoin="round"/>`;
    s += `<circle r="${r + 4}" fill="none" stroke="#2b2b2b" stroke-width="8"/>`;
    return s + `<circle r="${r}" fill="url(#gHeadW)"/><circle r="${f(r * 0.38)}" fill="#d9cdb2" opacity=".55"/>` + gloss(r);
  }
  function kane(r) {
    let s = `<path d="M${-r * 0.7} ${-r * 0.75} Q0 ${-r * 1.6} ${r * 0.7} ${-r * 0.75}" fill="none" stroke="#b8322a" stroke-width="7"/>`;
    s += `<circle r="${r}" fill="url(#gBrass)"/><circle r="${f(r * 0.86)}" fill="none" stroke="rgba(80,50,0,.5)" stroke-width="3"/>`;
    s += `<circle r="${f(r * 0.6)}" fill="#c59a3a"/><circle r="${f(r * 0.6)}" fill="url(#gBrass)" opacity=".6"/>`;
    return s + gloss(r, 0, 0, 0.22) + `<path d="M${r * 0.5} ${r * 0.9} L${r * 1.4} ${r * 1.5}" stroke="#d9c7a0" stroke-width="9" stroke-linecap="round"/><circle cx="${r * 0.5}" cy="${r * 0.9}" r="9" fill="#e8dcc0"/>`;
  }
  function hyoshigi() {
    const bar = (x, a) => `<rect x="${x}" y="-130" width="38" height="260" rx="6" fill="url(#gHinoki)" stroke="#a8844f" stroke-width="2" transform="rotate(${a} ${x + 19} 0)"/>`;
    return `<path d="M-22 -126 Q0 -175 22 -126" fill="none" stroke="#7a1f1f" stroke-width="6"/>` + bar(-44, -4) + bar(6, 4);
  }

  // ── 小物 ──
  const TRI = { A: [0, -165], B: [155, 100], C: [-155, 100] };
  function triangle() {
    const { A, B, C } = TRI, lerp = (p, q, t) => [f(p[0] + (q[0] - p[0]) * t), f(p[1] + (q[1] - p[1]) * t)];
    const p1 = lerp(C, A, 0.07), p2 = lerp(B, C, 0.93);
    const pts = [p1, A, B, p2].map(p => p.join(',')).join(' ');
    let s = `<line x1="0" y1="-250" x2="0" y2="-168" stroke="#d8d0c0" stroke-width="3"/><rect x="-20" y="-262" width="40" height="16" rx="4" fill="#333"/>`;
    s += `<polyline points="${pts}" fill="none" stroke="#5b636d" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<polyline points="${pts}" fill="none" stroke="url(#gRod)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
    return s + `<line x1="175" y1="-120" x2="70" y2="30" stroke="url(#gRod)" stroke-width="7" stroke-linecap="round"/>`;
  }
  const muteBtn = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2a2420" stroke="#5a4c40" stroke-width="3"/><path d="M${x - r * 0.35} ${y + r * 0.3} v${-r * 0.6} m${r * 0.23} ${r * 0.1} v${-r * 0.5} m${r * 0.23} ${r * 0.5} v${-r * 0.6} m${r * 0.23} ${r * 0.7} v${-r * 0.4}" stroke="#cdbfae" stroke-width="5" stroke-linecap="round"/>`;
  function tambourine(r = 140) {
    let s = `<circle r="${r}" fill="#a0672e"/><circle r="${r}" fill="url(#gShade)"/>`;
    s += around(r - 14, 5, () => `<rect x="-26" y="-12" width="52" height="24" rx="5" fill="#2a1a0c"/><circle cx="-11" r="10" fill="url(#gBrass)"/><circle cx="11" r="10" fill="url(#gBrass)"/>`);
    return s + `<circle r="${r - 30}" fill="url(#gHeadW)"/>` + gloss(r - 30);
  }
  function shaker() {
    return `<g transform="rotate(-20)"><rect x="-140" y="-30" width="280" height="60" rx="30" fill="url(#gRod)" stroke="#555" stroke-width="2"/>
      <rect x="-140" y="-30" width="40" height="60" rx="20" fill="#333"/><rect x="100" y="-30" width="40" height="60" rx="20" fill="#333"/>
      <rect x="-90" y="-20" width="180" height="8" rx="4" fill="rgba(255,255,255,.45)"/></g>`;
  }
  function claves() {
    const st = a => `<rect x="-150" y="-17" width="300" height="34" rx="16" fill="url(#gRose)" transform="rotate(${a})"/>`;
    return st(14) + st(-14);
  }
  function woodblocks() {
    const b = (y, w, h) => `<rect x="${-w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="18" fill="url(#gWood)" stroke="#6b4422" stroke-width="2"/><rect x="${-w / 2 + 16}" y="${y - 4}" width="${w - 32}" height="8" rx="4" fill="#3b2412"/>`;
    return b(-58, 170, 74) + b(48, 210, 90);
  }
  function guiro() {
    let s = `<ellipse rx="155" ry="52" fill="#b5803e"/><ellipse rx="155" ry="52" fill="url(#gShade)"/>`;
    for (let i = 0; i < 22; i++) { const x = -120 + i * 11.5; s += `<line x1="${x}" y1="-40" x2="${x}" y2="40" stroke="#6b431c" stroke-width="3"/>`; }
    s += gloss(150, 0, 20, 0.12);
    return s + `<line x1="-40" y1="100" x2="120" y2="85" stroke="#d9c7a0" stroke-width="10" stroke-linecap="round"/><circle cx="-40" cy="100" r="9" fill="#e8dcc0"/>`;
  }
  function agogo() {
    const bellP = (x, y, w, h) => `<path d="M${x - w * 0.3} ${y - h / 2} L${x + w * 0.3} ${y - h / 2} L${x + w / 2} ${y + h / 2} Q${x} ${y + h / 2 + 18} ${x - w / 2} ${y + h / 2} Z" fill="url(#gBrass)" stroke="#5a3e0e" stroke-width="2"/>`;
    return `<path d="M-60 -70 Q-60 -140 0 -140 Q60 -140 60 -60" fill="none" stroke="#6b737e" stroke-width="8"/>` + bellP(-60, 10, 110, 150) + bellP(60, 10, 84, 120);
  }
  function gong() {
    let s = `<rect x="-158" y="-170" width="316" height="22" rx="6" fill="#4a2414"/><rect x="-158" y="-170" width="22" height="330" rx="6" fill="#4a2414"/><rect x="136" y="-170" width="22" height="330" rx="6" fill="#4a2414"/>`;
    s += `<line x1="-40" y1="-150" x2="-30" y2="-98" stroke="#c0392b" stroke-width="4"/><line x1="40" y1="-150" x2="30" y2="-98" stroke="#c0392b" stroke-width="4"/>`;
    s += `<g transform="translate(0 10)"><circle r="115" fill="url(#gBronze)"/>`;
    for (let i = 1; i < 6; i++) s += `<circle r="${115 * i / 6}" fill="none" stroke="rgba(60,30,5,.18)" stroke-width="2"/>`;
    return s + `<circle r="38" fill="url(#gBrass)"/><circle r="115" fill="none" stroke="#5a3010" stroke-width="5"/>${gloss(115, 0, 0, 0.12)}</g>`;
  }
  const CHIME_X = i => -122 + i * 35, CHIME_L = i => 210 - i * 12;
  function chimes() {
    let s = `<rect x="-150" y="-140" width="300" height="18" rx="6" fill="#4a2414"/><line x1="0" y1="-175" x2="0" y2="-140" stroke="#888" stroke-width="3"/>`;
    for (let i = 0; i < 8; i++) s += `<line x1="${CHIME_X(i)}" y1="-122" x2="${CHIME_X(i)}" y2="-108" stroke="#aaa" stroke-width="2"/><rect x="${CHIME_X(i) - 8}" y="-108" width="16" height="${CHIME_L(i)}" rx="7" fill="url(#gRod)" stroke="#6b737e"/>`;
    return s;
  }

  return { DEFS, f, arcBand, drum, cymbal, kickFront, hhPedal, dayan, bayan, djembe, dunun, timbal, cowbell, conga, bongos, cajon, concertBD, crashPair, taiko, shime, kane, hyoshigi, triangle, TRI, muteBtn, tambourine, shaker, claves, woodblocks, guiro, agogo, gong, chimes, CHIME_X, CHIME_L };
})();
