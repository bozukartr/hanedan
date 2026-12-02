// Swords and bows: foes that close in, circle, wind up and strike; the player's blows with a
// gentle lock-on; arrows in flight; knockdowns, deaths and the player's own wounds.
import * as THREE from '../three.js';

const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const FOES = {
  thug: { outfit: 'thug', hp: 60, dmg: 11, speed: 3.6, prop: 'sword', name: 'Haydut' },
  brute: { outfit: 'thug', hp: 110, dmg: 16, speed: 3.1, prop: 'staff', name: 'Kabadayı', scale: 1.12 },
  assassin: { outfit: 'hooded', hp: 160, dmg: 15, speed: 4.4, prop: 'sword', name: 'Gölge' },
  guard: { outfit: 'janissary', hp: 90, dmg: 13, speed: 4.2, prop: 'sword', name: 'Yeniçeri' },
  frank: { outfit: 'frank', hp: 70, dmg: 12, speed: 3.7, prop: 'sword', name: 'Bravo' }
};

export class Combat {
  constructor(game) {
    this.g = game; this.foes = []; this.arrows = [];
    const geo = new THREE.BoxGeometry(0.025, 0.025, 0.8);
    this.arrowMesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#6b4a31' }), 24);
    this.arrowMesh.count = 0; this.arrowMesh.frustumCulled = false;
    game.engine.scene.add(this.arrowMesh);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.z = new THREE.Vector3(0, 0, 1);
    this.targets = [];
  }
  spawn(kind, x, z, opts = {}) {
    const d = FOES[kind] || FOES.thug, G = this.g;
    const f = opts.figure || G.figures.add(opts.outfit || d.outfit, { x, z, yaw: opts.yaw ?? 0, prop: opts.prop ?? d.prop, scale: d.scale });
    f.y = G.world.height(x, z);
    const foe = { kind, f, hp: opts.hp ?? d.hp, max: opts.hp ?? d.hp, dmg: d.dmg, speed: d.speed, name: opts.name || d.name, state: 'approach', t: Math.random(), cd: 0.8 + Math.random(), dead: false, onDeath: opts.onDeath, keep: opts.keep, x, z };
    f.foe = foe;
    this.foes.push(foe);
    return foe;
  }
  get alive() { return this.foes.filter(f => !f.dead); }
  nearestFoe(x, z, r) {
    let best = null, bd = r;
    for (const f of this.foes) { if (f.dead) continue; const d = Math.hypot(f.f.x - x, f.f.z - z); if (d < bd) { bd = d; best = f.f; } }
    return best;
  }
  // The player's blow: everything in reach in front of him.
  strike(p, dmg, reach) {
    const G = this.g, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    let hit = false;
    const inArc = (x, z) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < reach && (d < 0.8 || (dx * fx + dz * fz) / d > 0.45); };
    for (const foe of this.foes) {
      if (foe.dead || !inArc(foe.f.x, foe.f.z)) continue;
      this.damage(foe, dmg, p); hit = true;
    }
    // Townsfolk and guards hurt by the player call the watch.
    for (const w of G.crowd.walkers) if (inArc(w.f.x, w.f.z) && !w.f.foe) { G.figures.act(w.f, 'hit', 0.5); G.crowd.panic(p.x, p.z, 25); G.law?.crime('assault', 1, p.x, p.z); hit = true; G.state.stats.harm = (G.state.stats.harm || 0) + 1; }
    for (const g of G.crowd.guards) if (g.f && !g.f.foe && inArc(g.f.x, g.f.z)) { G.law?.crime('guard', 2, p.x, p.z); this.spawn('guard', g.f.x, g.f.z, { figure: g.f, hp: 70 }); g.f = null; hit = true; }
    if (hit) { G.sound?.play('clash'); G.cam.shake = Math.max(G.cam.shake, 0.12); }
    return hit;
  }
  damage(foe, dmg, from) {
    const G = this.g;
    foe.hp -= dmg;
    G.effects?.sparks(foe.f.x, foe.f.y + 1.2, foe.f.z);
    if (foe.hp <= 0) return this.kill(foe);
    foe.state = 'stagger'; foe.t = 0.42;
    const dx = foe.f.x - from.x, dz = foe.f.z - from.z, d = Math.hypot(dx, dz) || 1;
    this.push(foe.f, dx / d * 0.7, dz / d * 0.7);
    G.figures.act(foe.f, 'hit', 0.45);
  }
  kill(foe) {
    const G = this.g;
    foe.dead = true; foe.state = 'dead'; foe.t = 0;
    G.figures.setProp(foe.f, null);
    foe.f.anim.mode = 'fallen'; foe.f.anim.fallT = 0; foe.f.anim.action = null; foe.f.anim.speed = 0;
    G.sound?.play('fall');
    G.state.stats.foes = (G.state.stats.foes || 0) + 1;
    foe.onDeath?.(foe);
  }
  push(f, dx, dz) { const W = this.g.world; if (W.walkable(f.x + dx, f.z + dz, 0.3)) { f.x += dx; f.z += dz; } }
  hurtPlayer(dmg, from) {
    const G = this.g, P = G.player;
    if (P.dodgeT > 0 || P.mode === 'cutscene' || G.invulnerable) return false;
    P.health -= dmg; P.hurtT = 0.4; P.calmT = 0;
    G.figures.act(P.fig, 'hit', 0.4);
    G.cam.shake = 0.35; G.sound?.play('hurt');
    document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash');
    if (P.health <= 0) { P.health = 0; G.playerDown?.(from); }
    return true;
  }
  update(dt) {
    const G = this.g, P = G.player, W = G.world;
    // Health returns slowly when out of danger.
    P.calmT = (P.calmT || 0) + dt;
    if (P.calmT > 5 && P.health > 0 && P.health < 100) P.health = Math.min(100, P.health + 6 * dt);
    let attackers = this.foes.filter(f => f.state === 'windup' || f.state === 'recover').length;
    for (const foe of this.foes) {
      const f = foe.f;
      if (foe.dead) { foe.t += dt; if (foe.t > 30 && !foe.keep) { G.figures.remove(f); foe.gone = true; } continue; }
      const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz), face = Math.atan2(dx, dz);
      const playerOut = P.health <= 0 || P.mode === 'cutscene' || foe.passive;
      foe.t -= dt;
      let sp = 0;
      if (playerOut) { f.anim.speed = 0; continue; }
      if (foe.state === 'stagger') { if (foe.t <= 0) foe.state = 'circle'; f.anim.speed = 0; continue; }
      if (foe.state === 'approach') {
        sp = foe.speed;
        if (d < 2.8) { foe.state = 'circle'; foe.t = 0.5 + Math.random(); }
        this.move(f, face, sp, dt);
      } else if (foe.state === 'circle') {
        const ideal = attackers >= 2 ? 3.6 : 2.4, side = foe.side || (foe.side = Math.random() < 0.5 ? -1 : 1);
        const tang = face + side * Math.PI / 2;
        let vx = Math.sin(tang) * 1.3, vz = Math.cos(tang) * 1.3;
        if (d > ideal + 0.4) { vx += Math.sin(face) * 2.6; vz += Math.cos(face) * 2.6; }
        if (d < ideal - 0.6) { vx -= Math.sin(face) * 1.6; vz -= Math.cos(face) * 1.6; }
        this.push(f, vx * dt, vz * dt); sp = Math.hypot(vx, vz);
        f.yaw += wrap(face - f.yaw) * Math.min(1, dt * 8);
        if (d > 7) foe.state = 'approach';
        if (foe.t <= 0 && attackers < 2 && d < 3.2) { foe.state = 'windup'; foe.t = 0.55; foe.hitDone = false; attackers++; G.figures.act(f, 'attack', 0.6, { variant: Math.floor(Math.random() * 3) }); }
      } else if (foe.state === 'windup') {
        f.yaw += wrap(face - f.yaw) * Math.min(1, dt * 6);
        if (d > 1.4) this.move(f, face, 1.8, dt), sp = 1.8;
        if (!foe.hitDone && foe.t < 0.22) {
          foe.hitDone = true;
          const ang = Math.abs(wrap(face - f.yaw));
          if (d < 2.5 && ang < 1.1) this.hurtPlayer(foe.dmg, f); else G.sound?.play('swing');
        }
        if (foe.t <= 0) { foe.state = 'recover'; foe.t = 0.45; }
      } else if (foe.state === 'recover') { if (foe.t <= 0) { foe.state = 'circle'; foe.t = 0.6 + Math.random() * 1.2; } }
      f.y = W.height(f.x, f.z);
      f.anim.speed = sp;
    }
    this.foes = this.foes.filter(f => !f.gone);
    this.updateArrows(dt);
  }
  move(f, yaw, sp, dt) {
    f.yaw += wrap(yaw - f.yaw) * Math.min(1, dt * 7);
    const W = this.g.world, dx = Math.sin(f.yaw) * sp * dt, dz = Math.cos(f.yaw) * sp * dt;
    if (W.walkable(f.x + dx, f.z + dz, 0.3)) { f.x += dx; f.z += dz; }
    else if (W.walkable(f.x + dx, f.z, 0.3)) f.x += dx;
    else if (W.walkable(f.x, f.z + dz, 0.3)) f.z += dz;
  }
  // Arrows fly with gravity; they find foes and straw targets.
  shoot(from, dir, speed = 46) {
    this.arrows.push({ p: new THREE.Vector3(from.x, from.y, from.z), v: new THREE.Vector3(dir.x * speed, dir.y * speed, dir.z * speed), life: 3 });
    this.g.sound?.play('bow');
  }
  updateArrows(dt) {
    const G = this.g, W = G.world;
    let n = 0;
    for (const a of this.arrows) {
      if (a.life <= 0) continue;
      a.life -= dt; a.v.y -= 9.8 * dt;
      const steps = 4;
      for (let s = 0; s < steps && a.life > 0; s++) {
        a.p.addScaledVector(a.v, dt / steps);
        if (a.stuck) break;
        for (const foe of this.foes) { if (foe.dead) continue; const f = foe.f; if (Math.hypot(a.p.x - f.x, a.p.z - f.z) < 0.45 && a.p.y > f.y + 0.3 && a.p.y < f.y + 1.9) { this.damage(foe, 55, { x: a.p.x - a.v.x, z: a.p.z - a.v.z }); a.life = 0; break; } }
        for (const t of this.targets) if (Math.hypot(a.p.x - t.x, a.p.z - t.z) < t.r && Math.abs(a.p.y - t.y) < t.r) { t.hit?.(a.p, Math.hypot(a.p.x - t.x, a.p.y - t.y, a.p.z - t.z) / t.r); a.stuck = true; a.life = 6; }
        if (a.p.y < W.height(a.p.x, a.p.z) || (W.grid.get(a.p.x, a.p.z) === 1 && a.p.y < W.roofAt(a.p.x, a.p.z))) { a.stuck = true; a.life = Math.min(a.life, 4); }
      }
      if (a.stuck) a.v.set(0, 0, 0);
      const dir = a.stuck ? a.lastDir || this.z : this.v.copy(a.v).normalize();
      if (!a.stuck) a.lastDir = dir.clone();
      this.q.setFromUnitVectors(this.z, dir);
      this.m.compose(a.p, this.q, this.v.set(1, 1, 1));
      this.arrowMesh.setMatrixAt(n++, this.m);
      if (n >= 24) break;
    }
    this.arrows = this.arrows.filter(a => a.life > 0);
    this.arrowMesh.count = n; this.arrowMesh.instanceMatrix.needsUpdate = true;
  }
  clear(all = false) {
    for (const foe of this.foes) if (all || !foe.keep) this.g.figures.remove(foe.f);
    this.foes = all ? [] : this.foes.filter(f => f.keep);
  }
}
