// The mission runner. A mission is an async script; each step (go there, follow him, catch the
// thief, listen in, win the race, survive the fight) is a promise the frame loop resolves or breaks.
import { STORY } from './story.js';

class Fail extends Error { constructor(reason) { super(reason); this.fail = true; } }
const wait = ms => new Promise(r => setTimeout(r, ms));

export class Missions {
  constructor(game) { this.g = game; this.active = null; this.list = STORY; }
  done(id) { return this.g.state.story.done.includes(id); }
  // Missions whose start the player can walk up to.
  available() { return this.list.filter(m => m.at && !m.repeat && !this.done(m.id) && (m.after || []).every(id => this.done(id)) && (!m.when || m.when(this.g))); }
  next() { return this.list.find(m => !m.repeat && !this.done(m.id) && (m.after || []).every(id => this.done(id))); }
  async start(id, { skipCard = false } = {}) {
    const G = this.g, def = this.list.find(m => m.id === id);
    if (!def || this.active) return;
    const run = new Run(this, def);
    this.active = run;
    G.hud.objective('');
    if (!skipCard) G.hud.card('start', def.title, def.sub || '', 3000);
    G.sound?.play('mission');
    G.save();
    try {
      const extra = await def.run(run, G);
      if (!run.alive) return;
      run.cleanup();
      this.active = null;
      if (!def.repeat) G.state.story.done.push(def.id);
      const reward = { ...(def.reward || {}), ...(extra || {}) };
      if (reward.money) G.state.money += reward.money;
      reward.then?.(G);
      G.sound?.play('pass');
      G.hud.objective('');
      G.route = null;
      await G.hud.card('pass', def.title, [reward.money ? `+${reward.money} akçe` : '', reward.text || ''].filter(Boolean).join(' · '), 3600);
      G.save();
      G.afterMission?.(def);
    } catch (e) {
      if (!e.fail) { console.error(e); }
      run.cleanup();
      this.active = null;
      G.route = null; G.hud.objective('');
      if (e.fail && !run.quit) {
        G.sound?.play('fail');
        await G.hud.card('fail', def.title, e.message, 2600);
        const a = await G.hud.choose('Görev başarısız', e.message, [{ label: 'Yeniden dene', icon: 'retry', primary: true }, { label: 'Vazgeç', icon: 'close' }]);
        if (a === 0) { await G.restore(run.snapshot); this.start(id); }
        else await G.restore(run.snapshot);
      }
    }
  }
  fail(reason) { this.active?.fail(reason); }
  update(dt) {
    const G = this.g;
    if (this.active) this.active.update(dt);
    // Mission starts in the world.
    if (!this.active) {
      for (const m of this.available()) {
        const [x, z] = m.at, y = G.world.height(x, z);
        G.fx.marker('m:' + m.id, x, z, y, m.color || '#f4ce6c', 1.6, 34);
      }
    }
  }
  clearMarkers() { for (const m of this.list) this.g.fx.unmark('m:' + m.id); }
}

