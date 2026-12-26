{
const $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
const W = 600, CW = 50, CH = 36, R = 9, TAU = Math.PI * 2;
const GLASS = { r: '#d8233f', o: '#f2861d', y: '#f8cf35', g: '#1fa05a', t: '#14979a', b: '#2560cc', s: '#83cdec', w: '#ddd3bd', n: '#f590a6', k: '#80492a', '*': '#ff5a2a', '@': '#d9f6ff', '#': '#4b5358' };
const POWER = {
  wide: ['Wide bar', 1, 9], multi: ['Three marbles', 1, 9], grab: ['Sticky bar', 1, 6], slow: ['Slow marble', 1, 6], fire: ['Fireball', 1, 5],
  shoot: ['Spark shooter', 1, 6], net: ['Safety net', 1, 6], life: ['Extra marble', 1, 2], small: ['Short bar', 0, 5], fast: ['Fast marble', 0, 5],
};
let H = 900, scale = 1, ox = 0, oy = 0, dpr = 1, vw = 0, vh = 0, scene, dirty = true;
let keyed = false, hudKey = '', mode = 'menu', run = null, S = null, keys = {}, bot = false;
let save = { stars: {}, best: 0, score: {}, music: true, on: true, buzz: true, sens: 1.35, sh: 0, own: ['candy', 'brass'], marble: 'candy', bar: 'brass', up: [], goals: [], done: 0, daily: { day: 0, streak: 0, best: 0 } };
try { save = { ...save, ...JSON.parse(localStorage.getItem('pane-relief') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('pane-relief', JSON.stringify(save)); } catch {} };
Snd.on = save.on; Snd.music = save.music;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- window building ----------
function build(lv, top) {
  const at = (x, y) => (lv.rows[y] || '')[x] || '.', cells = [], grid = {};
  if (lv.brick) lv.rows.forEach((row, y) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const odd = row.length === 7, x = odd ? Math.max(0, i * 2 - 1) : i * 2, n = odd && (i === 0 || i === 6) ? 1 : 2, k = ch.toLowerCase(), X = x * CW, Y = y * CH, w = n * CW;
    const c = { k, x, y, w, p: [[X, Y], [X + w, Y], [X + w, Y + CH], [X, Y + CH]], hp: ch === '#' ? Infinity : ch !== k ? 2 : 1, thick: ch !== k, mx: X + w / 2, my: Y + CH / 2, keys: [] };
    cells.push(c); for (let q = 0; q < n; q++) { c.keys.push((x + q) + ',' + y); grid[(x + q) + ',' + y] = c; }
  }));
  else lv.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const k = ch.toLowerCase(), e = (a, b) => at(x + a, y + b) === '.', X = x * CW, Y = y * CH;
    const u = e(0, -1), d = e(0, 1), l = e(-1, 0), r = e(1, 0), P = [[X, Y], [X + CW, Y], [X + CW, Y + CH], [X, Y + CH]];
    let p = P;
    // outer corners of the picture are cut on the diagonal, single tips become points
    if (!'#*@'.includes(ch)) {
      if (u && l && r && !d) p = [[X + CW / 2, Y], P[2], P[3]];
      else if (d && l && r && !u) p = [P[0], P[1], [X + CW / 2, Y + CH]];
      else if (u && l && !d && !r) p = [P[1], P[2], P[3]];
      else if (u && r && !d && !l) p = [P[0], P[2], P[3]];
      else if (d && l && !u && !r) p = [P[0], P[1], P[2]];
      else if (d && r && !u && !l) p = [P[0], P[1], P[3]];
    }
    const c = { k, x, y, p, hp: ch === '#' ? Infinity : ch !== k ? 2 : 1, thick: ch !== k, mx: X + CW / 2, my: Y + CH / 2, w: CW, keys: [x + ',' + y] };
    cells.push(c); grid[x + ',' + y] = c;
  }));
  const total = cells.filter(c => c.hp < 9).length;
  return { lv, cells, grid, total, left: total, top, sx: 0 };
}
function start(lv, resume) {
  const lvN = run ? (run.endless ? run.round * .8 : run.classic ? run.wall * .6 : run.daily ? 7 : run.level) : 0;
  S = { ...build(lv, mode === 'menu' ? 165 : 74), balls: [], drops: [], shots: [], bits: [], pops: [], moths: [], t: 0, idle: 0, lost: 0, combo: 0, maxc: 0, pw: 104, tw: 104, gems: [], cinders: [], heat: 0, blaze: 0, stop: 0, px: 300, pv: 0, tx: 300, eff: {}, net: 0, shake: 0, over: 0, speed: 440 + Math.min(lvN, 24) * 8, cd: 0 };
  if (resume) { S.cells = S.cells.filter(c => { if (c.hp > 9 || resume.includes(c.x + ',' + c.y)) return true; delete S.grid[c.x + ',' + c.y]; }); S.left = S.cells.filter(c => c.hp < 9).length; }
  // Classic walls hide a way out behind one brick near the top
  if (lv.brick) { const top = S.cells.filter(c => c.hp < 9 && c.w > CW).sort((a, b) => a.y - b.y).slice(0, 9), c = top[Math.random() * top.length | 0]; S.exit = { c, x: c.mx, y: c.my + S.top, on: 0 }; }
  if (run) {
    S.speed *= .93 ** charm('calm'); S.pw = S.tw = base(); if (charm('net')) S.net = 1; if (charm('spark')) S.eff.shoot = 10 + charm('spark') * 4;
    for (let i = 0; i < charm('burst') * 4; i++) { const p = S.cells.filter(c => c.hp === 1 && !'*@'.includes(c.k)); if (p.length) p[Math.random() * p.length | 0].k = '*'; }
    if (run.endless ? run.round % 5 === 0 : run.level % 6 === 5) S.boss = newBoss(run.endless ? 6 + run.round / 5 * 2 : 6 + (run.level - 5) / 6 * 2);
    if (S.boss) S.pops.push({ x: 300, y: 500, n: 'A guardian!', t: 2.2, big: 1 });
  }
  for (let i = 0; i < lv.moths; i++) S.moths.push(newMoth(i));
  Snd.world = lv.world; dirty = true; serve(); paint(); hudKey = ''; hud(); intro = calm ? 1 : 0;
}
const newMoth = i => ({ x: 100 + i * 200, y: 560, a: Math.random() * 6, dead: 0 });
const serve = () => S.balls = [{ x: S.px, y: 0, vx: 0, vy: 0, stuck: 0, tr: [] }];
const PY = () => H - 96;
const speed = () => (S.speed + Math.min(120, S.t * 1.2)) * (S.eff.slow ? .68 : 1) * (S.eff.fast ? 1.32 : 1);

// ---------- shards, goals, workshop, daily window, charms ----------
const MARBLES = { // name, price, light, body, edge, two swirls, glow
  candy: ['Candy stripe', 0, '#ffffff', '#ffe6b0', '#c8803a', '#d8233f', '#14979a', '255,226,165'], sea: ['Sea foam', 40, '#f2fffb', '#8fe0d0', '#1b6f78', '#ffffff', '#2560cc', '150,235,220'],
  ember: ['Ember', 80, '#fff1c0', '#ff9a3c', '#8a1f0c', '#ffe35a', '#d8233f', '255,150,70'], moss: ['Moss', 120, '#f4ffd8', '#93c94a', '#24572a', '#f8cf35', '#1f7a43', '190,235,120'],
  rose: ['Rose quartz', 170, '#ffffff', '#ffb8c6', '#a8395c', '#ffffff', '#e0486e', '255,170,190'], moon: ['Moonstone', 230, '#ffffff', '#c9dcea', '#4c6680', '#83cdec', '#ffffff', '200,225,255'], jet: ['Black opal', 320, '#c8d6e8', '#25303c', '#05080c', '#2fe0a8', '#f590a6', '120,240,205'] };
const BARS = { // name, price, metal from top to bottom
  brass: ['Brass', 0, '#fff3c0', '#f0c45c', '#b57a26', '#6e4212', '#c08a3a'], silver: ['Silver', 60, '#ffffff', '#d5dee2', '#8a979e', '#404b52', '#a9b6bc'], copper: ['Copper', 110, '#ffe6d2', '#ee9b6a', '#b2562c', '#5e2410', '#c97548'],
  verdigris: ['Verdigris', 180, '#e4fff2', '#7fd0b0', '#33846c', '#123f36', '#5aa78c'], enamel: ['Red enamel', 260, '#ffe0dc', '#ef4a4a', '#b0182c', '#520614', '#d2394a'] };
