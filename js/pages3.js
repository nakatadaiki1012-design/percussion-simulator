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
  // ───────── 日本の打楽器（小鼓・大鼓・木魚・おりん・神楽鈴・チャッパ） ─────────
  // 鼓：皮を紐（調べ緒）で締めた太鼓を上から見た形
  function tsuzumi(r, head, rope) {
    let s = `<circle r="${r + 16}" fill="#1a120c"/>`;
    for (let i = 0; i < 6; i++) {
      const a = i * 60 + 30;
      s += `<path d="M0 ${-r - 14} L0 ${-r + 30}" stroke="${rope}" stroke-width="9" stroke-linecap="round" transform="rotate(${a})"/>`;
    }
    s += `<circle r="${r}" fill="${head}"/><circle r="${r + 6}" fill="none" stroke="#111" stroke-width="10"/>`;
    s += `<circle r="${f(r + 6)}" fill="none" stroke="#c9a24a" stroke-width="2" stroke-dasharray="6 10"/>`;
    for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * Math.PI / 180; s += `<circle cx="${f((r + 6) * Math.cos(a))}" cy="${f((r + 6) * Math.sin(a))}" r="7" fill="${rope}"/>`; }
    return s + `<ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.35)}" rx="${f(r * 0.4)}" ry="${f(r * 0.2)}" fill="#fff" opacity=".14" transform="rotate(-32 ${f(-r * 0.3)} ${f(-r * 0.35)})"/>`;
  }
  function mokugyo(r) {
    // 朱塗りの丸い木魚（手前に口の切れ込み）
    return `<ellipse cx="0" cy="${f(r * 0.85)}" rx="${f(r * 1.05)}" ry="${f(r * 0.3)}" fill="#3a1010" opacity=".8"/>`
      + `<circle r="${r}" fill="#8f1d14"/><circle r="${r}" fill="url(#gShade)"/>`
      + `<path d="M${f(-r * 0.75)} ${f(r * 0.25)} Q0 ${f(r * 0.55)} ${f(r * 0.75)} ${f(r * 0.25)}" fill="none" stroke="#2a0a06" stroke-width="${f(r * 0.09)}" stroke-linecap="round"/>`
      + `<path d="M${f(-r * 0.55)} ${f(-r * 0.2)} Q0 ${f(-r * 0.55)} ${f(r * 0.55)} ${f(-r * 0.2)}" fill="none" stroke="#c9a24a" stroke-width="3" opacity=".7"/>`
      + `<ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.4)}" rx="${f(r * 0.38)}" ry="${f(r * 0.2)}" fill="#fff" opacity=".2" transform="rotate(-25 ${f(-r * 0.3)} ${f(-r * 0.4)})"/>`;
  }
  function rinBowl(r) {
    // 座布団の上の真鍮のお椀（上から見る）
    return `<rect x="${-r - 34}" y="${-r - 34}" width="${2 * r + 68}" height="${2 * r + 68}" rx="18" fill="#7a1a24"/><rect x="${-r - 34}" y="${-r - 34}" width="${2 * r + 68}" height="${2 * r + 68}" rx="18" fill="url(#gShade)"/>`
      + `<circle r="${r}" fill="url(#gGold)"/><circle r="${f(r * 0.86)}" fill="#6a4a14"/><circle r="${f(r * 0.86)}" fill="url(#gBell)" opacity=".55"/>`
      + `<circle r="${f(r * 0.93)}" fill="none" stroke="#f2d488" stroke-width="3" opacity=".7"/>`;
  }
  function kagura() {
    // 神楽鈴：持ち手に三段の鈴
    let s = `<rect x="-9" y="40" width="18" height="190" rx="8" fill="url(#gWoodR)"/><circle cy="230" r="14" fill="#c9a24a"/>`;
    s += `<path d="M-14 200 q-40 40 -20 90 M14 200 q40 40 20 90" stroke="#d23" stroke-width="7" fill="none"/><path d="M-4 205 q-10 50 -50 70 M4 205 q10 50 50 70" stroke="#2a7a3a" stroke-width="7" fill="none"/>`;
    [[-100, 3], [-50, 5], [0, 7]].forEach(([y, n], k) => {
      const w = 60 + k * 50;
      s += `<path d="M${-w} ${y + 30} Q0 ${y + 50} ${w} ${y + 30}" stroke="#c9a24a" stroke-width="5" fill="none"/>`;
      for (let i = 0; i < n; i++) { const x = -w + (2 * w) * (i + 0.5) / n; s += `<circle cx="${f(x)}" cy="${y + 18}" r="17" fill="url(#gGold)" stroke="#6a4a10" stroke-width="2"/><path d="M${f(x - 8)} ${y + 22}h16" stroke="#3a2a08" stroke-width="3"/>`; }
    });
    return s;
  }
  function chappa() {
    const one = (x, y) => `<g transform="translate(${x} ${y})"><circle r="78" fill="url(#gBronze)"/><circle r="78" fill="none" stroke="#5a3a10" stroke-width="2"/><circle r="28" fill="url(#gGold)"/><circle r="6" fill="#333"/>`
      + `<path d="M0 -6 q-30 -70 10 -110" stroke="#7a1a24" stroke-width="7" fill="none"/></g>`;
    return one(-80, 10) + one(80, -10);
  }

  PAGES.push({ id: 'jp', name: '日本の打楽器', bg: ['#1b1310', '#0a0706', '#5a1a14'], lazy: 1,
    pieces: [
      { id: 'kotsu', name: '小鼓', L: [260, 300, 1], P: [250, 300, 0.85], art: tsuzumi(112, 'url(#gHide)', '#d6453a'), round: 128, pan: -0.5,
        zones: [
          { c: [0, 0, 128], ring: 70, s: 'jp.kotsuTa', t: 'タ', h: 'ふち', lp: [0, -100] },
          { c: [0, 0, 70], s: 'jp.kotsuPon', t: 'ポン', h: '上へなぞると音が上がる', bend: 1 },
        ] },
      { id: 'ookawa', name: '大鼓（おおかわ）', L: [640, 300, 1], P: [650, 300, 0.85], art: tsuzumi(120, 'url(#gHeadW)', '#e0a030'), round: 136, pan: -0.2,
        zones: [
          { c: [0, 0, 136], ring: 70, s: 'jp.ookawaS', t: 'チ', h: '弱く', lp: [0, -105] },
          { c: [0, 0, 70], s: 'jp.ookawa', t: 'カーン' },
        ] },
      { id: 'moku', name: '木魚', L: [1040, 330, 1], P: [250, 690, 0.85], art: `<g transform="translate(-80 10)">${mokugyo(120)}</g><g transform="translate(115 -40) scale(.62)">${mokugyo(120)}</g>`, pan: 0.15, anim: 'pulse',
        zones: [
          { c: [-80, 10, 128], s: 'jp.mokuL', t: 'ポク（大）' },
          { c: [115, -40, 80], s: 'jp.mokuS', t: 'ポク（小）' },
        ] },
      { id: 'rin', name: 'おりん', L: [1410, 320, 1], P: [650, 690, 0.85], art: `<g transform="translate(0 -70)">${rinBowl(92)}</g><g transform="translate(0 145) scale(.62)">${rinBowl(92)}</g>`, pan: 0.5, anim: 'still',
        zones: [
          { c: [0, -70, 92], ring: 40, s: 'jp.rinL', t: 'チーン（大）', lp: [0, -140] },
          { c: [0, -70, 40], s: 'jp.rinMute', t: '止める' },
          { c: [0, 145, 57], ring: 24, s: 'jp.rinS', t: 'チーン（小）', lp: [0, 102] },
          { c: [0, 145, 24], s: 'jp.rinMuteS', t: '止', nok: 1 },
        ] },
      { id: 'kagura', name: '神楽鈴', L: [440, 640, 0.8], P: [250, 1110, 0.7], art: kagura(), anim: 'shake', pan: -0.35,
        zones: [
          { r: [-170, -130, 340, 190], s: 'jp.suzuShake', t: 'シャン', h: '長押しで振り続ける', roll: 1, lp: [0, -40] },
          { r: [-40, 60, 80, 180], s: 'jp.suzu', t: 'シャン（1回）', lp: [0, 140] },
        ] },
      { id: 'chappa', name: 'チャッパ', L: [1060, 700, 0.9], P: [650, 1110, 0.8], art: chappa(), anim: 'shake', pan: 0.2,
        zones: [
          { r: [-170, -100, 340, 200], s: 'jp.chappa', t: 'チャーン', lp: [0, 70] },
          { c: [0, 0, 30], s: 'jp.chappaM', t: '止める', lp: [0, -40] },
        ] },
    ] });
  [['jp.kotsuPon', 0.85], ['jp.kotsuTa', 0.7], ['jp.ookawa', 0.7], ['jp.ookawaS', 0.6], ['jp.mokuL', 0.85], ['jp.mokuS', 0.8], ['jp.suzu', 0.5], ['jp.suzuShake', 0.5]]
    .forEach(([id, t]) => Engine.meta(id, { rv: 0.3 }, t));
  Engine.meta('jp.chappa', { rv: 0.3, group: 'chappa' }, 0.5);
  Engine.meta('jp.chappaM', { rv: 0.2, group: 'chappa' }, 0.5);

  // ── 要塞ドラム（大型セット）：写真で叩く。タムは録音の高さを変えて並べる ──
  PAGES.splice(1, 0, { id: 'fort', name: '要塞ドラム', bg: ['#1b1512', '#0c0a09', '#5a1a1a'], lazy: 1, pieces: [] });
  [['fort.t1', 'kit.tom1', 1.34], ['fort.t2', 'kit.tom1', 1.18], ['fort.t3', 'kit.tom1', 1.05], ['fort.t4', 'kit.tom1', 0.93],
    ['fort.t5', 'kit.tom3', 1.12], ['fort.fl1', 'kit.tom3', 0.94], ['fort.fl2', 'kit.tom3', 0.8]]
    .forEach(([id, src, r]) => Engine.alias(id, src, r, { rv: 0.15 }));
})();
