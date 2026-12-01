// The living palace: who stands where, who strolls, who carries trays, and how the court
// greets the sultan as he passes with his retinue.
import { People } from './people.js';
import { nodes, edges, places, placeNode, sultanStart } from './layout.js';

const rect = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });
export const zones = {
  first: [rect(-54, -16, 16, 38), rect(-18, 38, 16, 62)],
  second: [rect(28, -32, 90, 50)],
  third: [rect(128, -30, 154, 38), rect(104, -22, 126, 1), rect(104, 27, 146, 48)],
  fourth: [rect(164, 8, 188, 22), rect(164, -40, 188, -12)],
  harem: [rect(72, -66, 86, -58)],
  garden: [rect(106, -92, 166, -58)],
  meadow: [rect(-40, -132, 40, -98)],
  sofia: [rect(-136, 30, -96, 70), rect(-190, 44, -128, 62)],
  hippodrome: [rect(-300, 72, -170, 90), rect(-300, 99, -170, 118)],
  bazaar: [rect(-455, 58, -405, 86)],
  uskudar: [rect(478, -90, 500, -30)]
};
// Footprints people must not walk through (x0, z0, x1, z1) or circles (x, z, r).
const blocks = [
  [-44, -37, -5, -19], [-44, 41, -20, 55], [99, -34, 109, -24], [102, 4, 126, 24], [146, 39, 160, 53], [171, -9, 185, 5],
  [135, -91, 145, -81], [55, -82, 71, -72], [86, -75, 96, -65], [66, -52, 90, -47], [-173, -20, -127, 24], [-168, -35, -131, 34]
];
const circles = [[172, 30, 7.5], [126, -74, 6.5], [78, -64, 3.8], [-210, 95, 4], [-236, 95, 2], [-262, 95, 4]];
function free(x, z) {
  for (const [a, b, c, d] of blocks) if (x > a && x < c && z > b && z < d) return false;
  for (const [cx, cz, r] of circles) if (Math.hypot(x - cx, z - cz) < r) return false;
  return true;
}
function clearLine(ax, az, bx, bz) { for (let i = 1; i <= 8; i++) { const t = i / 8; if (!free(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; }
function pick(zs, near) {
  for (let k = 0; k < 12; k++) {
    const z = zs[Math.floor(Math.random() * zs.length)];
    const x = z.x0 + Math.random() * (z.x1 - z.x0), y = z.z0 + Math.random() * (z.z1 - z.z0);
    if (free(x, y) && (!near || clearLine(near[0], near[1], x, y))) return [x, y];
  }
  return null;
}
// Shortest route on the gate graph (breadth-first; the graph is tiny).
export function route(fromXZ, toPlace) {
  let best = null, bd = Infinity;
  for (const [id, [x, z]] of Object.entries(nodes)) { const d = Math.hypot(x - fromXZ[0], z - fromXZ[1]); if (d < bd) { bd = d; best = id; } }
  const goal = placeNode[toPlace];
  const adj = {};
  for (const [a, b] of edges) { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); }
  const prev = { [best]: null }, queue = [best];
  while (queue.length) { const n = queue.shift(); if (n === goal) break; for (const m of adj[n] || []) if (!(m in prev)) { prev[m] = n; queue.push(m); } }
  const ids = [];
  for (let n = goal; n; n = prev[n]) ids.unshift(n);
  const pts = ids.map(id => nodes[id]);
  pts.push(places[toPlace].at);
  return pts;
}

const ROBES = ['#7a5a3a', '#5d6b4a', '#8a4a3a', '#4a5a6e', '#9a7a4a', '#6b4a5e', '#3f5f5a', '#a2643a'];
export class Court {
  constructor(scene, ground) {
    this.people = new People(scene);
    this.ground = ground;
    this.walkers = [];
    const P = this.people;
    const spawn = (role, zone, n, look) => {
      for (let i = 0; i < n; i++) {
        const at = pick(zones[zone]); if (!at) continue;
        const c = P.add(role, at[0], at[1], { look: look?.(i) });
        c.zone = zone; c.wait = 1 + Math.random() * 6;
        this.walkers.push(c);
      }
    };
    // Guards stand at the gates with their spears.
    for (const [x, z, yaw] of [[-71, 6, -1.57], [-71, 16, -1.57], [12, 5, -1.57], [12, 15, -1.57], [86, 5, -1.57], [86, 15, -1.57], [58, -38, 0], [-114, 44, 0]]) {
      const c = P.add(Math.abs(x - 86) < 1 ? 'aga' : x === 58 ? 'eunuch' : 'solak', x, z, { yaw, prop: 'spear' });
      c.post = [x, z, yaw];
    }
    spawn('janissary', 'first', 12);
    spawn('vizier', 'second', 3);
    spawn('scribe', 'second', 5);
    spawn('page', 'third', 9, i => ({ robe: ['#c9862f', '#2f6b8f', '#a8382e', '#6b8f3a'][i % 4] }));
    spawn('gardener', 'garden', 5);
    spawn('gardener', 'fourth', 3);
    spawn('lady', 'harem', 4, i => ({ robe: ['#2f6f8a', '#8a2f5e', '#6b8f4a', '#c9862f'][i % 4], torso: ['#c94f6d', '#e9c46a', '#f4efe6', '#7b4fa0'][i % 4] }));
    spawn('janissary', 'meadow', 3);
    spawn('townsman', 'sofia', 14, () => ({ robe: ROBES[Math.floor(Math.random() * ROBES.length)] }));
    spawn('merchant', 'bazaar', 8, () => ({ robe: ROBES[Math.floor(Math.random() * ROBES.length)] }));
    spawn('townsman', 'hippodrome', 12, () => ({ robe: ROBES[Math.floor(Math.random() * ROBES.length)] }));
    spawn('imam', 'sofia', 2);
    spawn('townsman', 'uskudar', 4);
    // Servants carry trays from the kitchens to the Divan and back.
    for (let i = 0; i < 4; i++) {
      const c = P.add('cook', 36 + i * 14, 50, { yaw: Math.PI });
      c.shuttle = [[36 + i * 14, 50], [36 + i * 3, -31]]; c.leg = i % 2; c.wait = i * 2;
      this.walkers.push(c);
    }
    // The sultan and his retinue.
    this.sultan = P.add('sultan', sultanStart[0], sultanStart[1], { yaw: -Math.PI / 2, speed: 5.2 });
    this.retinue = [P.add('solak', sultanStart[0] + 3, sultanStart[1] - 2, { prop: 'spear', speed: 5.2 }), P.add('solak', sultanStart[0] + 3, sultanStart[1] + 2, { prop: 'spear', speed: 5.2 }), P.add('page', sultanStart[0] + 5, sultanStart[1], { speed: 5.2, look: { robe: '#2f5f8e', torso: '#d8b35a' } })];
    this.extras = [];
  }
  update(dt, time) {
    const P = this.people, s = this.sultan;
    for (const c of this.walkers) {
      if (c.busy) continue;
      if (c.state === 'walk') continue;
      if (c.react > 0) { c.react -= dt; if (c.react <= 0) c.pose = 'stand'; continue; }
      c.wait -= dt;
      if (c.wait > 0) continue;
      if (c.shuttle) {
        c.leg = 1 - c.leg;
        P.goTo(c, [c.shuttle[c.leg]]);
        P.setProp(c, c.leg ? 'tray' : null);
        c.wait = 2 + Math.random() * 3;
        continue;
      }
      const to = pick(zones[c.zone], [c.x, c.z]);
      if (to) { P.goTo(c, [to]); c.speed = 1.8 + Math.random() * 0.9; }
      c.wait = 2 + Math.random() * 7;
      c.pose = c.role === 'gardener' && Math.random() < 0.5 ? 'work' : Math.random() < 0.25 ? 'talk' : 'stand';
    }
    // Followers keep their places behind the sultan.
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    this.retinue.forEach((r, i) => {
      if (r.busy) return;
      const row = Math.floor(i / 2) + 1, side = i === 2 ? 0 : i % 2 ? 1 : -1;
      const tx = s.x - fx * (2.6 * row + (i === 2 ? 2.4 : 0)) + fz * side * 1.6, tz = s.z - fz * (2.6 * row + (i === 2 ? 2.4 : 0)) - fx * side * 1.6;
      const d = Math.hypot(tx - r.x, tz - r.z);
      if (d > 0.6) { r.path = [[tx, tz]]; r.state = 'walk'; r.speed = Math.min(9, s.speed * (s.state === 'walk' ? 1.05 : 0.6) + d * 0.6); r.rush = false; }
      else if (s.state !== 'walk') { r.state = 'idle'; r.yaw = s.yaw; r.pose = s.pose === 'sit' ? 'stand' : r.pose; }
    });
    // Bows and salutes as the sultan passes.
    if (s.state === 'walk') {
      for (const c of [...this.walkers, ...P.list.filter(c => c.post)]) {
        if (c.busy || (c.cool || 0) > time) continue;
        const d = Math.hypot(c.x - s.x, c.z - s.z);
        if (d < 9) {
          c.cool = time + 14; c.react = 2.6;
          if (c.state === 'walk') { c.path = []; c.state = 'idle'; }
          c.yaw = Math.atan2(s.x - c.x, s.z - c.z);
          c.pose = c.post || c.role === 'janissary' ? 'salute' : 'bow';
        }
      }
    }
    for (const c of P.list) if (c.post && c.react > 0) { c.react -= dt; if (c.react <= 0) { c.pose = 'stand'; c.yaw = c.post[2]; } }
    P.update(dt, this.ground);
  }
  // Walk the sultan to a place. Long journeys through the city are taken at a brisk pace.
  walk(placeId, onArrive) {
    const s = this.sultan, pts = route([s.x, s.z], placeId);
    s.pose = 'stand'; s.rush = true; s.speed = 5.2;
    this.people.goTo(s, pts, onArrive);
    return pts;
  }
  teleport(placeId) {
    const [x, z] = places[placeId].at, s = this.sultan;
    s.x = x; s.z = z; s.path = []; s.state = 'idle';
    this.retinue.forEach((r, i) => { r.x = x + 2 + i; r.z = z + 2; r.path = []; r.state = 'idle'; });
  }
  // Temporary figures for a scene (viziers in council, ladies in the harem, petitioners...).
  extra(role, x, z, opts) { const c = this.people.add(role, x, z, opts); c.busy = true; this.extras.push(c); return c; }
  clearExtras() { for (const c of this.extras) this.people.remove(c); this.extras = []; }
}