const UPS = { life: ['Spare marble', 120, 'Start every game with four marbles'], bar: ['Longer bar', 160, 'Your bar is a tenth longer'], magnet: ['Shard magnet', 140, 'Shards drift towards your bar'], time: ['Lasting power', 220, 'Power-ups last a third longer'] };
const GOALS = { panes: ['Break # panes', [80, 200, 400]], combo: ['Break # panes before the marble comes back', [7, 10, 13, 16], 1], power: ['Catch # power-ups', [6, 12, 20]], gems: ['Catch # shards', [10, 25, 50]], blaze: ['Set off Blaze # times', [2, 4, 8]], burst: ['Set off # firework panes', [3, 6, 10]], clean: ['Clear # windows without losing a marble', [1, 3, 5]], moth: ['Bump # moths', [4, 8, 15]], exit: ['Leave through # brass portholes', [2, 5, 8]], boss: ['Beat # guardians', [1, 2, 3]] };
const CHARMS = { wide: ['Long bar', 'Your bar is 15% longer'], calm: ['Calm air', 'The marble flies 7% slower'], rich: ['Rich glass', 'Twice as many shards fall'], heat: ['Quick temper', 'Blaze fills 40% faster'], burst: ['Gunpowder', 'Four more firework panes in every window'], net: ['Guardian net', 'Start every window with a safety net'], spark: ['Loaded sparks', 'Start every window with the spark shooter'], score: ['Gilded', '25% more points'], life: ['Spare marble', 'One extra marble, right now'], luck: ['Lucky draught', 'Power-ups fall more often'] };
const charm = k => run && run.charms && run.charms[k] || 0, has = k => save.up.includes(k);
const base = () => 104 * (has('bar') ? 1.1 : 1) * (1 + .15 * charm('wide'));
const lives = () => 3 + has('life');
const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };
const streak = () => save.daily.day === dayKey() || save.daily.day === yesterday() ? save.daily.streak : 0;
function buzz(n) { if (save.buzz && mode === 'play' && navigator.vibrate) try { navigator.vibrate(n); } catch {} }
function newGoal() { const free = Object.keys(GOALS).filter(k => !save.goals.some(g => g.k === k)), k = free[Math.random() * free.length | 0], t = Math.min(GOALS[k][1].length - 1, Math.floor(save.done / 6)); return { k, n: GOALS[k][1][t], have: 0, pay: 25 + t * 15 }; }
while (save.goals.length < 3) save.goals.push(newGoal());
const goalText = g => GOALS[g.k][0].replace('#', g.n).replace(/^(\D*1 (?:brass |firework )?)(window|guardian|porthole)s\b/, '$1$2');
function track(k, n = 1) {
  if (!run) return; const i = save.goals.findIndex(g => g.k === k); if (i < 0) return; const g = save.goals[i]; g.have = GOALS[k][2] ? Math.max(g.have, n) : g.have + n;
  if (g.have >= g.n) { save.sh += g.pay; save.done++; toast(`Goal done: ${goalText(g)}. ${g.pay} shards!`); Snd.win(); save.goals[i] = newGoal(); keep(); }
}
let toastT; function toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
const goalList = () => '<ul class="goals">' + save.goals.map(g => `<li><span>${goalText(g)}</span><b>${g.pay} shards</b><progress max="${g.n}" value="${g.have}"></progress><small>${Math.min(g.have, g.n)} of ${g.n}</small></li>`).join('') + '</ul>';
function goals() { dialog('Goals', goalList() + `<p>Finish a goal to earn shards and get a new one. You have finished ${save.done}.</p>`, [['Back', menu]]); }
function daily() {
  let s = dayKey() % 2147483647; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) rnd();
  run = { daily: 1, score: 0, lives: 3 }; mode = 'play'; size(); start({ ...randomWindow(6, rnd), name: "Today's window", world: dayKey() % 4, moths: 1, sway: 0 }); show();
}
function dailyDone(clear) {
  const D = save.daily, extra = clear ? Math.max(0, 180 - Math.round(S.t)) * 5 + run.lives * 200 : 0, first = D.day !== dayKey(); run.score += extra;
  if (first) { D.streak = D.day === yesterday() ? D.streak + 1 : 1; D.best = 0; D.day = dayKey(); } const pay = first ? 20 + Math.min(7, D.streak) * 5 : 0, top = run.score > D.best; D.best = Math.max(D.best, run.score); save.sh += pay; keep();
  const line = `Pane Relief, daily window ${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}: ${D.best} points, ${D.streak}-day streak`;
  dialog(clear ? "Today's window cleared" : 'Out of marbles', stats([['score', run.score], ["today's best", D.best], [D.streak === 1 ? 'day' : 'days in a row', D.streak]]) + (clear ? `<p>Includes ${extra} for speed and spare marbles.</p>` : '') + (pay ? `<p>${pay} shards for playing today.</p>` : top ? '<p>A new best for today!</p>' : ''),
    [['Try to beat it', daily], ['Copy result', e => { navigator.clipboard?.writeText(line).then(() => toast('Copied. Paste it to a friend.'), () => toast(line)); if (!navigator.clipboard) toast(line); }, 'b'], ['Menu', menu, 'b']]);
}
function charms() {
  const all = Object.keys(CHARMS).sort(() => Math.random() - .5).slice(0, 3), n = run.round;
  dialog('Choose a charm', `<p>Window ${n - 1} cleared. Your charm lasts for this whole run.${n % 5 === 0 ? ' A guardian is waiting in the next window.' : ''}</p>`, all.map(k => [CHARMS[k][0], () => { run.charms[k] = charm(k) + 1; if (k === 'life') run.lives = Math.min(9, run.lives + 1); mode = 'play'; show(); start(randomWindow(run.round)); }]));
  $('db').classList.add('pick3'); [...$('db').children].forEach((b, i) => { const s = document.createElement('span'); s.textContent = CHARMS[all[i]][1]; b.append(s); });
}
function workshop() {
  mode = 'menu'; run = null; $('ph').textContent = 'Workshop'; const box = [], sec = (t, x) => { const h = document.createElement('h3'), g = document.createElement('div'); h.innerHTML = `${t}<span>${x}</span>`; g.className = 'g shop'; box.push(h, g); return g; };
  const item = (g, name, price, own, on, art, f, note) => { const b = document.createElement('button'), s = document.createElement('i'); s.textContent = on ? 'In use' : own ? (note ? 'Yours' : 'Use') : price + ' shards'; b.className = (on ? 'use ' : '') + (own ? '' : 'buy'); b.disabled = !own && save.sh < price; if (art) { const c = document.createElement('canvas'); c.width = 200; c.height = 120; const q = c.getContext('2d'); q.translate(100, 60); art(q); b.append(c); } b.append(name); if (note) { const n = document.createElement('small'); n.textContent = note; b.append(n); } b.append(s); b.onclick = () => { Snd.start(); if (!own) { save.sh -= price; Snd.good(); } f(); keep(); sprites = {}; const y = $('pick').scrollTop; workshop(); $('pick').scrollTop = y; }; g.append(b); };
  const a = sec('Upgrades', `You have ${save.sh} shards`); for (const k in UPS) item(a, UPS[k][0], UPS[k][1], has(k), 0, null, () => has(k) || save.up.push(k), UPS[k][2]);
  const m = sec('Marbles', ''); for (const k in MARBLES) item(m, MARBLES[k][0], MARBLES[k][1], save.own.includes(k), save.marble === k, q => { q.scale(4.4, 4.4); marbleArt(q, 0, 1, MARBLES[k]); marbleArt(q, 0, 0, MARBLES[k]); }, () => { save.own.includes(k) || save.own.push(k); save.marble = k; });
  const r = sec('Bars', ''); for (const k in BARS) item(r, BARS[k][0], BARS[k][1], save.own.includes(k), save.bar === k, q => { q.scale(1.6, 1.6); barArt(q, 104, '#17b0c4', BARS[k]); }, () => { save.own.includes(k) || save.own.push(k); save.bar = k; });
  $('pl').replaceChildren(...box); show('pick');
}
function settings() {
  const names = { .9: 'slow', 1.35: 'normal', 1.9: 'fast' }, next = { .9: 1.35, 1.35: 1.9, 1.9: .9 };
  dialog('Settings', '<p>Finger speed sets how far the bar moves when you slide.</p>', [['Done', menu], ['Finger: ' + names[save.sens], () => { save.sens = next[save.sens]; keep(); settings(); }, 'b'], ['Vibration ' + (save.buzz ? 'on' : 'off'), () => { save.buzz = !save.buzz; keep(); settings(); }, 'b'], ['Music ' + (save.music ? 'on' : 'off'), () => { flip('music'); settings(); }, 'b'], ['Sound ' + (save.on ? 'on' : 'off'), () => { flip('on'); settings(); }, 'b']]);
}
// ---------- guardian: a great moth that has to be beaten as well as the glass ----------
const newBoss = n => ({ x: 300, y: 585, hp: n, max: n, a: 0, cd: 3, inv: 0, pop: 0 });
function hurtBoss() {
  const B = S.boss; if (!B || B.inv > 0) return; B.hp--; B.inv = .18; B.pop = .25; S.idle = 0; S.shake = .12; points(50, B.x, B.y - 50); Snd.lead(); Snd.crack(); buzz(20); flash(B.x, B.y, 't', 1.5);
  if (B.hp <= 0) { S.boss = null; S.shake = .6; Snd.boom(); points(500, B.x, B.y); flash(B.x, B.y, 'y', 5); track('boss'); for (let i = 0; i < 10; i++) S.gems.push({ x: B.x, y: B.y, vx: (Math.random() - .5) * 300, vy: -Math.random() * 260, a: i }); S.pops.push({ x: B.x, y: B.y + 40, n: 'Guardian beaten!', t: 1.8, big: 1 }); }
}
function moveBoss(dt) {
  const B = S.boss; B.a += dt; B.inv -= dt; B.pop = Math.max(0, B.pop - dt); B.x = 300 + Math.sin(B.a * .55) * 215; B.y = 588 + Math.sin(B.a * 1.3) * 30;
  if (S.balls.some(b => b.stuck == null) && (B.cd -= dt) < 0) { B.cd = 3.4 + B.hp / B.max * 2; S.cinders.push({ x: B.x, y: B.y + 30, vx: clamp((S.px - B.x) * .35, -90, 90), a: 0 }); Snd.zap(); }
}

