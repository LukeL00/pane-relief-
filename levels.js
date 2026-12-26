// Each window is a picture in glass. Rows of 6 are mirrored to 12.
// Letters are glass colours, CAPITALS are thick glass (two hits),
// # lead (never breaks), * firework pane, @ prism pane (splits the ball).
const WORLDS = [
  { name: 'Harbour morning', scale: [0, 2, 4, 7, 9], root: 57, bpm: 84 },
  { name: 'Meadow noon', scale: [0, 2, 5, 7, 9], root: 55, bpm: 96 },
  { name: 'Rooftops at dusk', scale: [0, 3, 5, 7, 10], root: 52, bpm: 90 },
  { name: 'Winter night', scale: [0, 2, 3, 7, 8], root: 50, bpm: 76 },
];
const LEVELS = [
  ['Little boat', `
.....w......
.....ww.....
.....www....
.....wwww...
.....wwwww..
.....w......
.rrrrrrrrrr.
..rrrrrrrr..
ssssssssssss
bbbbbbbbbbbb`],
  ['Goldfish', `
...oooo....y
..oooooo..yy
.ookoooooyy.
oooooy*ooyy.
.oooyyoooyy.
..oooooo..yy
...oooo....y
............
s.s.s.s.s.s.`],
  ['Lighthouse', `
.....r
....rr
....y*
....ww
....rr
....ww
...rrr
...www
..kkkk
bbbbbb`],
  ['Anchor', `
....kk
...k..
....kk
.....K
..KKKK
.....K
k....K
kk...K
.kk..K
..kkKK
....kk`],
  ['Crab', `
r.....
rr....
r.r...
rrr..w
.r..rr
..rrrr
.rrr*r
..rrrr
.r.rrr
r..r..`],
  ['The big wave', `
......ssss..
....ssbbbbs.
...sbbBBbbbs
..sbbB....bb
..sbB...w..b
.sbbB...@...
.sbBB......#
sbbBBb....bb
sbbBBBbbbbbb
bbbBBBBBBBBB`],
  ['Tulip', `
r...rr
rr.rrr
rrrrrR
rrrrRR
.rrrRR
..rrrR
.....g
g....g
gg...g
.ggg.g
..gggg`],
  ['Bumblebee', `
.sss.k
ssss..
sssskk
.ssyyy
..kkkk
..yyyy
..kkkk
..yy*y
...kkk
....yy
.....k`],
  ['Toadstool', `
....rr
..rrrr
.rrwwr
rrrwwr
rwwrrr
RRRRRR
...www
....w@
....ww
....ww
gg.gww
gggggg`],
  ['Butterfly', `
oo...k
oyoo..
oyyoo.
ooybok
.oobok
..oook
.nnook
nnynok
nyynn.
.nnn..`, { sway: 1 }],
  ['Snail', `
....oooo....
...okkkko...
..okooooko..
..okokkoko.g
..okok*okog.
..okoookko.g
...okkkoogg.
....oooogggg
gggggggggggg
.GGGGGGGGGG.`],
  ['Old oak', `
...ggg
..gggg
.ggGGg
gggG*G
ggGGGG
.gggGG
..g.kk
....kk
....kK
....kK
...kkK
gggggg`, { moths: 1 }],
  ['Teapot', `
.....oo.....
....tttt....
tt.tttttttt.
.ttttwwttt.t
..tttwwttt.t
..tttttttt.t
..tTTTTTTtt.
...tttttt...
....kkkk....
kkkkkkkkkkkk`],
  ['Chimney cat', `
..k..k......
..kkkk......
..kyky.....k
..kkkk.....k
...kkkk...kk
...kkkkkkkk.
...kkk*kkkk.
...kk.kk.kk.
rrrrrrrrrrrr
RRRRRR#RRRRR`, { moths: 1 }],
  ['Balloon', `
...rrr
..rryy
.rryyo
.rryyo
.rryyo
..ryyo
...ryo
....ro
....#.
......
....kk
....k*`, { sway: 1 }],
  ['Station clock', `
..##kk
.#wwww
#wwwwk
kwwwwk
kwwwwk
kwwww@
kwwwww
#wwwww
.#wwww
..##kk`],
  ['April shower', `
s....k
..s.nn
.s.nnn
..nnrr
snnnrr
nnnrrr
n.nr.r
.....k
.s...k
s....k
..s..k`, { moths: 2 }],
  ['Weathercock', `
.......r....
.y....rrr...
yy....wwwo..
yoy..wwww...
.yowwwwww...
..www*www...
...wwwww....
.....k......
..###K###...
.....k......
...k.k.k....
....kkk.....`, { sway: 1 }],
  ['Snowflake', `
s....w
.s.s.w
..ss.w
.sssww
....ww
wwwwW@
wwwwW@
....ww
.sssww
..ss.w
.s.s.w
s....w`],
  ['Candle', `
.....y
....yo
....oy
....or
.....k
...www
...wWW
...www
...wWW
...www
.#kkkk
kkkkkk`, { moths: 2 }],
  ['Barn owl', `
.k....
.kkk.k
.kyyyk
.kyKyo
.kyyyo
kkkkkk
kkowow
kkwowo
.kkowo
..kkkk
...oo.
###.kk`],
  ['Moth and moon', `
....yyyy....
..yyyYYyyy..
.yyyY.......
yyyY....ww..
yyY....w@ww.
yyY.....ww..
yyyY.......y
.yyyYY..yyy.
..yyyyyyyy..
....yyyy....`, { moths: 3 }],
  ['Stag', `
k..k..
k.kk.k
kkk..k
..kkk.
....kk
.kkkkk
...kyk
...k*k
....kk
....kr
..KKKK
.KKKKK`, { sway: 1, moths: 1 }],
  ['Rose window', `
...#rr
.#bbyr
.bBbrr
#bbggo
bbrgoy
yrrgo@
yrrgo@
bbrgoy
#bbggo
.bBbrr
.#bbyr
...#rr`, { moths: 2 }],
].map(([name, map, opt], i) => ({
  name, world: Math.floor(i / 6), sway: 0, moths: 0, ...opt,
  rows: map.trim().split('\n').map(r => r.length === 6 ? r + [...r].reverse().join('') : r),
}));

