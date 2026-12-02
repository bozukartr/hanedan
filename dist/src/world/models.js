// Street-scale buildings: Ottoman timber houses with jettied upper floors and bay windows,
// shops with awnings and goods, inns, mansions, small mosques, baths, Genoese stone houses,
// fountains, walls, towers, gates and minarets. Everything is built in world coordinates.
import { shapes, rand } from './geometry.js';

export const PAL = {
  plaster: ['#d6c6a6', '#c9a074', '#b2805e', '#e2d7c2', '#cfa999', '#9fadad', '#e6e0d0', '#c3a984', '#9c6450', '#8b9a92', '#d3b993', '#c49377', '#7d6a58'],
  stone: ['#a89a86', '#b3a68f', '#9c907f', '#bdb09a'],
  roof: ['#8c4a37', '#985540', '#82463a', '#9e5c46', '#8a503f', '#7d4839', '#93583f'],
  wood: ['#6b4a33', '#5a3d2a', '#7a5638', '#4f3627'],
  door: ['#4a3324', '#3f2b1f', '#5a3a26', '#2f4a4a', '#5a2a24', '#3a3f2a'],
  frame: ['#efe7d4', '#d8c9a8', '#6b4a33', '#e8dcc0'],
  goods: ['#c0392b', '#e67e22', '#f1c40f', '#8e5a2b', '#27ae60', '#2e86c1', '#8e44ad', '#d35400', '#b03a2e', '#d4ac0d'],
  lead: '#8f99a3', glass: '#2b2522', marble: '#e9e3d6', brick: '#a65f45', bronze: '#6d5a3b'
};
const pick = (r, list) => list[Math.floor(r() * list.length)];

// A local frame on the ground: x along the street, z away from it.
export function frame(B, x, z, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  return {
    at,
    box(lx, y, lz, w, h, d, col, extra = 0) { const [px, pz] = at(lx, lz); B.box(px, y, pz, w, h, d, col, rot + extra); },
    cyl(lx, y, lz, r, h, col, seg = 10) { const [px, pz] = at(lx, lz); B.cyl(px, y, pz, r, h, col, seg); },
    cone(lx, y, lz, r, h, col, seg = 10) { const [px, pz] = at(lx, lz); B.cone(px, y, pz, r, h, col, seg); },
    frustum(lx, y, lz, r, top, h, col, seg = 10) { const [px, pz] = at(lx, lz); B.frustum(px, y, pz, r, top, h, col, seg); },
    dome(lx, y, lz, r, col, h = r, seg = 12, rings = 4) { const [px, pz] = at(lx, lz); B.dome(px, y, pz, r, col, h, seg, rings); },
    sphere(lx, y, lz, r, col, seg = 8, rings = 6) { const [px, pz] = at(lx, lz); B.sphere(px, y, pz, r, col, seg, rings); },
    roof(lx, y, lz, w, d, h, col) { const [px, pz] = at(lx, lz); B.hipRoof(px, y, pz, w, d, h, col, rot); },
    // A panel on a face: side 'front' faces the street (-z), 'back' +z, 'left' -x, 'right' +x.
    panel(lx, y, lz, w, h, col, side = 'front', pointed = false) {
      const [px, pz] = at(lx, lz), ry = rot + { front: Math.PI, back: 0, left: -Math.PI / 2, right: Math.PI / 2 }[side];
      B.panel(px, y, pz, w, h, col, ry, pointed);
    },
    tilt(lx, y, lz, w, h, d, col, rx) { const [px, pz] = at(lx, lz); B.add(shapes.box(), px, y, pz, w, h, d, col, rot, rx); },
    alem(lx, y, lz, s) { const [px, pz] = at(lx, lz); B.alem(px, y, pz, s); }
  };
}

// A window with its frame; upper-floor panes may glow at night.
function window(B, F, lx, y, lz, w, h, frameCol, glow, side = 'front', pointed = false, lattice = false) {
  const off = side === 'front' ? -1 : side === 'back' ? 1 : 0, offx = side === 'left' ? -1 : side === 'right' ? 1 : 0;
  F.panel(lx + offx * 0.02, y - 0.1, lz + off * 0.02, w + 0.24, h + 0.2, frameCol, side, pointed);
  B.lit(lattice ? 0 : glow, () => F.panel(lx + offx * 0.05, y, lz + off * 0.05, w, h, lattice ? '#5a4030' : PAL.glass, side, pointed));
}

