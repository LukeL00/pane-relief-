// The view outside the window, painted once per scene and screen size.
// The lighting engine (render.js) adds what moves: water, aurora, snow and pollen.
function paintScene(c, w, h, world) {
  let s = 11 + world * 31;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, U = h / 100;
  const sky = (...st) => { const g = c.createLinearGradient(0, 0, 0, h); st.forEach(([p, k]) => g.addColorStop(p, k)); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  const glow = (x, y, r, k, k2 = 'transparent') => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, k); g.addColorStop(1, k2); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const rgba = (k, a) => `rgba(${k},${a})`, puff = (x, y, r, k, a) => glow(x, y, r, rgba(k, a), rgba(k, 0));
  const haze = (y, t, k, a) => { const g = c.createLinearGradient(0, y - t, 0, y + t); g.addColorStop(0, rgba(k, 0)); g.addColorStop(.5, rgba(k, a)); g.addColorStop(1, rgba(k, 0)); c.fillStyle = g; c.fillRect(0, y - t, w, t * 2); };
  const cloud = (x, y, r, light, dark) => {
    const lobes = Array.from({ length: 9 }, (_, i) => [x + (i - 4) * r * .42 + rnd() * r * .2, y - Math.sin((i + .5) / 9 * 3.14) * r * (.25 + rnd() * .45), r * (.3 + Math.sin((i + .5) / 9 * 3.14) * .35)]);
    lobes.forEach(([a, b, q]) => puff(a, b + q * .35, q * 1.25, dark, .5));
    for (let i = 0; i < 60; i++) { const [a, b, q] = lobes[rnd() * 9 | 0], t = rnd() * 6.3, d = rnd() * q * .7; puff(a + Math.cos(t) * d - q * .1, b + Math.sin(t) * d * .7 - q * .15, q * (.25 + rnd() * .3), light, .3); }
  };
  const line = (y, a, f) => { const p = [0, 1, 2, 3, 4].map(() => rnd() * 9); return x => { let v = 0, m = 1, q = f; for (const k of p) { v += Math.sin(x / h * q + k) * m; m *= .48; q *= 2.13; } return h * y - v * h * a; }; };
  const ridge = (fn, top, bot, depth = 20) => { const g = c.createLinearGradient(0, fn(w / 2) - U * 3, 0, fn(w / 2) + U * depth); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.beginPath(); c.moveTo(-2, h); for (let x = -2; x <= w + 3; x += 3) c.lineTo(x, fn(x)); c.lineTo(w + 3, h); c.fill(); };
  const leafy = (x, y, r, d, m, l, trunk) => { c.fillStyle = trunk; c.fillRect(x - r * .09, y, r * .18, r * 1.25); puff(x, y + r * 1.2, r * .9, '10,30,10', .35); for (const [n, k, off, q] of [[30, d, 0, .42], [70, m, -.1, .2], [90, l, -.26, .1]]) for (let i = 0; i < n; i++) { const a = rnd() * 6.3, t = Math.sqrt(rnd()) * r * .72; c.fillStyle = k; c.beginPath(); c.arc(x + Math.cos(a) * t + off * r * .8, y + Math.sin(a) * t * .85 + off * r, r * q * (.5 + rnd() * .5), 0, 7); c.fill(); } };
  if (world === 0) {
    sky([0, '#3f8fae'], [.25, '#8dbfc4'], [.45, '#f3cda6'], [.6, '#ffe2ad'], [1, '#ffe2ad']);
    const sx = w * .64; puff(sx, h * .52, h * .6, '255,226,160', .85); puff(sx, h * .52, h * .2, '255,250,225', 1);
    for (let i = 0; i < 9; i++) cloud(rnd() * w * 1.1, h * (.06 + rnd() * .34), U * (7 + rnd() * 9), '255,240,222', '186,150,150');
    c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(sx, h * .525, U * 4.2, 0, 7); c.fill();
    ridge(line(.585, .012, 6), '#b9b6a4', '#c9b79c'); haze(h * .6, U * 4, '255,226,180', .7); const l2 = line(.6, .02, 4); ridge(x => l2(x) + Math.max(0, x / w - .35) * h * .12, '#6f9088', '#7fa098');
    const g = c.createLinearGradient(0, h * .6, 0, h); g.addColorStop(0, '#f0cf9e'); g.addColorStop(.1, '#a9b7a0'); g.addColorStop(.35, '#4a8f98'); g.addColorStop(1, '#0f3d52'); c.fillStyle = g; c.fillRect(0, h * .6, w, h);
    for (let i = 0; i < 900; i++) { const y = rnd() ** 1.7, sun = i % 2, x = sun ? sx + (rnd() - .5) * U * (6 + y * 60) : rnd() * w, len = U * (.6 + y * 7); c.fillStyle = sun ? `rgba(255,240,196,${.5 * (1 - y * .6)})` : i % 4 ? 'rgba(12,60,82,.2)' : 'rgba(190,225,222,.2)'; c.beginPath(); c.ellipse(x, h * (.602 + y * .398), len, U * (.06 + y * .32), 0, 0, 7); c.fill(); }
    for (const [x, y, z] of [[.17, .655, 1.1], [.88, .7, 2], [.42, .622, .5]]) { const X = w * x, Y = h * y, k = U * 5 * z; const sail = (a, b, d, l, m) => { const q = c.createLinearGradient(X - k * .7, 0, X + k * .9, 0); q.addColorStop(0, l); q.addColorStop(1, m); c.fillStyle = q; c.beginPath(); c.moveTo(X + a, Y - k * d); c.quadraticCurveTo(X + b * .9, Y - k * .8, X + b, Y - k * .16); c.lineTo(X + a, Y - k * .16); c.fill(); }; c.fillStyle = 'rgba(20,50,60,.35)'; c.beginPath(); c.ellipse(X, Y + k * .5, k, k * .16, 0, 0, 7); c.fill(); sail(k * .04, k * .85, 1.9, '#fff6e2', '#e9b98d'); sail(-k * .04, -k * .6, 1.6, '#e8c6a2', '#fffaf0'); c.fillStyle = '#4b2c1f'; c.fillRect(X - k * .025, Y - k * 1.95, k * .05, k * 2); const q = c.createLinearGradient(0, Y - k * .1, 0, Y + k * .4); q.addColorStop(0, '#d9553a'); q.addColorStop(1, '#5c1d1c'); c.fillStyle = q; c.beginPath(); c.moveTo(X - k, Y - k * .06); c.quadraticCurveTo(X, Y + k * .06, X + k * 1.1, Y - k * .12); c.quadraticCurveTo(X + k * .8, Y + k * .4, X, Y + k * .4); c.quadraticCurveTo(X - k * .75, Y + k * .4, X - k, Y - k * .06); c.fill(); }
  } else if (world === 1) {
    sky([0, '#2380c4'], [.35, '#7cc3e4'], [.6, '#e6f3e2'], [1, '#e6f3e2']); puff(w * .25, h * .05, h * .5, '255,250,220', .8);
    for (let i = 0; i < 9; i++) cloud(rnd() * w * 1.1, h * (.08 + rnd() * .36), U * (8 + rnd() * 11), '255,255,255', '140,170,200');
    ridge(line(.53, .035, 3), '#a3c8c6', '#b8d6c4'); haze(h * .57, U * 5, '235,245,225', .7); ridge(line(.6, .03, 3), '#86b98a', '#a5cb8d'); haze(h * .63, U * 4, '235,245,215', .5);
    const r1 = line(.665, .022, 3); ridge(r1, '#7db55f', '#4e8f45'); for (let i = 0; i < 34; i++) { const x = rnd() * w, r = U * (1.6 + rnd() * 2.4); leafy(x, r1(x) - r * .9, r, '#2c6238', '#437f41', '#7fb354', '#553c25'); }
    const r2 = line(.76, .02, 2.5); ridge(r2, '#8bc256', '#3f8a3b', 26); for (let i = 0; i < 6; i++) { const x = w * (i + rnd()) / 6, r = U * (5 + rnd() * 4); leafy(x, r2(x) - r * .85, r, '#1f5531', '#3a7d3a', '#8dc054', '#4a321f'); }
    ridge(line(.88, .015, 3), '#64a83f', '#1f5e2c', 14);
    for (let i = 0; i < 1500; i++) { const y = rnd(), Y = h * (.86 + y * .15), X = rnd() * w; c.strokeStyle = ['#9ccf55', '#2f7a35', '#5da544'][i % 3]; c.globalAlpha = .6; c.lineWidth = U * .12 + y; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (rnd() - .5) * U, Y - U * (1 + y * 2.4)); c.stroke(); } c.globalAlpha = 1;
    for (let i = 0; i < 240; i++) { const y = rnd(), X = rnd() * w, Y = h * (.84 + y * .15), r = U * (.2 + y * .5), k = ['#e5392f', '#fff', '#f7d23c', '#f08aa8'][i & 3]; c.fillStyle = k; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(X + Math.cos(q * 1.257) * r * .7, Y + Math.sin(q * 1.257) * r * .55, r * .6, 0, 7); c.fill(); } c.fillStyle = i & 3 ? '#e59a1c' : '#2a1410'; c.beginPath(); c.arc(X, Y, r * .4, 0, 7); c.fill(); }
  } else if (world === 2) {
    sky([0, '#2b2748'], [.22, '#7d3550'], [.42, '#e0633c'], [.58, '#ffb04e'], [.7, '#ffe09a'], [1, '#ffe09a']);
    const sx = w * .34; puff(sx, h * .62, h * .55, '255,214,120', .8);
    for (let i = 0; i < 12; i++) cloud(rnd() * w * 1.1, h * (.08 + rnd() * .38), U * (6 + rnd() * 9), i % 3 ? '255,166,104' : '255,208,150', '110,45,75'); puff(sx, h * .62, h * .16, '255,250,215', 1); c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(sx, h * .62, U * 5, 0, 7); c.fill();
    [['#c9685a', '#b45850', .62, .5], ['#8c4048', '#74333f', .69, .75], ['#4f2538', '#38192b', .78, 1], ['#27121f', '#1a0c17', .89, 1.4]].forEach(([k, k2, y, z], l) => {
      for (let x = -U * 6; x < w;) {
        const b = U * (7 + rnd() * 8) * z, t = h * (y + rnd() * .055), roof = U * (4 + rnd() * 6) * z, kind = rnd(), g = c.createLinearGradient(x, 0, x + b, 0); g.addColorStop(sx > x ? 1 : 0, k); g.addColorStop(sx > x ? 0 : 1, k2); c.fillStyle = g; c.fillRect(x, t, b + 1, h);
        const lit = (a, d) => { c.strokeStyle = l < 3 ? 'rgba(255,190,110,.75)' : 'rgba(255,170,100,.4)'; c.lineWidth = U * .22 * z; c.beginPath(); c.moveTo(...a); c.lineTo(...d); c.stroke(); };
        c.fillStyle = k2; if (kind < .15) { c.beginPath(); c.arc(x + b / 2, t, b * .42, 3.14, 0); c.fill(); c.fillRect(x + b * .48, t - b * .7, b * .04, b * .4); } else if (kind < .28) { c.beginPath(); c.moveTo(x, t); c.lineTo(x + b / 2, t - roof * 2.6); c.lineTo(x + b, t); c.fill(); lit([x, t], [x + b / 2, t - roof * 2.6]); } else { c.fillRect(x + b * .68, t - roof * 1.05, b * .13, roof); c.fillRect(x + b * .66, t - roof * 1.1, b * .17, roof * .14); c.beginPath(); c.moveTo(x - b * .05, t + 1); c.lineTo(x + b * .5, t - roof); c.lineTo(x + b * 1.05, t + 1); c.fill(); lit([x - b * .05, t], [x + b * .5, t - roof]); if (rnd() < .5) for (let q = 0; q < 12; q++) puff(x + b * .75 + q * U * .5 * z, t - roof - q * U * 1.1 * z, U * (.8 + q * .3) * z, '255,215,190', .16); }
        for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (rnd() < .42) { const X = x + b * (.14 + q * .28), Y = t + U * (2 + r * 5) * z, ww = b * .15, hh = U * 2.5 * z; if (l) puff(X + ww / 2, Y + hh / 2, U * 3.4 * z, '255,190,90', .35); c.fillStyle = l ? '#ffdf8e' : '#e89a6a'; c.fillRect(X, Y, ww, hh); c.fillStyle = k2; c.fillRect(X + ww * .45, Y, ww * .1, hh); c.fillRect(X, Y + hh * .45, ww, hh * .08); }
        x += b;
      } if (l < 3) haze(h * (y + .1), U * 7, l ? '190,80,70' : '255,170,100', .4);
    });
  } else {
    sky([0, '#071527'], [.35, '#123b52'], [.62, '#2c6f7a'], [1, '#2c6f7a']);
    for (let i = 0; i < 420; i++) { const x = rnd() * w, y = rnd() * h * .6, r = rnd() ** 3 * 1.5 + .35; if (r > 1.2) puff(x, y, r * 6, '190,225,255', .5); c.fillStyle = `rgba(255,252,238,${.3 + rnd() * .7})`; c.beginPath(); c.arc(x, y, r * h / 900, 0, 7); c.fill(); }
    const mx = w * .76, my = h * .3; puff(mx, my, h * .3, '200,230,235', .45); puff(mx, my, h * .09, '255,250,225', .9); c.fillStyle = '#fff9e4'; c.beginPath(); c.arc(mx, my, U * 4, 0, 7); c.fill(); for (let i = 0; i < 7; i++) puff(mx + (rnd() - .5) * U * 5, my + (rnd() - .5) * U * 5, U * (.6 + rnd()), '180,180,165', .5);
  const peak = (y, a, k) => { const f = line(y, a, 5); ridge(f, '#e6f2f4', k, 11); for (let i = 0; i < 260; i++) { const x = rnd() * w, d = f(x + 4) - f(x), l = U * (1.5 + rnd() * 6); c.strokeStyle = d < 0 ? 'rgba(24,62,84,.3)' : 'rgba(240,250,252,.3)'; c.lineWidth = U * (.2 + rnd() * .7); c.beginPath(); c.moveTo(x, f(x) + U * .3); c.lineTo(x + (d < 0 ? -1 : 1) * l * .45, f(x) + l); c.stroke(); } };
    peak(.57, .065, '#3f7484'); haze(h * .64, U * 5, '120,180,185', .55); ridge(line(.68, .025, 4), '#4a7f88', '#74a5aa');
    const fir = (x, y, t, k, sn) => { for (let q = 0; q < 6; q++) { const Y = y - t + q * t * .16, b = t * (.07 + q * .048); c.fillStyle = k; c.beginPath(); c.moveTo(x, Y - t * .05); c.quadraticCurveTo(x + b * .4, Y + t * .12, x + b, Y + t * .2); c.lineTo(x + b * .3, Y + t * .17); c.lineTo(x - b * .3, Y + t * .17); c.lineTo(x - b, Y + t * .2); c.quadraticCurveTo(x - b * .4, Y + t * .12, x, Y - t * .05); c.fill(); c.fillStyle = sn; c.beginPath(); c.moveTo(x, Y - t * .05); c.quadraticCurveTo(x + b * .45, Y + t * .1, x + b, Y + t * .2); c.quadraticCurveTo(x + b * .4, Y + t * .14, x + b * .05, Y + t * .05); c.fill(); } };
    for (let i = 0; i < 60; i++) fir(rnd() * w, h * (.7 + rnd() * .03), U * (4 + rnd() * 5), '#2d606a', 'rgba(200,230,232,.4)'); ridge(line(.735, .015, 4), '#a9cdd1', '#6fa3ab'); haze(h * .74, U * 3, '170,210,212', .5);
    for (let i = 0; i < 26; i++) fir(rnd() * w, h * (.8 + rnd() * .05), U * (11 + rnd() * 9), '#0f3a42', 'rgba(215,238,240,.75)'); ridge(line(.86, .014, 3), '#e2f1f2', '#7fb0ba', 16);
    const X = w * .22, Y = h * .87; c.fillStyle = '#3a2420'; c.fillRect(X - U * 5, Y - U * 5, U * 10, U * 6); c.fillStyle = '#eef7f7'; c.beginPath(); c.moveTo(X - U * 6.5, Y - U * 4.4); c.lineTo(X, Y - U * 10); c.lineTo(X + U * 6.5, Y - U * 4.4); c.fill(); puff(X, Y - U * 2, U * 9, '255,190,90', .55); c.fillStyle = '#ffdc82'; for (const q of [-3.4, 1.4]) c.fillRect(X + U * q, Y - U * 3.6, U * 2, U * 2.2); for (let q = 0; q < 14; q++) puff(X + U * (3 + q * .5), Y - U * (9 + q * 1.3), U * (.8 + q * .25), '220,235,238', .16);
  }
}
