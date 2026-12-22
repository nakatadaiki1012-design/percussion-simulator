// サンバのページ（スルド・カイシャ・ヘピニキ・タンボリン・パンデイロ・クイーカ・ガンザ・ヘコヘコ・アゴゴ・アピート）
// 音は samples/sb/ の録音（近い楽器の録音を加工）と、クイーカだけ合成。
'use strict';
(() => {
  const A = ART, f = A.f;

  // ── 絵 ──
  // 上から見た太鼓（銀色の胴、ボルトが多い）
  const sambaDrum = (r, o = {}) => A.drum(r, { shell: o.shell || '#9aa2ab', lugN: o.lugN || 10, head: o.head || 'url(#gHeadW)', strainer: o.strainer });
  function surdo(r) {
    // 大きな太鼓：皮の真ん中に少しくすみ、胴の帯
    return `<circle r="${r + 26}" fill="#262a30"/><circle r="${r + 26}" fill="url(#gShade)"/>` + sambaDrum(r, { lugN: 12 })
      + `<circle r="${f(r * 0.42)}" fill="rgba(110,90,60,.08)"/>`;
  }
  function tamborim(r) {
    // 小さな枠だけの太鼓（裏が開いている）
    return `<circle r="${r + 10}" fill="#1c1f24"/><circle r="${r + 10}" fill="none" stroke="url(#gChrome)" stroke-width="7"/>`
      + [...Array(8)].map((_, i) => `<rect x="-4" y="${-r - 13}" width="8" height="14" rx="2" fill="#c9ced4" stroke="#444" transform="rotate(${i * 45})"/>`).join('')
      + `<circle r="${r}" fill="url(#gHeadW)"/>`;
  }
  function pandeiro(r) {
    let s = `<circle r="${r + 24}" fill="url(#gWood)"/><circle r="${r + 24}" fill="none" stroke="#4a2e14" stroke-width="3"/>`;
    for (let i = 0; i < 6; i++) {
      const a = (i * 60 + 30) * Math.PI / 180, x = f((r + 12) * Math.cos(a)), y = f((r + 12) * Math.sin(a)), d = f(i * 60 + 120);
      s += `<g transform="translate(${x} ${y}) rotate(${d})"><rect x="-20" y="-9" width="40" height="18" rx="4" fill="#2a1a0c"/><circle cx="-8" r="9" fill="url(#gChrome)"/><circle cx="8" r="9" fill="url(#gChrome)"/></g>`;
    }
    return s + `<circle r="${r}" fill="url(#gHide)"/><circle r="${f(r * 0.97)}" fill="none" stroke="#8a6a3a" stroke-width="2" opacity=".4"/>`
      + `<ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.35)}" rx="${f(r * 0.45)}" ry="${f(r * 0.22)}" fill="#fff" opacity=".14" transform="rotate(-32 ${f(-r * 0.3)} ${f(-r * 0.35)})"/>`;
  }
  function cuica(r) {
    // 皮の真ん中に、中の棒をとめた結び目
    return sambaDrum(r, { shell: '#c2a050', lugN: 8, head: 'url(#gHide)' })
      + `<circle r="9" fill="#5a3a1a"/><circle r="4" fill="#2a1a0c"/>`
      + `<path d="M0 0 Q-6 -16 0 -30 Q6 -16 0 0" fill="#7a5a30" opacity=".6"/>`;
  }
  function ganza() {
    return `<g transform="rotate(-15)"><rect x="-150" y="-26" width="300" height="52" rx="10" fill="url(#gChrome)" stroke="#555" stroke-width="2"/>`
      + `<rect x="-150" y="-26" width="18" height="52" rx="6" fill="#7d838b"/><rect x="132" y="-26" width="18" height="52" rx="6" fill="#7d838b"/>`
      + `<rect x="-60" y="-26" width="6" height="52" fill="#8d939c"/><rect x="54" y="-26" width="6" height="52" fill="#8d939c"/>`
      + `<rect x="-120" y="-17" width="240" height="7" rx="3" fill="rgba(255,255,255,.55)"/></g>`;
  }
  function reco() {
    // 金属の箱の上にバネが並ぶ
    let s = `<rect x="-160" y="-45" width="320" height="90" rx="10" fill="url(#gSteel)" stroke="#444" stroke-width="2"/>`;
    for (let i = 0; i < 3; i++) {
      const y = -24 + i * 24;
      s += `<rect x="-140" y="${y - 7}" width="280" height="14" rx="7" fill="#5c6168"/>`;
      for (let k = 0; k < 40; k++) s += `<line x1="${-138 + k * 7}" y1="${y - 7}" x2="${-134 + k * 7}" y2="${y + 7}" stroke="#d9dde2" stroke-width="2"/>`;
    }
    return s + `<line x1="-60" y1="85" x2="140" y2="70" stroke="#c9ced4" stroke-width="8" stroke-linecap="round"/>`;
  }
  function apito() {
    // 3つの音の出る穴がある笛（アピート）
    return `<g transform="rotate(-10)"><rect x="-110" y="-36" width="190" height="72" rx="20" fill="url(#gChrome)" stroke="#555" stroke-width="2"/>`
      + `<rect x="70" y="-18" width="70" height="36" rx="10" fill="#8d939c" stroke="#555"/>`
      + `<rect x="-80" y="-26" width="22" height="12" rx="3" fill="#222"/><rect x="-40" y="-26" width="22" height="12" rx="3" fill="#222"/><rect x="0" y="-26" width="22" height="12" rx="3" fill="#222"/>`
      + `<circle cx="-130" cy="0" r="16" fill="none" stroke="#c9a24a" stroke-width="6"/></g>`;
  }

  // ── ページ ──
  PAGES.push({ id: 'samba', name: 'サンバ', bg: ['#1a1410', '#090705', '#2a4a1a'], lazy: 1,
    pieces: [
      { id: 'surdo1', name: 'スルド（低）', L: [250, 615, 1], P: [250, 1120, 0.78], art: surdo(190), round: 216, pan: -0.45,
        zones: [
          { c: [0, 0, 216], ring: 150, s: 'sb.surdo1M', t: 'ミュート', h: 'ふち', lp: [0, -186] },
          { c: [0, 0, 150], s: 'sb.surdo1', t: 'ドン', roll: 1 },
        ] },
      { id: 'surdo2', name: 'スルド（高）', L: [660, 610, 0.95], P: [660, 1150, 0.78], art: surdo(165), round: 191, pan: -0.15,
        zones: [
          { c: [0, 0, 191], ring: 130, s: 'sb.surdo2M', t: 'ミュート', h: 'ふち', lp: [0, -162] },
          { c: [0, 0, 130], s: 'sb.surdo2', t: 'ドン', roll: 1 },
        ] },
      { id: 'caixa', name: 'カイシャ', L: [1030, 600, 1], P: [250, 790, 0.85], art: sambaDrum(120, { strainer: 1 }), round: 140, pan: 0.15,
        zones: [
          { c: [0, 0, 138], ring: 106, s: 'sb.caixaRim', t: 'リム', lp: [0, -122] },
          { c: [0, 0, 106], s: 'sb.caixa', t: 'タッ', h: '長押しでロール', roll: 1 },
        ] },
      { id: 'repi', name: 'ヘピニキ', L: [1360, 560, 1], P: [660, 790, 0.85], art: sambaDrum(100, { lugN: 8 }), round: 118, pan: 0.45,
        zones: [
          { c: [0, 0, 118], ring: 88, s: 'sb.repiRim', t: 'リム', lp: [0, -103] },
          { c: [0, 0, 88], ring: 34, s: 'sb.repi', t: 'カーン', roll: 1, lp: [0, -60] },
          { c: [0, 0, 34], s: 'sb.repiSlap', t: '手' },
        ] },
      { id: 'tamb', name: 'タンボリン', L: [1440, 250, 1], P: [770, 520, 0.9], art: tamborim(58), round: 70, pan: 0.5,
        zones: [
          { c: [0, 0, 70], ring: 40, s: 'sb.tambM', t: 'ミュート', lp: [0, -56] },
          { c: [0, 0, 40], s: 'sb.tamb', t: 'タン' },
        ] },
      { id: 'pand', name: 'パンデイロ', L: [1170, 250, 1], P: [520, 520, 0.85], art: pandeiro(100), round: 136, pan: 0.3, anim: 'shake',
        zones: [
          { c: [0, 0, 136], ring: 100, s: 'sb.pandShake', t: 'シャラ', h: 'ふりふり', roll: 1, lp: [0, -118] },
          { c: [0, 0, 100], ring: 46, s: 'sb.pandG', also: 'sb.pandJ', alsoV: 0.45, t: 'ドン', lp: [0, -72] },
          { c: [0, 0, 46], s: 'sb.pandT', also: 'sb.pandJ', alsoV: 0.6, t: 'パン' },
        ] },
      { id: 'cuica', name: 'クイーカ', L: [880, 255, 1], P: [250, 520, 0.9], art: cuica(100), round: 122, pan: 0.05,
        zones: [
          { r: [-122, -122, 244, 122], s: 'sb.cuicaHi', t: '高い ウィッ', h: '上へなぞると音が上がる', bend: 1, lp: [0, -62] },
          { r: [-122, 0, 244, 122], s: 'sb.cuicaLo', t: '低い ウォッ', bend: 1, lp: [0, 62] },
        ] },
      { id: 'agogo', name: 'アゴゴ', L: [600, 230, 0.75], P: [130, 300, 0.6], art: A.agogo(), pan: -0.1,
        zones: [
          { r: [-118, -70, 116, 175], s: 'perc.agogoLo', t: '低' },
          { r: [2, -60, 110, 160], s: 'perc.agogoHi', t: '高' },
        ] },
      { id: 'ganza', name: 'ガンザ', L: [330, 175, 0.8], P: [420, 190, 0.7], art: ganza(), anim: 'shake', pan: -0.35,
        zones: [{ e: [0, 0, 160, 70, -15], s: ['sb.ganzaA', 'sb.ganzaB'], t: 'シャカ', h: '長押しで振り続ける', roll: 1 }] },
      { id: 'reco', name: 'ヘコヘコ', L: [330, 310, 0.7], P: [700, 300, 0.6], art: reco(), pan: -0.35,
        zones: [
          { r: [-160, -45, 320, 90], s: 'sb.recoTick', t: 'なぞる', scrape: 1 },
          { r: [-70, 55, 220, 50], s: 'sb.reco', t: 'ジャッ', lp: [40, 95] },
        ] },
      { id: 'apito', name: 'アピート（笛）', L: [1420, 790, 0.7], P: [760, 140, 0.55], art: apito(), pan: 0.4,
        zones: [
          { r: [-150, -40, 140, 80], s: 'sb.apito', t: 'ピッ' },
          { r: [-10, -40, 160, 80], s: 'sb.apitoL', t: 'ピー', h: '長い' },
        ] },
    ] });

  // 音量・響き
  [['sb.surdo1', 0.95], ['sb.surdo2', 0.9], ['sb.surdo1M', 0.85], ['sb.surdo2M', 0.85], ['sb.caixa', 0.7], ['sb.caixaRim', 0.6], ['sb.repi', 0.75], ['sb.repiRim', 0.6],
    ['sb.repiSlap', 0.7], ['sb.tamb', 0.65], ['sb.tambM', 0.6], ['sb.pandJ', 0.55], ['sb.pandShake', 0.55], ['sb.pandG', 0.85], ['sb.pandT', 0.75],
    ['sb.ganzaA', 0.55], ['sb.ganzaB', 0.55], ['sb.reco', 0.5], ['sb.recoTick', 0.5], ['sb.apito', 0.35], ['sb.apitoL', 0.35]]
    .forEach(([id, t]) => Engine.meta(id, { rv: 0.22 }, t));
})();
