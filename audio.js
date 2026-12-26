// All sound is made here with Web Audio: glass chimes, thuds and a quiet generated tune.
const Snd = {
  ac: null, heat: 0, on: true, music: true, world: 0, step: 0, next: 0,
  start() {
    if (!this.ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const ac = this.ac = new A(), comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      this.sfx = ac.createGain(); this.mus = ac.createGain(); this.sfx.connect(comp); this.mus.connect(comp);
      const b = this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.apply(); setInterval(() => this.tick(), 100);
    }
    if (this.ac.state !== 'running') this.ac.resume().catch(() => {});
  },
  apply() { if (this.ac) { this.sfx.gain.value = this.on ? .55 : 0; this.mus.gain.value = this.music ? .3 : 0; } },
  tone(f, d, v = .2, type = 'sine', to, out, at) {
    if (!this.ac || (!out && !this.on)) return; const t = at || this.ac.currentTime, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + d + .02);
  },
  hiss(d, v, f, q = 1, type = 'bandpass') {
    if (!this.ac || !this.on) return; const t = this.ac.currentTime, n = this.ac.createBufferSource(), b = this.ac.createBiquadFilter(), g = this.ac.createGain();
    n.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    n.connect(b); b.connect(g); g.connect(this.sfx); n.start(t, Math.random() * .5, d);
  },
  note(i) { const w = WORLDS[this.world], n = w.scale.length; return 440 * 2 ** ((w.root + 12 * Math.floor(i / n) + w.scale[((i % n) + n) % n] - 69) / 12); },
  glass(combo) { const f = this.note(10 + Math.min(combo, 14)); this.tone(f, .5, .16); this.tone(f * 2.76, .22, .07); this.hiss(.12, .22, 5200, .8, 'highpass'); },
  crack() { this.tone(1900, .06, .1, 'triangle'); this.hiss(.05, .25, 3500); },
  lead() { this.tone(210, .12, .22, 'triangle', 150); }, wall() { this.tone(330, .05, .07, 'triangle'); },
  paddle() { this.tone(180, .12, .3, 'sine', 120); this.tone(520, .06, .08, 'triangle'); },
  boom() { this.tone(120, .5, .5, 'sine', 35); this.hiss(.5, .5, 700, .5); },
  good() { [0, 2, 4].forEach((k, i) => this.tone(this.note(12 + k), .3, .15, 'triangle', 0, 0, this.ac && this.ac.currentTime + i * .07)); },
  bad() { this.tone(300, .4, .18, 'sawtooth', 90); }, zap() { this.tone(1300, .1, .08, 'square', 400); },
  lose() { [6, 4, 2, 0].forEach((k, i) => this.tone(this.note(5 + k), .4, .18, 'triangle', 0, 0, this.ac && this.ac.currentTime + i * .13)); },
  win() { [0, 2, 4, 5, 7, 9].forEach((k, i) => this.tone(this.note(10 + k), .7, .16, 'triangle', 0, 0, this.ac && this.ac.currentTime + i * .1)); },
  tick() {
    const ac = this.ac; if (!this.music || ac.state !== 'running' || document.hidden) return; const beat = 30 / WORLDS[this.world].bpm;
    if (this.next < ac.currentTime) this.next = ac.currentTime + .05;
    while (this.next < ac.currentTime + .25) {
      const s = this.step++, bar = s >> 4, ch = [0, 3, 1, 2][bar & 3], t = this.next;
      if (s % 8 === 0) this.tone(this.note(ch - 5), beat * 9, .3, 'triangle', 0, this.mus, t);
      if (s % 16 === 0) for (const k of [0, 2, 4]) this.tone(this.note(ch + k + 5), beat * 17, .07, 'sine', 0, this.mus, t);
      if (s % 2 === 0 ? Math.random() < .75 : Math.random() < .2) this.tone(this.note(ch + 5 + [0, 2, 4, 5, 7][Math.random() * 5 | 0]), beat * 3, .13, 'sine', 0, this.mus, t);
      if (this.heat > .35 && s % 4 === 0) this.tone(110, .16, .4, 'sine', 42, this.mus, t); // drums join in as Blaze builds
      if (this.heat > .6 && s % 4 === 2) this.tone(6200, .05, .06, 'square', 0, this.mus, t);
      if (this.heat >= 1 && s % 2) this.tone(this.note(ch), .12, .16, 'triangle', 0, this.mus, t);
      this.next += beat;
    }
  },
};