// ---------- rules ----------
function points(n, x, y) { if (!run) return; n = Math.round(n * (S.blaze > 0 ? 2 : 1) * (1 + .25 * charm('score'))); run.score += n; S.pops.push({ x, y, n: '+' + n, t: .7 }); }
function hit(c, power) {
  if (c.hp > 9) { Snd.lead(); return; }
  c.hp -= power ? 9 : 1; S.idle = 0; dirty = true;
  if (c.hp > 0) { Snd.crack(); shards(c, 4); return; }
  if (S.grid[c.x + ',' + c.y] !== c) return;
  c.keys.forEach(k => delete S.grid[k]); S.cells.splice(S.cells.indexOf(c), 1); S.left--;
  S.combo++; S.maxc = Math.max(S.maxc, S.combo);
  const m = 1 + Math.floor(S.combo / 6); points((c.thick ? 20 : 10) * m, c.mx + S.sx, c.my + S.top);
  if (run) {
    track('panes'); track('combo', S.combo); if (c.k === '*') track('burst'); buzz(c.k === '*' ? 45 : 7);
    if (S.blaze <= 0 && (S.heat += .05 * (1 + .4 * charm('heat'))) >= 1) { S.heat = 0; S.blaze = 7; Snd.boom(); track('blaze'); S.pops.push({ x: 300, y: 560, n: 'Blaze! Double points', t: 1.8, big: 1 }); }
    if (Math.random() < .14 * (1 + charm('rich'))) S.gems.push({ x: c.mx + S.sx, y: c.my + S.top, vx: (Math.random() - .5) * 90, vy: -120, a: Math.random() * 6 });
  }
  Snd.glass(S.combo); shards(c, 14); flash(c.mx + S.sx, c.my + S.top, c.k, c.k === '*' ? 4 : 1);
  if (S.exit && S.exit.c === c) { S.exit.on = S.t || .01; S.pops.push({ x: S.exit.x, y: S.exit.y + 60, n: 'Way out found!', t: 1.6, big: 1 }); Snd.good(); }
  if (c.k === '*') { Snd.boom(); S.shake = .35; S.stop = .05; for (let a = -1; a <= c.w / CW; a++) for (let b = -1; b < 2; b++) { const n = S.grid[(c.x + a) + ',' + (c.y + b)]; if (n && n.hp < 9) hit(n, 1); } }
  else if (c.k === '@') { const b = S.balls.find(b => !b.stuck && b.vy) || S.balls[0]; split(b); Snd.good(); }
  else if (Math.random() < .15 * (1 + .4 * charm('luck')) && S.drops.length < 4) S.drops.push({ x: c.mx + S.sx, y: c.my + S.top, k: pickPower(), a: 0 });
}
function pickPower() { const e = Object.entries(POWER); let n = Math.random() * e.reduce((a, [, v]) => a + v[2], 0); for (const [k, v] of e) if ((n -= v[2]) < 0) return k; return 'wide'; }
function split(b) {
  if (!b || S.balls.length > 14) return; const s = Math.hypot(b.vx, b.vy) || speed(), a = b.vy ? Math.atan2(b.vy, b.vx) : -1.57;
  for (const d of [-.45, .45]) S.balls.push({ x: b.x, y: b.y, vx: Math.cos(a + d) * s, vy: Math.sin(a + d) * s, stuck: null, tr: [] });
}
function take(d) {
  const [name, good] = POWER[d.k]; good ? Snd.good() : Snd.bad(); buzz(good ? 15 : 40); if (good) track('power');
  S.pops.push({ x: S.px, y: PY() - 40, n: name, t: 1.4, big: 1 }); if (good) points(50, S.px, PY() - 70);
  if (d.k === 'multi') [...S.balls].slice(0, 4).forEach(b => { release(b); split(b); });
  else if (d.k === 'life') { if (run) run.lives = Math.min(9, run.lives + 1); }
  else if (d.k === 'net') S.net = 1;
  else { const opp = { wide: 'small', small: 'wide', slow: 'fast', fast: 'slow' }[d.k]; if (opp) delete S.eff[opp]; S.eff[d.k] = { fire: 7, shoot: 9, fast: 9, small: 11 }[d.k] || 16; if (good && has('time')) S.eff[d.k] *= 1.33; }
}
function release(b) { if (b.stuck == null) return; const a = -Math.PI / 2 + clamp(b.stuck / (S.pw / 2), -1, 1) * 1 + (b.stuck ? 0 : (Math.random() - .5) * .5), v = speed(); b.stuck = null; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; Snd.paddle(); }
function action() { if (!S || S.over) return; let any = 0; S.balls.forEach(b => { if (b.stuck != null) { release(b); any = 1; } }); if (!any && S.eff.shoot && S.cd <= 0) { S.cd = .28; Snd.zap(); S.shots.push({ x: S.px - S.pw / 2 + 8, y: PY() }, { x: S.px + S.pw / 2 - 8, y: PY() }); } }
function shards(c, n) { if (calm) n = 3; for (let i = 0; i < n && S.bits.length < 260; i++) S.bits.push({ x: c.mx + S.sx + (Math.random() - .5) * c.w, y: c.my + S.top + (Math.random() - .5) * CH, vx: (Math.random() - .5) * 340, vy: -Math.random() * 220, a: Math.random() * 6, w: (Math.random() - .5) * 14, s: 4 + Math.random() * 10, c: c.k, t: 1.2 }); }

