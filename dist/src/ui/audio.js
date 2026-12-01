// Generated sound: wind and sea, gulls and birds, a slow ney-like melody in makam Hicaz,
// interface clicks, coins, the mehter's drums and cannon fire. No audio files.
export class Sound {
  constructor() { this.on = true; this.music = true; this.ctx = null; this.time = 0; this.nextNote = 0; this.ambient = { day: 1, season: 2 }; }
  unlock() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 0.9 : 0; this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = this.music ? 0.32 : 0; this.musicBus.connect(this.master);
      // A short feedback delay gives the melody the ring of a stone hall.
      const d = this.ctx.createDelay(1); d.delayTime.value = 0.32; const fb = this.ctx.createGain(); fb.gain.value = 0.32; const wet = this.ctx.createGain(); wet.gain.value = 0.35;
      this.musicBus.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.master);
      this.startAmbient();
    } catch { this.ctx = null; }
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 0.9 : 0, this.ctx.currentTime, 0.1); }
  setMusic(v) { this.music = v; if (this.musicBus) this.musicBus.gain.setTargetAtTime(v ? 0.32 : 0, this.ctx.currentTime, 0.3); }
  noiseBuffer() {
    if (this.noise) return this.noise;
    const n = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    return (this.noise = b);
  }
  startAmbient() {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noiseBuffer(); src.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    this.windGain = c.createGain(); this.windGain.gain.value = 0.05;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.025; lfo.connect(lg); lg.connect(this.windGain.gain); lfo.start();
    src.connect(lp); lp.connect(this.windGain); this.windGain.connect(this.master); src.start();
  }
  tick(dt, { night = 0, season = 2, scene = 'city' } = {}) {
    if (!this.ctx || !this.on) return;
    this.time += dt;
    if (this.music && this.time > this.nextNote) this.phrase();
    if (scene !== 'city') return;
    if (Math.random() < dt * 0.06) this.gull();
    if (!night && season < 2 && Math.random() < dt * 0.25) this.bird();
    if (night > 0.5 && season === 1 && Math.random() < dt * 1.5) this.cricket();
  }
  tone(freq, start, dur, { type = 'sine', gain = 0.1, bus, attack = 0.02, glide } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, start + dur);
    g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(gain, start + attack); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(bus || this.master); o.start(start); o.stop(start + dur + 0.05);
  }
  // A breathy ney: a sine with a little vibrato and a puff of filtered noise.
  ney(freq, start, dur) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain();
    o.type = 'sine'; o.frequency.value = freq; vib.frequency.value = 5; vg.gain.value = freq * 0.006; vib.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(0.13, start + 0.25); g.gain.setValueAtTime(0.11, start + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(this.musicBus); o.start(start); vib.start(start); o.stop(start + dur + 0.1); vib.stop(start + dur + 0.1);
    const n = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain(); n.buffer = this.noiseBuffer(); bp.type = 'bandpass'; bp.frequency.value = freq * 2; bp.Q.value = 8;
    ng.gain.setValueAtTime(0.0001, start); ng.gain.exponentialRampToValueAtTime(0.05, start + 0.1); ng.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    n.connect(bp); bp.connect(ng); ng.connect(this.musicBus); n.start(start, Math.random()); n.stop(start + dur + 0.1);
  }
  // Hicaz on D: D Eb F# G A Bb C D, wandering by steps around the dominant.
  phrase() {
    const c = this.ctx, t0 = c.currentTime + 0.1, scale = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33];
    let idx = 4, t = t0;
    const n = 5 + Math.floor(Math.random() * 4);
    this.tone(146.83, t0, n * 1.1 + 2, { type: 'triangle', gain: 0.025, bus: this.musicBus, attack: 0.8 });
    for (let i = 0; i < n; i++) {
      idx = Math.max(0, Math.min(scale.length - 1, idx + [-2, -1, -1, 1, 1, 0][Math.floor(Math.random() * 6)]));
      if (i === n - 1) idx = Math.random() < 0.5 ? 0 : 4;
      const dur = [0.7, 1.0, 1.4, 2.0][Math.floor(Math.random() * 4)];
      this.ney(scale[idx], t, dur + 0.25); t += dur;
    }
    this.nextNote = this.time + (t - t0) + 4 + Math.random() * 6;
  }
  gull() { const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.tone(1400 - i * 80, t + i * 0.22, 0.2, { type: 'triangle', gain: 0.02, glide: 900 }); }
  bird() { const t = this.ctx.currentTime; const f = 2500 + Math.random() * 1500; for (let i = 0; i < 4; i++) this.tone(f + (i % 2) * 400, t + i * 0.08, 0.06, { gain: 0.012 }); }
  cricket() { const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.tone(4300, t + i * 0.05, 0.03, { type: 'square', gain: 0.004 }); }
  play(name) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime;
    if (name === 'tap') this.tone(660, t, 0.08, { type: 'triangle', gain: 0.05 });
    else if (name === 'open') { this.tone(440, t, 0.12, { type: 'triangle', gain: 0.04 }); this.tone(660, t + 0.06, 0.14, { type: 'triangle', gain: 0.04 }); }
    else if (name === 'paper') this.burst(t, 0.25, 1800, 0.06);
    else if (name === 'coin') { for (let i = 0; i < 4; i++) this.tone(1800 + i * 240, t + i * 0.05, 0.25, { gain: 0.03 }); }
    else if (name === 'good') { [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.09, 0.5, { type: 'triangle', gain: 0.05 })); }
    else if (name === 'bad') { this.tone(220, t, 0.5, { type: 'sawtooth', gain: 0.02, glide: 160 }); }
    else if (name === 'drum') { for (let i = 0; i < 4; i++) { this.tone(90, t + i * 0.32, 0.35, { gain: 0.25, glide: 50 }); if (i % 2) this.burst(t + i * 0.32, 0.12, 2600, 0.05); } }
    else if (name === 'zurna') { const m = [587, 523, 466, 440, 466, 523, 440]; m.forEach((f, i) => this.tone(f, t + i * 0.22, 0.24, { type: 'square', gain: 0.018 })); }
    else if (name === 'cannon') { this.tone(70, t, 0.9, { gain: 0.35, glide: 35 }); this.burst(t, 0.8, 400, 0.25); }
    else if (name === 'season') { [392, 466, 587, 523].forEach((f, i) => this.tone(f, t + i * 0.25, 0.8, { type: 'triangle', gain: 0.04 })); }
  }
  burst(t, dur, freq, gain) {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noiseBuffer(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t, Math.random()); n.stop(t + dur + 0.05);
  }
}