function randomWindow(round, rnd = Math.random) {
  const cols = 'roygtbswn', pick = () => cols[rnd() * cols.length | 0];
  const pal = [pick(), pick(), pick()], rows = [], n = Math.min(12, 7 + (round >> 1));
  const fx = 1 + rnd() * 2.5, fy = 1 + rnd() * 2.5, ph = rnd() * 6, hole = -0.55 + rnd() * .3;
  for (let y = 0; y < n; y++) {
    let r = '';
    for (let x = 0; x < 6; x++) {
      const v = Math.sin((5.5 - x) / 5 * fx * 2 + ph) * Math.cos(y / n * fy * 4) + Math.sin(Math.hypot(5.5 - x, y - n / 2) * fx * .6 + ph) * .6;
      let c = v < hole ? '.' : pal[Math.abs(Math.floor(v * 2.2)) % 3];
      const q = rnd();
      if (c !== '.') {
        if (q < .02) c = '*'; else if (q < .03) c = '@';
        else if (q < .03 + Math.min(.05, round * .008)) c = '#';
        else if (q < .1 + Math.min(.35, round * .04)) c = c.toUpperCase();
      }
      r += c;
    }
    rows.push(r + [...r].reverse().join(''));
  }
  if (rows.join('').replace(/[.#]/g, '').length < 36) return randomWindow(round, rnd);
  return { name: 'Window ' + round, world: (round - 1) % 4, sway: round % 3 === 0 ? 1 : 0, moths: Math.min(3, round >> 2), rows };
}

// Classic: plain brickwork, laid like a real wall. Bricks are two cells wide;
// rows of 7 are the shifted courses, with a half brick at each end.
const WALLS = `
gggggg/yyyyyyy/gggggg/yyyyyyy
rrrrrr/o.ooo.o/rrrrrr/o.ooo.o/rrrrrr
wwwwww/ww...ww/wwooww/wwoooww/wwwwww
r.rr.r/rrr.rrr/yyyyyy/ggg.ggg/g.gg.g
GGGGGG/ttttttt/tt..tt/tt...tt/tttttt/yyyyyyy
o....o/oo...oo/oo..oo/ooo*ooo/yyyyyy/.yyyyy./..yy..
kkkkkk/k..k..k/kookoo/k..k..k/kookoo/KKKKKKK
b....y/bb...yy/bbbyyy/bbb@yyy/bbbyyy/bb...yy/b....y
rrrrrr/#.....#/gggggg/ggg*ggg/gggggg/#.....#/rrrrrr
nn..nn/nnn.nnn/RRRRRR/.RRRRR./..ww../.wwwww./oooooo
tttttt/T.T.T.T/yyyyyy/Y.Y.Y.Y/rrr*rr/R.R.R.R/oooooo
GGGGGG/g*yyy*g/gyrryg/gyr@ryg/gyrryg/g*yyy*g/GGGGGG/#.ooo.#
`.trim().split('\n').map((t, i) => ({ name: 'Wall ' + (i + 1), brick: 1, world: i % 4, sway: 0, moths: 0, rows: t.split("/") }));

// Walls 13 to 100 are built from a fixed seed, so each number is always the same wall.
for (let n = 12; n < 100; n++) {
  let s = n * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rnd();
  const all = 'roygtbwnk', pal = [0, 1, 2].map(() => all[rnd() * all.length | 0]), h = 6 + (rnd() * 5 | 0), f = 1 + rnd() * 2, g = .5 + rnd(), p = rnd() * 6, hole = -1.1 + rnd() * .5, stripes = rnd() < .4, rows = [];
  for (let y = 0; y < h; y++) {
    const len = 6 + y % 2, half = Math.ceil(len / 2), mid = (len - 1) / 2; let r = [];
    for (let x = 0; x < half; x++) {
      const v = Math.sin((mid - x) * f + p) + Math.cos(y * g + p * 2) * .7, q = rnd();
      let c = v < hole ? '.' : pal[stripes ? y % 3 : Math.floor(Math.abs(v) * 1.8) % 3];
      if (c !== '.') { if (q < .03) c = '*'; else if (q < .04) c = '@'; else if (q < .06 + n * .0005 && y) c = '#'; else if (q < .12 + n * .003) c = c.toUpperCase(); }
      r[x] = r[len - 1 - x] = c;
    }
    rows.push(r.join(''));
  }
  WALLS.push({ name: 'Wall ' + (n + 1), brick: 1, world: n % 4, sway: 0, moths: 0, rows });
}
