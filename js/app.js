'use strict';
{
  const svg = document.getElementById('stage');
  const wrap = document.getElementById('wrap');
  const tabsEl = document.getElementById('tabs');
  const hint = document.getElementById('hint');
  const NS = 'http://www.w3.org/2000/svg';

  // ── 設定（端末に保存） ──
  const st = { vel: 0.8, volume: 0.9, reverb: 0.35, rate: 16, roll: true, labels: true };
  try { Object.assign(st, JSON.parse(localStorage.getItem('perc-settings') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('perc-settings', JSON.stringify(st)); } catch (e) {} };
  Engine.st.volume = st.volume; Engine.st.reverb = st.reverb;

  let page = PAGES[0], mode = 'L', built = [], keymap = new Map();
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
    if (z.e) return `<ellipse cx="${z.e[0]}" cy="${z.e[1]}" rx="${z.e[2]}" ry="${z.e[3]}"`;
    if (z.r) return `<rect x="${z.r[0]}" y="${z.r[1]}" width="${z.r[2]}" height="${z.r[3]}" rx="${z.r[4] || 0}"`;
    if (z.d) return `<path d="${z.d}"`;
    if (z.pt) return `<polygon points="${z.pt}"`;
  }
  function zoneCenter(z) {
    if (z.lp) return z.lp;
    if (z.c) return z.ring ? [z.c[0], z.c[1] - (z.c[2] + z.ring) / 2] : [z.c[0], z.c[1]];
    if (z.e) return [z.e[0], z.e[1]];
    if (z.r) return [z.r[0] + z.r[2] / 2, z.r[1] + z.r[3] / 2];
    return [0, 0];
  }

  function build() {
    const r = wrap.getBoundingClientRect();
    mode = r.width / Math.max(1, r.height) >= 1.02 ? 'L' : 'P';
    const [W, H] = mode === 'L' ? [1600, 900] : [900, 1400];
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pxPerUnit = Math.min(r.width / W, r.height / H) || 0.5;
    [...tabsEl.children].forEach(b => b.setAttribute('aria-current', String(b.dataset.id === page.id)));
    const cur = tabsEl.querySelector('[aria-current=true]');
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    const [c1, c2, rug] = page.bg;
    let h = ART.DEFS.replace('</defs>', `<linearGradient id="gBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>`);
    h += `<rect width="${W}" height="${H}" fill="url(#gBg)"/>`;
    h += `<ellipse cx="${W / 2}" cy="${H * 0.55}" rx="${W * 0.46}" ry="${H * 0.4}" fill="${rug}" opacity=".35"/>`;
    h += `<ellipse cx="${W / 2}" cy="${H * 0.55}" rx="${W * 0.44}" ry="${H * 0.38}" fill="none" stroke="#e8c88a" stroke-opacity=".12" stroke-width="6"/>`;
    h += `<rect width="${W}" height="${H}" fill="url(#gSpot)"/>`;

    keymap = new Map();
    const pool = '1234567890qwertyuiopasdfghjklzxcvnm'.split('').filter(k => !page.pieces.some(p => p.zones.some(z => z.k === k)));
    page.pieces.forEach((pc, i) => {
      const [x, y, s] = pc[mode];
      const fs = Math.max(15, Math.min(34, 13 / (pxPerUnit * s)));
      let zones = '', labels = '';
      pc.zones.forEach((z, j) => {
        const key = z.k || pool.shift();
        if (key) keymap.set(key, [i, j]);
        z._key = key;
        zones += `${zoneShape(z)} class="z" data-i="${i}" data-j="${j}"/>`;
        if (z.t) {
          const [lx, ly] = zoneCenter(z);
          labels += `<g transform="translate(${ART.f(lx)} ${ART.f(ly)})"><text font-size="${ART.f(fs)}" stroke-width="${ART.f(fs / 4)}">${z.t}</text>`;
          let dy = fs * 1.05;
          if (z.h) { labels += `<text class="h" y="${ART.f(dy)}" font-size="${ART.f(fs * 0.72)}" stroke-width="${ART.f(fs / 5)}">${z.h}</text>`; dy += fs * 0.85; }
          if (hover && key) labels += `<text class="kb" y="${ART.f(dy)}" font-size="${ART.f(fs * 0.72)}" stroke-width="${ART.f(fs / 5)}">[${key === ' ' ? 'Space' : key.toUpperCase()}]</text>`;
          labels += '</g>';
        }
      });
      h += `<g class="piece${pc.anim === 'swing' ? ' swing' : ''}" data-i="${i}" transform="translate(${x} ${y}) scale(${s})"><g class="art">${pc.art}</g><g class="zones">${zones}</g><g class="fx"></g><g class="labels">${labels}</g></g>`;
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

  // ── 叩いた時の見た目 ──
  const ANIM = {
    pulse: [[{ transform: 'scale(1)' }, { transform: 'scale(.982)' }, { transform: 'scale(1)' }], 130],
    wobble: [[{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(2.2deg) scale(.975,.99)' }, { transform: 'rotate(-1.2deg) scale(.99,.985)' }, { transform: 'rotate(.4deg)' }, { transform: 'rotate(0) scale(1)' }], 650],
    swing: [[{ transform: 'rotate(0)' }, { transform: 'rotate(2.5deg)' }, { transform: 'rotate(-1.5deg)' }, { transform: 'rotate(0)' }], 900],
    shake: [[{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,2px)' }, { transform: 'translate(4px,-2px)' }, { transform: 'translate(0,0)' }], 160],
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function visual(i, j, pt, vel) {
    const b = built[i];
    if (!b) return;
    const el = b.zEls[j];
    if (el && el.animate) el.animate([{ fillOpacity: 0.22 }, { fillOpacity: 0 }], { duration: 240, easing: 'ease-out' });
    if (reduce) return;
    const [kf, dur] = ANIM[b.pc.anim || 'pulse'];
    if (b.art.animate) b.art.animate(kf, { duration: dur, easing: 'ease-out' });
    if (pt && b.fx.childElementCount < 6) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', pt[0]); c.setAttribute('cy', pt[1]); c.setAttribute('r', 34);
      c.setAttribute('class', 'rip'); c.setAttribute('stroke-width', 5);
      b.fx.appendChild(c);
      const a = c.animate([{ transform: 'scale(.3)', opacity: 0.25 + 0.5 * vel }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 420, easing: 'ease-out' });
      a.onfinish = () => c.remove();
    }
  }

  // ── 音を鳴らす ──
  function panOf(i) { const [x] = page.pieces[i][mode]; const W = mode === 'L' ? 1600 : 900; return ((x / W) - 0.5) * 1.1; }
  function pick(z) {
    const s = sounds(z);
    if (s.length === 1) return s[0];
    z._alt = ((z._alt || 0) + 1) % s.length;
    return s[z._alt];
  }
  function strike(i, j, vel, pt, when) {
    const pc = page.pieces[i], z = pc.zones[j];
    let rate = 1 + (Math.random() - 0.5) * 0.008;
    if (pt && z.c) rate += 0.012 * Math.min(1, Math.hypot(pt[0] - z.c[0], pt[1] - z.c[1]) / z.c[2]);
    const vc = Engine.play(pick(z), vel, { rate, pan: panOf(i), when });
    if (!when) visual(i, j, pt, vel);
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
    const z = page.pieces[i].zones[j];
    const a = { i, j, vel, y0, lx: null, ly: null, acc: 0, vc: strike(i, j, vel, pt) };
    if (z.roll && st.roll) a.timer = setTimeout(() => startRoll(a), 240);
    act.set(id, a);
  }
  function startRoll(a) {
    const z = page.pieces[a.i].zones[a.j];
    a.next = Engine.now() + 1 / st.rate;
    let alt = 0, lastVis = 0;
    a.iv = setInterval(() => {
      const now = Engine.now();
      while (a.next < now + 0.09) {
        alt ^= 1;
        const v = a.vel * (0.74 + 0.12 * alt) * (1 + (Math.random() - 0.5) * 0.08);
        Engine.play(pick(z), v, { when: a.next, pan: panOf(a.i), rate: 1 + (Math.random() - 0.5) * 0.01 });
        a.next += (1 / st.rate) * (1 + (Math.random() - 0.5) * 0.05);
      }
      if (performance.now() - lastVis > 110) { lastVis = performance.now(); visual(a.i, a.j, null, a.vel); }
    }, 25);
  }
  function up(id) {
    const a = act.get(id);
    if (!a) return;
    clearTimeout(a.timer); clearInterval(a.iv);
    const z = page.pieces[a.i] && page.pieces[a.i].zones[a.j];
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
    a.lx = e.clientX; a.ly = e.clientY;
    try { svg.setPointerCapture(e.pointerId); } catch (err) {}
  }, { passive: false });

  svg.addEventListener('pointermove', e => {
    const a = act.get(e.pointerId);
    if (!a) return;
    const z = page.pieces[a.i].zones[a.j];
    if (z.bend && a.vc) {
      const dy = a.y0 - e.clientY;
      Engine.bend(a.vc, 1 + Math.max(-0.06, Math.min(0.6, dy / 200)));
    }
    if (z.scrape) {
      a.acc += Math.hypot(e.clientX - a.lx, e.clientY - a.ly);
      while (a.acc > 9) { a.acc -= 9; Engine.play(pick(z), a.vel * (0.6 + Math.random() * 0.4), { pan: panOf(a.i), rate: 0.9 + Math.random() * 0.2 }); }
      if (Math.random() < 0.2) visual(a.i, a.j, localPoint(e, a.i), a.vel);
    }
    if (z.gliss) {
      const hz = zoneAt(document.elementFromPoint(e.clientX, e.clientY));
      if (hz && (hz[0] !== a.i || hz[1] !== a.j) && page.pieces[hz[0]].zones[hz[1]].gliss) {
        a.i = hz[0]; a.j = hz[1];
        a.vc = strike(a.i, a.j, a.vel * (0.8 + Math.random() * 0.2), localPoint(e, a.i));
      }
    }
    a.lx = e.clientX; a.ly = e.clientY;
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => svg.addEventListener(t, e => up(e.pointerId)));
  svg.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());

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
    down('k' + k, i, j, Math.min(1, st.vel * human()), zoneCenter(page.pieces[i].zones[j]), 0);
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
  $('s-lab').checked = st.labels; $('s-lab').addEventListener('change', e => { st.labels = e.target.checked; svg.classList.toggle('nolab', !st.labels); save(); });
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
    const first = page.pieces.flatMap(p => p.zones.flatMap(sounds));
    Engine.preload(first).then(() => Engine.preload([...new Set([...PAGES.flatMap(p => p.pieces.flatMap(q => q.zones.flatMap(sounds)))])]));
  }

  page = pageFromHash();
  Engine.init();
  ro.observe(wrap);
  preloadAll();
  hintTimer = setTimeout(hideHint, 6000);
}
