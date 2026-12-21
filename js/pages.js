// 楽器ページの定義。
// L = 横画面の位置 [x, y, 大きさ]（1600×900）、P = 縦画面の位置（900×1400）
// zones = 叩ける場所。c:[中心x,中心y,半径]（ring:内側半径=ドーナツ形）、r:[x,y,幅,高さ]、e:[楕円]、d:パス、pt:多角形
//   s:音の名前（配列なら交互）、t:表示名、h:補足、k:キーボード、roll:長押しでロール、bend:スライドで音程、scrape:なぞる、gliss:なぞると次々鳴る
// img = images/ フォルダに同名の画像を置くと、絵がその画像に置き換わる
'use strict';
const PAGES = (() => {
  const A = ART;
  const conga = (id, name, r, L, P) => ({
    id, name, L, P, img: `${id}.png`, art: A.conga(r), round: r + 26,
    zones: [
      { c: [0, 0, r + 22], ring: r * 0.8, s: `conga.${id[0]}S`, t: 'スラップ' },
      { c: [0, 0, r * 0.8], ring: r * 0.38, s: `conga.${id[0]}O`, t: 'オープン' },
      { c: [0, 0, r * 0.38], s: `conga.${id[0]}B`, t: 'ベース' },
    ],
  });
  const timbal = (id, name, r, hi, L, P) => ({
    id, name, L, P, img: `${id}.png`, art: A.timbal(r), round: r + 22,
    zones: [
      { c: [0, 0, r + 36], ring: r + 12, s: 'timb.paila', t: 'パイラ', lp: [0, r + 24] },
      { c: [0, 0, r + 12], ring: r - 12, s: hi ? 'timb.hiRim' : 'timb.loRim', t: 'リム' },
      { c: [0, 0, r - 12], s: hi ? 'timb.hi' : 'timb.lo', t: name, roll: 1 },
    ],
  });

  return [
    {
      id: 'kit', name: 'ドラム', bg: ['#1b1512', '#0c0a09', '#5a1a1a'],
      pieces: [
        { id: 'kick', name: 'バスドラム', L: [820, 715, 1], P: [470, 1235, 0.74], art: A.kickFront(175), img: 'kick.png', round: 195,
          zones: [{ c: [0, 0, 192], s: 'kit.kick', t: 'キック', k: 'b', lp: [0, 100] }] },
        { id: 'hhpedal', name: 'ハイハットペダル', L: [235, 790, 0.9], P: [150, 1290, 0.75], art: A.hhPedal(),
          zones: [{ r: [-50, -120, 100, 220, 18], s: 'kit.hhP', t: 'ペダル', k: 'z' }] },
        { id: 'snare', name: 'スネア', L: [540, 600, 1], P: [330, 930, 0.8], art: A.drum(125, { shell: 'url(#gChrome)', lugN: 10, strainer: true }), img: 'snare.png', round: 152,
          zones: [
            { d: A.arcBand(124, 152, 180, 360), s: 'kit.rim', t: 'リム', lp: [0, -138], k: 'e' },
            { d: A.arcBand(124, 152, 0, 180), s: 'kit.xstick', t: 'クロス', lp: [0, 138], k: 'c' },
            { c: [0, 0, 124], s: 'kit.snare', t: 'スネア', k: 'd', roll: 1 },
          ] },
        { id: 'tom1', name: 'タム1', L: [690, 330, 1], P: [300, 520, 0.75], art: A.drum(100, { lugN: 6 }), img: 'tom.png', round: 127,
          zones: [{ c: [0, 0, 127], s: 'kit.tom1', t: 'タム1', k: 'g' }] },
        { id: 'tom2', name: 'タム2', L: [945, 330, 1], P: [590, 520, 0.75], art: A.drum(110, { lugN: 6 }), img: 'tom.png', round: 137,
          zones: [{ c: [0, 0, 137], s: 'kit.tom2', t: 'タム2', k: 'h' }] },
        { id: 'floor', name: 'フロアタム', L: [1170, 640, 1], P: [690, 930, 0.8], art: A.drum(145, { lugN: 8 }), img: 'floortom.png', round: 172,
          zones: [{ c: [0, 0, 172], s: 'kit.tom3', t: 'フロア', k: 'j' }] },
        { id: 'hihat', name: 'ハイハット', L: [240, 470, 1], P: [160, 690, 0.75], art: A.cymbal(120), img: 'hihat.png', round: 120, anim: 'wobble',
          zones: [
            { c: [0, 0, 120], ring: 70, s: 'kit.hhO', t: 'オープン', k: 's' },
            { c: [0, 0, 70], s: 'kit.hhC', t: 'クローズ', k: 'a' },
          ] },
        { id: 'crash', name: 'クラッシュ', L: [400, 180, 1], P: [230, 250, 0.85], art: A.cymbal(165), img: 'crash.png', round: 165, anim: 'wobble',
          zones: [{ c: [0, 0, 165], s: 'kit.crash', t: 'クラッシュ', k: 'w' }] },
        { id: 'ride', name: 'ライド', L: [1360, 300, 1], P: [700, 240, 0.85], art: A.cymbal(185, { bell: 0.25 }), img: 'ride.png', round: 185, anim: 'wobble',
          zones: [
            { c: [0, 0, 185], ring: 48, s: 'kit.ride', t: 'ライド', k: 'k' },
            { c: [0, 0, 48], s: 'kit.bell', t: 'ベル', k: 'i' },
          ] },
      ],
    },
    {
      id: 'tabla', name: 'タブラ', bg: ['#2a1410', '#120807', '#6b1f2a'],
      pieces: [
        { id: 'bayan', name: 'バーヤン', L: [560, 470, 1], P: [450, 1000, 1.05], art: A.bayan(180), img: 'bayan.png', round: 210,
          zones: [
            { c: [0, 0, 210], s: 'tabla.ge', t: 'ゲ', h: '押したまま上へ＝音程↑', bend: 1, k: 'f', lp: [0, -40] },
            { e: [0, 125, 125, 50], s: 'tabla.ka', t: 'カ', k: 'd' },
          ] },
        { id: 'dayan', name: 'ダヤン', L: [1080, 450, 1.15], P: [450, 380, 1.2], art: A.dayan(150), img: 'dayan.png', round: 182,
          zones: [
            { c: [0, 0, 182], ring: 123, s: 'tabla.na', t: 'ナ', k: 'j' },
            { c: [0, 0, 123], ring: 66, s: 'tabla.tin', t: 'ティン', k: 'k' },
            { c: [0, 0, 66], ring: 30, s: 'tabla.tun', t: 'トゥン', k: 'l' },
            { c: [0, 0, 30], s: 'tabla.te', t: 'テ', k: ';' },
          ] },
      ],
    },
    {
      id: 'djembe', name: 'ジェンベ', bg: ['#2b1d10', '#110b06', '#7a4a1a'],
      pieces: [
        { id: 'djembe', name: 'ジェンベ', L: [600, 455, 1], P: [450, 500, 1.1], art: A.djembe(300), img: 'djembe.png', round: 344,
          zones: [
            { c: [0, 0, 344], ring: 240, s: 'djembe.slap', t: 'スラップ', lp: [0, -275] },
            { c: [0, 0, 240], ring: 140, s: 'djembe.tone', t: 'トーン' },
            { c: [0, 0, 140], s: 'djembe.bass', t: 'ベース' },
          ] },
        { id: 'dunun', name: 'ドゥンドゥン', L: [1250, 520, 1], P: [450, 1190, 0.78], art: A.dunun(170), img: 'dunun.png',
          zones: [
            { c: [0, 0, 200], ring: 105, s: 'djembe.dunO', t: 'ドゥン', roll: 1 },
            { c: [0, 0, 105], s: 'djembe.dunM', t: 'ミュート' },
            { e: [0, -236, 75, 42], s: 'djembe.bell', t: 'ベル' },
          ] },
      ],
    },
    {
      id: 'timbales', name: 'ティンバレス', bg: ['#1d1416', '#0b0809', '#3a2048'],
      pieces: [
        timbal('timbal_hi', 'マッチョ', 140, 1, [560, 560, 1], [250, 820, 0.9]),
        timbal('timbal_lo', 'エンブラ', 165, 0, [990, 560, 1], [650, 820, 0.9]),
        { id: 'bellL', name: 'カウベル（低）', L: [700, 190, 1], P: [320, 360, 1.1], art: A.cowbell(64, 150), img: 'cowbell.png',
          zones: [{ r: [-66, -110, 132, 186], s: 'timb.bellL', t: 'カウベル低' }] },
        { id: 'bellH', name: 'カウベル（高）', L: [880, 200, 0.85], P: [590, 370, 0.95], art: A.cowbell(64, 150), img: 'cowbell.png',
          zones: [{ r: [-66, -110, 132, 186], s: 'timb.bellH', t: 'カウベル高' }] },
      ],
    },
    {
      id: 'conga', name: 'コンガ・ボンゴ', bg: ['#1f160f', '#0c0806', '#8a3b12'],
      pieces: [
        conga('quinto', 'キント', 135, [300, 430, 1], [170, 520, 0.8]),
        conga('conga', 'コンガ', 150, [660, 400, 1], [450, 480, 0.8]),
        conga('tumba', 'トゥンバ', 165, [1060, 430, 1], [735, 520, 0.8]),
        { id: 'bongos', name: 'ボンゴ', L: [700, 745, 0.9], P: [450, 1000, 0.95], art: A.bongos(), img: 'bongos.png',
          zones: [
            { c: [-115, 0, 103], ring: 60, s: 'bongo.mS', t: 'スラップ', lp: [-115, -82] },
            { c: [-115, 0, 60], s: 'bongo.mO', t: 'マッチョ' },
            { c: [125, 0, 126], ring: 76, s: 'bongo.hS', t: 'スラップ', lp: [125, -101] },
            { c: [125, 0, 76], s: 'bongo.hO', t: 'エンブラ' },
          ] },
      ],
    },
    {
      id: 'cajon', name: 'カホン', bg: ['#22170f', '#0d0906', '#5a3a1a'],
      pieces: [
        { id: 'cajon', name: 'カホン', L: [800, 455, 1], P: [450, 700, 1.3], art: A.cajon(), img: 'cajon.png',
          zones: [
            { r: [-226, -296, 452, 156], s: 'cajon.slap', t: 'スラップ', h: '上のふち', k: 'j' },
            { r: [-226, -140, 452, 290], s: 'cajon.bass', t: 'ベース', h: '真ん中', k: 'f' },
            { r: [-226, 150, 452, 146], s: 'cajon.ghost', t: 'ゴースト', h: '軽く', k: 'v' },
          ] },
      ],
    },
    {
      id: 'orch', name: '大太鼓・小太鼓', bg: ['#191612', '#090807', '#2b3a4a'],
      pieces: [
        { id: 'bassdrum', name: '大太鼓', L: [470, 440, 1], P: [450, 400, 0.95], art: A.concertBD(300), img: 'concert_bassdrum.png', round: 328,
          zones: [
            { c: [0, 0, 340], ring: 300, s: 'orch.bdMute', t: 'ミュート', lp: [0, -318] },
            { c: [0, 0, 300], ring: 160, s: 'orch.bdEdge', t: 'はし', roll: 1 },
            { c: [0, 0, 160], s: 'orch.bd', t: 'まんなか', h: '長押しでロール', roll: 1 },
          ] },
        { id: 'snare2', name: '小太鼓', L: [1080, 620, 1], P: [270, 1060, 0.9], art: A.drum(138, { shell: 'url(#gChrome)', lugN: 10, strainer: true, head: 'url(#gHeadW)' }), img: 'concert_snare.png', round: 165,
          zones: [
            { c: [0, 0, 165], ring: 137, s: 'orch.snRim', t: 'リム', lp: [0, -151] },
            { c: [0, 0, 137], s: 'orch.sn', t: '小太鼓', h: '長押しでロール', roll: 1 },
          ] },
        { id: 'cymbals', name: '合わせシンバル', L: [1130, 225, 1], P: [650, 1060, 0.75], art: A.crashPair(), img: 'crash_cymbals.png', anim: 'wobble',
          zones: [
            { e: [0, 0, 218, 122], s: 'orch.cym', t: 'ジャーン' },
            { c: [0, 0, 42], s: 'orch.cymMute', t: '止める' },
          ] },
      ],
    },
    {
      id: 'wa', name: '和太鼓', bg: ['#1e1510', '#0b0806', '#7a1c14'],
      pieces: [
        { id: 'odaiko', name: '大太鼓（おおだいこ）', L: [430, 460, 1], P: [450, 360, 0.95], art: A.taiko(250, { body: 44, tacks: 40 }), img: 'odaiko.png', round: 294,
          zones: [
            { c: [0, 0, 294], ring: 250, s: 'wa.odaikoFuchi', t: 'ふち（カッ）', lp: [0, -272] },
            { c: [0, 0, 250], ring: 150, s: 'wa.odaikoEdge', t: 'はし', roll: 1 },
            { c: [0, 0, 150], s: 'wa.odaiko', t: 'ドーン', roll: 1 },
          ] },
        { id: 'nagado', name: '長胴太鼓', L: [960, 500, 1], P: [260, 900, 0.95], art: A.taiko(170, { body: 34, tacks: 30 }), img: 'nagado.png', round: 204,
          zones: [
            { c: [0, 0, 204], ring: 170, s: 'wa.nagadoFuchi', t: 'カッ', lp: [0, -187] },
            { c: [0, 0, 170], ring: 100, s: 'wa.nagadoEdge', t: 'ドコ', roll: 1 },
            { c: [0, 0, 100], s: 'wa.nagado', t: 'ドン', roll: 1 },
          ] },
        { id: 'shime', name: '締め太鼓', L: [1350, 565, 1], P: [680, 860, 0.95], art: A.shime(110), img: 'shime.png', round: 144,
          zones: [
            { c: [0, 0, 144], ring: 110, s: 'wa.shimeFuchi', t: 'カッ', lp: [0, -127] },
            { c: [0, 0, 110], s: 'wa.shime', t: 'テン', h: '長押しでロール', roll: 1 },
          ] },
        { id: 'kane', name: '当たり鉦', L: [1350, 215, 1], P: [680, 1180, 0.95], art: A.kane(70), img: 'atarigane.png',
          zones: [
            { c: [0, 0, 70], ring: 32, s: 'wa.kane', t: 'チン', lp: [0, -51] },
            { c: [0, 0, 32], s: 'wa.kaneMute', t: 'チキ' },
          ] },
      ],
    },
    {
      id: 'perc', name: 'トライアングル・小物', bg: ['#17161a', '#09090b', '#24344a'],
      pieces: [
        { id: 'triangle', name: 'トライアングル', L: [235, 395, 1], P: [250, 270, 0.85], art: A.triangle() + A.muteBtn(0, 175, 44), img: 'triangle.png', anim: 'swing',
          zones: [
            { pt: '0,-200 190,118 -190,118', s: 'perc.tri', t: 'チーン', h: '長押しでトレモロ', roll: 1, lp: [0, 40] },
            { c: [0, 175, 48], s: 'perc.triMute', t: 'ミュート', lp: [0, 240] },
          ] },
        { id: 'tamb', name: 'タンバリン', L: [620, 215, 1], P: [690, 230, 0.8], art: A.tambourine(), img: 'tambourine.png', round: 140, anim: 'shake',
          zones: [
            { c: [0, 0, 145], ring: 110, s: 'perc.tambShake', t: 'シェイク', roll: 1 },
            { c: [0, 0, 110], s: 'perc.tambHit', t: 'たたく' },
          ] },
        { id: 'cowbell', name: 'カウベル', L: [1000, 225, 1], P: [690, 480, 0.8], art: A.cowbell(80, 190), img: 'cowbell.png',
          zones: [
            { r: [-82, -130, 164, 90], s: 'perc.cowbellM', t: 'ミュート' },
            { r: [-82, -40, 164, 140], s: 'perc.cowbell', t: 'カウベル' },
          ] },
        { id: 'agogo', name: 'アゴゴ', L: [1390, 225, 1], P: [250, 590, 0.8], art: A.agogo(), img: 'agogo.png',
          zones: [
            { r: [-118, -70, 116, 175], s: 'perc.agogoLo', t: '低' },
            { r: [2, -60, 110, 160], s: 'perc.agogoHi', t: '高' },
          ] },
        { id: 'claves', name: 'クラベス', L: [620, 520, 1], P: [690, 700, 0.8], art: A.claves(), img: 'claves.png', anim: 'shake',
          zones: [{ e: [0, 0, 158, 62], s: 'perc.claves', t: 'クラベス' }] },
        { id: 'woodblock', name: 'ウッドブロック', L: [1000, 525, 1], P: [250, 830, 0.8], art: A.woodblocks(), img: 'woodblock.png',
          zones: [
            { r: [-90, -100, 180, 84], s: 'perc.wbHi', t: '高' },
            { r: [-110, 0, 220, 100], s: 'perc.wbLo', t: '低' },
          ] },
        { id: 'guiro', name: 'ギロ', L: [1390, 510, 1], P: [690, 920, 0.8], art: A.guiro(), img: 'guiro.png',
          zones: [
            { e: [0, 0, 160, 58], s: 'perc.guiroTick', t: 'なぞる', scrape: 1 },
            { c: [40, 96, 36], s: 'perc.guiroLong', t: 'ジャー', lp: [40, 140] },
          ] },
        { id: 'shaker', name: 'シェイカー', L: [235, 775, 1], P: [250, 1050, 0.8], art: A.shaker(), img: 'shaker.png', anim: 'shake',
          zones: [{ e: [0, 0, 150, 72], s: ['perc.shakeA', 'perc.shakeB'], t: 'シェイカー', h: '長押しで振り続ける', roll: 1 }] },
        { id: 'hyoshigi', name: '拍子木', L: [620, 770, 1], P: [690, 1090, 0.6], art: A.hyoshigi(), img: 'hyoshigi.png', anim: 'shake',
          zones: [{ r: [-60, -140, 120, 280], s: 'perc.hyoshigi', t: '拍子木' }] },
        { id: 'gong', name: 'ゴング', L: [1000, 778, 0.82], P: [250, 1270, 0.65], art: A.gong(), img: 'gong.png', anim: 'swing',
          zones: [
            { r: [-158, -170, 316, 40], s: 'perc.gongMute', t: '止める', lp: [0, -150] },
            { c: [0, 10, 118], ring: 42, s: 'perc.gongEdge', t: 'ふち', roll: 1, lp: [0, -70] },
            { c: [0, 10, 42], s: 'perc.gong', t: 'ゴーン', roll: 1 },
          ] },
        { id: 'chimes', name: 'ウィンドチャイム', L: [1390, 760, 1], P: [690, 1300, 0.65], art: A.chimes(), img: 'chimes.png',
          zones: Array.from({ length: 8 }, (_, i) => ({
            r: [A.CHIME_X(i) - 17, -112, 34, A.CHIME_L(i) + 8], s: 'perc.ch' + i, gliss: 1,
            t: i === 3 ? 'なぞる' : undefined, lp: [A.CHIME_X(3) + 17, 120],
          })),
        },
      ],
    },
  ];
})();
