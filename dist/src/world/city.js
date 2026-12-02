// Where the buildings go: sea walls with towers and gates, houses facing the streets,
// shops on the avenues, small mosques, baths and fountains, trees in the gardens. Pure data.
import { LAND, GATES, BOUNDS, excluded, pointInPoly } from './map.js';
import { rng } from './streets.js';
import { WALL, BUILDING, TRUNK, LOW } from './grid.js';

const district = (x, z) => x > 600 ? 'uskudar' : z < -470 ? 'galata' : 'suric';

// Sea walls: the shoreline pulled a few metres inland, broken by gates.
export function seaWalls(terrain, grid) {
  const walls = [], step = 7, inset = 12, poly = LAND.suric;
  const pts = [];
  for (let i = 0; i < poly.length - 1; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  const line = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i], [px, pz] = pts[Math.max(0, i - 1)], [qx, qz] = pts[Math.min(pts.length - 1, i + 1)];
    let nx = -(qz - pz), nz = qx - px; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    if (terrain.coastDist(x + nx * 4, z + nz * 4) < terrain.coastDist(x - nx * 4, z - nz * 4)) { nx = -nx; nz = -nz; }
    const wx = x + nx * inset, wz = z + nz * inset;
    // Only where the city meets the water, east of the land walls.
    line.push(wx < -1110 || wx > 330 ? null : [wx, wz]);
  }
  // Split into runs, cut gaps at the gates.
  const gateAt = (x, z) => GATES.find(g => Math.hypot(g.x - x, g.z - z) < 9);
  let run = [];
  const flush = () => { if (run.length > 1) walls.push(run); run = []; };
  for (const p of line) {
    if (!p) { flush(); continue; }
    if (gateAt(p[0], p[1])) { flush(); continue; }
    run.push(p);
  }
  flush();
  const towers = [];
  for (const w of walls) {
    for (let i = 1; i < w.length; i++) grid.fillSegment(w[i - 1][0], w[i - 1][1], w[i][0], w[i][1], 3.6, WALL, 9);
    let acc = 0;
    for (let i = 1; i < w.length; i++) { acc += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); if (acc > 52) { acc = 0; towers.push(w[i]); grid.fillOBB(w[i][0], w[i][1], 7, 7, 0, WALL, 15); } }
  }
  // Snap each gate onto the wall line so the gap and the gate building line up.
  const gates = GATES.map(g => {
    let bi = -1, bd = Infinity;
    line.forEach((p, i) => { if (p) { const d = Math.hypot(p[0] - g.x, p[1] - g.z); if (d < bd) { bd = d; bi = i; } } });
    const p = line[bi], a = line[bi - 1] || p, b = line[bi + 1] || p;
    // The gate's local x runs along the wall.
    const rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    return { ...g, wx: p[0], wz: p[1], rot };
  });
  return { walls, towers, gates };
}

// The land walls close the city in the west.
export function landWalls(grid) {
  const x = -1118, z0 = -452, z1 = 384, towers = [];
  grid.fillSegment(x, z0, x, z1, 5, WALL, 14);
  grid.fillSegment(x - 14, z0, x - 14, z1, 3, WALL, 9);
  for (let z = z0 + 20; z < z1; z += 48) { towers.push([x, z]); grid.fillOBB(x, z, 11, 11, 0, WALL, 20); }
  return { x, z0, z1, towers, gate: [x, -110] };
}

// Galata's Genoese walls, with the tower at their crown.
export const GALATA_WALL = [[-330, -586], [-300, -660], [-240, -716], [-150, -768], [-66, -768], [10, -760], [80, -720], [130, -660], [168, -600], [176, -560]];
export function galataWalls(grid) {
  for (let i = 1; i < GALATA_WALL.length; i++) {
    const [ax, az] = GALATA_WALL[i - 1], [bx, bz] = GALATA_WALL[i];
    grid.fillSegment(ax, az, bx, bz, 3.2, WALL, 10);
  }
  // Gates on the slope.
  for (const g of [[-270, -688], [40, -742], [150, -632]]) grid.clearCircle(g[0], g[1], 4);
  return { pts: GALATA_WALL, gates: [[-270, -688], [40, -742], [150, -632]] };
}

