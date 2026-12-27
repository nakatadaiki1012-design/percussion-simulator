// 叩く道具（スティック・手・バチ・マレット・ビーター）の絵と動き。
// 絵は「1単位 = 1cm」で描き、当たる所が (0,0)。持ち手は +y 方向（演奏する人の側）に伸びる。
'use strict';
const TOOLS = (() => {
  // どの音を何で叩くか（上から順に最初に当てはまったもの。null = 何も出さない）
  const RULES = [
    [/^kit\.(kick|hhP)$/, null], [/^(kit|fort)\./, 'stick'],
    [/^tabla\.ge$/, 'palm'], [/^tabla\./, 'hand'],
    [/^djembe\.(dun|bell)/, 'stick'], [/^djembe\.bass/, 'palm'], [/^djembe\./, 'hand'],
    [/^timb\./, 'stick'],
    [/^conga\.\wB$/, 'palm'], [/^(conga|bongo)\./, 'hand'],
    [/^cajon\.(bass|low|cBass)/, 'palm'], [/^cajon\./, 'hand'],
    [/^orch\.bd/, 'mallet'], [/^orch\.sn/, 'stick'],
    [/^wa\.kane/, 'rod'], [/^wa\./, 'bachi'],
    [/^perc\.tri$/, 'rod'], [/^perc\.tambHit/, 'hand'], [/^perc\.(cowbell|agogo|wb)/, 'stick'],
    [/^perc\.gong(Edge)?$/, 'mallet'], [/^perc\.chimes/, 'hand'],
    [/^(timp|mar|xyl|vib|glk|tb|bal|slit)\./, 'mallet'],
    [/^dar\.doum/, 'palm'], [/^(dar|fd)\./, 'hand'],
    [/^sb\.surdo/, 'mallet'], [/^sb\.(caixa|repi$|repiRim|tamb|reco)/, 'stick'], [/^sb\.(repiSlap|pand|cuica)/, 'hand'], [/^sb\./, null],
    [/^(gagaku|noh)\.(kakko|taiko)/, 'stick'], [/^gagaku\.taiko/, 'mallet'], [/^gagaku\.shoko/, 'rod'], [/^kabuki\.kane/, 'mallet'], [/^kabuki\./, null],
    [/^jp\.(kotsu|ookawa)/, 'hand'], [/^jp\.(moku|rin[LS])/, 'mallet'], [/^jp\./, null],
    [/^p2\.(cabHit|sleighHit|btree)/, 'hand'], [/^p2\.(brake|anvil)/, 'stick'],
  ];
  function kindFor(sid) {
    for (const [re, k] of RULES) if (re.test(sid)) return k;
    return null;
  }

  const finger = (x, w, tip, base, rot = 0) =>
    `<g transform="rotate(${rot} ${x} ${base})"><rect x="${x - w / 2}" y="${tip}" width="${w}" height="${base - tip}" rx="${w / 2}" fill="url(#tkSkin)"/>`
    + `<rect x="${x - w * 0.3}" y="${tip + 0.25}" width="${w * 0.6}" height="1.3" rx="${w * 0.28}" fill="#f6dccd" opacity=".75"/>`
    + `<path d="M${x - w * 0.35} ${tip + (base - tip) * 0.42}h${w * 0.7}" stroke="#a8694a" stroke-width=".09" opacity=".5"/></g>`;
  // 右手を手の甲側から見た形（親指は左）。指の真ん中あたりが (0,0)
  const HAND = `<g transform="translate(0 4.6)">`
    + `<rect x="-3.4" y="8" width="6.8" height="18" rx="2.6" fill="url(#tkArm)"/>`
    + finger(-3.6, 2.2, 1.0, 7.4, -22)
    + `<path d="M-3.9 0.6 Q-4.1 -0.4 -3 -0.6 H3.1 Q4.2 -0.4 4.0 0.8 L3.6 7.6 Q3.3 10.6 0 10.8 Q-3.3 10.6 -3.6 7.6 Z" fill="url(#tkPalm)"/>`
    + finger(-2.55, 1.8, -8.8, 1.2, -4) + finger(-0.7, 1.9, -9.7, 1.0, -1) + finger(1.15, 1.8, -9.1, 1.0, 2) + finger(2.85, 1.55, -7.3, 1.3, 6)
    + `<path d="M-3.2 1.4 Q0 0.4 3.4 1.6" stroke="#b77a58" stroke-width=".12" fill="none" opacity=".55"/>`
    + `</g>`;
  const SHAPES = {
    stick: `<path d="M-.26 .9 L-.72 12 L-.74 40 Q0 40.7 .74 40 L.72 12 L.26 .9 Z" fill="url(#tkWood)"/><ellipse cy=".25" rx=".58" ry=".85" fill="url(#tkWood)"/>`,
    bachi: `<path d="M-1 .7 Q0 -.5 1 .7 L1.2 38 Q0 38.6 -1.2 38 Z" fill="url(#tkBachi)"/>`,
    mallet: `<rect x="-.45" y="1.6" width=".9" height="31" rx=".4" fill="url(#tkWood)"/><circle r="2.5" fill="url(#tkFelt)"/>`,
    rod: `<rect x="-.23" y="-.2" width=".46" height="18" rx=".23" fill="url(#tkMetal)"/>`,
    hand: HAND,
    palm: `<g transform="translate(0 -8.6)">${HAND}</g>`,
  };
  const DEFS = `<linearGradient id="tkWood" x1="0" x2="1"><stop offset="0" stop-color="#7d5128"/><stop offset=".42" stop-color="#ecca92"/><stop offset="1" stop-color="#b07a3e"/></linearGradient>`
    + `<linearGradient id="tkBachi" x1="0" x2="1"><stop offset="0" stop-color="#9c7a4c"/><stop offset=".45" stop-color="#f4e2bc"/><stop offset="1" stop-color="#c39e68"/></linearGradient>`
    + `<linearGradient id="tkMetal" x1="0" x2="1"><stop offset="0" stop-color="#7f858c"/><stop offset=".45" stop-color="#f5f7f9"/><stop offset="1" stop-color="#9aa0a6"/></linearGradient>`
    + `<radialGradient id="tkFelt" cx=".38" cy=".35"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#e6dcc6"/><stop offset="1" stop-color="#b9ad94"/></radialGradient>`
    + `<linearGradient id="tkSkin" x1="0" x2="1"><stop offset="0" stop-color="#c0835f"/><stop offset=".45" stop-color="#efc4a1"/><stop offset="1" stop-color="#cf9672"/></linearGradient>`
    + `<radialGradient id="tkPalm" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#f1c8a6"/><stop offset=".75" stop-color="#dca37f"/><stop offset="1" stop-color="#bf8460"/></radialGradient>`
    + `<linearGradient id="tkArm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d79d79"/><stop offset=".55" stop-color="#d79d79" stop-opacity=".8"/><stop offset="1" stop-color="#d79d79" stop-opacity="0"/></linearGradient>`
    + `<filter id="tkSh" x="-60%" y="-60%" width="220%" height="220%"><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .45 0"/><feGaussianBlur stdDeviation=".55"/></filter>`
    + Object.entries(SHAPES).map(([k, v]) => `<g id="tk-${k}">${v}</g>`).join('');

  // 叩いた瞬間から、跳ね返って離れていく動き（音と同時に当たって見えるように、当たった姿勢から始める）
  const MOVE = {
    stick: a => [[{ transform: 'none', opacity: 1 }, { transform: `translate(0px,${4 + 4 * a}px) rotate(-3deg)`, opacity: 0.95, offset: 0.35 }, { transform: `translate(0px,${12 + 8 * a}px) rotate(-7deg) scale(1.05)`, opacity: 0 }], 360],
    hand: a => [[{ transform: 'none', opacity: 0.98 }, { transform: `translate(0px,${1.5 + a}px) scale(1.05)`, opacity: 0.9, offset: 0.35 }, { transform: `translate(0px,${5 + 3 * a}px) scale(1.13)`, opacity: 0 }], 330],
    rod: a => [[{ transform: 'none', opacity: 1 }, { transform: `translate(${2 + a}px,${2}px) rotate(-6deg)`, opacity: 0 }], 300],
  };
  MOVE.bachi = MOVE.stick; MOVE.mallet = MOVE.stick; MOVE.palm = MOVE.hand;
  const ANGLE = { stick: 26, bachi: 24, mallet: 30, rod: 60, hand: 12, palm: 12 };

  // container: 置く場所（SVG の g）、x,y: 当たる所、cm: 1cm が何単位か、left: 左手か
  function show(container, kind, x, y, cm, left, vel) {
    if (!container || !kind || container.querySelectorAll('.tool').length > 5) return;
    const NS = 'http://www.w3.org/2000/svg';
    const isHand = kind === 'hand' || kind === 'palm';
    const ang = (left ? 1 : -1) * ANGLE[kind] + (Math.random() - 0.5) * 6;
    const sx = isHand && left ? -cm : cm;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'tool');
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${sx.toFixed(3)} ${cm.toFixed(3)})`);
    g.innerHTML = `<g class="ti"><use href="#tk-${kind}" filter="url(#tkSh)" transform="translate(1.1 1.6)"/><use href="#tk-${kind}"/></g>`;
    container.appendChild(g);
    const [kf, dur] = MOVE[kind](Math.max(0.2, Math.min(1, vel)));
    const an = g.firstChild.animate(kf, { duration: dur, easing: 'cubic-bezier(.2,.7,.4,1)' });
    an.onfinish = () => g.remove();
  }

  return { kindFor, show, DEFS };
})();