export class Run {
  constructor(M, def) {
    this.M = M; this.g = M.g; this.def = def; this.alive = true;
    this.watchers = []; this.spawned = []; this.foes = []; this.boats = []; this.marks = [];
    this.noLaw = !!def.noLaw;
    this.skipping = false;
    this.snapshot = this.g.snapshot();
  }
  // ---------- plumbing ----------
  // Every step is a watcher the frame loop resolves. A failed mission rejects them all; steps the
  // script never awaited are marked handled so they do not surface as stray errors.
  watch(fn) {
    const p = this.alive ? new Promise((res, rej) => this.watchers.push({ fn, res, rej })) : Promise.reject(new Fail(this.reason || 'İptal'));
    p.catch(() => {});
    return p;
  }
  update(dt) {
    if (!this.alive) return;
    for (const w of [...this.watchers]) {
      try { const r = w.fn(dt); if (r) { this.watchers.splice(this.watchers.indexOf(w), 1); w.res(r); } }
      catch (e) { this.fail(e.message); return; }
    }
  }
  fail(reason) {
    if (!this.alive) return;
    this.alive = false; this.reason = reason;
    for (const w of this.watchers) w.rej(new Fail(reason));
    this.watchers = [];
    this.rejectWait?.(new Fail(reason));
  }
  check() { if (!this.alive) throw new Fail(this.reason); }
  cleanup() {
    const G = this.g;
    for (const f of this.spawned) G.figures.remove(f);
    for (const h of this.horses || []) G.horses.remove(h);
    for (const b of this.boats) if (b !== G.myBoat) G.boats.remove(b);
    for (const id of this.marks) G.fx.unmark(id);
    G.combat.clear();
    G.hud.letterbox(false); G.hud.say(''); G.hud.meter(null);
    if (G.player.mode === 'cutscene') G.player.mode = 'foot';
    G.input.enabled = true;
    G.cam.setShot(null);
    this.spawned = []; this.marks = [];
  }
  // ---------- steps ----------
  objective(text, target, sub) {
    const G = this.g;
    G.hud.objective(text, sub);
    G.goal = target ? { x: target[0], z: target[1] } : null;
    G.routeT = 0;
  }
  wait(sec) { this.check(); const end = this.g.time + sec; return this.watch(() => this.g.time >= end); }
  mark(id, x, z, r = 2.2, color) { this.marks.push(id); this.g.fx.marker(id, x, z, this.g.world.height(x, z), color || '#f4ce6c', r, 18); }
  reach(x, z, r = 4, { mode, mark = true } = {}) {
    const id = 'r' + Math.random();
    if (mark) this.mark(id, x, z, Math.min(r, 3.2));
    return this.watch(() => { const P = this.g.player; if (mode && P.mode !== mode) return false; if (Math.hypot(P.x - x, P.z - z) < r) { this.g.fx.unmark(id); return true; } });
  }
  npc(outfit, x, z, opts = {}) {
    const G = this.g, f = G.figures.add(outfit, { x, z, yaw: opts.yaw ?? 0, prop: opts.prop, colors: opts.colors, sheathed: opts.sheathed, gesture: opts.gesture, seed: opts.seed ?? 0.5, scale: opts.scale });
    f.y = G.world.height(x, z); f.name = opts.name; f.color = opts.color;
    this.spawned.push(f);
    return f;
  }
  remove(f) { this.g.figures.remove(f); this.spawned.splice(this.spawned.indexOf(f), 1); }
  // Walk an NPC along points; resolves on arrival. `pace` can depend on the player.
  walk(f, pts, speed = 1.4, pace) {
    let i = 0;
    const W = this.g.world;
    return this.watch(dt => {
      if (i >= pts.length) { f.anim.speed = 0; return true; }
      const [tx, tz] = pts[i], dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
      const sp = pace ? pace(f) : speed;
      if (d < Math.max(0.4, sp * dt * 1.5)) { i++; return false; }
      f.x += dx / d * sp * dt; f.z += dz / d * sp * dt; f.y = W.height(f.x, f.z);
      let dy = Math.atan2(dx, dz) - f.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      f.yaw += dy * Math.min(1, dt * 7); f.anim.speed = sp;
      return false;
    });
  }
  face(f, x, z) { f.yaw = Math.atan2(x - f.x, z - f.z); }
  // Follow someone who waits for the player; fail if the player wanders off. Lines are spoken on
  // the way while the player keeps close (walk and talk).
  follow(f, pts, { speed = 1.5, near = 6, far = 14, lose = 40, text, lines = [], color = '#cfd8e2' } = {}) {
    let away = 0, finished = false, li = 0, sayT = -1.2;
    const G = this.g, P = () => G.player;
    const done = this.walk(f, pts, speed, () => { const d = Math.hypot(P().x - f.x, P().z - f.z); return d > far ? 0 : d > near ? speed * 0.6 : speed; }).then(() => { finished = true; });
    const guard = this.watch(dt => {
      if (finished) return true;
      const d = Math.hypot(P().x - f.x, P().z - f.z);
      away = d > lose ? away + dt : 0;
      if (away > 7) throw new Error(text || 'Geride kaldın.');
      sayT -= dt;
      if (sayT <= 0 && sayT + dt > 0) G.hud.say('');
      if (sayT < -0.6 && li < lines.length && d < far) { const [who, line, c] = lines[li++]; G.hud.say(who, line, c || color); G.sound?.play('voice'); sayT = Math.min(6.5, 2.4 + line.length * 0.055); }
      G.hud.meter(d > far + 4 ? { label: 'Geride kalıyorsun', value: Math.max(0, 1 - (d - far) / (lose - far)), warn: true } : null);
      return false;
    });
    return Promise.race([done, guard]).then(() => { G.hud.meter(null); G.hud.say(''); });
  }
  // A runner the player must catch by getting close; fail if he gets away.
  chase(f, pts, { speed = 4.6, catchAt = 1.5, lose = 55, name = 'Kaçan' } = {}) {
    let i = 0, away = 0;
    const W = this.g.world, G = this.g;
    return this.watch(dt => {
      const P = G.player, d = Math.hypot(P.x - f.x, P.z - f.z);
      G.hud.meter({ label: name, value: Math.max(0, 1 - d / lose) });
      if (d < catchAt && P.mode === 'foot') { G.figures.act(f, 'hit', 0.5); f.anim.speed = 0; G.hud.meter(null); G.sound?.play('tackle'); return true; }
      away = d > lose ? away + dt : 0;
      if (away > 3 || i >= pts.length) throw new Error(`${name} kaçtı.`);
      const [tx, tz] = pts[i], dx = tx - f.x, dz = tz - f.z, dd = Math.hypot(dx, dz);
      // He slows when well ahead, sprints when the player closes in.
      const sp = speed * (d < 6 ? 1.15 : d > 30 ? 0.75 : 1);
      if (dd < 1) { i++; return false; }
      f.x += dx / dd * sp * dt; f.z += dz / dd * sp * dt; f.y = W.height(f.x, f.z);
      f.yaw = Math.atan2(dx, dz); f.anim.speed = sp;
      return false;
    });
  }
  // Listen in: stay close enough to hear, far enough not to be noticed.
  eavesdrop(lead, pts, { min = 3.5, max = 14, need = 18, speed = 1.1, lines = [] } = {}) {
    let heard = 0, tooClose = 0, lost = 0, li = 0, lineT = 0;
    const G = this.g, walking = this.walk(lead, pts, speed);
    const check = this.watch(dt => {
      const P = G.player, d = Math.hypot(P.x - lead.x, P.z - lead.z);
      if (d < min) { tooClose += dt; if (tooClose > 1.6) throw new Error('Seni fark ettiler.'); } else tooClose = Math.max(0, tooClose - dt);
      if (d > max) { lost += dt; G.hud.say(''); if (lost > 9) throw new Error('Onları kaybettin.'); } else { lost = 0; heard += dt; lineT -= dt; if (lineT <= 0 && li < lines.length) { const [who, text] = lines[li++]; G.hud.say(who, text, '#cfd8e2'); lineT = 3.4; } }
      G.hud.meter({ label: d < min ? 'Çok yakın!' : d > max ? 'Duyamıyorsun' : 'Dinliyorsun', value: Math.min(1, heard / need), warn: d < min || d > max });
      return heard >= need;
    });
    return Promise.race([check, walking.then(() => check)]).then(() => { G.hud.meter(null); G.hud.say(''); });
  }
  // Defeat every foe.
  fight(list) {
    const G = this.g;
    this.foes = list.map(([kind, x, z, opts]) => G.combat.spawn(kind, x, z, opts || {}));
    return this.watch(() => this.foes.every(f => f.dead));
  }
  boatTo(x, z, r = 12) { this.mark('b' + x, x, z, 3, '#7ad1ff'); return this.watch(() => { const P = this.g.player; return P.mode === 'boat' && Math.hypot(P.x - x, P.z - z) < r; }); }
  escape() { return this.watch(() => this.g.law.heat <= 0); }
  // A scripted scene: letterbox, no control, camera shots and lines; can be skipped.
  async cutscene(fn) {
    const G = this.g, P = G.player;
    this.check();
    G.hud.letterbox(true); G.input.enabled = false; this.skipping = false;
    const prev = P.mode === 'horse' ? 'horse' : P.mode === 'boat' ? 'boat' : 'foot';
    if (P.mode === 'foot') P.mode = 'cutscene';
    G.onSkip = () => { this.skipping = true; G.hud.say(''); };
    const c = {
      shot: s => G.cam.setShot(s),
      say: async (who, text, sec, color) => { this.check(); if (this.skipping) return; G.hud.say(who, text, color); G.sound?.play('voice'); await this.pause(sec ?? Math.min(6, 1.6 + text.length * 0.05)); G.hud.say(''); },
      wait: sec => this.pause(sec),
      walk: (f, pts, sp) => this.walk(f, pts, sp),
      face: (f, x, z) => this.face(f, x, z),
      gesture: (f, g) => { f.anim.gesture = g; },
      time: h => G.setHour(h),
      fade: async (out = true) => { document.body.classList.toggle('fade', out); await this.pause(0.6); }
    };
    try { await fn(c); }
    finally { G.cam.setShot(null); G.hud.letterbox(false); G.hud.say(''); G.input.enabled = true; G.onSkip = null; document.body.classList.remove('fade'); if (P.mode === 'cutscene') P.mode = prev === 'foot' ? 'foot' : prev; G.cam.snap({ x: P.x, y: P.y + 1.55, z: P.z }, P.yaw); }
  }
  pause(sec) {
    if (this.skipping) return Promise.resolve();
    const end = this.g.time + sec;
    return this.watch(() => this.skipping || this.g.time >= end);
  }
  reward(text) { this.g.hud.toast(text); }
}
export { Fail, wait };