// The ordinary İstanbul house: a stone ground floor, a jettied timber upper floor, bay window and hip roof.
export function house(B, L, T, opts = {}) {
  const r = rand(L.seed), F = frame(B, L.x, L.z, L.rot);
  const w = L.w, d = L.d, fl = L.floors;
  const [fx, fz] = F.at(0, -d / 2);
  const yF = T.height(fx, fz) + 0.1, yB = Math.min(L.base, yF) - 0.9;
  const plaster = opts.plaster || pick(r, PAL.plaster), stone = pick(r, PAL.stone), roofCol = pick(r, PAL.roof), wood = pick(r, PAL.wood), door = pick(r, PAL.door), frameCol = pick(r, PAL.frame);
  const g1 = 3.3, fh = 3.0, shop = L.kind === 'shop';
  const stoneGround = shop || r() < 0.7;
  F.box(0, yB, 0, w, yF - yB + g1, d, stoneGround ? stone : plaster);
  let top = yF + g1, proj = 0;
  const front = -d / 2;
  if (fl > 1) {
    proj = shop ? 1.1 : 0.6 + r() * 0.5;
    const up = (fl - 1) * fh;
    F.box(0, top, -proj / 2, w + 0.16, up, d + proj, plaster);
    F.box(0, top - 0.16, front - proj / 2 - 0.02, w + 0.3, 0.26, proj + 0.1, wood);
    top += up;
  }
  // Roof with deep eaves.
  const rh = 1.5 + Math.min(w, d) * 0.11;
  F.roof(0, top, -proj / 2, w + 1.4, d + proj + 1.7, rh, roofCol);
  if (r() < 0.35) F.box((r() - 0.5) * w * 0.5, top + rh * 0.3, (r() - 0.2) * d * 0.3, 0.55, rh + 0.8, 0.55, stone);
  // Ground floor: door, small barred windows or a shopfront.
  const doorX = (r() < 0.5 ? -1 : 1) * (w / 2 - 1.3 - r() * Math.max(0, w / 2 - 2.6));
  if (shop) {
    const sw = w - 0.9;
    B.lit(0.35, () => F.panel(0, yF, front - 0.03, sw, 2.5, '#2c241e'));
    F.tilt(0, yF + 2.75, front - 0.62, sw + 0.3, 0.07, 1.35, pick(r, ['#a33b2b', '#2f6b5a', '#c49a3a', '#6b4a33', '#8a3a5a', '#e8dcc0']), 0.42);
    F.box(0, yF, front - 0.55, sw - 0.3, 0.85, 0.75, wood);
    for (let i = 0; i < 4; i++) { const gx = -sw / 2 + 0.6 + (i + 0.5) * (sw - 1.2) / 4; if (r() < 0.5) F.cone(gx, yF + 0.85, front - 0.55, 0.28, 0.32, pick(r, PAL.goods), 7); else F.box(gx, yF + 0.85, front - 0.55, 0.45, 0.3, 0.45, pick(r, PAL.goods)); }
  } else {
    F.panel(doorX, yF - 0.02, front - 0.03, 1.6, 2.55, frameCol, 'front', r() < 0.4);
    F.panel(doorX, yF, front - 0.06, 1.2, 2.3, door, 'front', r() < 0.4);
    const n = w > 8 ? 2 : 1;
    for (let i = 0; i < n; i++) { const wx = -doorX * (0.4 + i * 0.35); if (Math.abs(wx - doorX) > 1.4) window(B, F, wx, yF + 1.35, front, 0.7, 0.8, frameCol, 0, 'front', false, true); }
  }
  // Upper floors: windows on the street and on the sides, a bay on the first upper floor.
  let bay = null;
  if (fl > 1 && w >= 7 && r() < 0.65) bay = { x: (r() - 0.5) * (w - 4), w: 2.4 + r() * 1.2 };
  for (let k = 1; k < fl; k++) {
    const y = yF + g1 + (k - 1) * fh + 0.85, fz2 = front - proj;
    const n = Math.max(1, Math.floor((w - 1) / 2));
    for (let i = 0; i < n; i++) {
      const wx = -w / 2 + 0.5 + (i + 0.5) * (w - 1) / n;
      if (bay && k === 1 && Math.abs(wx - bay.x) < bay.w / 2 + 0.6) continue;
      window(B, F, wx, y, fz2, 0.78, 1.3, frameCol, r() < 0.55 ? 0.55 + r() * 0.45 : 0, 'front', false, r() < 0.25);
    }
    for (const side of ['left', 'right']) if (r() < 0.6) { const sx = side === 'left' ? -w / 2 - 0.13 : w / 2 + 0.13; B.lit(r() < 0.4 ? 0.7 : 0, () => F.panel(sx, y, -proj / 2 + (r() - 0.5) * d * 0.4, 0.7, 1.2, PAL.glass, side)); }
  }
  if (bay) {
    const by = yF + g1 + 0.15, bz = front - proj - 0.45;
    F.box(bay.x, by, bz, bay.w, fh - 0.35, 0.95, plaster);
    F.box(bay.x, by + fh - 0.35, bz - 0.04, bay.w + 0.3, 0.14, 1.15, wood);
    const nb = bay.w > 3 ? 3 : 2;
    for (let i = 0; i < nb; i++) window(B, F, bay.x - bay.w / 2 + (i + 0.5) * bay.w / nb, by + 0.7, bz - 0.48, 0.62, 1.25, frameCol, r() < 0.6 ? 0.8 : 0, 'front', false, r() < 0.3);
  }
  return { top: top + rh, yF };
}