function nearest(p, x, y) { // closest point on a convex pane, and whether the point is inside it
  let best = 1e9, bx, by, inside = true;
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i], [cxx, cy] = p[(i + 1) % p.length], dx = cxx - ax, dy = cy - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    const qx = ax + dx * t, qy = ay + dy * t, d = Math.hypot(x - qx, y - qy); if (d < best) { best = d; bx = qx; by = qy; }
    if (dx * (y - ay) - dy * (x - ax) < 0) inside = false;
  }
  return { d: best, x: bx, y: by, inside };
}
function touch(x, y, r) {
  const gx = Math.floor(x / CW), gy = Math.floor(y / CH); let b = null;
  for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) { const c = S.grid[(gx + a) + ',' + (gy + e)]; if (!c) continue; const n = nearest(c.p, x, y), d = n.inside ? -n.d : n.d; if (d < r && (!b || d < b.dd)) b = { c, dd: d, ...n }; }
  return b;
}
function moveBall(b, dt) {
  const v = speed(), l = Math.hypot(b.vx, b.vy) || 1; b.vx *= v / l; b.vy *= v / l;
  if (Math.abs(b.vy) < v * .22) { b.vy = v * .24 * (b.vy < 0 ? -1 : 1); }
  const n = Math.ceil(v * dt / 5), h = dt / n;
  for (let i = 0; i < n; i++) {
    b.x += b.vx * h; b.y += b.vy * h;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); Snd.wall(); } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); Snd.wall(); } if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); Snd.wall(); }
    const t = touch(b.x - S.sx, b.y - S.top, R);
    if (t) {
      const f = S.eff.fire && t.c.hp < 9;
      if (!f) {
        let nx = b.x - S.sx - t.x, ny = b.y - S.top - t.y, q = Math.hypot(nx, ny);
        if (q < .01) { nx = 0; ny = -Math.sign(b.vy) || 1; q = 1; } nx /= q; ny /= q; if (t.inside) { nx = -nx; ny = -ny; }
        b.x = t.x + S.sx + nx * (R + .1); b.y = t.y + S.top + ny * (R + .1);
        const dot = b.vx * nx + b.vy * ny; if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; }
      }
      hit(t.c, f);
    }
    const py = PY();
    if (b.vy > 0 && b.y > py - R && b.y < py + 14 && Math.abs(b.x - S.px) < S.pw / 2 + R * .8) {
      const o = clamp((b.x - S.px) / (S.pw / 2), -1, 1); b.y = py - R; S.combo = 0; S.hitT = .12;
      if (S.eff.grab) { b.stuck = o * S.pw / 2 || .01; b.st = S.t; Snd.paddle(); return; }
      const a = -Math.PI / 2 + o * 1.08; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; Snd.paddle();
    }
    if (S.net && b.vy > 0 && b.y > H - 30 - R) { b.y = H - 30 - R; b.vy = -Math.abs(b.vy); S.net = 0; Snd.good(); }
    for (const m of S.moths) if (!m.dead && Math.hypot(b.x - m.x, b.y - m.y) < 28) { const dx = b.x - m.x, dy = b.y - m.y, q = Math.hypot(dx, dy) || 1, d = b.vx * dx / q + b.vy * dy / q; if (d < 0) { b.vx -= 2 * d * dx / q; b.vy -= 2 * d * dy / q; } m.dead = 9; points(75, m.x, m.y); track('moth'); Snd.crack(); }
    if (S.boss) { const B = S.boss, dx = b.x - B.x, dy = b.y - B.y, q = Math.hypot(dx, dy) || 1; if (q < 46) { const d = (b.vx * dx + b.vy * dy) / q; if (d < 0) { b.vx -= 2 * d * dx / q; b.vy -= 2 * d * dy / q; } b.x = B.x + dx / q * 46.5; b.y = B.y + dy / q * 46.5; hurtBoss(); } }
  }
}
function step(dt) {
  if (!S) return; S.t += dt; S.cd -= dt; S.shake = Math.max(0, S.shake - dt); S.hitT = Math.max(0, (S.hitT || 0) - dt);
  for (const a of ['bits', 'pops']) S[a] = S[a].filter(p => (p.t -= dt) > 0);
  for (const p of S.bits) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; } for (const p of S.pops) p.y -= 40 * dt;
  if (S.flash) S.flash = S.flash.filter(f => (f.t += dt) < 1);
  if (S.over) { S.over -= dt; if (S.over <= 0) { S.over = 1e9; S.done(); } return; }
  if (S.balls.some(b => b.stuck == null)) for (const k in S.eff) if ((S.eff[k] -= dt) <= 0) delete S.eff[k];
  S.tw = base() * (S.eff.wide ? 1.5 : S.eff.small ? .65 : 1); S.heat = Math.max(0, S.heat - dt * .03); S.blaze = Math.max(0, S.blaze - dt); Snd.heat = S.blaze > 0 ? 1 : S.heat;
  if (S.boss) moveBoss(dt); S.pw += (S.tw - S.pw) * Math.min(1, dt * 10);
  if (S.lv.sway && !calm) S.sx = Math.sin(S.t * .7) * 8;
  if (bot || mode === 'menu') { const b = S.balls.filter(b => b.vy > 0 || b.stuck != null).sort((a, b) => b.y - a.y)[0]; if (b && b.stuck == null) S.tx = b.x + Math.sin(S.t * 3) * S.pw * .36; if (S.balls.some(b => b.stuck != null) && S.t % 1 > .7) action(); if (S.eff.shoot) action(); }
  const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); S.kv = kx ? clamp((S.kv || 0) + kx * dt * 5200, -900, 900) * (Math.sign(S.kv || kx) === kx ? 1 : 0) : 0; if (kx) S.tx = S.px + S.kv * dt;
  S.tx = clamp(S.tx, S.pw / 2, W - S.pw / 2); S.px += (S.tx - S.px) * Math.min(1, dt * 45);
  for (const b of S.balls) {
    if (b.stuck != null) { b.x = S.px + b.stuck; b.y = PY() - R; b.tr = []; if (b.st && S.t - b.st > 4) release(b); continue; }
    if (!calm) { b.tr.push(b.x, b.y); if (b.tr.length > 20) b.tr.splice(0, 2); } moveBall(b, dt);
  }
  if (S.exit && S.exit.on && S.t > S.exit.on + .4 && !S.over && S.left > 0) { const b = S.balls.find(b => Math.hypot(b.x - S.exit.x, b.y - S.exit.y) < 25); if (b) { S.balls = []; points(250, S.exit.x, S.exit.y + 40); S.over = .8; S.done = won; track('exit'); Snd.win(); hud(); return; } }
  S.balls = S.balls.filter(b => b.y < H + 30);
  for (const s of S.shots) { s.y -= 760 * dt; const t = touch(s.x - S.sx, s.y - S.top, 3); if (S.boss && Math.hypot(s.x - S.boss.x, s.y - S.boss.y) < 44) { s.y = -99; hurtBoss(); } else if (t) { s.y = -99; hit(t.c); } } S.shots = S.shots.filter(s => s.y > 0);
  for (const d of S.drops) { d.y += 175 * dt; d.a += dt; if (d.y > PY() - 16 && d.y < PY() + 26 && Math.abs(d.x - S.px) < S.pw / 2 + 16) { d.y = 9e3; take(d); } } S.drops = S.drops.filter(d => d.y < H + 30);
  const caught = d => d.y > PY() - 14 && d.y < PY() + 28 && Math.abs(d.x - S.px) < S.pw / 2 + 12;
  for (const g of S.gems) { g.vy = Math.min(210, g.vy + 420 * dt); g.x = clamp(g.x + g.vx * dt + (has('magnet') && g.y > 300 ? clamp(S.px - g.x, -110, 110) * dt * 1.4 : 0), 12, W - 12); g.y += g.vy * dt; g.a += dt * 3; if (caught(g)) { g.y = 9e3; if (run) { save.sh++; run.sh = (run.sh || 0) + 1; track('gems'); } points(15, g.x, PY() - 30); Snd.tone(Snd.note(17 + (run?.sh || 0) % 5), .25, .12, 'triangle'); } } S.gems = S.gems.filter(g => g.y < H + 20);
  for (const d of S.cinders) { d.y += 190 * dt; d.x += d.vx * dt; d.a += dt; if (caught(d)) { d.y = 9e3; delete S.eff.wide; S.eff.small = 7; Snd.bad(); buzz(60); S.pops.push({ x: S.px, y: PY() - 40, n: 'Singed! Short bar', t: 1.4, big: 1 }); } } S.cinders = S.cinders.filter(d => d.y < H + 20);
  for (const m of S.moths) { if (m.dead) { m.dead -= dt; if (m.dead <= 0) { Object.assign(m, newMoth(0), { x: Math.random() < .5 ? 20 : W - 20 }); m.dead = 0; } continue; } m.a += dt; m.x = clamp(m.x + Math.sin(m.a * 1.3) * 90 * dt, 20, W - 20); m.y = clamp(m.y + Math.cos(m.a * 1.9) * 80 * dt, S.top + 440, PY() - 150); }
  // a draught breaks a leftover pane when nothing has happened for a while
  if (S.balls.some(b => b.stuck == null)) S.idle += dt;
  if (S.idle > (S.left <= 5 ? 9 : 16)) { const c = S.cells.filter(c => c.hp < 9); if (c.length) { hit(c[Math.random() * c.length | 0], 1); S.balls.forEach(b => { if (b.stuck == null) b.vx += (Math.random() - .5) * 300; }); } else if (S.boss) hurtBoss(); S.idle = 0; }
  if (S.left <= 0 && !S.boss) { S.over = 1.1; if (run) { const g = S.gems.length; save.sh += g; run.sh = (run.sh || 0) + g; if (!S.lost) track('clean'); } S.cells.forEach(c => shards(c, 3)); Snd.win(); S.done = won; if (S.exit) points(500, W / 2, 300); }
  else if (!S.balls.length) {
    S.lost++; S.combo = 0; S.eff = {}; S.drops = []; S.cinders = []; S.heat = 0; S.blaze = 0; buzz(90); if (run) run.lives--; Snd.lose();
    if (run && run.lives <= 0) { S.over = .9; S.done = lost; } else serve();
  }
  hud();
}
function won() {
  if (mode === 'menu') return start(LEVELS[Math.random() * 24 | 0]);
  if (run.endless) { run.round++; run.lives = Math.min(9, run.lives + (run.round % 3 === 0)); save.sh += 5; keep(); return charms(); }
  if (run.daily) return dailyDone(1);
  if (run.classic) {
    const n = run.wall + 1; save.wall = Math.max(save.wall || 0, n % 100); save.cbest = Math.max(save.cbest || 0, run.score); keep();
    if (n < 100) { run.wall = n; return start(WALLS[n]); }
    return dialog('All 100 walls down!', `Final score ${run.score}.`, [['Play again', () => classic(0)], ['Menu', menu, 'b']], '★★★');
  }
  const par = 40 + S.total * 1.3, st = 1 + (S.lost === 0) + (S.t < par), i = run.level, last = i === 23;
  const pay = 5 + 10 * Math.max(0, st - (save.stars[i] || 0)); save.sh += pay; save.stars[i] = Math.max(save.stars[i] || 0, st); save.score[i] = Math.max(save.score[i] || 0, run.score - run.from); keep();
  dialog(last ? 'Every window open!' : S.lv.name + ' cleared', stats([['score', run.score], ['shards', (run.sh || 0) + pay], ['seconds', Math.round(S.t)]]) + `<p>Stars: clear the window, lose no marble, finish within ${Math.round(par)} seconds.</p>`,
    [[last ? 'Back to menu' : 'Next window', () => last ? menu() : play(i + 1, run)], ['Play again', () => play(i), 'b'], ['Windows', pick, 'b']], '★'.repeat(st) + '☆'.repeat(3 - st));
}
function lost() {
  if (run.daily) return dailyDone(0);
  if (!run.cont && save.sh >= 30) { keep(); return dialog('Out of marbles', `<p>${S.left} panes to go. Use 30 of your ${save.sh} shards for two more marbles? You can do this once a game.</p>`, [['Carry on, 30 shards', () => { save.sh -= 30; keep(); run.cont = 1; run.lives = 2; S.over = 0; mode = 'play'; show(); serve(); hud(); }], ['Finish here', () => { run.cont = 1; lost(); }, 'b']]); }
  if (run.classic) { const w = run.wall, top = run.score > (save.cbest || 0); if (top) { save.cbest = run.score; keep(); }
    return dialog('Out of marbles', `Wall ${w + 1} of 100, score ${run.score}.${top ? ' That is a new best.' : ' Your best is ' + save.cbest + '.'}`, [['Try this wall again', () => classic(w)], ...(w ? [['Start from wall 1', () => classic(0), 'b']] : []), ['Menu', menu, 'b']]); }
  const e = run.endless, top = e && run.score > save.best; if (top) { save.best = run.score; keep(); }
  dialog('Out of marbles', e ? `You reached window ${run.round} with ${run.score} points.${top ? ' That is a new best.' : ' Your best is ' + save.best + '.'}` : `${S.left} panes were left. Score ${run.score}.` + `</p>${goalList()}<p>`, [['Try again', () => e ? endless() : play(run.level)], ['Menu', menu, 'b']]);
}

