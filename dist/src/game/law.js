// The night watch: crimes raise the lanterns, janissaries give chase along the streets,
// staying out of sight lets the hunt die down; caught, the sultan pays a fine like anyone else.
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const STATIONS = [[-150, 70], [-452, -29.7], [-695, 60], [-120, -620], [760, 20], [60, 60]];

export class Law {
  constructor(game) { this.g = game; this.heat = 0; this.seen = false; this.lostT = 0; this.chasers = []; this.reportT = 0; }
  crime(kind, amount, x, z) {
    const G = this.g;
    if (G.missions?.active?.noLaw) return;
    // Someone must see it: a guard in sight, or townsfolk who will run for the watch.
    const witnesses = G.crowd.walkers.filter(w => Math.hypot(w.f.x - x, w.f.z - z) < 24).length;
    const guardSees = G.crowd.guards.some(g => g.f && Math.hypot(g.f.x - x, g.f.z - z) < 45 && G.world.sight(g.f.x, g.f.z, x, z));
    if (!guardSees && !witnesses) return;
    const before = Math.ceil(this.heat);
    this.heat = Math.min(3, this.heat + amount);
    this.lostT = 0;
    if (Math.ceil(this.heat) > before) { G.sound?.play('alarm'); G.hud.toast(`${'<b>Asesbaşı</b>'} peşinde`, 2000); }
  }
  clear() { this.heat = 0; this.release(); }
  update(dt) {
    const G = this.g, P = G.player, W = G.world;
    if (this.heat <= 0) { this.seen = false; if (this.chasers.length) this.clear(); return; }
    // Bring guards into the hunt: the ones nearby, then fresh ones just out of sight.
    const want = Math.ceil(this.heat) * 2;
    for (const g of G.crowd.guards) if (g.f && !g.chasing && this.chasers.length < want && Math.hypot(g.f.x - P.x, g.f.z - P.z) < 80) { g.chasing = true; this.chasers.push(g); G.figures.setProp(g.f, 'sword'); g.f.anim.gesture = null; }
    this.spawnT = (this.spawnT || 0) - dt;
    if (this.chasers.length < want && this.spawnT <= 0) {
      this.spawnT = 3;
      const sp = G.crowd.spawnPoint(P.x, P.z, 55, 90);
      if (sp) { const n = W.streets.nodes[sp.from], f = G.figures.add('janissary', { x: n.x, z: n.z, prop: 'sword' }); f.guard = true; f.y = W.height(n.x, n.z); const g = { f, chasing: true, spawned: true }; G.crowd.guards.push(g); this.chasers.push(g); }
    }
    this.seen = false;
    for (const c of this.chasers) {
      const f = c.f; if (!f || f.foe) continue;
      const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz);
      const sees = d < 42 && W.sight(f.x, f.z, P.x, P.z);
      if (sees) this.seen = true;
      // Run straight at the player when in sight, otherwise follow the streets.
      let tx = P.x, tz = P.z;
      if (!sees) {
        c.routeT = (c.routeT || 0) - dt;
        if (!c.chase || c.routeT <= 0) { c.chase = W.route(f.x, f.z, P.x, P.z); c.ci = 1; c.routeT = 1.5; }
        const r = c.chase; while (c.ci < r.length - 1 && Math.hypot(r[c.ci][0] - f.x, r[c.ci][1] - f.z) < 2) c.ci++;
        [tx, tz] = r[Math.min(c.ci, r.length - 1)];
      }
      const yaw = Math.atan2(tx - f.x, tz - f.z), sp = d < 2 ? 1.5 : 4.9;
      f.yaw += wrap(yaw - f.yaw) * Math.min(1, dt * 7);
      const mx = Math.sin(f.yaw) * sp * dt, mz = Math.cos(f.yaw) * sp * dt;
      if (W.walkable(f.x + mx, f.z + mz, 0.3)) { f.x += mx; f.z += mz; } else if (W.walkable(f.x + mx, f.z, 0.3)) f.x += mx; else if (W.walkable(f.x, f.z + mz, 0.3)) f.z += mz;
      f.y = W.height(f.x, f.z); f.anim.speed = sp;
      // Caught.
      if (d < 1.4 && P.mode === 'foot') { c.hold = (c.hold || 0) + dt; if (c.hold > 1.2) return this.arrest(); } else c.hold = 0;
      if (d < 3 && P.mode === 'horse' && P.speed < 2) { c.hold = (c.hold || 0) + dt; if (c.hold > 1.5) return this.arrest(); }
    }
    // Out of sight long enough, the lanterns go out one by one.
    if (this.seen) this.lostT = 0; else { this.lostT += dt; if (this.lostT > 12) { this.heat = Math.max(0, Math.ceil(this.heat) - 1); this.lostT = 0; if (this.heat <= 0) { G.hud.toast('Takip bitti', 1800); this.release(); } } }
  }
  release() {
    const G = this.g;
    // Guards from posts and patrols go back to their duty; the extra ones sent out leave.
    for (const c of this.chasers) { c.chasing = false; c.chase = null; if (c.spawned && c.f) { G.figures.remove(c.f); c.f = null; } }
    G.crowd.guards = G.crowd.guards.filter(g => g.f);
    this.chasers = [];
  }
  async arrest() {
    const G = this.g, P = G.player;
    if (this.arresting) return;
    this.arresting = true;
    const fine = Math.min(G.state.money, Math.max(10, Math.round(G.state.money * 0.15)));
    G.state.money -= fine;
    P.locked = true;
    G.hud.card('fail', 'Yakalandın', `Asesbaşı seni tanımadı. ${fine} akçe ceza ödedin.`, 2600);
    G.missions?.fail('Bekçilere yakalandın.');
    await new Promise(r => setTimeout(r, 2200));
    let best = STATIONS[0], bd = Infinity;
    for (const s of STATIONS) { const d = Math.hypot(s[0] - P.x, s[1] - P.z); if (d < bd) { bd = d; best = s; } }
    if (P.mode === 'horse') P.dismount();
    P.teleport(best[0], best[1]);
    this.heat = 0; this.release();
    P.locked = false; this.arresting = false;
    G.cam.snap({ x: P.x, y: P.y + 1.55, z: P.z }, P.yaw);
  }
}