// Genoese Galata: plastered stone, flat fronts, arched doors and low tiled roofs or battlements.
export function genoese(B, L, T) {
  const r = rand(L.seed), F = frame(B, L.x, L.z, L.rot);
  const w = L.w, d = L.d, fl = L.floors, front = -d / 2;
  const [fx, fz] = F.at(0, front);
  const yF = T.height(fx, fz) + 0.1, yB = Math.min(L.base, yF) - 0.9, h = 3.4 * fl;
  const wall = pick(r, ['#c9b89a', '#b8a585', '#d8c7a6', '#a99a80', '#c7a27a', '#d2b48f']), trim = '#ece2cc';
  F.box(0, yB, 0, w, yF - yB + h, d, wall);
  F.box(0, yF + 3.3, front - 0.06, w + 0.1, 0.25, 0.2, trim);
  if (r() < 0.35) { for (let x = -w / 2 + 0.4; x <= w / 2; x += 1.6) F.box(x, yF + h, front + 0.3, 0.8, 0.9, 0.6, wall); F.box(0, yF + h, 0, w, 0.4, d, wall); }
  else F.roof(0, yF + h, 0, w + 0.6, d + 0.6, 1.3, pick(r, PAL.roof));
  const dx = (r() - 0.5) * (w - 2.5);
  F.panel(dx, yF, front - 0.03, 1.7, 2.8, trim, 'front', true);
  F.panel(dx, yF, front - 0.06, 1.3, 2.5, pick(r, PAL.door), 'front', true);
  for (let k = 1; k < fl; k++) {
    const n = Math.max(1, Math.floor(w / 2.3));
    for (let i = 0; i < n; i++) window(B, F, -w / 2 + (i + 0.5) * w / n, yF + k * 3.4 + 0.7, front, 0.75, 1.5, trim, r() < 0.5 ? 0.7 : 0, 'front', true);
  }
  return { top: yF + h + 1.3, yF };
}

