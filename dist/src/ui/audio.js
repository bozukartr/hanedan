// Sound made on the fly, no audio files: wind, the murmur of the streets, gulls, birds and crickets;
// footsteps, hooves and oars; blades, cries and coins; a ney melody in makam Hicaz and, when blood
// is up, a darbuka rhythm under it.
export class Sound {
  constructor() {
    this.on = true; this.music = true; this.ctx = null;
    this.time = 0; this.nextNote = 4; this.stepT = 0; this.stepI = 0; this.oarT = 0; this.beat = 0; this.danger = 0;
  }
  unlock() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.on ? 0.9 : 0;
      // A gentle compressor keeps sudden hits from clipping on phone speakers.
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      this.master.connect(comp); comp.connect(c.destination);
      this.musicBus = c.createGain(); this.musicBus.gain.value = this.music ? 0.3 : 0; this.musicBus.connect(this.master);
      const d = c.createDelay(1); d.delayTime.value = 0.32; const fb = c.createGain(); fb.gain.value = 0.3; const wet = c.createGain(); wet.gain.value = 0.32;
      this.musicBus.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.master);
      this.startAmbient();
    } catch { this.ctx = null; }
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 0.9 : 0, this.ctx.currentTime, 0.1); }
  setMusic(v) { this.music = v; if (this.musicBus) this.musicBus.gain.setTargetAtTime(v ? 0.3 : 0, this.ctx.currentTime, 0.3); }
  noiseBuffer() {
    if (this.noise) return this.noise;
    const n = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    return (this.noise = b);
  }
  whiteBuffer() {
    if (this.white) return this.white;
    const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (this.white = b);
  }
  loop(buffer, type, freq, q, gain) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = buffer; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(this.master); src.start(0, Math.random());
    return g;
  }
  startAmbient() {
    const c = this.ctx;
    // Wind that rises and falls.
    this.wind = this.loop(this.noiseBuffer(), 'lowpass', 420, 0.7, 0.05);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.025; lfo.connect(lg); lg.connect(this.wind.gain); lfo.start();
    // The street: a band of voices, carts and trades, louder where people are.
    this.street = this.loop(this.noiseBuffer(), 'bandpass', 900, 0.6, 0);
    // The sea against the walls.
    this.sea = this.loop(this.noiseBuffer(), 'lowpass', 600, 0.5, 0);
    const sl = c.createOscillator(), sg = c.createGain(); sl.frequency.value = 0.12; sg.gain.value = 0.02; sl.connect(sg); sg.connect(this.sea.gain); sl.start();
  }
  // Called each frame with what the player is doing and where.
  tick(dt, { night = 0, speed = 0, mode = 'foot', near = 0, coast = 99, danger = 0 } = {}) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime;
    this.time += dt;
    this.street.gain.setTargetAtTime(Math.min(0.06, near * 0.0009) * (1 - night * 0.7), t, 0.8);
    const cd = Math.max(0, coast);
    this.sea.gain.setTargetAtTime(cd < 60 ? 0.05 * (1 - cd / 60) : 0, t, 1);
    if (this.music && this.time > this.nextNote && this.danger < 0.3) this.phrase();
    if (Math.random() < dt * (coast < 120 ? 0.12 : 0.03)) this.gull();
    if (!night && Math.random() < dt * 0.2) this.bird();
    if (night > 0.6 && Math.random() < dt * 1.2) this.cricket();
    if (Math.random() < dt * 0.025 && near > 20 && !night) this.distantCall();
    // Footsteps, hooves, oars.
    if (mode === 'foot' && speed > 0.6) {
      this.stepT -= dt * (1.3 + speed * 0.33);
      if (this.stepT <= 0) { this.stepT = 1; this.step(speed > 5 ? 0.06 : 0.035); }
    } else if (mode === 'horse' && speed > 0.8) {
      const gallop = speed > 9, rate = gallop ? 2.3 : speed > 4 ? 2.2 : 1.6;
      this.stepT -= dt * rate;
      if (this.stepT <= 0) {
        this.stepT = 1;
        const pat = gallop ? [0, 0.07, 0.15, 0.2] : speed > 4 ? [0, 0.22] : [0, 0.25, 0.5, 0.75];
        for (const o of pat) this.hoof(t + o / rate, gallop ? 0.09 : 0.06);
      }
    } else if (mode === 'boat' && speed > 0.6) {
      this.oarT -= dt;
      if (this.oarT <= 0) { this.oarT = speed > 5 ? 0.8 : 1.2; this.splash(t, 0.05); }
    }
    // Danger brings the drum in.
    this.danger += ((danger ? 1 : 0) - this.danger) * Math.min(1, dt * (danger ? 2 : 0.4));
    if (this.danger > 0.15 && this.time > this.beat) this.darbuka();
  }
  tone(freq, start, dur, { type = 'sine', gain = 0.1, bus, attack = 0.02, glide } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, start + dur);
    g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(gain, start + attack); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(bus || this.master); o.start(start); o.stop(start + dur + 0.05);
  }
  burst(t, dur, freq, gain, { type = 'bandpass', q = 0.8, white = false, bus } = {}) {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = white ? this.whiteBuffer() : this.noiseBuffer(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(bus || this.master); n.start(t, Math.random() * 0.8); n.stop(t + dur + 0.05);
  }
  step(gain) { const t = this.ctx.currentTime; this.burst(t, 0.07, 700 + Math.random() * 500, gain, { white: true, q: 1.2 }); this.tone(90, t, 0.06, { gain: gain * 0.8 }); }
  hoof(t, gain) { this.burst(t, 0.05, 1400 + Math.random() * 600, gain, { white: true, q: 2 }); this.tone(130 + Math.random() * 30, t, 0.07, { gain: gain * 1.2, glide: 80 }); }
  splash(t, gain) { this.burst(t, 0.45, 1200, gain, { type: 'highpass', q: 0.3, white: true }); this.burst(t + 0.05, 0.3, 400, gain * 0.6); }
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
    this.nextNote = this.time + (t - t0) + 8 + Math.random() * 10;
  }
  // Düm-tek: one bar of a 2/4 ayyub rhythm, louder the hotter things get.
  darbuka() {
    const t = this.ctx.currentTime + 0.05, k = this.danger, bar = 0.62;
    const g = 0.16 * k;
    this.tone(78, t, 0.3, { gain: g * 1.6, glide: 52, bus: this.musicBus });
    this.burst(t + bar * 0.375, 0.08, 3000, g * 0.7, { q: 1.5, white: true, bus: this.musicBus });
    this.burst(t + bar * 0.5, 0.08, 3200, g * 0.5, { q: 1.5, white: true, bus: this.musicBus });
    this.tone(78, t + bar * 0.625, 0.25, { gain: g * 1.2, glide: 55, bus: this.musicBus });
    this.burst(t + bar * 0.875, 0.08, 2800, g * 0.6, { q: 1.5, white: true, bus: this.musicBus });
    this.beat = this.time + bar;
  }
  gull() { const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.tone(1400 - i * 80, t + i * 0.22, 0.2, { type: 'triangle', gain: 0.018, glide: 900 }); }
  bird() { const t = this.ctx.currentTime; const f = 2500 + Math.random() * 1500; for (let i = 0; i < 4; i++) this.tone(f + (i % 2) * 400, t + i * 0.08, 0.06, { gain: 0.01 }); }
  cricket() { const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.tone(4300, t + i * 0.05, 0.03, { type: 'square', gain: 0.004 }); }
  // A street seller's call far off: two held notes on a vowel.
  distantCall() {
    const t = this.ctx.currentTime, f = 220 + Math.random() * 120;
    this.tone(f, t, 0.6, { type: 'sawtooth', gain: 0.006, attack: 0.1 }); this.tone(f * 0.84, t + 0.55, 0.9, { type: 'sawtooth', gain: 0.005, attack: 0.1 });
  }
  play(name) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime;
    switch (name) {
      case 'tick': case 'tap': this.tone(660, t, 0.06, { type: 'triangle', gain: 0.035 }); break;
      case 'coin': for (let i = 0; i < 4; i++) this.tone(1800 + i * 240, t + i * 0.05, 0.25, { gain: 0.03 }); break;
      case 'whoosh': this.burst(t, 0.28, 900, 0.09, { q: 0.6 }); break;
      case 'swing': this.burst(t, 0.2, 1800, 0.08, { q: 1.4, white: true }); this.burst(t + 0.03, 0.14, 3200, 0.04, { q: 3, white: true }); break;
      case 'clash': this.tone(2400, t, 0.35, { type: 'square', gain: 0.03, glide: 1900 }); this.tone(3600, t, 0.25, { gain: 0.04 }); this.burst(t, 0.12, 4000, 0.08, { white: true }); break;
      case 'hit': case 'hurt': this.burst(t, 0.12, 300, 0.2); this.tone(120, t, 0.18, { gain: 0.18, glide: 60 }); if (name === 'hurt') this.tone(320, t + 0.02, 0.25, { type: 'sawtooth', gain: 0.025, glide: 200 }); break;
      case 'fall': this.burst(t, 0.4, 200, 0.25); this.tone(80, t, 0.4, { gain: 0.2, glide: 40 }); break;
      case 'tackle': this.burst(t, 0.25, 250, 0.25); this.tone(100, t, 0.25, { gain: 0.2, glide: 50 }); break;
      case 'bump': this.burst(t, 0.1, 400, 0.12); break;
      case 'jump': this.burst(t, 0.12, 900, 0.05, { white: true }); break;
      case 'land': this.burst(t, 0.12, 500, 0.12); this.tone(90, t, 0.1, { gain: 0.1 }); break;
      case 'mount': this.burst(t, 0.25, 700, 0.06); this.hoof(t + 0.2, 0.06); this.hoof(t + 0.32, 0.05); break;
      case 'neigh': for (let i = 0; i < 5; i++) this.tone(900 - i * 90 + (i % 2) * 140, t + i * 0.09, 0.14, { type: 'sawtooth', gain: 0.018 }); break;
      case 'whistle': this.tone(1900, t, 0.18, { gain: 0.05, glide: 2600 }); this.tone(2600, t + 0.22, 0.35, { gain: 0.05, glide: 1700 }); break;
      case 'scream': this.tone(700 + Math.random() * 300, t, 0.5, { type: 'sawtooth', gain: 0.012, glide: 500 }); break;
      case 'alarm': for (let i = 0; i < 3; i++) this.tone(980, t + i * 0.3, 0.2, { type: 'square', gain: 0.02 }); break;
      case 'drink': for (let i = 0; i < 3; i++) this.burst(t + i * 0.18, 0.12, 700 + i * 100, 0.05, { q: 4 }); break;
      case 'voice': break;
      case 'bow': this.tone(180, t, 0.25, { type: 'triangle', gain: 0.08, glide: 90 }); this.burst(t, 0.2, 2200, 0.05, { q: 2, white: true }); break;
      case 'drum': for (let i = 0; i < 2; i++) this.tone(90, t + i * 0.18, 0.35, { gain: 0.22, glide: 50 }); this.burst(t, 0.12, 2600, 0.05); break;
      case 'mission': { const s = [293.66, 369.99, 440, 587.33]; s.forEach((f, i) => this.tone(f, t + i * 0.12, 0.9, { type: 'triangle', gain: 0.05 })); this.tone(73, t, 1.2, { gain: 0.25, glide: 45 }); break; }
      case 'pass': { [440, 554.37, 659.25, 880].forEach((f, i) => this.tone(f, t + i * 0.14, 1.1, { type: 'triangle', gain: 0.055 })); for (let i = 0; i < 3; i++) this.tone(90, t + i * 0.28, 0.35, { gain: 0.2, glide: 50 }); break; }
      case 'fail': this.tone(220, t, 0.9, { type: 'sawtooth', gain: 0.03, glide: 140 }); this.tone(73, t, 1.2, { gain: 0.22, glide: 40 }); break;
      case 'good': [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.09, 0.5, { type: 'triangle', gain: 0.05 })); break;
      default: break;
    }
  }
}
