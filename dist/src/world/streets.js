// The street network: hand-laid avenues, side streets and dead-end alleys grown from them,
// and the graph that pedestrians, guards and the route finder walk on. Pure math, no rendering.
import { ROADS, BOUNDS, excluded, segDist } from './map.js';

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Segments in buckets for fast "what is near this point" questions.
export class SegHash {
  constructor(cell = 24) { this.cell = cell; this.map = new Map(); this.stamp = 0; }
  key(i, j) { return i * 100003 + j; }
  insert(s) {
    const c = this.cell, r = s.w / 2;
    const i0 = Math.floor((Math.min(s.ax, s.bx) - r) / c), i1 = Math.floor((Math.max(s.ax, s.bx) + r) / c);
    const j0 = Math.floor((Math.min(s.az, s.bz) - r) / c), j1 = Math.floor((Math.max(s.az, s.bz) + r) / c);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = this.key(i, j); let b = this.map.get(k); if (!b) this.map.set(k, b = []); b.push(s); }
  }
  each(x, z, r, fn) {
    const c = this.cell, stamp = ++this.stamp;
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
      const b = this.map.get(this.key(i, j)); if (!b) continue;
      for (const s of b) { if (s.mark === stamp) continue; s.mark = stamp; if (fn(s) === false) return; }
    }
  }
}

function resample(pts, step) {
  const out = [pts[0].slice()];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step));
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return out;
}
const district = (x, z) => x > 600 ? 'uskudar' : z < -470 ? 'galata' : 'suric';