// A small neighbourhood mosque: prayer hall, porch, dome or tiled roof, one minaret.
export function mescit(B, L, T) {
  const r = rand(L.seed), F = frame(B, L.x, L.z, L.rot);
  const w = L.w, d = L.d, front = -d / 2;
  const [fx, fz] = F.at(0, front);
  const yF = T.height(fx, fz) + 0.1, yB = Math.min(L.base, yF) - 0.9;
  const wall = r() < 0.5 ? '#ece6d8' : pick(r, PAL.stone);
  const hall = d - 3.4;
  F.box(0, yB, 1.7, w, yF - yB + 6.5, hall, wall);
  if (r() < 0.6) { F.cyl(0, yF + 6.5, 1.7, Math.min(w, hall) * 0.36, 1.2, wall, 12); F.dome(0, yF + 7.7, 1.7, Math.min(w, hall) * 0.36, PAL.lead, Math.min(w, hall) * 0.3, 12, 4); F.alem(0, yF + 7.7 + Math.min(w, hall) * 0.3, 1.7, 1.1); }
  else F.roof(0, yF + 6.5, 1.7, w + 1.2, hall + 1.2, 2.6, pick(r, PAL.roof));
  // Porch with columns.
  F.box(0, yF, front + 1.7, w, 0.3, 3.4, PAL.marble);
  for (let i = 0; i < 4; i++) F.cyl(-w / 2 + 0.6 + i * (w - 1.2) / 3, yF + 0.3, front + 0.5, 0.22, 3.4, PAL.marble, 8);
  F.box(0, yF + 3.7, front + 1.6, w + 0.4, 0.35, 3.6, wall);
  F.roof(0, yF + 4.05, front + 1.6, w + 0.6, 3.8, 0.8, PAL.lead);
  F.panel(0, yF + 0.3, front + 3.38, 1.5, 2.6, PAL.door[0], 'front', true);
  for (const x of [-w / 4, w / 4]) window(B, F, x, yF + 1.4, front + 3.38, 0.9, 1.4, PAL.marble, 0.5, 'front', true);
  // Minaret at a front corner.
  const mx = (r() < 0.5 ? -1 : 1) * (w / 2 + 1.3), mz = front + 4.5;
  minaret(B, ...F.at(mx, mz), yF - 0.5, 18 + r() * 6, 0.95, wall);
  return { top: yF + 12, yF, minaret: F.at(mx, mz) };
}

// A bath: low stone walls, a big dome over the hot room and small domes around it.
export function hamam(B, L, T) {
  const r = rand(L.seed), F = frame(B, L.x, L.z, L.rot);
  const w = L.w, d = L.d, front = -d / 2;
  const [fx, fz] = F.at(0, front);
  const yF = T.height(fx, fz) + 0.1, yB = Math.min(L.base, yF) - 0.9;
  const stone = pick(r, PAL.stone);
  F.box(0, yB, 0, w, yF - yB + 4.6, d, stone);
  const R = Math.min(w, d) * 0.3;
  F.cyl(0, yF + 4.6, d * 0.1, R, 1, stone, 12); F.dome(0, yF + 5.6, d * 0.1, R, PAL.lead, R * 0.75, 12, 4);
  for (const [x, z] of [[-w * 0.3, -d * 0.3], [w * 0.3, -d * 0.3], [-w * 0.3, d * 0.35], [w * 0.3, d * 0.35]]) F.dome(x, yF + 4.6, z, 1.6, PAL.lead, 1.2, 8, 3);
  F.panel(0, yF, front - 0.03, 1.4, 2.4, PAL.door[1], 'front', true);
  F.box(w / 2 - 1, yF + 4.6, d / 2 - 1, 0.6, 2.8, 0.6, stone);
  return { top: yF + 5.6 + R, yF, steam: F.at(0, d * 0.1) };
}

// An inn for merchants: two storeys of stone and brick bands, a great arched gate and rows of small domes.
export function han(B, L, T) {
  const r = rand(L.seed), F = frame(B, L.x, L.z, L.rot);
  const w = L.w, d = L.d, front = -d / 2;
  const [fx, fz] = F.at(0, front);
  const yF = T.height(fx, fz) + 0.1, yB = Math.min(L.base, yF) - 0.9, h = 8;
  const stone = pick(r, PAL.stone);
  F.box(0, yB, 0, w, yF - yB + h, d, stone);
  for (const y of [2.4, 5.2]) F.box(0, yF + y, 0, w + 0.06, 0.35, d + 0.06, PAL.brick);
  F.box(0, yF + h, 0, w + 0.3, 0.5, d + 0.3, stone);
  for (let x = -w / 2 + 2; x < w / 2 - 1; x += 3.4) for (const z of [-d / 2 + 2, d / 2 - 2]) F.dome(x, yF + h + 0.5, z, 1.35, PAL.lead, 1.0, 8, 3);
  for (let z = -d / 2 + 5.4; z < d / 2 - 4; z += 3.4) for (const x of [-w / 2 + 2, w / 2 - 2]) F.dome(x, yF + h + 0.5, z, 1.35, PAL.lead, 1.0, 8, 3);
  F.panel(0, yF - 0.02, front - 0.03, 4.4, 5.4, PAL.marble, 'front', true);
  F.panel(0, yF, front - 0.06, 3.6, 4.8, '#2c241e', 'front', true);
  for (let x = -w / 2 + 1.6; x < w / 2 - 1; x += 2.6) if (Math.abs(x) > 3) { window(B, F, x, yF + 1.4, front, 0.6, 0.8, PAL.marble, 0, 'front', false, true); window(B, F, x, yF + 5.9, front, 0.75, 1.2, PAL.marble, r() < 0.4 ? 0.6 : 0, 'front', true); }
  return { top: yF + h + 1.5, yF };
}

