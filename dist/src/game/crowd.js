// The living city: people walking the streets around the player, shopkeepers at their stalls,
// janissaries at the gates and on patrol. Everyone further than a few streets away is recycled.
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const OUT = {
  suric: ['merchant', 'merchant', 'townsman', 'townsman', 'townsman', 'woman', 'woman', 'woman', 'dervish', 'imam', 'janissary', 'boatman'],
  galata: ['frank', 'frank', 'merchant', 'townsman', 'woman', 'boatman', 'frank', 'townsman'],
  uskudar: ['townsman', 'woman', 'merchant', 'dervish', 'imam', 'townsman', 'woman']
};
const PROPS = { townsman: ['basket', 'sack', null, null, null], woman: ['basket', null, null], merchant: [null, null, 'staff'], boatman: ['oar', null], dervish: ['staff'], imam: [null], frank: [null], janissary: ['spear'] };
const SHOUTS = ['Önüne baksana!', 'Hey, yavaş!', 'Aman efendi!', 'Dikkat!', 'Yol ver!'];

export class Crowd {
  constructor(game, count = 80) {
    this.g = game; this.count = count;
    this.walkers = []; this.vendors = []; this.guards = [];
    this.spawnT = 0; this.vendorCheck = 0;
    this.R = Math.random;
  }
  district(x, z) { return x > 600 ? 'uskudar' : z < -470 ? 'galata' : 'suric'; }
  // Pick a street edge near (but not on top of) the player.
  spawnPoint(px, pz, near = 40, far = 140) {
    const S = this.g.world.streets, N = S.nodes;
    for (let tries = 0; tries < 30; tries++) {
      const a = Math.random() * Math.PI * 2, d = near + Math.random() * (far - near);
      const n = S.nearestNode(px + Math.cos(a) * d, pz + Math.sin(a) * d, 60);
      if (n < 0) continue;
      const node = N[n]; if (!node.edges.length) continue;
      const e = S.edges[node.edges[Math.floor(Math.random() * node.edges.length)]];
      if (e.kind === 'path' || e.kind === 'link' || Math.hypot(node.x - px, node.z - pz) < near * 0.7) continue;
      return { e, from: n };
    }
    return null;
  }
  addWalker(px, pz, near, far) {
    const sp = this.spawnPoint(px, pz, near, far);
    if (!sp) return null;
    const N = this.g.world.streets.nodes, a = N[sp.from], dist = this.district(a.x, a.z);
    const list = OUT[dist], kind = list[Math.floor(Math.random() * list.length)];
    const night = this.g.clock.night;
    const pl = PROPS[kind] || [null], prop = night > 0.5 && Math.random() < 0.5 ? 'lantern' : pl[Math.floor(Math.random() * pl.length)];
    const f = this.g.figures.add(kind, { prop, seed: Math.random() });
    const w = { f, e: sp.e, from: sp.from, t: Math.random(), lane: (Math.random() - 0.5) * Math.max(0.4, sp.e.w - 1.6), speed: 1.05 + Math.random() * 0.45, mode: 'walk', wait: 0, kind };
    if (prop === 'basket' || prop === 'sack' || prop === 'tray') f.anim.gesture = Math.random() < 0.5 ? 'carry' : null;
    this.place(w, 0);
    this.walkers.push(w);
    return w;
  }
  removeWalker(w) { this.g.figures.remove(w.f); this.walkers.splice(this.walkers.indexOf(w), 1); }
  place(w, dt) {
    const S = this.g.world.streets, N = S.nodes, e = w.e, a = N[w.from], b = N[e.a === w.from ? e.b : e.a];
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
    const x = a.x + dx * w.t + nx * w.lane, z = a.z + dz * w.t + nz * w.lane;
    const f = w.f, W = this.g.world;
    f.x = x; f.z = z; f.y = W.height(x, z);
    const goal = Math.atan2(dx, dz);
    f.yaw += wrap(goal - f.yaw) * Math.min(1, dt * 6 || 1);
  }
  next(w) {
    const S = this.g.world.streets, N = S.nodes, e = w.e, to = e.a === w.from ? e.b : e.a, node = N[to];
    const options = node.edges.map(id => S.edges[id]).filter(x => x !== e && x.kind !== 'path' && x.kind !== 'link');
    if (w.mode === 'flee' && w.from !== undefined) {
      // Prefer the edge that leads away from the danger.
      const P = w.away;
      options.sort((p, q) => { const pn = N[p.a === to ? p.b : p.a], qn = N[q.a === to ? q.b : q.a]; return Math.hypot(qn.x - P.x, qn.z - P.z) - Math.hypot(pn.x - P.x, pn.z - P.z); });
    }
    const pick = options.length ? (w.mode === 'flee' ? options[0] : options[Math.floor(Math.random() * options.length)]) : e;
    w.e = pick; w.from = to; w.t = 0;
    if (pick === e) w.t = 0;
    if (w.mode === 'walk' && Math.random() < 0.08) w.wait = 2 + Math.random() * 5;
  }
  // People run from fights and crimes for a while.
  panic(x, z, radius = 22) {
    for (const w of this.walkers) {
      if (Math.hypot(w.f.x - x, w.f.z - z) > radius || w.mode === 'flee') continue;
      w.mode = 'flee'; w.fleeT = 9 + Math.random() * 5; w.away = { x, z }; w.speed0 = w.speed; w.speed = 3.8 + Math.random() * 1.2;
      w.f.anim.gesture = null;
      if (Math.random() < 0.3) this.g.sound?.play('scream');
    }
  }
  update(dt) {
    // The crowd gathers around the player, or around the title shot before play starts.
    const G = this.g, P = G.player, C = G.focus || P, px = C.x, pz = C.z, title = !!G.focus;
    // Keep the street population around the player, thinner at night.
    const want = Math.round(this.count * (1 - G.clock.night * 0.65));
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 0.25;
      if (this.walkers.length < want) for (let k = 0; k < 3 && this.walkers.length < want; k++) this.addWalker(px, pz, this.walkers.length < want * 0.5 ? 18 : 45, 130);
      for (const w of [...this.walkers]) if (Math.hypot(w.f.x - px, w.f.z - pz) > 165 || (this.walkers.length > want + 5 && Math.hypot(w.f.x - px, w.f.z - pz) > 70)) this.removeWalker(w);
    }
    const S = G.world.streets;
    for (const w of this.walkers) {
      const f = w.f, a = f.anim;
      if (w.mode === 'flee') { w.fleeT -= dt; if (w.fleeT <= 0) { w.mode = 'walk'; w.speed = w.speed0; } }
      if (w.wait > 0 && w.mode === 'walk') { w.wait -= dt; a.speed = 0; continue; }
      // Give way to the player.
      const dP = Math.hypot(f.x - px, f.z - pz);
      let sp = w.speed;
      if (dP < 1.6 && P.mode === 'foot' && !title) {
        const ahead = Math.cos(f.yaw) * (pz - f.z) + Math.sin(f.yaw) * (px - f.x);
        if (ahead > 0) { sp *= 0.25; w.lane += (w.lane > 0 ? 1 : -1) * dt * 1.2; }
        if (P.speed > 5.5 && dP < 0.9 && !w.bumped) { w.bumped = 2; G.figures.act(f, 'hit', 0.5); G.say?.(SHOUTS[Math.floor(Math.random() * SHOUTS.length)], f); G.sound?.play('bump'); G.state.stats.bumps = (G.state.stats.bumps || 0) + 1; }
      }
      if (P.mode === 'horse' && dP < 4 && P.speed > 3 && !title) { w.mode = 'flee'; w.fleeT = 2.5; w.away = { x: px, z: pz }; w.speed0 = w.speed0 || w.speed; w.speed = 3.6; }
      if (w.bumped) w.bumped = Math.max(0, w.bumped - dt);
      const e = w.e;
      w.t += sp * dt / e.len;
      if (w.t >= 1) this.next(w);
      w.lane = Math.max(-(e.w / 2 - 0.6), Math.min(e.w / 2 - 0.6, w.lane));
      this.place(w, dt);
      a.speed = sp;
      void S;
    }
    // Shopkeepers in the bazaar and at the quay come and go with the player.
    this.vendorCheck -= dt;
    if (this.vendorCheck <= 0) { this.vendorCheck = 1; this.syncVendors(px, pz); this.syncGuards(px, pz); }
    for (const g of this.guards) this.guardStep(g, dt);
  }
  syncVendors(px, pz) {
    const W = this.g.world;
    if (!this.spots) {
      this.spots = [];
      for (const L of W.lots) if (L.kind === 'shop') { const c = Math.cos(L.rot), s = Math.sin(L.rot); this.spots.push({ x: L.x - s * (L.d / 2 - 0.9), z: L.z - c * (L.d / 2 - 0.9), yaw: L.rot + Math.PI }); }
      for (const [x, z] of W.stalls) this.spots.push({ x, z: z + 1.2, yaw: 0 });
    }
    for (const sp of this.spots) {
      const d = Math.hypot(sp.x - px, sp.z - pz);
      if (d < 70 && !sp.f && this.vendors.length < 40 && Math.random() < 0.5) {
        sp.f = this.g.figures.add(Math.random() < 0.7 ? 'merchant' : 'townsman', { x: sp.x, z: sp.z, yaw: sp.yaw, gesture: Math.random() < 0.5 ? 'talk' : 'hands' });
        sp.f.y = W.height(sp.x, sp.z); this.vendors.push(sp);
      } else if (d > 95 && sp.f) { this.g.figures.remove(sp.f); sp.f = null; this.vendors.splice(this.vendors.indexOf(sp), 1); }
    }
  }
  // Janissaries stand at the palace gates and walk in pairs along the avenues.
  syncGuards(px, pz) {
    const W = this.g.world;
    if (!this.posts) {
      this.posts = [[18, 24, -Math.PI / 2], [18, 36, -Math.PI / 2], [125, 15, -Math.PI / 2], [125, 25, -Math.PI / 2], [210, 5, -Math.PI / 2], [210, 15, -Math.PI / 2], [266, -55, 0], [-185, -356, Math.PI], [-398, -380, Math.PI], [-112, -560, 0]].map(([x, z, yaw]) => ({ x, z, yaw, post: true }));
      const main = W.streets.list.filter(s => s.kind === 'main');
      this.routes = main.map(s => s.pts);
    }
    for (const p of this.posts) {
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < 90 && !p.f) { p.f = this.g.figures.add('janissary', { x: p.x, z: p.z, yaw: p.yaw, prop: 'spear', gesture: 'guard' }); p.f.y = W.height(p.x, p.z); p.f.guard = true; this.guards.push(p); }
      else if (d > 120 && p.f && !p.chasing) { this.g.figures.remove(p.f); p.f = null; this.guards.splice(this.guards.indexOf(p), 1); }
    }
    const patrols = this.guards.filter(g => !g.post);
    if (patrols.length < 4 && this.g.clock.hour > 5) {
      const r = this.routes[Math.floor(Math.random() * this.routes.length)];
      let best = null, bd = Infinity;
      r.forEach((p, i) => { const d = Math.hypot(p[0] - px, p[1] - pz); if (d > 50 && d < 120 && d < bd) { bd = d; best = i; } });
      if (best !== null) for (let k = 0; k < 2; k++) {
        const p = r[best], g = { route: r, i: best, dir: Math.random() < 0.5 ? 1 : -1, lane: k ? 0.9 : -0.9 };
        g.f = this.g.figures.add('janissary', { x: p[0] + k, z: p[1], prop: 'spear' }); g.f.guard = true; g.f.y = W.height(p[0], p[1]);
        this.guards.push(g);
      }
    }
    for (const g of [...this.guards]) if (!g.post && !g.chasing && Math.hypot(g.f.x - px, g.f.z - pz) > 150) { this.g.figures.remove(g.f); this.guards.splice(this.guards.indexOf(g), 1); }
  }
  guardStep(g, dt) {
    const f = g.f, W = this.g.world;
    if (!f || f.dead) return;
    if (g.chasing) return; // the law module drives chasing guards
    if (g.post) {
      // Back to the post after a chase, then stand facing out.
      const dx = g.x - f.x, dz = g.z - f.z, d = Math.hypot(dx, dz);
      if (d > 0.8) { const sp = 1.4; f.x += dx / d * sp * dt; f.z += dz / d * sp * dt; f.y = W.height(f.x, f.z); f.yaw += wrap(Math.atan2(dx, dz) - f.yaw) * Math.min(1, dt * 5); f.anim.speed = sp; return; }
      f.anim.speed = 0; f.yaw += wrap(g.yaw - f.yaw) * Math.min(1, dt * 3); return;
    }
    if (!g.route) { f.anim.speed = 0; return; }
    const r = g.route, j = g.i + g.dir;
    if (j < 0 || j >= r.length) { g.dir *= -1; return; }
    const [tx, tz] = r[j], dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
    if (d < 1.2) { g.i = j; return; }
    const sp = 1.1;
    f.x += dx / d * sp * dt; f.z += dz / d * sp * dt; f.y = W.height(f.x, f.z);
    f.yaw += wrap(Math.atan2(dx, dz) - f.yaw) * Math.min(1, dt * 5);
    f.anim.speed = sp;
  }
  // Everyone near the player, for collisions and targeting.
  nearby(x, z, r) {
    const out = [];
    for (const w of this.walkers) if (Math.hypot(w.f.x - x, w.f.z - z) < r) out.push(w);
    return out;
  }
  clear() { for (const w of [...this.walkers]) this.removeWalker(w); }
}