// Houses along both sides of every street; shops on the avenues; the odd mosque, bath or mansion.
export function placeLots(streets, terrain, grid, seed = 7) {
  const R = rng(seed), lots = [], T = terrain;
  const order = [...streets.list].sort((a, b) => a.level - b.level || b.w - a.w);
  const valid = (cx, cz, w, d, rot, allow) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    let hmin = Infinity, hmax = -Infinity;
    for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, 0], [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]]) {
      const x = cx + lx * c + lz * s, z = cz - lx * s + lz * c;
      if (x < BOUNDS.x0 + 120 || x > BOUNDS.x1 - 30 || z < BOUNDS.z0 + 30 || z > BOUNDS.z1 - 30) return false;
      if (T.coastDist(x, z) < 5) return false;
      const ex = excluded(x, z, 1.5); if (ex && ex !== allow) return false;
      if (!streets.clearOf(x, z, 0.3)) return false;
      const h = T.height(x, z); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
    }
    if (hmax - hmin > 3.6) return false;
    return !grid.anyInOBB(cx, cz, w + 0.3, d + 0.3, rot) ? hmin : false;
  };
  let mescitAt = -999, hamamAt = -999;
  for (const st of order) {
    if (st.kind === 'path') continue;
    const p = st.pts, cum = [0];
    for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const total = cum[cum.length - 1];
    const at = t => { let i = 1; while (i < cum.length - 1 && cum[i] < t) i++; const f = (t - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f, p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]]; };
    for (const side of [-1, 1]) {
      let t = R() * 3;
      while (t < total - 4) {
        const [x0, z0] = at(t), dist = district(x0, z0);
        let kind = 'house', w, d, floors;
        const r = R();
        if (st.kind === 'bazaar') { kind = 'shop'; w = 4 + R() * 1.6; d = 5 + R() * 1.5; floors = 1; }
        else if (st.kind === 'main' && dist === 'suric') {
          if (r < 0.06) { kind = 'han'; w = 22 + R() * 8; d = 18 + R() * 6; floors = 2; }
          else { kind = 'shop'; w = 5 + R() * 3; d = 8 + R() * 4; floors = R() < 0.8 ? 2 : 1; }
        } else if (dist === 'galata') { kind = 'genoese'; w = 6 + R() * 4; d = 8 + R() * 4; floors = R() < 0.6 ? 3 : 2; }
        else if (st.kind === 'alley') { w = 6 + R() * 3.5; d = 7 + R() * 4; floors = R() < 0.55 ? 2 : 1; }
        else {
          if (r < 0.045 && lots.length - mescitAt > 70) { kind = 'mescit'; w = 13 + R() * 3; d = 14 + R() * 3; floors = 1; }
          else if (r < 0.05 && lots.length - hamamAt > 140) { kind = 'hamam'; w = 14 + R() * 4; d = 18 + R() * 4; floors = 1; }
          else if (r < 0.12) { kind = 'konak'; w = 13 + R() * 5; d = 12 + R() * 4; floors = 3; }
          else { w = 7 + R() * 5; d = 8 + R() * 5; floors = R() < 0.2 ? 3 : R() < 0.75 ? 2 : 1; }
        }
        const [px, pz, tx, tz] = at(Math.min(total, t + w / 2)), tl = Math.hypot(tx, tz) || 1;
        const nx = side * -tz / tl, nz = side * tx / tl;
        const setback = st.w / 2 + (st.kind === 'main' ? 1.4 : 0.35);
        let placed = false;
        for (const dd of [d, d * 0.72]) {
          const cx = px + nx * (setback + dd / 2), cz = pz + nz * (setback + dd / 2), rot = Math.atan2(nx, nz);
          const base = valid(cx, cz, w, dd, rot, st.kind === 'bazaar' ? 'carsi' : null);
          if (base === false) continue;
          const lot = { kind, x: cx, z: cz, w, d: dd, rot, floors, base, seed: Math.floor(R() * 1e9), street: st.id, district: dist };
          lots.push(lot);
          const roofH = kind === 'mescit' ? 14 : kind === 'hamam' ? 9 : floors * 3.1 + 2.5;
          grid.fillOBB(cx, cz, w, dd, rot, BUILDING, roofH);
          if (kind === 'mescit') mescitAt = lots.length;
          if (kind === 'hamam') hamamAt = lots.length;
          placed = true;
          t += w + R() * 1.4;
          break;
        }
        if (!placed) t += 2.5;
      }
    }
  }
  return lots;
}

// Trees in courtyards and gardens, plane trees on squares, cypresses by the mosques.
export function placeTrees(streets, terrain, grid, lots, seed = 11) {
  const R = rng(seed), trees = [], T = terrain;
  const garden = [[40, -330, 300, 240]]; // palace grounds: dense gardens
  for (let x = BOUNDS.x0 + 140; x < BOUNDS.x1 - 30; x += 9) for (let z = BOUNDS.z0 + 40; z < BOUNDS.z1 - 30; z += 9) {
    const px = x + (R() - 0.5) * 8, pz = z + (R() - 0.5) * 8;
    const inGarden = garden.some(([a, b, c, d]) => px > a && px < c && pz > b && pz < d);
    const density = inGarden ? 0.32 : 0.12;
    if (R() > density) continue;
    if (T.coastDist(px, pz) < 6) continue;
    const ex = excluded(px, pz, 2);
    if (ex && !(ex === 'saray' && inGarden) && !(ex === 'pera' && R() < 0.5)) continue;
    if (!streets.clearOf(px, pz, 2.2)) continue;
    if (!grid.freeCircle(px, pz, 2.4)) continue;
    const kind = inGarden ? (R() < 0.45 ? 'cypress' : R() < 0.6 ? 'plane' : 'fruit') : R() < 0.35 ? 'cypress' : R() < 0.55 ? 'fruit' : R() < 0.85 ? 'plane' : 'fig';
    trees.push({ kind, x: px, z: pz, s: 0.8 + R() * 0.5, seed: Math.floor(R() * 1e6) });
    grid.fillCircle(px, pz, 0.6, TRUNK);
  }
  void lots; void pointInPoly; void LOW;
  return trees;
}