// A minaret: square base, slender shaft, the balcony (şerefe), a lead cone and the crescent.
export function minaret(B, x, z, y, h = 22, r = 1.0, col = '#ece6d8') {
  B.box(x, y, z, r * 2.6, 3.2, r * 2.6, col);
  B.frustum(x, y + 3.2, z, r * 1.25, 0.82, 1.4, col, 12);
  B.cyl(x, y + 4.4, z, r, h * 0.62, col, 12);
  B.cyl(x, y + 4.4 + h * 0.62, z, r * 1.55, 0.45, col, 12);
  B.cyl(x, y + 4.85 + h * 0.62, z, r * 1.6, 0.6, '#d8d0be', 14);
  B.cyl(x, y + 5.45 + h * 0.62, z, r * 0.86, h * 0.2, col, 12);
  B.cone(x, y + 5.45 + h * 0.82, z, r * 1.05, h * 0.2, PAL.lead, 12);
  B.alem(x, y + 5.45 + h * 1.02, z, 1.1);
}

// A walking-height wall from a to b with merlons on top.
export function wallRun(B, ax, az, bx, bz, y0, h, t, col, merlons = true) {
  const L = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
  B.box(mx, y0, mz, t, h, L + 0.2, col, rot);
  if (!merlons) return;
  const n = Math.floor(L / 2.4), dx = (bx - ax) / L, dz = (bz - az) / L, ox = dz * t * 0.32, oz = -dx * t * 0.32;
  for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; B.box(ax + (bx - ax) * f + ox, y0 + h, az + (bz - az) * f + oz, t * 0.36, 1.1, 1.2, col, rot); B.box(ax + (bx - ax) * f - ox, y0 + h, az + (bz - az) * f - oz, t * 0.36, 1.1, 1.2, col, rot); }
}

// A square tower with battlements.
export function tower(B, x, z, y0, w, h, col, roofCol = null) {
  B.box(x, y0, z, w, h, w, col);
  if (roofCol) { B.hipRoof(x, y0 + h, z, w + 0.8, w + 0.8, w * 0.6, roofCol); return; }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const f = -w / 2 + 0.6 + i * (w - 1.2) / 3;
    B.box(x + f, y0 + h, z + s * (w / 2 - 0.3), 0.9, 1.2, 0.6, col);
    B.box(x + s * (w / 2 - 0.3), y0 + h, z + f, 0.6, 1.2, 0.9, col);
  }
}

// A gate in a wall: two blocks and a lintel, with an arched outline; the passage stays open.
export function gate(B, x, z, y0, rot, opts = {}) {
  const { width = 5, height = 6, depth = 8, side = 4, h = 11, col = '#b9ab92', closed = false } = opts;
  const F = frame(B, x, z, rot);
  for (const s of [-1, 1]) F.box(s * (width / 2 + side / 2), y0, 0, side, h, depth, col);
  F.box(0, y0 + height, 0, width + 0.1, h - height, depth, col);
  for (const s of [-1, 1]) F.panel(0, y0 - 0.02, s * (depth / 2 + 0.04), width + 0.9, height + 1.2, '#d8ccb2', s < 0 ? 'front' : 'back', true);
  if (closed) F.box(0, y0, 0, width, height, 0.4, '#4a3324');
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) F.box(-width / 2 - side + 0.6 + i * (width + 2 * side - 1.2) / 4, y0 + h, s * (depth / 2 - 0.35), 0.9, 1.2, 0.7, col);
}

// A public fountain (çeşme): marble block with an arched niche, a basin and a little eave.
export function fountain(B, x, z, y, rot) {
  const F = frame(B, x, z, rot);
  F.box(0, y, 0, 2.6, 3.0, 1.0, PAL.marble);
  F.panel(0, y + 0.5, -0.53, 1.5, 2.0, '#bfb6a2', 'front', true);
  F.panel(0, y + 0.9, -0.56, 0.9, 1.2, '#8c8473', 'front', true);
  F.box(0, y, -0.9, 2.0, 0.55, 0.8, '#d9d1c0');
  F.box(0, y + 3.0, -0.1, 3.1, 0.25, 1.6, PAL.lead);
  F.cyl(0, y + 1.3, -0.62, 0.05, 0.3, '#c9a94a', 6);
}

