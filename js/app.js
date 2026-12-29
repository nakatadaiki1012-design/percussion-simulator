'use strict';
{
  const svg = document.getElementById('stage');
  const wrap = document.getElementById('wrap');
  const tabsEl = document.getElementById('tabs');
  const hint = document.getElementById('hint');
  const NS = 'http://www.w3.org/2000/svg';

  // ── 設定（端末に保存） ──
  const st = { vel: 0.8, volume: 0.9, reverb: 0.35, rate: 16, roll: true, rollSync: 'free', kit: '', labels: true, tools: true, pads: true };
  try { Object.assign(st, JSON.parse(localStorage.getItem('perc-settings') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('perc-settings', JSON.stringify(st)); } catch (e) {} };
  Engine.st.volume = st.volume; Engine.st.reverb = st.reverb; Engine.st.stable = !!st.stable;

  let page = PAGES[0], mode = 'L', built = [], keymap = new Map();
  let items = [], scene = null; // 今の画面で叩けるもの（絵の楽器 or 写真の楽器）
  const sceneImg = new Map();     // 写真ファイル名 -> 'ok' | 'ng' | Promise
  function loadScene(f) {
    if (!sceneImg.has(f)) {
      sceneImg.set(f, new Promise(res => {
        const im = new Image();
        im.onload = () => { sceneImg.set(f, 'ok'); res(); };
        im.onerror = () => { sceneImg.set(f, 'ng'); res(); };
        im.src = 'images/' + f;
      }));
    }
    return sceneImg.get(f);
  }
  const imgState = new Map(); // ファイル名 -> Promise<boolean>
  const hover = matchMedia('(hover:hover) and (pointer:fine)').matches;

  // ── タブ ──
  tabsEl.innerHTML = PAGES.map(p => `<button data-id="${p.id}">${p.name}</button>`).join('');
  tabsEl.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) { Engine.unlock(); location.hash = b.dataset.id; }
  });

  function pageFromHash() {
    const id = location.hash.slice(1);
    return PAGES.find(p => p.id === id) || PAGES[0];
  }
  addEventListener('hashchange', () => { page = pageFromHash(); build(); preloadAll(); });

  // ── 画面を組み立てる ──
  const sounds = z => (Array.isArray(z.s) ? z.s : [z.s]);
  function zoneShape(z) {
    if (z.c) return `<circle cx="${z.c[0]}" cy="${z.c[1]}" r="${z.c[2]}"`;
    if (z.e) return `<ellipse cx="${z.e[0]}" cy="${z.e[1]}" rx="${z.e[2]}" ry="${z.e[3]}"${z.e[4] ? ` transform="rotate(${z.e[4]} ${z.e[0]} ${z.e[1]})"` : ''}`;
    if (z.r) return `<rect x="${z.r[0]}" y="${z.r[1]}" width="${z.r[2]}" height="${z.r[3]}" rx="${z.r[4] || 0}"`;
    if (z.d) return `<path d="${z.d}"`;
    if (z.pt) return `<polygon points="${z.pt}"`;
  }
  function zoneCenter(z) {
    if (z.lp) return z.lp;
    if (z.c) return z.ring ? [z.c[0], z.c[1] - (z.c[2] + z.ring) / 2] : [z.c[0], z.c[1]];
    if (z.e) return [z.e[0], z.e[1]];
    if (z.r) return [z.r[0] + z.r[2] / 2, z.r[1] + z.r[3] / 2];
    if (z.pt) return centerOf(z);
    return [0, 0];
  }

  function build() {
    const kb = document.getElementById('kitSel');
    if (kb) kb.hidden = !/^(kit|fort)$/.test(page.id);
    if (typeof DRUMMER !== 'undefined') DRUMMER.setPage(page.id);
    const r = wrap.getBoundingClientRect();
    mode = r.width / Math.max(1, r.height) >= 1.02 ? 'L' : 'P';
    [...act.keys()].forEach(up);
    [...tabsEl.children].forEach(b => b.setAttribute('aria-current', String(b.dataset.id === page.id)));
    const sc = typeof SCENES !== 'undefined' && SCENES[page.id];
    if (sc) { // 縦画面でも写真のまま（上下の余白で調整）
      const stt = loadScene(sc.img);
      if (stt === 'ok') { buildScene(sc, r); buildPads(); return; }
      if (stt !== 'ng') {
        const thisPage = page;
        svg.setAttribute('viewBox', '0 0 1600 900');
        svg.innerHTML = '<text x="800" y="450" fill="#8a7f72" font-size="34" text-anchor="middle">読み込み中…</text>';
        items = []; built = []; scene = null; buildPads();
        stt.then(() => { if (page === thisPage) build(); });
        return;
      }
    }
    buildArt(r);
    buildPads();
  }

  function buildArt(r) {
    scene = null; items = page.pieces;
    const [W, H] = mode === 'L' ? [1600, 900] : [900, 1400];
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pxPerUnit = Math.min(r.width / W, r.height / H) || 0.5;
    const cur = tabsEl.querySelector('[aria-current=true]');
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    const [c1, c2, rug] = page.bg;
    let h = ART.DEFS.replace('</defs>', `${TOOLS.DEFS}<linearGradient id="gBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>`);
    h += `<rect width="${W}" height="${H}" fill="url(#gBg)"/>`;
    h += `<ellipse cx="${W / 2}" cy="${H * 0.55}" rx="${W * 0.46}" ry="${H * 0.4}" fill="${rug}" opacity=".35"/>`;
    h += `<ellipse cx="${W / 2}" cy="${H * 0.55}" rx="${W * 0.44}" ry="${H * 0.38}" fill="none" stroke="#e8c88a" stroke-opacity=".12" stroke-width="6"/>`;
    h += `<rect width="${W}" height="${H}" fill="url(#gSpot)"/>`;

    keymap = new Map();
    const pool = '1234567890qwertyuiopasdfghjklzxcvnm'.split('').filter(k => !page.pieces.some(p => p.zones.some(z => z.k === k)));
    page.pieces.forEach((pc, i) => {
      const [x, y, s, rot = 0] = pc[mode];
      const fs = Math.max(15, Math.min(34, 13 / (pxPerUnit * s)));
      let zones = '', labels = '';
      pc.zones.forEach((z, j) => {
        const key = z.k || (z.nok ? null : pool.shift());
        if (key) keymap.set(key, [i, j]);
        z._key = key;
        zones += `${zoneShape(z)} class="z" data-i="${i}" data-j="${j}"/>`;
        if (z.t) {
          const [lx, ly] = zoneCenter(z);
          labels += `<g transform="translate(${ART.f(lx)} ${ART.f(ly)})${rot ? ` rotate(${-rot})` : ''}"><text font-size="${ART.f(fs)}" stroke-width="${ART.f(fs / 4)}">${z.t}</text>`;
          let dy = fs * 1.05;
          if (z.sw) { labels += `<text class="tn" data-sw="${z.sw}" y="${ART.f(dy + fs * 0.25)}" font-size="${ART.f(fs * 1.1)}" stroke-width="${ART.f(fs / 3.5)}">${swOn(z.sw) ? 'ON' : 'OFF'}</text>`; dy += fs * 1.5; }
          if (z.h) { labels += `<text class="h" y="${ART.f(dy)}" font-size="${ART.f(fs * 0.72)}" stroke-width="${ART.f(fs / 5)}">${z.h}</text>`; dy += fs * 0.85; }
          if (hover && key) labels += `<text class="kb" y="${ART.f(dy)}" font-size="${ART.f(fs * 0.72)}" stroke-width="${ART.f(fs / 5)}">[${key === ' ' ? 'Space' : key.toUpperCase()}]</text>`;
          labels += '</g>';
        }
      });
      h += `<g class="piece${pc.anim === 'swing' ? ' swing' : ''}" data-i="${i}" transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''} scale(${s})"><g class="art">${pc.art}</g><g class="zones">${zones}</g><g class="fx"></g><g class="labels">${labels}</g></g>`;
    });
    svg.innerHTML = h;
    svg.classList.toggle('nolab', !st.labels);

    built = [...svg.querySelectorAll('.piece')].map((g, i) => {
      const art = g.querySelector('.art');
      const bb = art.getBBox();
      const sh = document.createElementNS(NS, 'ellipse');
      sh.setAttribute('class', 'shadow');
      sh.setAttribute('cx', bb.x + bb.width / 2 + 10); sh.setAttribute('cy', bb.y + bb.height / 2 + 18);
      sh.setAttribute('rx', bb.width * 0.48); sh.setAttribute('ry', bb.height * 0.48);
      sh.setAttribute('fill', '#000'); sh.setAttribute('opacity', '.55'); sh.setAttribute('filter', 'url(#sh)');
      g.insertBefore(sh, art);
      const pc = page.pieces[i];
      if (pc.img) useImage(pc, art, bb, i);
      return { g, art, fx: g.querySelector('.fx'), zEls: [...g.querySelectorAll('.z')], pc };
    });
    fitView('.piece .art', W, H);
  }

  // ── 無駄な余白を切る：楽器のある範囲が画面いっぱいになるように拡大する ──
  // 写真の楽器全体（叩く場所＋揺れる胴など）の範囲を、写真の座標で求める
  function shapeBox(c) {
    if (c.e) { const [x, y, rx, ry, rot = 0] = c.e, a = rot * Math.PI / 180, w = Math.hypot(rx * Math.cos(a), ry * Math.sin(a)), h = Math.hypot(rx * Math.sin(a), ry * Math.cos(a)); return [x - w, y - h, x + w, y + h]; }
    if (c.c) { const [x, y, r] = c.c; return [x - r, y - r, x + r, y + r]; }
    if (c.r) { const [x, y, w, h] = c.r; return [x, y, x + w, y + h]; }
    if (c.pt) { const p = c.pt.trim().split(/\s+/).map(q => q.split(',').map(Number)); return [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]; }
    return null;
  }
  function sceneBox(sc) {
    let b = [1e9, 1e9, -1e9, -1e9];
    sc.items.forEach(it => [...it.z, ...(it.mv || []).map(m => m.cl)].forEach(c => {
      const q = shapeBox(c); if (q) b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])];
    }));
    return b;
  }
  function fitView(sel, W, H, labelSel, box) {
    const els = svg.querySelectorAll(sel), m = svg.getScreenCTM();
    if (!m || (!els.length && !box)) return;
    const inv = m.inverse();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    if (box) [x0, y0, x1, y1] = [Math.max(0, box[0]), Math.max(0, box[1]), Math.min(W, box[2]), Math.min(H, box[3])];
    else els.forEach(el => {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      [[r.left, r.top], [r.right, r.bottom]].forEach(([cx, cy]) => {
        const p = new DOMPoint(cx, cy).matrixTransform(inv);
        x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
      });
    });
    if (!(x1 > x0 && y1 > y0)) return;
    const rc = wrap.getBoundingClientRect(), ar = rc.width / Math.max(1, rc.height), pad = 0.04;
    let w = (x1 - x0) * (1 + 2 * pad), h = (y1 - y0) * (1 + 2 * pad);
    if (w / h < ar) w = h * ar; else h = w / ar;
    // 楽器は必ず全部見えるようにし、そのうえで空いている所だけを切る
    const fitIn = (c, len, max) => len >= max ? (max - len) / 2 : Math.max(0, Math.min(max - len, c - len / 2));
    const x = fitIn((x0 + x1) / 2, w, W), y = fitIn((y0 + y1) / 2, h, H);
    svg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    // 拡大した分、文字は元の大きさに戻す
    const k = Math.min(w / W, h / H) * (mode === 'P' ? 1.4 : 1); // 縦画面は写真が小さくなるので文字を少し大きく
    if (labelSel && Math.abs(k - 1) > 0.001) svg.querySelectorAll(labelSel).forEach(g => g.setAttribute('transform', `${g.getAttribute('transform')} scale(${k.toFixed(3)})`));
  }

  // ── Gemini などで作った画像があれば絵を差し替える ──
  function useImage(pc, art, bb, i) {
    if (!imgState.has(pc.img)) {
      imgState.set(pc.img, new Promise(res => {
        const im = new Image();
        im.onload = () => res(true); im.onerror = () => res(false);
        im.src = 'images/' + pc.img;
      }));
    }
    const thisPage = page;
    imgState.get(pc.img).then(ok => {
      if (!ok || page !== thisPage || !art.isConnected) return;
      let clip = '';
      if (pc.round) {
        clip = ` clip-path="url(#clip${i})"`;
        art.innerHTML = `<clipPath id="clip${i}"><circle r="${pc.round}"/></clipPath>`;
        const d = pc.round * 2;
        art.innerHTML += `<image href="images/${pc.img}" x="${-pc.round}" y="${-pc.round}" width="${d}" height="${d}" preserveAspectRatio="xMidYMid slice"${clip}/>`;
      } else {
        art.innerHTML = `<image href="images/${pc.img}" x="${bb.x}" y="${bb.y}" width="${bb.width}" height="${bb.height}" preserveAspectRatio="xMidYMid meet"/>`;
      }
    });
  }

  // ── 写真モード：写真の上に叩ける場所と「動く部分」を重ねる ──
  function shapeOf(c, extra) {
    return `${zoneShape(c)}${extra || ''}/>`;
  }
  function buildScene(sc, r) {
    scene = sc;
    const W = 1600, H = 900;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const ppu = Math.min(r.width / W, r.height / H) || 0.5;
    const fs = Math.max(14, Math.min(30, 12.5 / ppu));
    const href = `images/${sc.img}`;
    items = sc.items.map(it => {
      const z0 = it.z[0], c = z0.e || z0.c || (z0.r ? [z0.r[0] + z0.r[2] / 2] : [W / 2]);
      return { zones: it.z, it, pan: ((c[0] / W) - 0.5) * 1.1 };
    });

    let defs = `<defs><radialGradient id="gDip"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset=".55" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`
      + `<radialGradient id="gGlow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
      + `<filter id="pb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>` + TOOLS.DEFS;
    let movers = '', zones = '', labels = '', heads = '';
    keymap = new Map();
    const pool = '1234567890qwertyuiopasdfghjklzxcvnm'.split('').filter(k => !sc.items.some(it => it.z.some(z => z.k === k)));
    sc.items.forEach((it, i) => {
      (it.mv || []).forEach((m, k) => {
        const id = `c${i}_${k}`;
        defs += `<clipPath id="${id}">${shapeOf(m.cl)}</clipPath>`;
        const pv = m.pv || centerOf(m.cl);
        if (m.bg) movers += `<g class="patch" data-i="${i}" data-k="${k}">${shapeOf(m.cl, ` fill="${m.bg}" filter="url(#pb)"`)}</g>`;
        movers += `<g class="mv" data-i="${i}" data-k="${k}" style="transform-origin:${pv[0]}px ${pv[1]}px"><image href="${href}" width="${W}" height="${H}" clip-path="url(#${id})"/></g>`;
      });
      if (it.hd) {
        const [x, y, rx, ry, rot] = it.hd;
        defs += `<clipPath id="h${i}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/></clipPath>`;
        heads += `<g class="hfx" data-i="${i}" clip-path="url(#h${i})"></g>`;
      }
      let zs = '';
      it.z.forEach((z, j) => {
        const key = z.k || (z.nok ? null : pool.shift());
        if (key) keymap.set(key, [i, j]);
        z._key = key;
        zs += `${zoneShape(z)} class="z" data-i="${i}" data-j="${j}"/>`;
        if (z.t) {
          const [lx, ly] = zoneCenter(z);
          labels += `<g transform="translate(${ART.f(lx)} ${ART.f(ly)})"><text font-size="${ART.f(fs)}" stroke-width="${ART.f(fs / 4)}">${z.t}</text>`;
          let dy = fs * 1.05;
          if (z.tune && sc.tune) { scene = sc; labels += `<text class="tn" data-tk="${z.tune}" y="${ART.f(dy + fs * 0.25)}" font-size="${ART.f(fs * 1.25)}" stroke-width="${ART.f(fs / 3.5)}">${noteName(tuneNow(z.tune))}</text>`; dy += fs * 1.6; }
          if (z.sw) { labels += `<text class="tn" data-sw="${z.sw}" y="${ART.f(dy + fs * 0.25)}" font-size="${ART.f(fs * 1.1)}" stroke-width="${ART.f(fs / 3.5)}">${swOn(z.sw) ? 'ON' : 'OFF'}</text>`; dy += fs * 1.5; }
          if (z.h) { labels += `<text class="h" y="${ART.f(dy)}" font-size="${ART.f(fs * 0.72)}" stroke-width="${ART.f(fs / 5)}">${z.h}</text>`; dy += fs * 0.85; }
          if (hover && key) labels += `<text class="kb" y="${ART.f(dy)}" font-size="${ART.f(fs * 0.72)}" stroke-width="${ART.f(fs / 5)}">[${key.toUpperCase()}]</text>`;
          labels += '</g>';
        }
      });
      zones += `<g class="zg" data-i="${i}">${zs}</g>`;
    });
    defs += '</defs>';
    svg.innerHTML = `${defs}<image href="${href}" width="${W}" height="${H}"/><g class="movers">${movers}</g>${heads}<g class="zones">${zones}</g><g class="fx"></g><g class="tools"></g><g class="labels">${labels}</g>`;
    svg.classList.toggle('nolab', !st.labels);

    const fx = svg.querySelector('.fx'), toolsG = svg.querySelector('.tools');
    built = sc.items.map((it, i) => ({
      g: svg.querySelector(`.zg[data-i="${i}"]`),
      zEls: [...svg.querySelectorAll(`.z[data-i="${i}"]`)],
      hfx: svg.querySelector(`.hfx[data-i="${i}"]`),
      fx, toolsG,
      mv: (it.mv || []).map((m, k) => ({ m, el: svg.querySelector(`.mv[data-i="${i}"][data-k="${k}"]`), bg: svg.querySelector(`.patch[data-i="${i}"][data-k="${k}"]`) })),
      it,
    }));
    fitView('.zones .z', W, H, '.labels > g', sceneBox(sc));
  }
  function centerOf(c) {
    if (c.e) return [c.e[0], c.e[1]];
    if (c.c) return [c.c[0], c.c[1]];
    if (c.r) return [c.r[0] + c.r[2] / 2, c.r[1] + c.r[3] / 2];
    if (c.pt) { const p = c.pt.split(/[\s,]+/).map(Number); let x = 0, y = 0; for (let n = 0; n < p.length; n += 2) { x += p[n]; y += p[n + 1]; } return [x / (p.length / 2), y / (p.length / 2)]; }
    return [800, 450];
  }

  // 動き方（a = 強さ 0〜1、s = 叩いた側 ±1）
  const T = (x, y) => `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
  const MOTION = {
    drum: a => [[{ transform: 'none' }, { transform: `${T(0, 2.4 * a)} scale(${1 + 0.006 * a})`, offset: 0.22 }, { transform: T(0, -0.9 * a), offset: 0.6 }, { transform: 'none' }], 180, 'ease-out'],
    cym: (a, s, m) => {
      const r = 2.8 * a * s, k = 0.12 * a;
      const f = (rr, sx, sy) => ({ transform: `rotate(${rr.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})` });
      return [[f(0, 1.02, 1.01), Object.assign(f(r, 1.03, 1 + k), { offset: 0.1 }), Object.assign(f(-0.6 * r, 1.02, 1 + 0.2 * k), { offset: 0.3 }),
        Object.assign(f(0.35 * r, 1.015, 1 + 0.55 * k), { offset: 0.5 }), Object.assign(f(-0.15 * r, 1.008, 1 + 0.15 * k), { offset: 0.74 }), f(0, 1, 1)],
        (m.dur || 1000) * (0.55 + 0.45 * a), 'cubic-bezier(.2,.6,.3,1)'];
    },
    swing: (a, s) => {
      const r = 4 * a * s;
      return [[0, r, -0.7 * r, 0.45 * r, -0.25 * r, 0.1 * r, 0].map((v, n, arr) => ({ transform: `rotate(${v.toFixed(2)}deg)`, offset: n / (arr.length - 1) })), 1800, 'ease-out'];
    },
    shake: a => [[{ transform: 'none' }, { transform: T(-7 * a, 2 * a), offset: 0.2 }, { transform: T(6 * a, -2 * a), offset: 0.45 }, { transform: T(-3 * a, 1 * a), offset: 0.7 }, { transform: 'none' }], 230, 'linear'],
    bump: a => [[{ transform: 'none' }, { transform: `${T(0, -5 * a)} scale(${1 + 0.03 * a})`, offset: 0.3 }, { transform: T(0, 1.2 * a), offset: 0.65 }, { transform: 'none' }], 220, 'ease-out'],
    press: a => [[{ transform: 'none' }, { transform: `scale(1,${1 - 0.13 * a})`, offset: 0.3 }, { transform: 'none' }], 240, 'ease-out'],
    beat: a => [[{ transform: 'none' }, { transform: `${T(0, -16 * a)} scale(1,${1 - 0.1 * a})`, offset: 0.35 }, { transform: 'none' }], 220, 'ease-out'],
    drop: a => [[{ transform: 'none' }, { transform: T(0, 6 * a), offset: 0.3 }, { transform: T(0, 6 * a), offset: 0.6 }, { transform: 'none' }], 300, 'ease-out'],
    chime: (a, s) => {
      const r = 7 * a * s;
      return [[0, r, -0.8 * r, 0.6 * r, -0.45 * r, 0.3 * r, -0.15 * r, 0].map((v, n, arr) => ({ transform: `skewX(${v.toFixed(2)}deg)`, offset: n / (arr.length - 1) })), 2400, 'ease-out'];
    },
  };
  // 速い連打や、たくさん同時に叩いたときは、動き（スティックや揺れ）を間引いて画面の処理を軽くする。音には影響しない
  let visT = 0, visN = 0;
  const lastVis = new Map();
  function visBusy(i) {
    const t = performance.now();
    if (t - visT > 100) { visT = t; visN = 0; }
    const lim = Engine.st.stable ? 4 : 7;              // 0.1秒あたりに動かす数の上限
    if (++visN > lim) return true;
    if (t - (lastVis.get(i) || 0) < (Engine.st.stable ? 60 : 35)) return true;   // 同じ楽器を続けて動かしすぎない
    lastVis.set(i, t);
    return false;
  }
  // ループ再生や自動ドラマーが叩いたときの見た目。
  // 「処理落ちしにくくする」がオンなら、楽器やスティックは動かさず、叩いた場所を光らせるだけにする（スマホの負担を減らす）
  function autoVisual(i, j, vel) {
    if (!Engine.st.stable) { (scene ? visualScene : visual)(i, j, null, vel); flashPad(i, j, vel); return; }
    const b = built[i], el = b && b.zEls && b.zEls[j];
    if (el && el.animate) el.animate([{ fillOpacity: 0.2 }, { fillOpacity: 0 }], { duration: 200, easing: 'ease-out' });
  }
  function visualScene(i, j, pt, vel) {
    const b = built[i];
    if (!b) return;
    const z = b.it.z[j], el = b.zEls[j];
    if (el && el.animate) el.animate([{ fillOpacity: 0.16 }, { fillOpacity: 0 }], { duration: 220, easing: 'ease-out' });
    if (reduce || visBusy(i)) return;
    const p = pt || zoneCenter(z);
    const a = Math.max(0.15, Math.min(1, vel)) * (z.m === 'tick' ? 0.35 : 1);
    showTool(z, b.toolsG, p[0], p[1], scene.cm || 8, p[0] < 800, vel);
    b.mv.forEach(({ m, el: mvEl, bg }) => {
      if (!mvEl || !mvEl.animate) return;
      const pv = m.pv || centerOf(m.cl);
      const s = p[0] >= pv[0] ? 1 : -1;
      const [kf, dur, easing] = MOTION[m.m](a, s, m);
      if (mvEl._a) mvEl._a.cancel();
      mvEl.style.visibility = 'visible';
      const an = mvEl.animate(kf, { duration: dur, easing });
      mvEl._a = an;
      an.onfinish = () => { if (mvEl._a === an) { mvEl.style.visibility = 'hidden'; mvEl._a = null; } };
      if (bg) {
        if (bg._a) bg._a.cancel();
        bg._a = bg.animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: dur });
      }
    });
    // 打面：叩いた所が一瞬へこみ、波紋が広がる
    if (b.it.hd && b.hfx && b.hfx.childElementCount < 8) {
      const [, , rx, ry, rot] = b.it.hd;
      const rr = rot ? ` transform="rotate(${rot} ${p[0]} ${p[1]})"` : '';
      const g = document.createElementNS(NS, 'g');
      g.innerHTML = `<g${rr}><ellipse class="dip" cx="${p[0]}" cy="${p[1]}" rx="${rx * 0.5}" ry="${ry * 0.5}" fill="url(#gDip)"/>`
        + `<ellipse class="rip" cx="${p[0]}" cy="${p[1]}" rx="${rx * 0.22}" ry="${ry * 0.22}" stroke-width="3"/>`
        + `<ellipse class="rip" cx="${p[0]}" cy="${p[1]}" rx="${rx * 0.22}" ry="${ry * 0.22}" stroke-width="2"/></g>`;
      b.hfx.appendChild(g);
      const [dip, r1, r2] = g.querySelectorAll('ellipse');
      dip.animate([{ transform: 'scale(.55)', opacity: 0.35 + 0.45 * a }, { transform: 'scale(1.2)', opacity: 0 }], { duration: 260, easing: 'ease-out' });
      r1.animate([{ transform: 'scale(.3)', opacity: 0.2 + 0.45 * a }, { transform: 'scale(3.2)', opacity: 0 }], { duration: 520, easing: 'ease-out' });
      const an = r2.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.2)', opacity: 0.15 + 0.3 * a, offset: 0.2 }, { transform: 'scale(2.4)', opacity: 0 }], { duration: 640, easing: 'ease-out' });
      an.onfinish = () => g.remove();
    } else if (!b.it.hd && b.fx.childElementCount < 8) {
      // 金属・木の楽器：当たった所が一瞬光る
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('r', 30);
      c.setAttribute('fill', 'url(#gGlow)'); c.setAttribute('class', 'glow');
      b.fx.appendChild(c);
      const an = c.animate([{ transform: 'scale(.4)', opacity: 0.25 + 0.5 * a }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 300, easing: 'ease-out' });
      an.onfinish = () => c.remove();
    }
  }

  // ── スティックや手を出す ──
  const ART_CM = { kit: 7, tabla: 15, djembe: 8, timbales: 8, conga: 8.5, cajon: 9, orch: 6.5, wa: 6, perc: 8, timp: 5, mar: 7, xyl: 9, vib: 7, glk: 12, tb: 6, bal: 8, kal: 22, world: 8, perc2: 8 };
  function showTool(z, container, x, y, cm, left, vel) {
    if (!st.tools || reduce) return;
    const kind = TOOLS.kindFor(sounds(z)[0]);
    if (!kind) return;
    // 続けて叩いたら左右の手を交互に
    const now = performance.now();
    if (now - (z._tt || 0) < 260) z._lh = !z._lh; else z._lh = left;
    z._tt = now;
    TOOLS.show(container, kind, x, y, cm, z._lh, vel);
  }

  // ── 一言ヒント ──
  const tipped = new Set();
  function tip(msg) {
    if (tipped.has(msg)) return;
    tipped.add(msg);
    hint.textContent = msg;
    hint.classList.remove('off');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hint.classList.add('off'), 4000);
  }

  // ── 叩いた時の見た目 ──
  const ANIM = {
    pulse: [[{ transform: 'scale(1)' }, { transform: 'scale(.982)' }, { transform: 'scale(1)' }], 130],
    wobble: [[{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(2.2deg) scale(.975,.99)' }, { transform: 'rotate(-1.2deg) scale(.99,.985)' }, { transform: 'rotate(.4deg)' }, { transform: 'rotate(0) scale(1)' }], 650],
    swing: [[{ transform: 'rotate(0)' }, { transform: 'rotate(2.5deg)' }, { transform: 'rotate(-1.5deg)' }, { transform: 'rotate(0)' }], 900],
    still: [[{ opacity: 1 }, { opacity: 1 }], 10],
    shake: [[{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,2px)' }, { transform: 'translate(4px,-2px)' }, { transform: 'translate(0,0)' }], 160],
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function visual(i, j, pt, vel) {
    const b = built[i];
    if (!b) return;
    const el = b.zEls[j];
    if (el && el.animate) el.animate([{ fillOpacity: 0.22 }, { fillOpacity: 0 }], { duration: 240, easing: 'ease-out' });
    if (reduce || visBusy(i)) return;
    const tp = pt || zoneCenter(b.pc.zones[j]);
    showTool(b.pc.zones[j], b.fx, tp[0], tp[1], ART_CM[page.id] || 7, panOf(i) < 0, vel);
    const [kf, dur] = ANIM[b.pc.anim || 'pulse'];
    if (b.art.animate) b.art.animate(kf, { duration: dur, easing: 'ease-out' });
    if (pt && b.fx.querySelectorAll('.rip').length < 6) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', pt[0]); c.setAttribute('cy', pt[1]); c.setAttribute('r', 34);
      c.setAttribute('class', 'rip'); c.setAttribute('stroke-width', 5);
      b.fx.appendChild(c);
      const a = c.animate([{ transform: 'scale(.3)', opacity: 0.25 + 0.5 * vel }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 420, easing: 'ease-out' });
      a.onfinish = () => c.remove();
    }
  }

  // ── 音程を変えられる楽器（ティンパニのペダル） ──
  const TUNE = new Map();          // 'timp1' -> 今の音（MIDI番号）
  const ringing = new Map();       // 'timp1' -> 鳴っている音のリスト
  const NOTE_JA = ['ド', 'ド♯', 'レ', 'レ♯', 'ミ', 'ファ', 'ファ♯', 'ソ', 'ソ♯', 'ラ', 'ラ♯', 'シ'];
  const NOTE_EN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const noteName = m => `${NOTE_JA[m % 12]}（${NOTE_EN[m % 12]}${Math.floor(m / 12) - 1}）`;
  function tuneInfo(tk) { return scene && scene.tune && scene.tune[tk]; }
  function tuneNow(tk) { const t = tuneInfo(tk); if (!TUNE.has(tk) && t) TUNE.set(tk, t.def); return TUNE.get(tk); }
  function setTune(tk, m) {
    const t = tuneInfo(tk); if (!t) return;
    m = Math.max(t.lo, Math.min(t.hi, m));
    if (m === tuneNow(tk)) return;
    TUNE.set(tk, m);
    svg.querySelectorAll(`[data-tk="${tk}"]`).forEach(el => { el.textContent = noteName(m); });
    // 鳴っている音も、ペダルに合わせてなめらかに音程が動く（本物のティンパニと同じ）
    const list = (ringing.get(tk) || []).filter(vc => !vc.dead && Engine.now() - vc.t < 6);
    ringing.set(tk, list);
    list.forEach(vc => Engine.bend(vc, Math.pow(2, (m - vc.tuneAt) / 12), 0.05));
  }

  // ── 外から鳴らす（自動ドラマーなど）：同じ音の場所があれば、そこが叩かれたように動かす ──
  function findZone(sid) {
    for (let i = 0; i < items.length; i++) {
      const zs = items[i].zones || [];
      for (let j = 0; j < zs.length; j++) if ((sounds(zs[j]).includes(sid) || (zs[j].off && zs[j].off.s === sid)) && !zs[j].pedal && !zs[j].step && !zs[j].sw) return [i, j];
    }
    return null;
  }
  let autoHit = false;   // 自動ドラマーや録音の再生で鳴らすとき（録音しない）
  window.APP = {
    // 今のページで鳴らせる音の一覧（マス目の行に使う）
    soundList() {
      const out = [], seen = new Set();
      items.forEach(it => (it.zones || []).forEach(z => {
        if (z.pedal || z.step || !z.s) return;
        sounds(z).forEach(sid => { if (!seen.has(sid)) { seen.add(sid); out.push({ sid, label: (z.t || sid).replace(/（.*?）/g, '') }); } });
      }));
      return out;
    },
    // 叩いた場所を光らせて動かすだけ（音は鳴らさない）
    flash(sid, vel, when) {
      const hz = findZone(sid); if (!hz) return;
      const [i, j] = hz, thisPage = page;
      setTimeout(() => { if (page === thisPage) autoVisual(i, j, vel); }, Math.max(0, (when - Engine.now()) * 1000));
    },
    hit(sid, vel, when) {
      const hz = findZone(sid);
      if (!hz) { Engine.play(sid, vel, { when, noRec: true }); return; }
      const [i, j] = hz;
      autoHit = true;
      try { strike(i, j, vel, null, when); } finally { autoHit = false; }
      const thisPage = page, ms = Math.max(0, (when - Engine.now()) * 1000);
      setTimeout(() => { if (page === thisPage) autoVisual(i, j, vel); }, ms);
    },
  };

  // ── 音を鳴らす ──
  function panOf(i) {
    const it = items[i];
    if (!it) return 0;
    if (it.pan !== undefined) return it.pan;
    const [x] = it[mode]; const W = mode === 'L' ? 1600 : 900; return ((x / W) - 0.5) * 1.1;
  }
  // スイッチ（カホンの響き線のオン・オフなど）。off = { sw, s }：スイッチがオフのときに鳴らす音
  const SW = new Map();
  const swOn = k => SW.get(k) !== false;
  function flipSw(k) {
    SW.set(k, !swOn(k));
    svg.querySelectorAll(`[data-sw="${k}"]`).forEach(el => { el.textContent = swOn(k) ? 'ON' : 'OFF'; });
  }
  function pick(z) {
    if (z.off && !swOn(z.off.sw)) return z.off.s;
    const s = sounds(z);
    if (s.length === 1) return s[0];
    z._alt = ((z._alt || 0) + 1) % s.length;
    return s[z._alt];
  }
  function strike(i, j, vel, pt, when) {
    const pc = items[i], z = pc.zones[j];
    let rate = 1 + (Math.random() - 0.5) * 0.008;
    if (pt && z.c) rate += 0.012 * Math.min(1, Math.hypot(pt[0] - z.c[0], pt[1] - z.c[1]) / z.c[2]);
    if (pt && z.e && !z.bend) rate += 0.012 * Math.min(1, Math.hypot((pt[0] - z.e[0]) / z.e[2], (pt[1] - z.e[1]) / z.e[3]));
    let tuned = null;
    if (z.tune && tuneInfo(z.tune)) { tuned = tuneNow(z.tune); rate *= Math.pow(2, (tuned - tuneInfo(z.tune).base) / 12); }
    const vc = Engine.play(pick(z), vel, { rate, pan: z.pan !== undefined ? z.pan : panOf(i), when, noRec: autoHit });
    if (vc && tuned !== null) { vc.tuneAt = tuned; const l = ringing.get(z.tune) || []; l.push(vc); ringing.set(z.tune, l.slice(-8)); }
    // also = 同時に鳴らすもう1つの音（パンデイロの皮と鈴など）
    if (z.also) Engine.play(z.also, vel * (z.alsoV || 0.5), { rate, pan: z.pan !== undefined ? z.pan : panOf(i), when, noRec: autoHit });
    if (!when) { (scene ? visualScene : visual)(i, j, pt, vel); flashPad(i, j, vel); }
    return vc;
  }
  const human = () => 1 + (Math.random() * 2 - 1) * 0.06;
  function velFrom(e) {
    if (e && e.pointerType === 'pen' && e.pressure > 0) return 0.2 + 0.8 * e.pressure;
    return Math.min(1, st.vel * human());
  }

  // ── タッチ操作 ──
  const act = new Map();
  function zoneAt(el) {
    const z = el && el.closest && el.closest('.z');
    return z ? [+z.dataset.i, +z.dataset.j] : null;
  }
  function localPoint(e, i) {
    const g = built[i] && built[i].g;
    if (!g) return null;
    const m = g.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  }
  function down(id, i, j, vel, pt, y0) {
    hideHint();
    const z = items[i].zones[j];
    if (z.step) { setTune(z.step[0], tuneNow(z.step[0]) + z.step[1]); if (scene) visualScene(i, j, pt, 0.5); return; }
    if (z.pedal) { act.set(id, { i, j, y0, pedal: z.pedal, m0: tuneNow(z.pedal) }); return; }
    if (z.sw) { flipSw(z.sw); if (scene) visualScene(i, j, pt, 0.4); return; }
    const a = { i, j, vel, v0: vel, y0, pt, lx: null, ly: null, acc: 0, vc: strike(i, j, vel, pt) };
    // ロールボタンが入っていれば、押した瞬間からロール。そうでなければ長押しでロール
    if (rollOn() && !z.scrape && !z.gliss) startRoll(a);
    else if (z.roll && st.roll) a.timer = setTimeout(() => startRoll(a), 180);
    act.set(id, a);
  }
  // ロールの間隔（秒）：自由なら「ロールの速さ」、テンポに合わせるなら音符の長さ
  function rollGap() {
    const div = { 8: 2, 16: 4, 3: 3, 32: 8 }[st.rollSync];
    if (!div) return 1 / st.rate;
    const bpm = typeof DRUMMER !== 'undefined' ? DRUMMER.tempo() : 100;
    return 60 / bpm / div;
  }
  function startRoll(a) {
    const z = items[a.i].zones[a.j];
    a.rolling = true;
    a.next = Engine.now() + rollGap();
    let alt = 0, lastVis = 0;
    a.iv = setInterval(() => {
      const now = Engine.now();
      while (a.next < now + 0.09) {
        alt ^= 1;
        const v = a.vel * (0.74 + 0.12 * alt) * (1 + (Math.random() - 0.5) * 0.08);
        let rr = 1 + (Math.random() - 0.5) * 0.01;
        if (z.tune && tuneInfo(z.tune)) rr *= Math.pow(2, (tuneNow(z.tune) - tuneInfo(z.tune).base) / 12);
        const rv = Engine.play(pick(z), v, { when: a.next, pan: panOf(a.i), rate: rr });
        if (z.also) Engine.play(z.also, v * (z.alsoV || 0.5), { when: a.next, pan: panOf(a.i), rate: rr });
        if (rv && z.tune) { rv.tuneAt = tuneNow(z.tune); const l = ringing.get(z.tune) || []; l.push(rv); ringing.set(z.tune, l.slice(-8)); }
        a.next += rollGap() * (st.rollSync && st.rollSync !== 'free' ? 1 : 1 + (Math.random() - 0.5) * 0.05);
      }
      if (performance.now() - lastVis > 110) { lastVis = performance.now(); (scene ? visualScene : visual)(a.i, a.j, a.pt, a.vel * 0.8); }
    }, 25);
  }
  function up(id) {
    const a = act.get(id);
    if (!a) return;
    clearTimeout(a.timer); clearInterval(a.iv);
    const z = items[a.i] && items[a.i].zones[a.j];
    if (z && z.bend) Engine.bend(a.vc, 1, 0.08);
    act.delete(id);
  }

  svg.addEventListener('pointerdown', e => {
    Engine.unlock();
    const hz = zoneAt(e.target);
    if (!hz) return;
    e.preventDefault();
    const [i, j] = hz;
    down(e.pointerId, i, j, velFrom(e), localPoint(e, i), e.clientY);
    const a = act.get(e.pointerId);
    if (!a) return;
    a.lx = e.clientX; a.ly = e.clientY;
    try { svg.setPointerCapture(e.pointerId); } catch (err) {}
  }, { passive: false });

  svg.addEventListener('pointermove', e => {
    const a = act.get(e.pointerId);
    if (!a) return;
    const z = items[a.i].zones[a.j];
    if (a.pedal) { setTune(a.pedal, a.m0 + Math.round((a.y0 - e.clientY) / 16)); return; }
    // ロール中は上下になぞると強さが変わる（上＝強く、下＝弱く）
    if (a.rolling && !z.bend && !z.tune) a.vel = Math.max(0.12, Math.min(1, a.v0 + (a.y0 - e.clientY) / 260));
    if (z.bend && a.vc) {
      const dy = a.y0 - e.clientY;
      Engine.bend(a.vc, 1 + Math.max(-0.06, Math.min(0.6, dy / 200)));
    }
    if (z.scrape) {
      a.acc += Math.hypot(e.clientX - a.lx, e.clientY - a.ly);
      while (a.acc > 9) { a.acc -= 9; Engine.play(pick(z), a.vel * (0.6 + Math.random() * 0.4), { pan: panOf(a.i), rate: 0.9 + Math.random() * 0.2 }); }
      if (Math.random() < 0.2) (scene ? visualScene : visual)(a.i, a.j, localPoint(e, a.i), a.vel);
    }
    if (z.gliss) {
      const hz = zoneAt(document.elementFromPoint(e.clientX, e.clientY));
      if (hz && (hz[0] !== a.i || hz[1] !== a.j) && items[hz[0]].zones[hz[1]].gliss) {
        a.i = hz[0]; a.j = hz[1];
        a.vc = strike(a.i, a.j, a.vel * (0.8 + Math.random() * 0.2), localPoint(e, a.i));
      }
    }
    a.lx = e.clientX; a.ly = e.clientY;
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => svg.addEventListener(t, e => up(e.pointerId)));
  svg.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());


  // ── 下の叩くボタン（パッド）：楽器を直接叩くのと同じ（長押しでロール、ロールボタン、録音も同じ） ──
  const padsEl = document.getElementById('pads');
  function buildPads() {
    if (!padsEl) return;
    padsEl.innerHTML = '';
    // 鍵盤の楽器（マリンバなど）は、写真の鍵盤そのものがボタンなので出さない
    padsEl.hidden = !st.pads || items.some(it => (it.zones || []).some(z => z.gliss));
    if (padsEl.hidden) return;
    const seen = new Set();
    items.forEach((it, i) => {
      const grp = document.createElement('div');
      grp.className = 'pg';
      (it.zones || []).forEach((z, j) => {
        if (z.pedal || z.step || z.sw || !z.s) return;
        const key = sounds(z).join('|');
        if (seen.has(key)) return;
        seen.add(key);
        const b = document.createElement('button');
        b.className = 'pad'; b.dataset.i = i; b.dataset.j = j;
        b.innerHTML = `<b>${(z.t || '').replace(/（(.*?)）/, '<small>$1</small>') || '・'}</b>` + (z._key ? `<i>${z._key === ' ' ? 'Space' : z._key.toUpperCase()}</i>` : '');
        grp.appendChild(b);
      });
      if (grp.children.length) padsEl.appendChild(grp);
    });
  }
  function flashPad(i, j, vel) {
    if (!padsEl || padsEl.hidden) return;
    const b = padsEl.querySelector(`.pad[data-i="${i}"][data-j="${j}"]`);
    if (b && b.animate) b.animate([{ background: `rgba(255,190,80,${0.35 + 0.5 * (vel || 0.7)})` }, { background: '' }], { duration: 260, easing: 'ease-out' });
  }
  if (padsEl) {
    padsEl.addEventListener('pointerdown', e => {
      const b = e.target.closest('.pad');
      if (!b) return;
      e.preventDefault();
      Engine.unlock();
      const id = 'p' + e.pointerId;
      down(id, +b.dataset.i, +b.dataset.j, velFrom(e), null, e.clientY);
      try { b.setPointerCapture(e.pointerId); } catch (err) {}
    }, { passive: false });
    padsEl.addEventListener('pointermove', e => {
      const a = act.get('p' + e.pointerId);
      if (a && a.rolling) a.vel = Math.max(0.12, Math.min(1, a.v0 + (a.y0 - e.clientY) / 160));   // ロール中：上へずらすと強く
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => padsEl.addEventListener(t, e => up('p' + e.pointerId)));
    padsEl.addEventListener('contextmenu', e => e.preventDefault());
  }

  // ── キーボード ──
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,#panel')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const k = PAGES.indexOf(page) + (e.key === 'ArrowRight' ? 1 : -1);
      location.hash = PAGES[(k + PAGES.length) % PAGES.length].id;
      return;
    }
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase(), hit = keymap.get(k);
    if (!hit) return;
    e.preventDefault();
    Engine.unlock();
    const [i, j] = hit;
    down('k' + k, i, j, Math.min(1, st.vel * human()), zoneCenter(items[i].zones[j]), 0);
  });
  addEventListener('keyup', e => up('k' + e.key.toLowerCase()));
  addEventListener('blur', () => [...act.keys()].forEach(up));

  // ── 設定パネル ──
  const panel = document.getElementById('panel');
  const $ = id => document.getElementById(id);
  const sliders = [['s-vel', 'o-vel', 'vel', v => Math.round(v * 100) + '%'], ['s-vol', 'o-vol', 'volume', v => Math.round(v * 100) + '%'],
    ['s-rev', 'o-rev', 'reverb', v => Math.round(v * 100) + '%'], ['s-rate', 'o-rate', 'rate', v => v + '回/秒']];
  sliders.forEach(([sid, oid, key, fmt]) => {
    const el = $(sid); el.value = st[key]; $(oid).textContent = fmt(+el.value);
    el.addEventListener('input', () => {
      st[key] = +el.value; $(oid).textContent = fmt(st[key]);
      if (key === 'volume' || key === 'reverb') Engine.set(key, st[key]);
      save();
    });
  });
  $('s-roll').checked = st.roll; $('s-roll').addEventListener('change', e => { st.roll = e.target.checked; save(); });
  $('s-tool').checked = st.tools; $('s-tool').addEventListener('change', e => { st.tools = e.target.checked; save(); });
  $('s-stable').checked = !!st.stable;
  $('s-stable').addEventListener('change', e => {
    st.stable = e.target.checked; save();
    if (confirm('切り替えるには、アプリを読み込み直します。今すぐ読み込み直しますか？')) location.reload();
  });
  $('s-pads').checked = st.pads; $('s-pads').addEventListener('change', e => { st.pads = e.target.checked; save(); build(); });
  $('s-lab').checked = st.labels; $('s-lab').addEventListener('change', e => { st.labels = e.target.checked; svg.classList.toggle('nolab', !st.labels); save(); });
  // ── キットの切り替え（ドラム・要塞ドラム） ──
  Engine.setKit(st.kit);
  if ($('kitSel')) {
    const ks = $('kitSel').querySelector('select');
    ks.value = st.kit;
    ks.addEventListener('change', async () => {
      st.kit = ks.value; save(); Engine.setKit(st.kit);
      const ids = new Set();
      items.forEach(it => (it.zones || []).forEach(z => sounds(z).forEach(sid => sid && ids.add(sid))));
      await Engine.preload([...ids]);
      const hz = findZone('kit.snare'); if (hz) strike(hz[0], hz[1], 0.85, null);   // 試しに1回鳴らす
    });
  }

  // ── ロールボタン：タップで入／切、押している間だけ入にもできる ──
  let rollLatch = false, rollHeld = 0;
  function rollOn() { return rollLatch || rollHeld > 0; }
  function drawRoll() {
    const b = $('rollBtn'); if (!b) return;
    b.setAttribute('aria-pressed', String(rollOn()));
    b.querySelector('small').textContent = { 8: '8分', 16: '16分', 3: '3連', 32: '32分' }[st.rollSync] || '自由';
  }
  if ($('rollBtn')) {
    const rb = $('rollBtn');
    let t0 = 0;
    rb.addEventListener('pointerdown', e => { e.preventDefault(); Engine.unlock(); t0 = performance.now(); rollHeld++; drawRoll(); try { rb.setPointerCapture(e.pointerId); } catch (err) {} });
    const rel = () => {
      if (!rollHeld) return;
      rollHeld--;
      if (performance.now() - t0 < 300) rollLatch = !rollLatch;   // 短く押したら入／切
      drawRoll();
    };
    rb.addEventListener('pointerup', rel); rb.addEventListener('pointercancel', rel);
    rb.addEventListener('contextmenu', e => e.preventDefault());
    $('s-rsync').value = st.rollSync || 'free';
    $('s-rsync').addEventListener('change', e => { st.rollSync = e.target.value; save(); drawRoll(); });
    addEventListener('keydown', e => { if (e.key === 'Shift' && !e.repeat) { rollHeld++; drawRoll(); } });
    addEventListener('keyup', e => { if (e.key === 'Shift' && rollHeld) { rollHeld--; drawRoll(); } });
    drawRoll();
  }

  // ── 自動ドラマーの操作パネル ──
  if (typeof DRUMMER !== 'undefined') {
    DRUMMER.mount();
    if (typeof REC !== 'undefined') REC.mount();
    $('drumBtn').addEventListener('click', () => {
      Engine.unlock();
      const box = $('drummer'), open = box.hidden;
      box.hidden = !open;
      $('drumBtn').setAttribute('aria-expanded', String(open));
    });
  }
  $('gear').addEventListener('click', () => {
    Engine.unlock();
    panel.hidden = false;
    setTimeout(() => {
      const l = Engine.latency();
      $('lat').textContent = `音の準備：${Engine.ready()}種類完了（うち本物の録音 ${Engine.recorded()}種類） ／ この端末の出力遅延：約${l || '—'}ミリ秒`;
    }, 120);
  });
  $('close').addEventListener('click', () => { panel.hidden = true; });
  panel.addEventListener('click', e => { if (e.target === panel) panel.hidden = true; });

  let hintTimer;
  // Bluetoothイヤホンなどで、もともと音の遅れが大きい端末なら、途切れにくい設定をすすめる（1回だけ）
  // その場合、設定をオンにしても遅れはほとんど変わらない
  addEventListener('pointerdown', () => setTimeout(() => {
    const l = Engine.latency();
    if (st.stable || st.askedStable || !(l > 120)) return;
    st.askedStable = true; save();
    if (confirm(`今の音の出口（Bluetoothイヤホンなど）は、もともと約${l}ミリ秒の遅れがあります。\n音がプツプツ途切れにくい設定に切り替えますか？（遅れはほとんど変わりません。アプリを読み込み直します）`)) {
      st.stable = true; save(); location.reload();
    }
  }, 2500), { once: true });

  function hideHint() { if (!hint.classList.contains('off')) { clearTimeout(hintTimer); hint.classList.add('off'); } }

  // ── 画面の向きが変わったら組み直す ──
  let lastW = 0, lastH = 0;
  const ro = new ResizeObserver(() => {
    const r = wrap.getBoundingClientRect();
    if (Math.abs(r.width - lastW) < 2 && Math.abs(r.height - lastH) < 2) return;
    lastW = r.width; lastH = r.height;
    build();
  });

  // ── 音の書き出し：今のページを先に、残りは後で ──
  function preloadAll() {
    const sc = typeof SCENES !== 'undefined' && SCENES[page.id];
    const first = [...new Set([...page.pieces.flatMap(p => p.zones.flatMap(z => [...sounds(z), ...(z.also ? [z.also] : [])])), ...(sc ? sc.items.flatMap(it => it.z.flatMap(sounds)) : [])])];
    // 追加のページ（lazy）は、開いた時に読み込む
    Engine.preload(first).then(() => Engine.preload([...new Set([...PAGES.filter(p => !p.lazy).flatMap(p => p.pieces.flatMap(q => q.zones.flatMap(sounds)))])], true));
  }

  page = pageFromHash();
  if (typeof SCENES !== 'undefined') {
    const cur = SCENES[page.id];
    // 写真の先読みは、最初から並ぶページだけ（追加のページは開いた時に）
    (cur ? loadScene(cur.img) : Promise.resolve()).then(() => PAGES.filter(p => !p.lazy && SCENES[p.id]).forEach(p => loadScene(SCENES[p.id].img)));
  }
  Engine.init();
  ro.observe(wrap);
  preloadAll();
  hintTimer = setTimeout(hideHint, 6000);
}