export class Streets {
  constructor(terrain, seed = 1520) {
    this.terrain = terrain;
    this.R = rng(seed);
    this.list = [];
    this.hash = new SegHash(24);
    for (const r of ROADS) this.add(resample(r.pts, r.kind === 'bazaar' ? 6 : 10), r.w, r.kind || 'main', r.name, 0, r.id);
    this.grow();
    this.buildGraph();
  }
  add(pts, w, kind, name, level, id) {
    const s = { id: this.list.length, key: id, pts, w, kind, name, level, segs: [] };
    this.list.push(s);
    for (let i = 1; i < pts.length; i++) {
      const seg = { ax: pts[i - 1][0], az: pts[i - 1][1], bx: pts[i][0], bz: pts[i][1], w, sid: s.id, i: i - 1, kind };
      s.segs.push(seg); this.hash.insert(seg);
    }
    return s;
  }
  // Side streets wander off the avenues; when they come close to another street they join it.
  grow() {
    const R = this.R, T = this.terrain;
    let frontier = this.list.filter(s => s.kind === 'main');
    for (let level = 1; level <= 3; level++) {
      const next = [];
      for (const s of frontier) {
        const p = s.pts, last = { '-1': -9, '1': -9 };
        const prob = level === 1 ? 0.3 : level === 2 ? 0.24 : 0.16, gap = level === 1 ? 3 : 2;
        for (let i = 1; i < p.length - 1; i++) {
          for (const side of [-1, 1]) {
            if (i - last[side] < gap || R() > prob) continue;
            const tx = p[i + 1][0] - p[i - 1][0], tz = p[i + 1][1] - p[i - 1][1];
            const ang = Math.atan2(tz, tx) + side * Math.PI / 2 + (R() - 0.5) * 0.55;
            const d = district(p[i][0], p[i][1]);
            const street = level === 1 && d !== 'galata';
            const w = street ? 5.6 + R() * 1.6 : d === 'galata' ? 3.2 + R() * 0.8 : 3.4 + R() * 1.2;
            const maxLen = level === 1 ? 80 + R() * 220 : level === 2 ? 40 + R() * 120 : 24 + R() * 60;
            const g = this.extend(p[i], ang, w, maxLen, s.id);
            if (g) { last[side] = i; next.push(this.add(g, w, street ? 'street' : 'alley', null, level)); }
          }
        }
      }
      frontier = next;
    }
    void T;
  }
  extend(start, ang, w, maxLen, parent) {
    const R = this.R, T = this.terrain, B = BOUNDS, step = 9;
    const pts = [start.slice()];
    let x = start[0], z = start[1], a = ang, len = 0;
    while (len < maxLen) {
      a += (R() - 0.5) * 0.34 + (ang - a) * 0.1;
      const nx = x + Math.cos(a) * step, nz = z + Math.sin(a) * step;
      if (nx < B.x0 + 160 || nx > B.x1 - 40 || nz < B.z0 + 40 || nz > B.z1 - 40) break;
      if (T.coastDist(nx, nz) < w / 2 + 16) break;
      if (excluded(nx, nz, w / 2 + 6)) break;
      if (Math.abs(T.height(nx, nz) - T.height(x, z)) > 4.2) break;
      let hit = null, hd = w / 2 + 7;
      this.hash.each(nx, nz, 24, seg => {
        if (seg.sid === parent && len < 24) return;
        const d = segDist(nx, nz, seg.ax, seg.az, seg.bx, seg.bz) - seg.w / 2;
        if (d < hd) { hd = d; hit = seg; }
      });
      if (hit) {
        if (len < 18) return null;
        const da = Math.hypot(hit.ax - nx, hit.az - nz), db = Math.hypot(hit.bx - nx, hit.bz - nz);
        pts.push(da < db ? [hit.ax, hit.az] : [hit.bx, hit.bz]);
        return pts;
      }
      pts.push([nx, nz]); x = nx; z = nz; len += step;
    }
    return len >= 18 ? pts : null;
  }
  // Nodes are shared street vertices; edges follow the streets.
  buildGraph() {
    const nodes = this.nodes = [], keyOf = (x, z) => Math.round(x * 4) + ':' + Math.round(z * 4), index = new Map();
    const node = (x, z) => { const k = keyOf(x, z); let n = index.get(k); if (n === undefined) { n = nodes.length; nodes.push({ x, z, edges: [] }); index.set(k, n); } return n; };
    this.edges = [];
    for (const s of this.list) {
      s.nodes = s.pts.map(([x, z]) => node(x, z));
      for (let i = 1; i < s.nodes.length; i++) {
        const a = s.nodes[i - 1], b = s.nodes[i];
        if (a === b) continue;
        const e = { a, b, w: s.w, sid: s.id, len: Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z), kind: s.kind };
        e.id = this.edges.length; this.edges.push(e);
        nodes[a].edges.push(e.id); nodes[b].edges.push(e.id);
      }
    }
    this.nodeHash = new Map();
    nodes.forEach((n, i) => { const k = Math.floor(n.x / 40) * 100003 + Math.floor(n.z / 40); let b = this.nodeHash.get(k); if (!b) this.nodeHash.set(k, b = []); b.push(i); });
    this.length = this.edges.reduce((t, e) => t + e.len, 0);
    this.components();
  }
  // Label each node with the network it belongs to (the old city, Galata, Üsküdar...).
  components() {
    const N = this.nodes, c = this.comp = new Int32Array(N.length).fill(-1);
    let id = 0;
    for (let i = 0; i < N.length; i++) {
      if (c[i] >= 0) continue;
      const q = [i]; c[i] = id;
      while (q.length) { const u = q.pop(); for (const e of N[u].edges) { const E = this.edges[e], v = E.a === u ? E.b : E.a; if (c[v] < 0) { c[v] = id; q.push(v); } } }
      id++;
    }
    return (this.count = id);
  }
  eachNode(x, z, r, fn) {
    for (let i = Math.floor((x - r) / 40); i <= Math.floor((x + r) / 40); i++) for (let j = Math.floor((z - r) / 40); j <= Math.floor((z + r) / 40); j++) {
      const b = this.nodeHash.get(i * 100003 + j); if (b) for (const n of b) fn(n);
    }
  }
  // Streets that never meet another network (the bazaar's covered lanes end at its gates) are
  // joined to the nearest street of another network by a short link, wherever clear(ax, az, bx, bz)
  // says the straight way between is open. Links are for routes only; walkers keep off them.
  stitch(clear, maxD = 35) {
    const N = this.nodes, c = this.comp, links = [];
    for (let i = 0; i < N.length; i++) {
      if (N[i].edges.length !== 1) continue;
      const a = N[i], near = [];
      this.eachNode(a.x, a.z, maxD, j => { const d = Math.hypot(N[j].x - a.x, N[j].z - a.z); if (c[j] !== c[i] && d <= maxD) near.push([d, j]); });
      near.sort((p, q) => p[0] - q[0]);
      for (const [d, j] of near) if (clear(a.x, a.z, N[j].x, N[j].z)) { if (!links.some(l => l[0] === j && l[1] === i)) links.push([i, j, d]); break; }
    }
    for (const [a, b, len] of links) {
      const e = { a, b, w: 1.2, sid: -1, len, kind: 'link', id: this.edges.length };
      this.edges.push(e); N[a].edges.push(e.id); N[b].edges.push(e.id);
    }
    this.components();
    return links.length;
  }
  nearestIn(comp, x, z) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < this.nodes.length; i++) { if (this.comp[i] !== comp) continue; const d = Math.hypot(this.nodes[i].x - x, this.nodes[i].z - z); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  nearestNode(x, z, maxR = 400) {
    let best = -1, bd = Infinity;
    for (let r = 40; r <= maxR && best < 0; r *= 2) {
      for (let i = Math.floor((x - r) / 40); i <= Math.floor((x + r) / 40); i++) for (let j = Math.floor((z - r) / 40); j <= Math.floor((z + r) / 40); j++) {
        const b = this.nodeHash.get(i * 100003 + j); if (!b) continue;
        for (const n of b) { const d = Math.hypot(this.nodes[n].x - x, this.nodes[n].z - z); if (d < bd) { bd = d; best = n; } }
      }
    }
    return best;
  }
  // The street a point stands on, if any: distance beyond the street's edge (negative inside).
  near(x, z, r = 12) {
    let best = null, bd = Infinity;
    this.hash.each(x, z, r + 8, seg => { const d = segDist(x, z, seg.ax, seg.az, seg.bx, seg.bz) - seg.w / 2; if (d < bd) { bd = d; best = seg; } });
    return best ? { seg: best, d: bd } : null;
  }
  clearOf(x, z, margin) {
    let ok = true;
    this.hash.each(x, z, margin + 8, seg => { if (segDist(x, z, seg.ax, seg.az, seg.bx, seg.bz) < seg.w / 2 + margin) { ok = false; return false; } });
    return ok;
  }
  // A* over the street graph; returns a list of [x, z] points.
  route(fx, fz, tx, tz) {
    const s = this.nearestNode(fx, fz), N = this.nodes;
    let t = this.nearestNode(tx, tz);
    if (s < 0 || t < 0) return [[fx, fz], [tx, tz]];
    // A goal no street reaches from here (across the water) is led to as near as the streets go.
    if (this.comp[s] !== this.comp[t]) { t = this.nearestIn(this.comp[s], tx, tz); tx = N[t].x; tz = N[t].z; }
    const g = new Map([[s, 0]]), prev = new Map(), open = [[Math.hypot(N[s].x - tx, N[s].z - tz), s]], done = new Set();
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [, u] = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (u === t) break;
      if (done.has(u)) continue; done.add(u);
      for (const eid of N[u].edges) {
        const e = this.edges[eid], v = e.a === u ? e.b : e.a, cost = g.get(u) + e.len * (e.kind === 'alley' ? 1.15 : 1);
        if (cost < (g.get(v) ?? Infinity)) { g.set(v, cost); prev.set(v, u); open.push([cost + Math.hypot(N[v].x - tx, N[v].z - tz), v]); }
      }
    }
    const path = [[tx, tz]];
    for (let u = t; u !== undefined; u = prev.get(u)) path.push([N[u].x, N[u].z]);
    path.push([fx, fz]);
    return path.reverse();
  }
}