// A market stall: trestle table with goods under a cloth canopy.
export function stall(B, x, z, y, rot, seed) {
  const r = rand(seed), F = frame(B, x, z, rot);
  const cloth = pick(r, ['#b03a2e', '#2f6b5a', '#d4ac0d', '#e8dcc0', '#8a3a5a', '#2e5c8a']);
  F.box(0, y, 0, 2.4, 0.85, 1.1, PAL.wood[0]);
  for (let i = 0; i < 5; i++) { const gx = -0.95 + i * 0.475; if (r() < 0.5) F.cone(gx, y + 0.85, (r() - 0.5) * 0.4, 0.2, 0.25, pick(r, PAL.goods), 6); else F.box(gx, y + 0.85, (r() - 0.5) * 0.4, 0.32, 0.22, 0.32, pick(r, PAL.goods)); }
  for (const [sx, sz] of [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.55], [1.15, 0.55]]) F.box(sx, y, sz, 0.08, 2.3, 0.08, PAL.wood[1]);
  F.tilt(0, y + 2.25, 0, 2.7, 0.06, 1.6, cloth, 0.12);
}

// A wooden pier on posts reaching into the water, length along local +z.
export function pier(B, x, z, rot, len = 22, w = 4.2) {
  const F = frame(B, x, z, rot);
  F.box(0, 0.9, len / 2, w, 0.3, len, '#7a5a3c');
  for (let k = 0; k <= len; k += 4) for (const s of [-1, 1]) F.box(s * (w / 2 - 0.2), -2.4, k, 0.35, 4.2, 0.35, '#4f3a28');
  for (let k = 2; k < len; k += 6) F.cyl(-w / 2 + 0.3, 1.2, k, 0.16, 0.7, '#4f3a28', 6);
}

// Far-away stand-ins: the same mass and roof, no windows or doors.
export function houseLod(B, L, T) {
  const r = rand(L.seed), F = frame(B, L.x, L.z, L.rot);
  const [fx, fz] = F.at(0, -L.d / 2), yF = T.height(fx, fz) + 0.1, yB = Math.min(L.base, yF) - 0.9;
  if (L.kind === 'genoese') { const h = 3.4 * L.floors; F.box(0, yB, 0, L.w, yF - yB + h, L.d, pick(r, ['#c9b89a', '#b8a585', '#d8c7a6', '#a99a80', '#c7a27a', '#d2b48f'])); F.roof(0, yF + h, 0, L.w + 0.6, L.d + 0.6, 1.3, PAL.roof[0]); return; }
  if (L.kind === 'mescit') { F.box(0, yB, 1.7, L.w, yF - yB + 6.5, L.d - 3.4, '#ece6d8'); F.dome(0, yF + 6.5, 1.7, Math.min(L.w, L.d) * 0.36, PAL.lead, Math.min(L.w, L.d) * 0.3, 8, 3); return; }
  if (L.kind === 'hamam' || L.kind === 'han') { F.box(0, yB, 0, L.w, yF - yB + (L.kind === 'han' ? 8 : 4.6), L.d, PAL.stone[0]); F.dome(0, yF + (L.kind === 'han' ? 8 : 4.6), 0, Math.min(L.w, L.d) * 0.3, PAL.lead, Math.min(L.w, L.d) * 0.22, 8, 3); return; }
  const plaster = pick(r, PAL.plaster), stone = pick(r, PAL.stone), roofCol = pick(r, PAL.roof);
  const top = yF + 3.3 + Math.max(0, L.floors - 1) * 3;
  F.box(0, yB, 0, L.w, yF - yB + 3.3, L.d, stone);
  if (L.floors > 1) F.box(0, yF + 3.3, -0.4, L.w + 0.16, top - yF - 3.3, L.d + 0.8, plaster);
  F.roof(0, top, -0.4, L.w + 1.4, L.d + 2.4, 1.5 + Math.min(L.w, L.d) * 0.11, roofCol);
}
