// The sultan under the player's hand: walking, running, sprinting, jumping and rolling on foot;
// riding his horse; rowing a caique; sword strokes and the bow. Collisions come from the world grid.
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Player {
  constructor(game, x, z, yaw = 0) {
    this.game = game; const W = game.world;
    this.x = x; this.z = z; this.y = W.height(x, z); this.yaw = yaw;
    this.vy = 0; this.speed = 0; this.mode = 'foot';
    this.health = 100; this.stamina = 1; this.horseStamina = 1;
    this.fig = game.figures.add('tebdil', { x, z, yaw, seed: 0.37, sheathed: true, scale: 1.02 });
    this.radius = 0.33;
    this.attackT = 0; this.combo = 0; this.dodgeT = 0; this.hurtT = 0;
    this.aiming = false; this.sprinting = false; this.onGround = true;
    this.horse = null; this.boat = null;
    this.locked = false;
  }
  get pos() { return { x: this.x, y: this.y, z: this.z }; }
  setOutfit(name, colors) {
    const G = this.game, f = this.fig, keep = { x: f.x, z: f.z, y: f.y, yaw: f.yaw };
    G.figures.remove(f);
    this.fig = G.figures.add(name, { ...keep, seed: 0.37, sheathed: !this.armed, colors, scale: 1.02 });
    if (this.armed) G.figures.setProp(this.fig, 'sword');
  }
  teleport(x, z, yaw = this.yaw) {
    this.x = x; this.z = z; this.yaw = yaw; this.y = this.game.world.height(x, z); this.speed = 0; this.vy = 0;
    if (this.horse && this.mode === 'horse') { const h = this.horse; h.x = x; h.z = z; h.yaw = yaw; h.y = this.y; }
  }

  update(dt, I) {
    const G = this.game, W = G.world;
    this.hurtT = Math.max(0, this.hurtT - dt);
    if (this.mode === 'cutscene' || this.locked) { this.speed = 0; this.sync(dt); return; }
    if (this.mode === 'horse') return this.ride(dt, I);
    if (this.mode === 'boat') return this.row(dt, I);
    const f = this.fig;
    // Desired motion relative to the camera.
    const want = G.cam.toWorld(I.move.x, I.move.y), mag = I.move.mag;
    const sprintHeld = I.held.has('sprint');
    if (this.stamina < 0.02) this.exhausted = true; else if (this.stamina > 0.3) this.exhausted = false;
    this.sprinting = sprintHeld && mag > 0.3 && !this.exhausted && !this.aiming;
    let target = 0;
    if (mag > 0.08) target = this.aiming ? 1.6 : this.sprinting ? 7.2 : I.keyboard ? 4.3 : mag < 0.6 ? 1.5 + (mag - 0.08) * 2.2 : 2.6 + (mag - 0.6) * 4.5;
    if (this.attackT > 0) target = Math.min(target, 1.2);
    this.stamina = clamp(this.stamina + (this.sprinting ? -0.16 : 0.22) * dt, 0, 1);
    const acc = target > this.speed ? 11 : 16;
    this.speed += clamp(target - this.speed, -acc * dt, acc * dt);
    // Turn toward the stick; aiming keeps the body facing the camera's direction.
    if (this.aiming) this.yaw += wrap(G.cam.yaw - this.yaw) * Math.min(1, dt * 14);
    else if (mag > 0.08) { const goal = Math.atan2(want.x, want.z), rate = this.speed > 5 ? 7 : 11; this.yaw += wrap(goal - this.yaw) * Math.min(1, dt * rate); }
    // Dodge roll.
    if (this.dodgeT > 0) { this.dodgeT -= dt; this.speed = 6.5; }
    else if (I.pressed.has('dodge') && this.onGround && this.stamina > 0.15) { this.dodgeT = 0.45; this.stamina -= 0.15; G.figures.act(f, 'dodge', 0.45); G.sound?.play('whoosh'); }
    // Move with collisions, sliding along walls.
    const dx = Math.sin(this.yaw) * this.speed * dt, dz = Math.cos(this.yaw) * this.speed * dt;
    this.slide(dx, dz);
    // Jump and gravity.
    const ground = W.height(this.x, this.z);
    if (I.pressed.has('jump') && this.onGround && this.attackT <= 0) { this.vy = 4.6; this.onGround = false; G.sound?.play('jump'); }
    this.vy -= 13 * dt; this.y += this.vy * dt;
    if (this.y <= ground) { if (!this.onGround && this.vy < -6) G.sound?.play('land'); this.y = ground; this.vy = 0; this.onGround = true; }
    else if (this.y - ground > 0.4) this.onGround = false;
    // Sword.
    if (this.attackT > 0) this.attackT -= dt;
    if (I.pressed.has('attack') && this.armed !== false && !this.aiming) this.attack();
    this.aiming = I.held.has('aim') && this.hasBow;
    this.sync(dt);
    f.anim.mode = this.onGround ? 'move' : 'jump';
  }
  // Axis-separated moves let the player slide along walls.
  slide(dx, dz) {
    const W = this.game.world, r = this.radius, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
    for (let i = 0; i < n; i++) {
      const sx = dx / n, sz = dz / n;
      if (W.walkable(this.x + sx, this.z + sz, r)) { this.x += sx; this.z += sz; continue; }
      if (W.walkable(this.x + sx, this.z, r)) { this.x += sx; continue; }
      if (W.walkable(this.x, this.z + sz, r)) { this.z += sz; continue; }
      this.speed *= 0.5; break;
    }
  }
  sync(dt) {
    const f = this.fig;
    f.x = this.x; f.z = this.z; f.y = this.y; f.yaw = this.yaw;
    f.anim.speed = this.mode === 'foot' ? this.speed : 0;
    f.anim.gesture = this.aiming ? 'aim' : null;
    void dt;
  }
  attack() {
    if (this.attackT > 0.18) { this.queued = true; return; }
    const G = this.game, f = this.fig;
    if (!this.armed) { this.armed = true; G.figures.setSheath(f, false); G.figures.setProp(f, 'sword'); }
    this.combo = this.attackT > 0 ? (this.combo + 1) % 3 : 0;
    this.attackT = 0.48; this.armedT = 6;
    // Lock on to the nearest foe in reach so touch players hit what they mean.
    const foe = G.combat?.nearestFoe(this.x, this.z, 4.5);
    if (foe) this.yaw = Math.atan2(foe.x - this.x, foe.z - this.z);
    G.figures.act(f, 'attack', 0.48, { variant: this.combo });
    G.sound?.play('swing');
    setTimeout(() => G.combat?.strike(this, this.combo === 2 ? 34 : 22, 2.4), 200);
  }
  sheathe() { const G = this.game; if (this.armed) { this.armed = false; G.figures.setProp(this.fig, null); G.figures.setSheath(this.fig, true); } }

  // ---------- Horse ----------
  mount(h) {
    const G = this.game;
    this.horse = h; this.mode = 'horse'; h.rider = this;
    this.sheathe();
    this.fig.mount = h.saddleM; this.fig.anim.mode = 'ride';
    this.speed = 0; this.yaw = h.yaw;
    G.sound?.play('mount');
  }
  dismount() {
    const G = this.game, h = this.horse, W = G.world;
    if (!h) return;
    // Step down on whichever side is free.
    for (const side of [1, -1, 0]) {
      const x = h.x + Math.cos(h.yaw) * 1.1 * side - (side ? 0 : Math.sin(h.yaw) * 1.6), z = h.z - Math.sin(h.yaw) * 1.1 * side - (side ? 0 : Math.cos(h.yaw) * 1.6);
      if (W.walkable(x, z, 0.3)) { this.x = x; this.z = z; break; }
    }
    this.y = W.height(this.x, this.z);
    this.fig.mount = null; this.fig.anim.mode = 'move';
    h.rider = null; h.speed = 0;
    this.mode = 'foot'; this.speed = 0;
  }
  ride(dt, I) {
    const G = this.game, W = G.world, h = this.horse, f = this.fig;
    const want = G.cam.toWorld(I.move.x, I.move.y), mag = I.move.mag;
    const gallop = I.held.has('sprint') && this.horseStamina > 0.05;
    let target = 0;
    if (mag > 0.1) target = gallop ? 13.5 : I.keyboard ? 7.5 : mag < 0.45 ? 1.9 : mag < 0.8 ? 4.4 : 7.5;
    if (I.held.has('down') && I.keyboard) target = 0;
    this.horseStamina = clamp(this.horseStamina + (gallop && h.speed > 9 ? -0.09 : 0.12) * dt, 0, 1);
    this.sprinting = gallop && h.speed > 9;
    const acc = target > h.speed ? (h.speed < 5 ? 4.5 : 3.2) : 7;
    h.speed += clamp(target - h.speed, -acc * dt, acc * dt);
    if (mag > 0.1) { const goal = Math.atan2(want.x, want.z), rate = 2.4 - Math.min(1.3, h.speed * 0.09); h.yaw += clamp(wrap(goal - h.yaw), -rate * dt, rate * dt); }
    // Collisions: the body and a point ahead of the chest.
    const dx = Math.sin(h.yaw) * h.speed * dt, dz = Math.cos(h.yaw) * h.speed * dt;
    const ahead = (x, z) => W.walkable(x, z, 0.55) && W.walkable(x + Math.sin(h.yaw) * 1.2, z + Math.cos(h.yaw) * 1.2, 0.4);
    if (ahead(h.x + dx, h.z + dz)) { h.x += dx; h.z += dz; }
    else if (ahead(h.x + dx, h.z)) { h.x += dx; h.speed *= 0.97; }
    else if (ahead(h.x, h.z + dz)) { h.z += dz; h.speed *= 0.97; }
    else { if (h.speed > 7) { G.cam.shake = 0.25; G.sound?.play('neigh'); h.rearing = true; setTimeout(() => (h.rearing = false), 700); } h.speed = 0; }
    h.y = W.height(h.x, h.z);
    const ahy = W.height(h.x + Math.sin(h.yaw) * 1.2, h.z + Math.cos(h.yaw) * 1.2);
    h.pitchV += (Math.atan2(h.y - ahy, 1.2) * 0.8 - h.pitchV) * Math.min(1, dt * 6);
    this.x = h.x; this.z = h.z; this.y = h.y; this.yaw = h.yaw; this.speed = h.speed;
    f.x = h.x; f.z = h.z; f.yaw = h.yaw; f.anim.gallop = Math.min(1, h.speed / 12);
    f.anim.phase = h.phase;
  }

  // ---------- Caique ----------
  board(boat) {
    this.boat = boat; this.mode = 'boat'; boat.player = this;
    this.sheathe();
    this.fig.anim.mode = 'row'; this.speed = 0;
  }
  land(x, z) {
    const b = this.boat; if (!b) return;
    this.mode = 'foot'; this.boat = null; b.player = null; b.speed = 0;
    this.fig.anim.mode = 'move';
    this.teleport(x, z, Math.atan2(x - b.x, z - b.z));
  }
  row(dt, I) {
    const G = this.game, W = G.world, b = this.boat, f = this.fig;
    const want = G.cam.toWorld(I.move.x, I.move.y), mag = I.move.mag;
    const target = mag > 0.1 ? (I.held.has('sprint') ? 6.2 : 4) * Math.min(1, mag * 1.3) : 0;
    b.speed += clamp(target - b.speed, -2.2 * dt, 1.6 * dt);
    if (mag > 0.1) { const goal = Math.atan2(want.x, want.z); b.yaw += clamp(wrap(goal - b.yaw), -0.9 * dt, 0.9 * dt); }
    const nx = b.x + Math.sin(b.yaw) * b.speed * dt, nz = b.z + Math.cos(b.yaw) * b.speed * dt;
    // Keep to water at least a little deep, away from piers and the shore.
    const deepEnough = (x, z) => W.T.height(x, z) < -0.9 && W.T.height(x + Math.sin(b.yaw) * 3, z + Math.cos(b.yaw) * 3) < -0.7;
    if (deepEnough(nx, nz)) { b.x = nx; b.z = nz; } else b.speed *= 0.3;
    this.x = b.x; this.z = b.z; this.yaw = b.yaw; this.speed = b.speed; this.y = 0.35;
    f.x = b.x - Math.sin(b.yaw) * 0.3; f.z = b.z - Math.cos(b.yaw) * 0.3; f.y = 0.05; f.yaw = b.yaw;
  }
}
