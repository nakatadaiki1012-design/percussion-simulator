// 写真モード（横画面）の定義。座標は写真を 1600×900 にしたときの位置。
// items = 楽器ごとのまとまり。z = 叩ける場所（pages.js と同じ書き方。e の5番目は傾き[度]）
// hd = 打面の楕円 [x, y, 横半径, 縦半径, 傾き]（波紋とへこみの表示に使う）
// mv = 叩いた時に動かす部分。cl:切り抜く形、m:動き方、pv:動きの支点、bg:動いた後ろを隠す色
//   動き方: drum=胴が揺れる / cym=シンバルが傾いて揺れる / swing=吊り下げが揺れる / shake=小刻みに揺れる
//           bump=跳ねる / press=ペダルを踏む / beat=ビーターが前へ / drop=ハイハットが閉じる / chime=棒が揺れる
'use strict';
const SCENES = (() => {
  // 打面の同心の当たり判定を作る（外側から順に）
  const rings = (cx, cy, rx, ry, list, rot = 0) => list.map(([k, s, t, extra], n) => {
    const next = list[n + 1] ? list[n + 1][0] : 0;
    return Object.assign({ e: [cx, cy, rx * k, ry * k, rot], s, t, lp: [cx, cy - ry * (k + next) / 2] }, extra || {});
  });
  const cloth = '#121318';

  const S = {
    kit: {
      img: 'scene_kit.jpg', cm: 7.7, // 1cm が何単位か（スティックや手の大きさ）
      items: [
        { id: 'kick', hd: [828, 598, 143, 160],
          z: [{ e: [828, 598, 143, 160], s: 'kit.kick', t: 'キック', k: 'b', lp: [828, 640] }, { r: [770, 700, 64, 195], s: 'kit.kick' }],
          mv: [{ cl: { e: [828, 598, 146, 163] }, m: 'drum' }, { cl: { r: [772, 712, 62, 182] }, m: 'press', pv: [803, 895] }, { cl: { r: [786, 640, 42, 74] }, m: 'beat' }] },
        { id: 'hhpedal',
          z: [{ r: [292, 785, 100, 115], s: 'kit.hhP', t: 'ペダル', k: 'z', lp: [342, 830] }],
          mv: [{ cl: { r: [300, 795, 88, 105] }, m: 'press', pv: [342, 900] }, { cl: { e: [258, 380, 158, 66] }, m: 'drop' }] },
        { id: 'tom1', hd: [675, 256, 98, 56],
          z: [{ e: [675, 256, 106, 62], s: 'kit.tom1', t: 'タム1', k: 'g' }],
          mv: [{ cl: { r: [566, 192, 216, 228, 20] }, m: 'drum' }] },
        { id: 'tom2', hd: [952, 250, 108, 58],
          z: [{ e: [952, 250, 116, 64], s: 'kit.tom2', t: 'タム2', k: 'h' }],
          mv: [{ cl: { r: [830, 186, 240, 250, 20] }, m: 'drum' }] },
        { id: 'snare', hd: [552, 470, 137, 56],
          z: [
            { r: [410, 525, 285, 110], s: 'kit.xstick', t: 'クロス', h: '胴のあたり', k: 'c', lp: [552, 590] },
            { e: [552, 470, 152, 68], s: 'kit.rim', t: 'リム', k: 'e', lp: [552, 410] },
            { e: [552, 470, 134, 54], s: 'kit.snare', t: 'スネア', k: 'd', roll: 1 },
          ],
          mv: [{ cl: { r: [400, 403, 304, 244, 20] }, m: 'drum' }] },
        { id: 'floor', hd: [1142, 476, 150, 58],
          z: [{ e: [1142, 476, 158, 64], s: 'kit.tom3', t: 'フロア', k: 'j' }, { r: [985, 530, 315, 200], s: 'kit.tom3' }],
          mv: [{ cl: { r: [972, 410, 336, 398, 20] }, m: 'drum' }] },
        { id: 'hihat',
          z: [{ e: [258, 372, 152, 54], s: 'kit.hhO', t: 'オープン', k: 's', lp: [150, 372] }, { e: [258, 368, 78, 30], s: 'kit.hhC', t: 'クローズ', k: 'a', m: 'tick' }],
          mv: [{ cl: { e: [258, 380, 158, 66] }, m: 'cym', pv: [258, 372], dur: 700 }] },
        { id: 'crash',
          z: [{ e: [440, 118, 168, 54], s: 'kit.crash', t: 'クラッシュ', k: 'w' }],
          mv: [{ cl: { e: [440, 118, 172, 58] }, m: 'cym', pv: [440, 112], dur: 1700 }] },
        { id: 'ride',
          z: [{ e: [1272, 165, 202, 86], s: 'kit.ride', t: 'ライド', k: 'k', lp: [1272, 215] }, { e: [1266, 150, 50, 28], s: 'kit.bell', t: 'ベル', k: 'i', m: 'tick' }],
          mv: [{ cl: { e: [1272, 165, 206, 90] }, m: 'cym', pv: [1268, 150], dur: 1100 }] },
      ],
    },

    tabla: {
      img: 'scene_tabla.jpg', cm: 22, // 1cm が何単位か（スティックや手の大きさ）
      items: [
        { id: 'bayan', hd: [500, 260, 250, 150],
          z: [
            { e: [500, 260, 254, 154], s: 'tabla.ge', t: 'ゲ', h: '押したまま上へ＝音程↑', bend: 1, k: 'f', lp: [520, 200] },
            { e: [490, 360, 200, 46], s: 'tabla.ka', t: 'カ', k: 'd' },
          ],
          mv: [{ cl: { r: [205, 100, 600, 720, 60] }, m: 'drum' }] },
        { id: 'dayan', hd: [1125, 245, 176, 100],
          z: rings(1125, 245, 180, 104, [[1, 'tabla.na', 'ナ', { k: 'j', lp: [1278, 250] }], [0.71, 'tabla.tin', 'ティン', { k: 'k', lp: [1210, 300] }], [0.47, 'tabla.tun', 'トゥン', { k: 'l', lp: [1125, 205] }], [0.21, 'tabla.te', 'テ', { k: ';' }]]),
          mv: [{ cl: { r: [900, 140, 450, 690, 60] }, m: 'drum' }] },
      ],
    },

    djembe: {
      img: 'scene_djembe.jpg', cm: 14, // 1cm が何単位か（スティックや手の大きさ）
      items: [
        { id: 'djembe', hd: [448, 200, 236, 120, -3],
          z: rings(448, 200, 244, 126, [[1, 'djembe.slap', 'スラップ'], [0.71, 'djembe.tone', 'トーン'], [0.4, 'djembe.bass', 'ベース']], -3),
          mv: [{ cl: { r: [180, 72, 525, 770, 40] }, m: 'drum' }] },
        { id: 'dunun', hd: [1002, 612, 196, 182, 40],
          z: [
            { e: [1002, 612, 200, 186, 40], s: 'djembe.dunO', t: 'ドゥン', roll: 1, lp: [1002, 540] },
            { e: [1002, 615, 90, 84, 40], s: 'djembe.dunM', t: 'ミュート' },
          ],
          mv: [{ cl: { r: [790, 160, 665, 660, 40] }, m: 'drum' }] },
        { id: 'bell',
          z: [{ e: [1082, 312, 112, 58, -25], s: 'djembe.bell', t: 'ベル' }],
          mv: [{ cl: { e: [1082, 310, 120, 66, -25] }, m: 'bump', bg: '#2a1a10' }] },
      ],
    },

    timbales: {
      img: 'scene_timbales.jpg', cm: 9, // 1cm が何単位か（スティックや手の大きさ）
      items: [
        { id: 'timbal_hi', hd: [610, 300, 158, 80],
          z: [
            { r: [445, 345, 335, 172, 20], s: 'timb.paila', t: 'パイラ', h: '胴', lp: [610, 460] },
            { e: [610, 300, 172, 94], s: 'timb.hiRim', t: 'リム', lp: [610, 214] },
            { e: [610, 300, 152, 78], s: 'timb.hi', t: 'マッチョ', roll: 1 },
          ],
          mv: [{ cl: { r: [436, 212, 348, 310, 20] }, m: 'drum' }] },
        { id: 'timbal_lo', hd: [998, 300, 165, 83],
          z: [
            { r: [825, 345, 345, 175, 20], s: 'timb.paila', t: 'パイラ', h: '胴', lp: [998, 460] },
            { e: [998, 300, 180, 96], s: 'timb.loRim', t: 'リム', lp: [998, 212] },
            { e: [998, 300, 160, 80], s: 'timb.lo', t: 'エンブラ', roll: 1 },
          ],
          mv: [{ cl: { r: [820, 210, 358, 312, 20] }, m: 'drum' }] },
        { id: 'bellL',
          z: [{ r: [590, 70, 205, 115, 10], s: 'timb.bellL', t: 'カウベル低' }],
          mv: [{ cl: { r: [592, 72, 200, 110, 10] }, m: 'bump', bg: '#121212' }] },
        { id: 'bellH',
          z: [{ r: [810, 136, 158, 70, 10], s: 'timb.bellH', t: 'カウベル高', lp: [890, 120] }],
          mv: [{ cl: { r: [812, 138, 152, 64, 10] }, m: 'bump', bg: '#121212' }] },
      ],
    },

    conga: {
      img: 'scene_conga.jpg', cm: 9, // 1cm が何単位か（スティックや手の大きさ）
      items: [
        { id: 'quinto', hd: [462, 190, 128, 68],
          z: rings(462, 190, 138, 76, [[1, 'conga.qS', 'スラップ'], [0.74, 'conga.qO', 'オープン'], [0.36, 'conga.qB', 'ベース']]),
          mv: [{ cl: { r: [318, 114, 300, 530, 40] }, m: 'drum' }] },
        { id: 'conga', hd: [800, 135, 135, 70],
          z: rings(800, 135, 144, 78, [[1, 'conga.cS', 'スラップ'], [0.74, 'conga.cO', 'オープン'], [0.36, 'conga.cB', 'ベース']]),
          mv: [{ cl: { r: [645, 56, 305, 536, 40] }, m: 'drum' }] },
        { id: 'tumba', hd: [1158, 146, 150, 72],
          z: rings(1158, 146, 158, 80, [[1, 'conga.tS', 'スラップ'], [0.74, 'conga.tO', 'オープン'], [0.36, 'conga.tB', 'ベース']]),
          mv: [{ cl: { r: [985, 68, 346, 572, 40] }, m: 'drum' }] },
        { id: 'bongoM', hd: [678, 670, 100, 62],
          z: rings(678, 670, 108, 70, [[1, 'bongo.mS', 'スラップ'], [0.6, 'bongo.mO', 'マッチョ']]),
          mv: [{ cl: { r: [565, 598, 226, 244, 30] }, m: 'drum' }] },
        { id: 'bongoH', hd: [920, 668, 112, 70],
          z: rings(920, 668, 120, 77, [[1, 'bongo.hS', 'スラップ'], [0.6, 'bongo.hO', 'エンブラ']]),
          mv: [{ cl: { r: [800, 588, 240, 254, 30] }, m: 'drum' }] },
      ],
    },

    cajon: {
      img: 'scene_cajon.jpg', cm: 14, // 1cm が何単位か（スティックや手の大きさ）
      items: [
        { id: 'cajon', hd: [800, 500, 225, 225],
          z: [
            { r: [560, 60, 490, 270], s: 'cajon.slap', t: 'スラップ', h: '上のふち', k: 'j', lp: [800, 255] },
            { r: [575, 330, 450, 370], s: 'cajon.bass', t: 'ベース', h: '真ん中', k: 'f' },
            { r: [575, 700, 450, 140], s: 'cajon.ghost', t: 'ゴースト', h: '軽く', k: 'v' },
          ],
          mv: [{ cl: { r: [538, 60, 528, 785, 16] }, m: 'drum' }] },
      ],
    },

    wa: {
      img: 'scene_wa.jpg', cm: 6.5, // 1cm が何単位か（スティックや手の大きさ）
      items: [
        { id: 'odaiko', hd: [476, 304, 176, 214, 8],
          z: [
            { e: [455, 302, 206, 250, 8], s: 'wa.odaikoFuchi', t: 'ふち（カッ）', lp: [430, 75] },
            ...rings(476, 304, 180, 216, [[1, 'wa.odaikoEdge', 'はし', { roll: 1 }], [0.52, 'wa.odaiko', 'ドーン', { roll: 1 }]], 8),
          ],
          mv: [{ cl: { r: [100, 68, 600, 510, 60] }, m: 'drum' }] },
        { id: 'nagado', hd: [872, 336, 145, 87],
          z: rings(872, 340, 164, 108, [[1, 'wa.nagadoFuchi', 'カッ'], [0.86, 'wa.nagadoEdge', 'ドコ', { roll: 1 }], [0.45, 'wa.nagado', 'ドン', { roll: 1 }]]),
          mv: [{ cl: { r: [700, 240, 362, 420, 40] }, m: 'drum' }] },
        { id: 'kane',
          z: [{ e: [1226, 312, 82, 72], s: 'wa.kane', t: 'チン', lp: [1226, 262] }, { e: [1222, 315, 34, 30], s: 'wa.kaneMute', t: 'チキ', m: 'tick' }],
          mv: [{ cl: { e: [1226, 312, 86, 76] }, m: 'swing', pv: [1245, 150] }] },
        { id: 'shime', hd: [1282, 542, 122, 82],
          z: rings(1282, 544, 166, 113, [[1, 'wa.shimeFuchi', 'カッ'], [0.74, 'wa.shime', 'テン', { h: '長押しでロール', roll: 1 }]]),
          mv: [{ cl: { r: [1108, 432, 350, 322, 30] }, m: 'drum' }] },
      ],
    },

    perc: {
      img: 'scene_perc.jpg', cm: 11, // 1cm が何単位か（スティックや手の大きさ）
      items: [
        { id: 'triangle',
          z: [
            { pt: '305,130 170,308 412,308', s: 'perc.tri', t: 'チーン', h: '長押しでトレモロ', roll: 1, lp: [300, 260] },
            { pt: '356,176 390,160 484,288 452,306', s: 'perc.triMute', t: 'ミュート', lp: [470, 330], m: 'tick' },
          ],
          mv: [{ cl: { pt: '305,112 168,312 418,312' }, m: 'swing', pv: [305, 122], bg: cloth }] },
        { id: 'tamb',
          z: [{ e: [662, 210, 148, 102], s: 'perc.tambShake', t: 'シェイク', roll: 1, lp: [662, 125] }, { e: [655, 205, 98, 64], s: 'perc.tambHit', t: 'たたく' }],
          mv: [{ cl: { e: [662, 210, 152, 106] }, m: 'shake', bg: cloth }] },
        { id: 'cowbell',
          z: [{ r: [860, 128, 175, 180, 10], s: 'perc.cowbell', t: 'カウベル' }, { r: [1035, 128, 70, 130, 10], s: 'perc.cowbellM', t: 'ミュート', m: 'tick' }],
          mv: [{ cl: { r: [860, 128, 245, 182, 10] }, m: 'bump', bg: cloth }] },
        { id: 'agogo',
          z: [{ e: [1200, 218, 60, 62], s: 'perc.agogoLo', t: '低' }, { e: [1284, 256, 56, 56], s: 'perc.agogoHi', t: '高' }],
          mv: [{ cl: { r: [1142, 128, 268, 184, 20] }, m: 'shake', bg: cloth }] },
        { id: 'claves',
          z: [{ pt: '186,470 458,350 532,398 258,548', s: 'perc.claves', t: 'クラベス' }],
          mv: [{ cl: { pt: '186,470 458,350 532,398 258,548' }, m: 'shake', bg: cloth }] },
        { id: 'woodblock',
          z: [
            { pt: '612,425 812,330 864,378 864,425 668,515 612,480', s: 'perc.wbHi', t: '高', lp: [720, 430] },
            { pt: '744,458 940,370 984,412 984,462 790,550 744,514', s: 'perc.wbLo', t: '低', lp: [880, 470] },
          ],
          mv: [{ cl: { pt: '612,425 812,330 864,378 864,425 984,412 984,462 790,550 744,514 668,515 612,480' }, m: 'bump', bg: cloth }] },
        { id: 'guiro',
          z: [
            { e: [1232, 432, 138, 80, -22], s: 'perc.guiroTick', t: 'なぞる', scrape: 1 },
            { pt: '1212,542 1388,428 1408,446 1234,560', s: 'perc.guiroLong', t: 'ジャー', lp: [1350, 540] },
          ],
          mv: [{ cl: { e: [1232, 432, 140, 82, -22] }, m: 'shake', bg: cloth }] },
        { id: 'shaker',
          z: [{ e: [268, 695, 148, 66, -22], s: ['perc.shakeA', 'perc.shakeB'], t: 'シェイカー', h: '長押しで振り続ける', roll: 1 }],
          mv: [{ cl: { e: [268, 695, 152, 70, -22] }, m: 'shake', bg: cloth }] },
        { id: 'hyoshigi',
          z: [{ pt: '478,712 722,580 790,640 540,780', s: 'perc.hyoshigi', t: '拍子木' }],
          mv: [{ cl: { pt: '478,712 722,580 790,640 540,780' }, m: 'shake', bg: cloth }] },
        { id: 'gong',
          z: [
            { r: [862, 566, 226, 34], s: 'perc.gongMute', t: '止める', lp: [975, 555] },
            { e: [968, 683, 60, 60], s: 'perc.gongEdge', t: 'ふち', roll: 1, lp: [968, 640] },
            { e: [968, 683, 24, 24], s: 'perc.gong', t: 'ゴーン', roll: 1 },
          ],
          mv: [{ cl: { e: [968, 683, 62, 64] }, m: 'swing', pv: [968, 612], bg: '#17140f' }] },
        { id: 'chimes',
          z: [{ r: [1188, 604, 284, 182], s: 'perc.chimes', t: 'ウィンドチャイム', h: 'さわる', lp: [1330, 800] }],
          mv: [{ cl: { r: [1205, 642, 262, 146] }, m: 'chime', pv: [1335, 642] }] },
      ],
    },
  };

  // ── 鍵盤・チューブ・カリンバ（形は scenes-kb.js、音の作り方は pages2.js と同じ） ──
  const K = window.KBN;
  const cen = pt => { const p = pt.split(/[\s,]+/).map(Number); let x = 0, y = 0; for (let n = 0; n < p.length; n += 2) { x += p[n]; y += p[n + 1]; } return [x / (p.length / 2), y / (p.length / 2)]; };
  const top = pt => { const p = pt.split(/[\s,]+/).map(Number); return [(p[0] + p[2]) / 2, Math.min(p[1], p[3])]; };
  const panX = x => +((x / 1600 - 0.5) * 1.1).toFixed(2);
  // 1本ぶん（音 m の鍵盤）
  function bar(id, sp, pt, m, mv) {
    const s = K.note(sp.prefix, sp.samples, m, sp.meta), nm = K.nameOf(m), rel = m - K.midi(sp.keyC || 'C4');
    const k = (rel >= 0 && rel <= 12 && K.LOWK[rel]) || (rel >= 12 && rel <= 28 && K.HIK[rel - 12]) || null;
    const z = { pt, s, gliss: 1, roll: 1, pan: panX(cen(pt)[0]) };
    if (!nm.includes('#')) z.t = K.DOREMI[nm[0]];
    if (k) z.k = k; else z.nok = 1;
    const m2 = mv === 'swing' ? { cl: { pt }, m: 'swing', pv: top(pt) } : { cl: { pt }, m: 'bump' };
    return { id: `${id}_${nm}`, z: [z], mv: [m2] };
  }
  // 手前の列＝白鍵（start から順に）、奥の列＝黒鍵（順に）
  function kbScene(id, img, cm, start, mv) {
    const sp = K.SPEC[id], P = KB_POLY[id], nat = [], acc = [];
    for (let m = K.midi(start); nat.length < P.f.length || acc.length < P.b.length; m++) {
      const isAcc = K.nameOf(m).includes('#');
      if (isAcc && acc.length < P.b.length) acc.push(m);
      if (!isAcc && nat.length < P.f.length) nat.push(m);
    }
    return { img, cm, items: [...P.f.map((pt, i) => bar(id, sp, pt, nat[i], mv)), ...P.b.map((pt, i) => bar(id, sp, pt, acc[i], mv))] };
  }
  S.mar = kbScene('mar', 'scene_mar.jpg', 7, 'A2');
  S.xyl = kbScene('xyl', 'scene_xyl.jpg', 8, 'C4');
  S.vib = kbScene('vib', 'scene_vib.jpg', 8, 'C3');
  S.glk = kbScene('glk', 'scene_glk.jpg', 9, 'G4');
  S.bal = kbScene('bal', 'scene_bal.jpg', 13, 'C4');
  S.tb = kbScene('tb', 'scene_tb.jpg', 7, 'C4', 'swing');
  {
    const order = ['D6', 'B5', 'G5', 'E5', 'C5', 'A4', 'F4', 'D4', 'C4', 'E4', 'G4', 'B4', 'D5', 'F5', 'A5', 'C6', 'E6'];
    const keys = 'asdfghjkl;qwertyu'.split('');
    S.kal = { img: 'scene_kal.jpg', cm: 18, items: KB_POLY.kal.f.map((pt, i) => {
      const m = K.midi(order[i]);
      return { id: `kal${i}`, z: [{ pt, s: K.note('kal', K.KAL, m, { rv: 0.25 }), t: K.DOREMI[order[i][0]], k: keys[i], gliss: 1, pan: panX(cen(pt)[0]) * 0.8 }],
        mv: [{ cl: { pt }, m: 'bump' }] };
    }) };
  }

  // ── ティンパニ（左から 32・29・26・23インチ） ──
  const kettle = (n, name, x, y, rx, ry, rot) => ({ id: `timp${n}`, hd: [x, y, rx, ry, rot],
    z: [{ e: [x, y, rx * 1.03, ry * 1.06, rot], s: `timp.${n}`, t: name, h: '上へなぞると音が上がる', roll: 1, bend: 1, lp: [x, y + ry * 0.45] }],
    mv: [{ cl: { e: [x, y, rx * 1.04, ry * 1.08, rot] }, m: 'drum' }] });
  S.timp = { img: 'scene_timp.jpg', cm: 4.6, items: [
    kettle(1, '32インチ', 280, 357, 216, 100, -6),
    kettle(2, '29インチ', 668, 245, 168, 79, 0),
    kettle(3, '26インチ', 1035, 258, 159, 72, 0),
    kettle(5, '23インチ', 1360, 383, 165, 82, 4),
  ] };

  // ── 大太鼓・小太鼓・シンバル（オーケストラ） ──
  S.orch = { img: 'scene_orch.jpg', cm: 3.6, items: [
    { id: 'bd', hd: [567, 378, 218, 274, 7],
      z: rings(567, 378, 218, 274, [[1, 'orch.bdMute', 'ミュート', { lp: [567, 118] }], [0.92, 'orch.bdEdge', 'はし', { roll: 1, lp: [567, 175] }], [0.55, 'orch.bd', 'まんなか', { h: '長押しでロール', roll: 1 }]], 7),
      mv: [{ cl: { e: [567, 378, 222, 280, 7] }, m: 'drum' }] },
    { id: 'sn', hd: [1060, 490, 168, 88],
      z: rings(1060, 490, 178, 98, [[1, 'orch.snRim', 'リム', { lp: [1060, 404] }], [0.94, 'orch.sn', '小太鼓', { h: '長押しでロール', roll: 1 }]]),
      mv: [{ cl: { e: [1060, 492, 182, 104] }, m: 'drum' }] },
    { id: 'cymL',
      z: [{ e: [1048, 210, 150, 80], s: 'orch.cym', t: 'ジャーン' }, { e: [1048, 210, 34, 22], s: 'orch.cymMute', t: '止める', lp: [1048, 252] }],
      mv: [{ cl: { e: [1048, 210, 154, 84] }, m: 'cym', pv: [1048, 205], dur: 1600 }] },
    { id: 'cymR',
      z: [{ e: [1300, 265, 170, 88], s: 'orch.cym', t: 'ジャーン' }],
      mv: [{ cl: { e: [1300, 265, 174, 92] }, m: 'cym', pv: [1300, 260], dur: 1600 }] },
  ] };

  // ── フレームドラム・スリットドラム・タンバリン・ダラブッカ ──
  S.world = { img: 'scene_world.jpg', cm: 4.4, items: [
    { id: 'frameL', hd: [372, 455, 262, 170],
      z: rings(372, 455, 262, 170, [[1, 'fd.Lm', 'ふち（ミュート）', { lp: [372, 318] }], [0.74, 'fd.L', 'ドン', { roll: 1 }]]),
      mv: [{ cl: { e: [372, 470, 270, 190] }, m: 'drum' }] },
    { id: 'slit',
      z: [{ pt: '575,195 690,105 887,160 787,247', s: 'slit.lo', t: '低', roll: 1 }, { pt: '787,247 887,160 1085,215 1000,300', s: 'slit.hi', t: '高', roll: 1 }],
      mv: [{ cl: { pt: '570,190 690,100 1090,210 1090,440 580,410' }, m: 'bump' }] },
    { id: 'frameS', hd: [862, 595, 182, 120],
      z: [...rings(862, 595, 182, 120, [[1, 'fd.Sm', 'ふち', { lp: [862, 500] }], [0.66, 'fd.S', 'ドン', { roll: 1 }]]),
        { e: [790, 772, 70, 36], s: 'perc.tambHit', t: 'シャン', nok: 0 }],
      mv: [{ cl: { e: [862, 640, 200, 175] }, m: 'shake' }] },
    { id: 'darbuka', hd: [1312, 218, 178, 82, 2],
      z: rings(1312, 218, 178, 82, [[1, 'dar.tek', 'テク', { h: 'ふち', roll: 1, lp: [1312, 150] }], [0.66, 'dar.pa', 'パ', { h: 'はじく' }], [0.3, 'dar.doum', 'ドゥム']], 2),
      mv: [{ cl: { e: [1312, 400, 200, 300] }, m: 'drum' }] },
  ] };

  // ── 小物2（テーブルに並べた11種） ──
  S.perc2 = { img: 'scene_perc2.jpg', cm: 4.2, items: [
    { id: 'cast', z: [{ e: [348, 212, 112, 66], s: 'p2.cast', t: 'カスタネット', roll: 1 }], mv: [{ cl: { e: [348, 205, 120, 80] }, m: 'shake' }] },
    { id: 'mara',
      z: [{ r: [552, 104, 96, 214], s: 'p2.mara', t: '左', roll: 1, h: '長押しで振り続ける', lp: [610, 170] }, { r: [648, 104, 104, 214], s: 'p2.mara2', t: '右', roll: 1, lp: [690, 170] }],
      mv: [{ cl: { r: [552, 104, 200, 214] }, m: 'shake' }] },
    { id: 'cabasa',
      z: [{ e: [948, 152, 70, 55], s: 'p2.cabRub', t: 'こする', scrape: 1, h: 'なぞる' }, { r: [915, 205, 66, 112], s: 'p2.cabHit', t: 'たたく', lp: [948, 270] }],
      mv: [{ cl: { r: [875, 92, 146, 228] }, m: 'shake' }] },
    { id: 'sleigh',
      z: [{ pt: '1112,150 1150,120 1290,200 1262,262', s: 'p2.sleighShake', t: 'シャン', roll: 1, h: '長押しで振る' }, { pt: '1262,232 1290,212 1400,272 1386,296', s: 'p2.sleighHit', t: 'たたく', lp: [1340, 300] }],
      mv: [{ cl: { pt: '1105,140 1150,110 1405,265 1390,300 1250,270' }, m: 'shake' }] },
    { id: 'vslap',
      z: [{ c: [378, 360, 34], s: 'p2.vslap', t: 'カーッ' }, { pt: '268,440 410,420 428,490 280,510', s: 'p2.vslap' }],
      mv: [{ cl: { pt: '138,470 340,350 420,325 420,515 270,515 150,515' }, m: 'shake' }] },
    { id: 'ratchet',
      z: [{ r: [570, 358, 186, 80], s: 'p2.ratchetTick', t: 'まわす', scrape: 1, h: 'なぞる' }, { r: [484, 438, 272, 80], s: 'p2.ratchet', t: 'ガラガラ' }],
      mv: [{ cl: { r: [482, 356, 276, 164] }, m: 'shake' }] },
    { id: 'slap', z: [{ pt: '836,368 868,344 1144,488 1100,552', s: 'p2.slap', t: 'パシッ' }], mv: [{ cl: { pt: '830,360 870,336 1150,485 1100,560' }, m: 'shake' }] },
    { id: 'brake', z: [{ e: [1300, 436, 138, 114], s: 'p2.brake', t: 'カーン' }], mv: [{ cl: { e: [1302, 440, 142, 120] }, m: 'bump' }] },
    { id: 'btree', z: [{ pt: '296,660 560,578 584,620 330,760', s: 'p2.btree', t: 'シャラララ', h: 'さわる' }], mv: [{ cl: { pt: '290,650 560,570 590,625 330,770' }, m: 'chime', pv: [570, 595] }] },
    { id: 'flex', z: [{ pt: '640,780 800,652 980,780 972,800 640,800', s: 'p2.flex', t: 'ビヨーン' }, { r: [740, 566, 140, 30], s: 'p2.flex' }],
      mv: [{ cl: { r: [630, 560, 345, 245] }, m: 'shake' }] },
    { id: 'anvil', z: [{ pt: '1050,638 1150,604 1316,608 1316,680 1290,770 1120,770 1120,660', s: 'p2.anvil', t: 'カーン' }], mv: [{ cl: { r: [1045, 600, 280, 172] }, m: 'bump' }] },
  ] };

  // ── サンバ ──
  S.samba = { img: 'scene_samba.jpg', cm: 3.2, items: [
    { id: 'surdo1', hd: [272, 336, 180, 96, 3],
      z: rings(272, 336, 186, 102, [[1, 'sb.surdo1M', 'ミュート', { h: 'ふち', lp: [272, 252] }], [0.8, 'sb.surdo1', 'ドン', { roll: 1 }]], 3),
      mv: [{ cl: { pt: '86,330 150,262 300,232 440,262 458,330 450,640 380,690 200,690 110,620' }, m: 'drum' }] },
    { id: 'surdo2', hd: [596, 448, 156, 86],
      z: rings(596, 448, 162, 92, [[1, 'sb.surdo2M', 'ミュート', { h: 'ふち', lp: [596, 374] }], [0.8, 'sb.surdo2', 'ドン', { roll: 1 }]]),
      mv: [{ cl: { pt: '432,448 470,380 596,356 720,380 760,448 752,760 690,790 500,790 440,740' }, m: 'drum' }] },
    { id: 'caixa', hd: [908, 452, 128, 74],
      z: rings(908, 452, 136, 82, [[1, 'sb.caixaRim', 'リム', { lp: [908, 386] }], [0.9, 'sb.caixa', 'タッ', { h: '長押しでロール', roll: 1 }]]),
      mv: [{ cl: { pt: '776,452 800,396 908,372 1016,396 1046,452 1040,560 1000,600 820,600 780,560' }, m: 'drum' }] },
    { id: 'repi', hd: [1126, 564, 104, 60],
      z: rings(1126, 564, 112, 68, [[1, 'sb.repiRim', 'リム', { lp: [1126, 508] }], [0.88, 'sb.repi', 'カーン', { roll: 1, lp: [1126, 540] }], [0.33, 'sb.repiSlap', '手']]),
      mv: [{ cl: { pt: '1012,564 1040,512 1126,494 1212,512 1240,564 1230,740 1190,770 1060,770 1020,740' }, m: 'drum' }] },
    { id: 'cuica', hd: [728, 160, 74, 42],
      z: [{ e: [728, 148, 80, 30], s: 'sb.cuicaHi', t: 'ウィッ', h: '上へなぞる', bend: 1, lp: [728, 135] }, { e: [728, 178, 80, 26], s: 'sb.cuicaLo', t: 'ウォッ', bend: 1, lp: [728, 185] },
        { r: [660, 200, 136, 140], s: 'sb.cuicaLo', nok: 1 }],
      mv: [{ cl: { r: [650, 110, 160, 245] }, m: 'shake' }] },
    { id: 'pand', hd: [996, 256, 104, 58],
      z: rings(996, 258, 116, 70, [[1, 'sb.pandShake', 'シャラ', { roll: 1, lp: [996, 196] }], [0.88, 'sb.pandG', 'ドン', { also: 'sb.pandJ', alsoV: 0.45, lp: [996, 230] }], [0.38, 'sb.pandT', 'パン', { also: 'sb.pandJ', alsoV: 0.6 }]]),
      mv: [{ cl: { e: [996, 262, 122, 82] }, m: 'shake' }] },
    { id: 'tamb', hd: [1244, 298, 74, 40],
      z: rings(1244, 298, 80, 46, [[1, 'sb.tambM', 'ミュート', { lp: [1244, 260] }], [0.62, 'sb.tamb', 'タン']]),
      mv: [{ cl: { e: [1244, 305, 86, 58] }, m: 'shake' }] },
    { id: 'agogo',
      z: [{ pt: '1078,430 1150,382 1166,410 1124,460 1090,458', s: 'perc.agogoLo', t: '低', lp: [1118, 430] }, { pt: '1150,374 1210,370 1222,400 1180,420 1162,404', s: 'perc.agogoHi', t: '高', lp: [1190, 392] }],
      mv: [{ cl: { pt: '1030,350 1225,365 1225,425 1130,465 1075,460' }, m: 'shake' }] },
    { id: 'ganza',
      z: [{ pt: '1272,486 1290,456 1516,530 1500,566', s: ['sb.ganzaA', 'sb.ganzaB'], t: 'シャカ', h: '長押しで振る', roll: 1 }],
      mv: [{ cl: { pt: '1265,486 1288,450 1522,528 1504,572' }, m: 'shake' }] },
    { id: 'reco',
      z: [{ pt: '1260,690 1410,580 1438,610 1290,715', s: 'sb.recoTick', t: 'なぞる', scrape: 1 }, { pt: '1340,760 1420,670 1435,678 1355,770', s: 'sb.reco', t: 'ジャッ', lp: [1388, 720] }],
      mv: [{ cl: { pt: '1255,690 1410,575 1442,610 1290,720' }, m: 'shake' }] },
    { id: 'apito',
      z: [{ e: [1428, 772, 46, 26], s: 'sb.apito', t: 'ピッ' }, { e: [1475, 730, 40, 34], s: 'sb.apitoL', t: 'ピー', lp: [1478, 712] }],
      mv: [{ cl: { e: [1430, 770, 50, 30] }, m: 'bump' }] },
  ] };

  return S;
})();