// ---------- screens ----------
function show(id) { for (const k of ['menu', 'pick', 'dlg']) { if (k === 'pick' && k === id && !$(k).classList.contains('on')) $(k).scrollTop = 0; $(k).classList.toggle('on', k === id); } $('hud').hidden = mode === 'menu'; }
const STAR = (on, i) => `<svg viewBox="0 0 48 46" style="animation-delay:${i * .16}s" class="${on ? 'y' : ''}" aria-label="${on ? 'star' : 'empty star'}"><path d="M24 2l6.6 14.2 15.4 2-11.3 10.7L37.5 44 24 36.500 10.500 44l2.800-15.100L2 18.200l15.400-2z"/><path class="f" d="M24 2v34.500L10.500 44l2.800-15.100L2 18.200l15.400-2z"/></svg>`;
const stats = a => '<dl>' + a.map(([k, v]) => `<div><dd>${v}</dd><dt>${k}</dt></div>`).join('') + '</dl>';
function dialog(t, html, btns, stars = '') { $('db').classList.remove('pick3'); mode = mode === 'menu' ? 'menu' : 'dialog'; $('dt').textContent = t; $('dx').innerHTML = html && html[0] !== '<' ? '<p>' + html + '</p>' : html; $('stars').innerHTML = [...stars].map((s, i) => STAR(s === '★', i)).join(''); $('db').replaceChildren(...btns.map(([n, f, k]) => { const b = document.createElement('button'); b.textContent = n; b.className = k || ''; b.onclick = () => { Snd.start(); f(); }; return b; })); show('dlg'); if (keyed) $('db').firstChild.focus({ preventScroll: true }); }
function menu() {
  mode = 'menu'; run = null; size(); start(LEVELS[23]); show('menu'); const n = Object.keys(save.stars).length, st = Object.values(save.stars).reduce((a, b) => a + b, 0), i = nextUp();
  $('mp').innerHTML = `<b>${n ? 'Continue' : 'Play'}</b><span>${LEVELS[i].name}, window ${i + 1} of 24</span>`; $('mw').innerHTML = `<b>Gallery</b><span>${st} of 72 stars</span>`;
  $('mc').innerHTML = `<b>Classic walls</b><span>Wall ${(save.wall || 0) + 1} of 100</span>`; $('me').innerHTML = `<b>Endless</b><span>${save.best ? 'Best ' + save.best : 'Charms and guardians'}</span>`;
  $('md').innerHTML = `<b>Daily</b><span>${save.daily.day === dayKey() ? 'Best ' + save.daily.best : streak() ? streak() + '-day streak' : 'New window today'}</span>`; $('md').classList.toggle('new', save.daily.day !== dayKey());
  $('mk').innerHTML = `<b>Workshop</b><span>${save.sh} shards</span>`; $('mg').innerHTML = `<b>Goals</b><span>${save.goals.filter(g => g.have).length} of 3 begun</span>`;
}
const nextUp = () => Math.max(0, LEVELS.findIndex((_, i) => !save.stars[i]));
function play(i, from) { run = { level: i, score: from ? from.score : 0, lives: from ? Math.max(lives(), from.lives) : lives() }; run.from = run.score; mode = 'play'; size(); start(LEVELS[i]); show(); }
function classic(w) { run = { classic: 1, wall: w, score: 0, lives: lives() }; mode = 'play'; size(); start(WALLS[w]); show(); }
function endless() { run = { endless: 1, round: 1, score: 0, lives: lives(), charms: {} }; mode = 'play'; size(); start(randomWindow(1)); show(); }
function pause() { if (mode !== 'play' || S.over) return; keep(); dialog('Paused', goalList(), [['Carry on', () => { mode = 'play'; show(); }], ['Restart', () => run.daily ? daily() : run.classic ? classic(run.wall) : run.endless ? endless() : play(run.level), 'b'], [save.music ? 'Music off' : 'Music on', () => { flip('music'); mode = 'play'; pause(); }, 'b'], [save.on ? 'Sound off' : 'Sound on', () => { flip('on'); mode = 'play'; pause(); }, 'b'], ['Quit', menu, 'r']]); }
function flip(k) { save[k] = !save[k]; Snd[k] = save[k]; Snd.apply(); keep(); labels(); }
function labels() { for (const [i, k, n] of [['mm', 'music', 'Music'], ['ms', 'on', 'Sound']]) { $(i).classList.toggle('off', !save[k]); $(i).setAttribute('aria-label', n + (save[k] ? ' on' : ' off')); } }
const thumbs = [];
const open = i => i % 6 === 0 || save.stars[i - 1] || save.stars[i];
function pick() {
  mode = 'menu'; run = null; $('ph').textContent = 'Gallery'; $('pl').replaceChildren(...WORLDS.flatMap((w, k) => {
    const h = document.createElement('h3'), g = document.createElement('div'); h.innerHTML = `${w.name}<span>${[0, 1, 2, 3, 4, 5].reduce((a, i) => a + (save.stars[k * 6 + i] || 0), 0)} of 18 stars</span>`; g.className = 'g';
    for (let i = k * 6; i < k * 6 + 6; i++) { const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('i'), n = save.stars[i] || 0; c.width = 200; c.height = 220; const q = c.getContext('2d'); thumbs[k] ||= (() => { const t = document.createElement('canvas'); t.width = 200; t.height = 220; paintScene(t.getContext('2d'), 200, 220, k); return t; })(); q.drawImage(thumbs[k], 0, 0); q.fillStyle = 'rgba(12,14,22,.38)'; q.fillRect(0, 0, 200, 220); q.translate(16, 110 - LEVELS[i].rows.length * 5); q.scale(.28, .28); for (const p of build(LEVELS[i], 0).cells) pane(q, p); b.disabled = !open(i); s.innerHTML = open(i) ? [0, 1, 2].map(q => STAR(q < n, 0)).join('') : 'Locked'; b.append(c, LEVELS[i].name, s); b.onclick = () => { Snd.start(); play(i); }; g.append(b); }
    return [h, g];
  })); start(LEVELS[23]); show('pick');
}
function how() {
  dialog('How to play', '', [['Got it', menu]]);
  $('dx').innerHTML = '<p>Touch: slide a finger anywhere to move the bar, tap to launch or shoot.<br>Computer: mouse or arrow keys, click or Space, P to pause.</p><div id="how"></div><p>Break several panes before the marble comes back to the bar for bigger points.</p><p>Classic walls: one brick near the top hides a brass porthole. Hit the marble through it to move on, or break every brick for a bonus.</p><p>Break panes quickly to fill the Blaze meter for double points. Catch falling shards to spend in the workshop, and dodge the cinders that guardians drop.</p>';
  const T = { wide: 'Wide bar', multi: 'Three marbles from each one', grab: 'Sticky bar', slow: 'Slow marble', fire: 'Fireball goes straight through', shoot: 'Spark shooter', net: 'Safety net, saves one marble', life: 'Extra marble', small: 'Short bar (dodge it)', fast: 'Fast marble (dodge it)' };
  
  for (const k in T) { const c = document.createElement('canvas'), s = document.createElement('span'); c.width = c.height = 88; const q = c.getContext('2d'); q.scale(2, 2); token(q, 22, 21, k); s.textContent = T[k]; $('how').append(c, s); }
}
function hud() { if (!run) return; const k = [run.score, run.lives, S.lv.name, S.combo > 5 ? 1 + Math.floor(S.combo / 6) : 0].join('|'); if (k === hudKey) return; hudKey = k; $('hs').textContent = run.score; $('hn').textContent = S.combo > 5 ? 'Points ×' + (1 + Math.floor(S.combo / 6)) : S.lv.name; $('hl').innerHTML = run.lives > 5 ? '<i></i>×' + run.lives : '<i></i>'.repeat(run.lives); $('hl').setAttribute('aria-label', run.lives + ' marbles'); }

// ---------- drawing ----------
// The lit room is drawn by render.js on the #gl canvas. This part draws what moves, on the canvas above it.
let glOn = Gfx.init($('gl')), flat = null, intro = 1, sprites = {}, FW = 10;
function size() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = vh * dpr;
  const bar = 60, m = vw < 700 ? 9 : 16, ah = vh - bar - m, aw = vw - m * 2; H = clamp(Math.round(W * ah / aw), 860, 1120); scale = Math.min(aw / W, ah / H); FW = m / scale * .98; ox = (vw - W * scale) / 2; oy = bar + Math.max(0, (ah - H * scale) / 2);
  const hd = $('hud').style; hd.left = ox - m + 'px'; hd.width = W * scale + m * 2 + 'px'; hd.top = oy - bar + 'px'; hd.height = bar - m + 'px';
  sprites = {}; Gfx.size(vw, vh, dpr, scale); dirty = true; if (S) paint();
}
function paint() { scene = Gfx.scene(S.lv.world); }
function pane(c, p) { // flat version, for the gallery and for devices without WebGL 2
  const X = p.x * CW, Y = p.y * CH; c.save(); Gfx.path(c, p.p); c.fillStyle = GLASS[p.k]; c.fill(); c.save(); c.clip();
  const g = c.createLinearGradient(X, Y, X + p.w * .5, Y + CH); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.45, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(20,0,10,.38)'); c.fillStyle = g; c.fillRect(X, Y, p.w, CH);
  Gfx.motif(c, p); if (p.thick) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; for (const r of [10, 4]) { c.beginPath(); c.arc(p.mx, p.my, r, 0, TAU); c.stroke(); } if (p.hp === 1) { c.strokeStyle = '#1b1512'; c.beginPath(); for (let i = 0; i < 7; i++) { c.moveTo(p.mx, p.my); c.lineTo(p.mx + Math.cos(i * .9) * 26, p.my + Math.sin(i * .9) * 20); } c.stroke(); } }
  c.restore(); Gfx.path(c, p.p); c.strokeStyle = '#14181b'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.restore();
}
function sprite(key, w, h, f) { // pictures drawn once at screen resolution, centred on 0,0
  let s = sprites[key]; if (!s) { const z = Math.max(2, dpr * scale), k = document.createElement('canvas'); k.width = w * z; k.height = h * z; const c = k.getContext('2d'); c.scale(z, z); c.translate(w / 2, h / 2); f(c); s = sprites[key] = { k, w, h }; } return s;
}
const put = (c, s, x, y, k = 1) => c.drawImage(s.k, x - s.w * k / 2, y - s.h * k / 2, s.w * k, s.h * k);
const halo = rgb => sprite('h' + rgb, 128, 128, c => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, `rgba(${rgb},.9)`); g.addColorStop(.25, `rgba(${rgb},.35)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); });
const metal = b => [0, .18, .5, .8, 1].map((p, i) => [p, b[i + 2]]);
const BRASS = [[0, '#fff3c0'], [.18, '#f0c45c'], [.5, '#b57a26'], [.8, '#6e4212'], [1, '#c08a3a']];
const grad = (g, st) => { st.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
const marble = (hot, core) => sprite('m' + hot + core, 26, 26, c => marbleArt(c, hot, core, MARBLES[save.marble]));
function marbleArt(c, hot, core, M) {
  if (core) { c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = grad(c.createRadialGradient(-2, -3, 1, 0, 0, R), hot ? [[0, '#fff6c8'], [.5, '#ff9a2a'], [1, '#a3200c']] : [[0, M[2]], [.55, M[3]], [1, M[4]]]); c.fill(); c.clip(); c.lineWidth = 2.6; c.strokeStyle = hot ? '#e02b12' : M[5]; c.beginPath(); c.moveTo(-9, -3); c.bezierCurveTo(-3, -9, 3, 7, 9, 1); c.stroke(); c.lineWidth = 2; c.strokeStyle = hot ? '#ffe35a' : M[6]; c.beginPath(); c.moveTo(-8, 4); c.bezierCurveTo(-2, -2, 3, 10, 8, 5); c.stroke(); }
  else { c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = grad(c.createRadialGradient(0, 0, R * .55, 0, 0, R), [[0, 'rgba(40,10,0,0)'], [1, 'rgba(50,14,0,.6)']]); c.fill(); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(-3.2, -3.8, 2.9, 1.9, -.7, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(3.6, 4, 1.5, 0, TAU); c.fill(); }
}
const bar = (w, jewel) => sprite('b' + w + jewel, w + 20, 44, c => barArt(c, w, jewel, BARS[save.bar]));
function barArt(c, w, jewel, M) {
  const h = w / 2, body = () => { c.beginPath(); c.moveTo(-h + 9, -8); c.lineTo(h - 9, -8); c.quadraticCurveTo(h, -8, h, 0); c.quadraticCurveTo(h - 3, 11, h - 18, 11); c.lineTo(-h + 18, 11); c.quadraticCurveTo(-h + 3, 11, -h, 0); c.quadraticCurveTo(-h, -8, -h + 9, -8); c.closePath(); };
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 10; c.shadowOffsetY = 6; body(); c.fillStyle = '#3a2008'; c.fill(); c.restore(); body(); c.fillStyle = grad(c.createLinearGradient(0, -8, 0, 11), metal(M)); c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#2c1705'; c.stroke();
  c.lineWidth = 1.4; c.strokeStyle = 'rgba(255,248,215,.85)'; c.beginPath(); c.moveTo(-h + 9, -6); c.lineTo(h - 9, -6); c.stroke(); c.strokeStyle = 'rgba(60,30,5,.6)'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(s * (h - 15 - i * 5), 1, 5, s > 0 ? -1.2 : 1.94, s > 0 ? 1.2 : 4.34); c.stroke(); }
  const jw = Math.min(30, w * .2); c.beginPath(); c.ellipse(0, 1, jw + 3, 7.6, 0, 0, TAU); c.fillStyle = '#4a2a0a'; c.fill(); c.beginPath(); c.ellipse(0, 1, jw, 5.4, 0, 0, TAU); c.fillStyle = grad(c.createLinearGradient(0, -5, 0, 7), [[0, '#fff'], [.3, jewel], [.65, '#10181c'], [1, jewel]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-jw * .35, -1.4, jw * .35, 1.3, 0, 0, TAU); c.fill();
}
const medal = k => sprite('t' + k, 48, 48, c => tokenArt(c, k));
function token(c, x, y, k) { c.save(); c.translate(x, y); tokenArt(c, k); c.restore(); }
function tokenArt(c, k) {
  const good = POWER[k][1], C = { wide: '#1d6fd0', multi: '#d8233f', grab: '#1c9455', slow: '#14868c', fire: '#e2571a', shoot: '#c71f52', net: '#2f7f3c', life: '#d49a12', small: '#3a3f46', fast: '#3a3f46' }[k];
  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 6; c.shadowOffsetY = 3; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fillStyle = grad(c.createLinearGradient(-10, -18, 10, 18), good ? BRASS : [[0, '#ff9c8c'], [.4, '#c22f28'], [1, '#4c0b10']]); c.fill(); c.restore(); c.lineWidth = 1.2; c.strokeStyle = '#241204'; c.stroke();
  c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fillStyle = grad(c.createRadialGradient(-4, -6, 1, 0, 0, 15), [[0, '#ffffff'], [.22, C], [1, '#0b0d14']]); c.fill(); c.stroke();
  c.strokeStyle = c.fillStyle = '#fffaf0'; c.lineWidth = 2.4; c.lineCap = c.lineJoin = 'round'; c.shadowColor = '#000'; c.shadowBlur = 2; const L = (...p) => { c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke(); }, D = (a, b, r) => { c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); };
  if (k === 'wide') { L([-8, 0], [8, 0]); L([-5, -4], [-9, 0], [-5, 4]); L([5, -4], [9, 0], [5, 4]); } if (k === 'small') { L([-10, 0], [-3, 0]); L([10, 0], [3, 0]); L([-6, -4], [-2, 0], [-6, 4]); L([6, -4], [2, 0], [6, 4]); }
  if (k === 'multi') { D(0, -5, 3.4); D(-5, 4, 3.4); D(5, 4, 3.4); } if (k === 'grab') { L([-8, 6], [8, 6]); D(0, -1, 4); }
  if (k === 'slow') { L([-5, -7], [5, -7], [-5, 7], [5, 7], [-5, -7]); } if (k === 'fast') { L([-6, -6], [0, 0], [-6, 6]); L([1, -6], [7, 0], [1, 6]); }
  if (k === 'fire') { c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(9, 0, 5, 6); c.quadraticCurveTo(0, 11, -5, 6); c.quadraticCurveTo(-8, 0, -3, -2); c.quadraticCurveTo(0, -4, 0, -10); c.fill(); }
  if (k === 'shoot') { L([-5, 7], [-5, -4]); L([5, 7], [5, -4]); D(-5, -7, 2.3); D(5, -7, 2.3); } if (k === 'net') { L([-9, 5], [9, 5]); L([-6, -6], [0, 1], [6, -6]); } if (k === 'life') { L([-6, 0], [6, 0]); L([0, -6], [0, 6]); }
  c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-3, -8, 7, 3, -.4, 0, TAU); c.fill();
}
const RGB = {}; for (const k in GLASS) RGB[k] = [1, 3, 5].map(i => parseInt(GLASS[k].slice(i, i + 2), 16));
function flash(x, y, k, p) { (S.flash ||= []).push({ x, y, t: 0, p, c: RGB[k].map(v => v / 255) }); if (S.flash.length > 6) S.flash.shift(); }
function text(c, s, x, y, px, k = '#fff8e4') { c.font = `800 ${px}px 'Alegreya Sans',sans-serif`; c.strokeStyle = 'rgba(16,12,14,.9)'; c.lineWidth = px * .22; c.strokeText(s, x, y); c.fillStyle = k; c.fillText(s, x, y); }
function draw() {
  const c = cx, z = dpr * scale, add = f => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
  if (dirty) { dirty = false; if (glOn) Gfx.panes(S, GLASS); else { flat ||= document.createElement('canvas'); flat.width = 620 * z; flat.height = 460 * z; const l = flat.getContext('2d'); l.setTransform(z, 0, 0, z, 10 * z, 8 * z); for (const p of S.cells) pane(l, p); } }
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); const q = S.shake && !calm ? S.shake * 16 : 0, jx = (Math.random() - .5) * q, jy = (Math.random() - .5) * q;
  if (glOn) Gfx.draw(S, { ox: ox + jx * scale, oy: oy + jy * scale, scale, H, fw: FW, time: performance.now() / 1000 * (calm ? .1 : 1), intro, par: calm ? 0 : (S.px - 300) * -.00001 * Math.min(1, 900 / vw) * 2 });
  else { c.drawImage(scene, 0, 0, cv.width, cv.height); c.fillStyle = 'rgba(14,16,24,.35)'; c.fillRect(0, 0, cv.width, cv.height); }
  c.setTransform(z, 0, 0, z, (ox + jx * scale) * dpr, (oy + jy * scale) * dpr); c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); if (!glOn) c.drawImage(flat, S.sx - 10, S.top - 8, 620, 460);
  if (S.exit && S.exit.on) { const e = S.exit, u = calm ? 1 : 1 + Math.sin(S.t * 5) * .08; add(() => put(c, halo('255,226,140'), e.x, e.y, 1.5 * u)); put(c, sprite('exit', 64, 64, c => { c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.fillStyle = grad(c.createLinearGradient(-14, -25, 14, 25), BRASS); c.fill(); c.strokeStyle = '#2c1705'; c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fillStyle = grad(c.createRadialGradient(0, 0, 2, 0, 0, 18), [[0, '#ffffff'], [.7, '#fff2b8'], [1, '#e8a93a']]); c.fill(); c.stroke(); c.fillStyle = '#5a350c'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.cos(i * TAU / 8) * 21.5, Math.sin(i * TAU / 8) * 21.5, 1.8, 0, TAU); c.fill(); } }), e.x, e.y); }
  for (const m of S.moths) if (!m.dead) { const f = Math.abs(Math.sin(m.a * 11)) * .75 + .25; c.save(); c.translate(m.x, m.y); c.rotate(Math.sin(m.a) * .25); for (const s of [-1, 1]) { c.save(); c.scale(s * f, 1); put(c, sprite('wing', 70, 70, c => { c.beginPath(); c.moveTo(0, -4); c.bezierCurveTo(10, -30, 34, -26, 28, -4); c.bezierCurveTo(24, 6, 12, 4, 16, 16); c.bezierCurveTo(10, 24, 2, 14, 0, 5); c.fillStyle = grad(c.createLinearGradient(0, 0, 30, -14), [[0, '#8a5a30'], [.4, '#f3dfb0'], [.75, '#d59a58'], [1, '#6b3d1e']]); c.fill(); c.strokeStyle = '#2b170b'; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.arc(17, -11, 4.4, 0, TAU); c.fillStyle = '#2b170b'; c.fill(); c.beginPath(); c.arc(17, -11, 2, 0, TAU); c.fillStyle = '#83cdec'; c.fill(); }), 0, 0); c.restore(); } put(c, sprite('bug', 20, 40, c => { c.strokeStyle = '#2b170b'; c.lineWidth = 1.3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(s * 2, -16, s * 7, -18); c.stroke(); } c.beginPath(); c.ellipse(0, 0, 4.4, 12, 0, 0, TAU); c.fillStyle = grad(c.createLinearGradient(-4, 0, 4, 0), [[0, '#b98550'], [1, '#3c2210']]); c.fill(); c.stroke(); }), 0, 0); c.restore(); }
  for (const p of S.bits) { const f = Math.cos(p.a * 1.7), [r, g, b] = RGB[p.c]; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, .25 + .75 * Math.abs(f)); c.globalAlpha = Math.min(1, p.t * 2); c.beginPath(); c.moveTo(-p.s, p.s * .5); c.lineTo(p.s * .8, p.s * .3); c.lineTo(-p.s * .1, -p.s); c.closePath(); c.fillStyle = `rgba(${r},${g},${b},.8)`; c.fill(); c.lineWidth = 1; c.strokeStyle = `rgba(255,255,255,${.25 + .7 * Math.abs(f) ** 6})`; c.stroke(); if (Math.abs(f) > .985) { c.fillStyle = '#fff'; c.fill(); } c.restore(); }
  for (const g of S.gems) { const f = Math.abs(Math.cos(g.a)); add(() => put(c, halo('120,240,210'), g.x, g.y, .34)); c.save(); c.translate(g.x, g.y); c.scale(.45 + .55 * f, 1); put(c, sprite('gem', 26, 30, c => { const P = [[0, -11], [8, -4], [6, 8], [0, 12], [-7, 7], [-8, -4]]; Gfx.path(c, P); c.fillStyle = grad(c.createLinearGradient(-8, -11, 8, 12), [[0, '#eafff8'], [.4, '#4fd8b4'], [1, '#0d6a62']]); c.fill(); c.strokeStyle = '#073a38'; c.lineWidth = 1.4; c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; Gfx.path(c, [[0, -11], [8, -4], [0, 0], [-8, -4]]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 12); c.stroke(); }), 0, 0); c.restore(); }
  for (const d of S.cinders) { add(() => put(c, halo('255,90,30'), d.x, d.y, .7 + Math.sin(d.a * 20) * .08)); c.save(); c.translate(d.x, d.y); c.rotate(d.a * 3); put(c, sprite('cinder', 28, 28, c => { Gfx.path(c, [[-9, -5], [-2, -10], [8, -7], [10, 3], [3, 10], [-7, 8]]); c.fillStyle = grad(c.createRadialGradient(0, 0, 1, 0, 0, 11), [[0, '#ffe58a'], [.45, '#f0561c'], [1, '#2a0d08']]); c.fill(); }), 0, 0); c.restore(); }
  if (S.boss) { const B = S.boss, f = .55 + .45 * Math.abs(Math.sin(B.a * 4)); add(() => put(c, halo(B.pop > 0 ? '255,255,255' : '80,220,190'), B.x, B.y, 1.7)); c.save(); c.translate(B.x, B.y); c.rotate(Math.sin(B.a * .9) * .12);
    for (const q of [-1, 1]) { c.save(); c.scale(q * f, 1); c.drawImage(sprite('gw', 130, 130, c => { c.beginPath(); c.moveTo(2, -8); c.bezierCurveTo(14, -58, 62, -52, 60, -18); c.bezierCurveTo(56, 4, 34, 6, 30, 10); c.bezierCurveTo(44, 26, 26, 34, 36, 62); c.bezierCurveTo(16, 50, 14, 30, 2, 12); c.closePath(); c.fillStyle = grad(c.createLinearGradient(0, 0, 58, -34), [[0, '#0f3f42'], [.4, '#5fd0b4'], [.7, '#d9f5c8'], [.86, '#3b8f86'], [1, '#0b2c30']]); c.fill(); c.strokeStyle = '#06191c'; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = 'rgba(6,25,28,.45)'; c.lineWidth = 1.2; for (const [x, y] of [[50, -36], [58, -18], [40, -46], [26, 24], [32, 50]]) { c.beginPath(); c.moveTo(3, -2); c.quadraticCurveTo(x * .5, y * .3, x, y); c.stroke(); } for (const [r, k] of [[10, '#06191c'], [7.5, '#ffc62e'], [4.5, '#d8233f'], [1.8, '#fff']]) { c.beginPath(); c.arc(36, -26, r, 0, TAU); c.fillStyle = k; c.fill(); } }).k, -65, -65, 130, 130); c.restore(); }
    put(c, sprite('gb', 40, 90, c => { c.strokeStyle = '#e8d9a8'; c.lineWidth = 2; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * 3, -20); c.quadraticCurveTo(q * 5, -34, q * 16, -38); c.stroke(); } c.beginPath(); c.ellipse(0, 2, 9, 25, 0, 0, TAU); c.fillStyle = grad(c.createLinearGradient(-9, 0, 9, 0), [[0, '#fff4cf'], [.5, '#cda660'], [1, '#4a3012']]); c.fill(); c.strokeStyle = '#2a1a08'; c.lineWidth = 1.6; c.stroke(); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-8, i * 6); c.quadraticCurveTo(0, i * 6 + 4, 8, i * 6); c.stroke(); } }), 0, 0); c.restore();
    c.lineCap = 'butt'; for (let i = 0; i < B.max; i++) { const w = TAU / B.max; c.beginPath(); c.arc(B.x, B.y, 72, -TAU / 4 + i * w + .05, -TAU / 4 + (i + 1) * w - .05); c.lineWidth = 7; c.strokeStyle = '#0b1214'; c.stroke(); c.lineWidth = 4; c.strokeStyle = i < B.hp ? '#ffc62e' : '#4a4032'; c.stroke(); } }
  for (const d of S.drops) { add(() => put(c, halo(POWER[d.k][1] ? '255,205,110' : '255,70,50'), d.x, d.y, .75)); const f = Math.cos(d.a * 2.2); c.save(); c.translate(d.x, d.y); c.scale(.72 + .28 * Math.abs(f), 1); put(c, medal(d.k), 0, 0); c.restore(); }
  add(() => { for (const s of S.shots) { put(c, halo('255,120,90'), s.x, s.y, .4); c.fillStyle = '#fff0c0'; c.fillRect(s.x - 1.8, s.y - 12, 3.6, 22); } if (S.net) { const y = H - 28; for (const [w, a] of [[12, .12], [6, .3], [2, 1]]) { c.strokeStyle = `rgba(150,235,220,${a})`; c.lineWidth = w; c.beginPath(); for (let x = 0; x <= W; x += 12) c.lineTo(x, y + Math.sin(x * .05 + S.t * 5) * 2.2); c.stroke(); } } });
  { const y = PY() + 8 + (S.hitT > 0 ? 3 : 0), s = bar(Math.round(S.tw), S.eff.grab ? '#1fc46a' : S.eff.shoot ? '#ff4a3a' : '#17b0c4'), k = S.pw / S.tw; if (S.hitT > 0) add(() => put(c, halo('255,220,150'), S.px, y, S.hitT * 9)); c.drawImage(s.k, S.px - s.w * k / 2, y - 22, s.w * k, 44); if (S.eff.shoot) for (const a of [-1, 1]) put(c, sprite('gun', 14, 22, c => { c.fillStyle = grad(c.createLinearGradient(-5, 0, 5, 0), [[0, '#ffb09a'], [.4, '#e2331f'], [1, '#5c0a0a']]); c.fillRect(-4, -9, 8, 17); c.strokeStyle = '#2c0705'; c.strokeRect(-4, -9, 8, 17); }), S.px + a * (S.pw / 2 - 8), y - 13); }
  const hot = S.eff.fire || S.blaze > 0 ? 1 : 0, GLOW = MARBLES[save.marble][7];
  add(() => { for (const b of S.balls) { for (let i = 0; i < b.tr.length; i += 2) { const f = i / b.tr.length; c.globalAlpha = f * .42; put(c, halo(hot ? '255,110,30' : GLOW), b.tr[i], b.tr[i + 1], .1 + f * .2); } c.globalAlpha = 1; put(c, halo(hot ? '255,110,30' : GLOW), b.x, b.y, .85); } });
  for (const b of S.balls) { c.save(); c.translate(b.x, b.y); c.rotate((b.x + b.y) * .035); put(c, marble(hot, 1), 0, 0); c.restore(); put(c, marble(hot, 0), b.x, b.y); }
  if (mode !== 'menu') { // Blaze meter
    const w = 250, x = W / 2 - w / 2, y = 20, f = S.blaze > 0 ? S.blaze / 7 : S.heat; c.beginPath(); c.roundRect(x - 4, y - 4, w + 8, 20, 10); c.fillStyle = '#0c1214'; c.fill(); c.strokeStyle = '#c9963c'; c.lineWidth = 2; c.stroke(); if (f > .02) { c.save(); c.beginPath(); c.roundRect(x, y, w, 12, 6); c.clip(); c.fillStyle = grad(c.createLinearGradient(x, 0, x + w, 0), [[0, '#a81f36'], [.6, '#f58a24'], [1, '#ffe35a']]); c.fillRect(x, y, w * f, 12); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, w * f, 4); c.restore(); if (S.blaze > 0) add(() => put(c, halo('255,150,50'), x + w * f, y + 6, .8)); }
    if (S.blaze > 0) { c.textAlign = 'center'; c.lineJoin = 'round'; text(c, 'Blaze ×2', W / 2, y + 40, 22, '#ffd24a'); }
  }
  c.textAlign = 'center'; c.lineJoin = 'round'; for (const p of S.pops) { c.globalAlpha = Math.min(1, p.t * 2.5); text(c, p.n, clamp(p.x, 90, W - 90), p.y, p.big ? 32 : 20, p.big ? '#ffe08a' : '#fff8e4'); } c.globalAlpha = 1;
  if (mode === 'play' && S.balls.length === 1 && S.balls[0].stuck === 0) text(c, matchMedia('(pointer:coarse)').matches ? 'Slide to move, tap to launch' : 'Click or press Space to launch', W / 2, PY() - 64, 28);
  c.restore();
}

// ---------- input ----------
let drag = null;
addEventListener('keydown', () => keyed = true, true); addEventListener('pointerdown', () => keyed = false, true);
cv.addEventListener('pointerdown', e => { Snd.start(); if (mode !== 'play') return; if (e.pointerType === 'mouse') { S.tx = (e.clientX - ox) / scale; action(); return; } if (!drag) drag = { id: e.pointerId, x: e.clientX, m: 0, t: performance.now() }; else action(); });
addEventListener('pointermove', e => { if (mode !== 'play') return; if (e.pointerType === 'mouse') S.tx = (e.clientX - ox) / scale; else if (drag && e.pointerId === drag.id) { const d = e.clientX - drag.x; drag.x = e.clientX; drag.m += Math.abs(d); S.tx = clamp(S.tx + d / scale * save.sens, S.pw / 2, W - S.pw / 2); } });
const up = e => { if (drag && e.pointerId === drag.id) { if (e.type === 'pointerup' && mode === 'play' && drag.m < 12 && performance.now() - drag.t < 400) action(); drag = null; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('keydown', e => { if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') pause(); else if (mode === 'dialog' && $('dt').textContent === 'Paused') { mode = 'play'; show(); } return; } if (mode !== 'play') return; keys[e.code] = 1; if (e.code === 'Space') { e.preventDefault(); Snd.start(); if (!e.repeat || S.eff.shoot) action(); } if (e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => delete keys[e.code]); addEventListener('blur', () => { keys = {}; pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); keep(); } });
$('gl').addEventListener('webglcontextlost', e => e.preventDefault()); $('gl').addEventListener('webglcontextrestored', () => { glOn = Gfx.init($('gl')); size(); });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(size, 80); });
const tap = (id, f) => $(id).onclick = () => { Snd.start(); f(); $(id).blur(); };
tap('bp', pause); tap('mp', () => play(nextUp())); tap('mw', pick); tap('me', endless); tap('mc', () => classic(save.wall || 0)); tap('mh', how); tap('mm', () => flip('music')); tap('ms', () => flip('on')); tap('pb', menu); tap('md', daily); tap('mk', workshop); tap('mg', goals); tap('mt', settings);

// ---------- loop ----------
let last = 0, acc = 0, manual = location.hash === '#manual';
// a short freeze on big bangs, and slow motion as the marble closes in on the last pane
function pacing(d) { if (S.stop > 0) { S.stop -= d; return calm ? 1 : .08; } if (calm || mode !== 'play') return 1; if (S.over && S.over < 5) return .55; if (S.left === 1 && !S.boss) { const c = S.cells.find(c => c.hp < 9), b = c && S.balls.find(b => b.stuck == null && Math.hypot(b.x - c.mx - S.sx, b.y - c.my - S.top) < 95 && (c.mx + S.sx - b.x) * b.vx + (c.my + S.top - b.y) * b.vy > 0); if (b) return .35; } return 1; }
function frame(t) { const d = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!manual && (mode === 'play' || (mode === 'menu' && !$('pick').classList.contains('on')))) { acc += d * pacing(d); while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } } intro = Math.min(1, intro + d * 1.3); if (!manual) { draw(); if (mode === 'play') Gfx.pace(d * 1000, size); } requestAnimationFrame(frame); }
size(); labels(); menu(); document.fonts?.ready.then(() => dirty = true);
const hot = window.claude?.hot;
try { hot?.snapshot(() => run && run.level !== undefined && S && !S.over ? { run, left: S.cells.filter(c => c.hp < 9).map(c => c.x + ',' + c.y) } : {}); } catch {}
const back = d => { if (d?.run) { play(d.run.level); run = d.run; start(LEVELS[run.level], d.left); pause(); } }; hot?.ready ? hot.ready(back) : back(hot?.data);
requestAnimationFrame(frame);
window.__game = { daily, workshop, goals, settings, charms, get save() { return save; }, step, draw, play, endless, classic, start, set intro(v) { intro = v; }, menu, pick, how, take, get S() { return S; }, get run() { return run; }, get mode() { return mode; }, set bot(v) { bot = v; } };
}
