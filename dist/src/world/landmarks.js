// The great buildings of the city, modelled by hand at street scale, and their footprints in the grid.
import { shapes } from './geometry.js';
import { PAL, frame, minaret, wallRun, tower, gate, fountain, pier } from './models.js';
import { PIERS } from './map.js';
import { BUILDING, WALL, LOW } from './grid.js';

const STONE = '#c3b59c', WALLC = '#b7a98f', PLASTER = '#ebe4d2', LEAD = PAL.lead;
const solid = (G, x, z, w, d, rot, h) => G.fillOBB(x, z, w, d, rot, BUILDING, h);

function colonnade(F, x0, x1, z, y, h, step = 2.8, r = 0.28) {
  for (let x = x0; x <= x1 + 0.01; x += step) F.cyl(x, y, z, r, h, PAL.marble, 8);
}
function domeOn(F, x, y, z, r, col = LEAD, drum = 1.2, wallCol = PLASTER) {
  if (drum) F.cyl(x, y, z, r * 0.96, drum, wallCol, 14);
  F.dome(x, y + drum, z, r, col, r * 0.78, 14, 4);
  F.alem(x, y + drum + r * 0.78, z, Math.max(0.8, r * 0.22));
}

// ---------- Topkapı ----------
export function palace(B, T, G, out) {
  const h = (x, z) => T.height(x, z);
  // The outer wall (Sur-ı Sultani) from the Golden Horn to the Marmara, broken by the Imperial Gate.
  const outer = [[-34, -332], [-22, -200], [0, -60], [24, 30], [40, 120], [54, 226]];
  const gateZ = 30, gx = 24;
  for (let i = 1; i < outer.length; i++) {
    let [ax, az] = outer[i - 1], [bx, bz] = outer[i];
    if (bx === gx && bz === gateZ) { const L = Math.hypot(bx - ax, bz - az); bx = ax + (bx - ax) * (L - 11) / L; bz = az + (bz - az) * (L - 11) / L; }
    if (ax === gx && az === gateZ) { const L = Math.hypot(bx - ax, bz - az); ax = ax + (bx - ax) * 11 / L; az = az + (bz - az) * 11 / L; }
    const y0 = Math.min(h(ax, az), h(bx, bz)) - 1.5;
    wallRun(B, ax, az, bx, bz, y0, 12, 3.2, WALLC);
    G.fillSegment(ax, az, bx, bz, 3.2, WALL, 13);
    const n = Math.floor(Math.hypot(bx - ax, bz - az) / 60);
    for (let k = 1; k <= n; k++) { const f = k / (n + 1), tx = ax + (bx - ax) * f, tz = az + (bz - az) * f; tower(B, tx, tz, h(tx, tz) - 1.5, 7, 16, WALLC); G.fillOBB(tx, tz, 7, 7, 0, WALL, 17); }
  }
  const yg = h(gx, gateZ) - 0.3;
  gate(B, gx, gateZ, yg, -Math.PI / 2, { width: 6.5, height: 8.5, depth: 15, side: 7.5, h: 18, col: '#c9bba0' });
  for (const s of [-1, 1]) solid(G, gx, gateZ + s * 7, 7.5, 15, -Math.PI / 2, 19);
  B.box(gx - 7.8, yg + 10.5, gateZ, 0.3, 1.6, 7, '#2f5a4a');

  // First court: Hagia Eirene and the imperial stables.
  { const x = 74, z = -44, y = h(x, z) - 0.5, brick = '#a3624a';
    B.box(x, y, z, 34, 11, 20, brick); B.box(x + 18.5, y, z, 4, 8.5, 11, brick);
    for (let i = 0; i < 6; i++) { B.panel(x - 14 + i * 5, y + 6, z - 10.05, 1.3, 2.6, '#3a2e28', Math.PI, true); B.panel(x - 14 + i * 5, y + 6, z + 10.05, 1.3, 2.6, '#3a2e28', 0, true); }
    B.cyl(x + 6, y + 11, z, 6.2, 3, brick, 14); B.dome(x + 6, y + 14, z, 6.6, LEAD, 4.6, 14, 4);
    B.hipRoof(x - 9, y + 11, z, 16, 21, 3, '#9b5a44');
    solid(G, x + 2, z, 39, 21, 0, 18); }
  { const x = 100, z = 80, y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y, 0, 34, 4.6, 9, STONE); F.roof(0, y + 4.6, 0, 35.5, 10.5, 2.6, '#9b5038');
    for (let i = 0; i < 6; i++) F.panel(-14 + i * 5.6, y, -4.53, 2.4, 3, '#2a221c');
    solid(G, x, z, 34, 9, 0, 8); out.stables = [x, z - 9]; }

  // The inner palace walls with the Gate of Salutation and the Gate of Felicity.
  const W = (ax, az, bx, bz, ht = 10) => { const y0 = Math.min(h(ax, az), h(bx, bz)) - 1; wallRun(B, ax, az, bx, bz, y0, ht, 2.6, WALLC); G.fillSegment(ax, az, bx, bz, 2.6, WALL, ht + 1); };
  W(130, -95, 130, 8); W(130, 32, 130, 115); W(130, -95, 140, -95); W(140, -95, 215, -95); W(215, -95, 290, -95); W(130, 115, 290, 115);
  W(215, -95, 215, 5.2); W(215, 14.8, 215, 115, 8);
  { const y = h(130, 20) - 0.3;
    gate(B, 130, 20, y, -Math.PI / 2, { width: 5, height: 6, depth: 10, side: 3, h: 11, col: PLASTER });
    for (const s of [-1, 1]) { const tz = 20 + s * 8.5; B.cyl(130, y, tz, 4.3, 15, PLASTER, 8); B.cone(130, y + 15, tz, 4.8, 9, LEAD, 8); B.alem(130, y + 24, tz, 1); G.fillCircle(130, tz, 4.6, BUILDING, 24); }
    B.panel(124.9, y + 7.6, 20, 2.6, 1.1, '#2f5a4a', -Math.PI / 2, false); }
  { const y = h(215, 10) - 0.3, F = frame(B, 215, 10, -Math.PI / 2);
    gate(B, 215, 10, y, -Math.PI / 2, { width: 5, height: 5.5, depth: 8, side: 2.4, h: 8, col: PLASTER });
    F.box(0, y + 6.2, -6.5, 15, 0.4, 6, PLASTER); F.roof(0, y + 6.6, -6.5, 16, 7, 1.6, LEAD);
    for (const s of [-1, 1]) for (const k of [3, 7]) F.cyl(s * k, y, -8.6, 0.3, 6.2, PAL.marble, 8);
    for (const s of [-1, 1]) solid(G, 215, 10 + s * 4.9, 2.4, 8, -Math.PI / 2, 9); }

  // Second court: the Divan under three domes, the Tower of Justice, the kitchens.
  { const x = 160, z = -84, y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y, 0, 30, 7.5, 11, PLASTER);
    for (const dx of [-10, 0, 10]) domeOn(F, dx, y + 7.5, 0, 4.2);
    F.box(0, y + 5.6, 7.6, 31, 0.4, 4.6, PLASTER); F.roof(0, y + 6, 7.6, 31.5, 5, 1.2, LEAD);
    colonnade(F, -14, 14, 9.6, y, 5.6);
    F.panel(0, y, 5.53, 2, 3.2, '#3a2e28', 'back', true);
    for (const dx of [-8, 8]) F.panel(dx, y + 1.6, 5.53, 1.4, 2.2, '#c9a94a', 'back', false);
    solid(G, x, z, 30, 11, 0, 13);
    const tx = 180, tz = -93; B.box(tx, y, tz, 8, 26, 8, PLASTER); B.box(tx, y + 26, tz, 7, 5, 7, '#e2dac6');
    for (const [px, pz, ry] of [[tx, tz - 3.55, Math.PI], [tx, tz + 3.55, 0], [tx - 3.55, tz, -Math.PI / 2], [tx + 3.55, tz, Math.PI / 2]]) B.panel(px, y + 27, pz, 1.4, 2.4, '#2b2522', ry, true);
    B.hipRoof(tx, y + 31, tz, 8.4, 8.4, 9, LEAD); B.alem(tx, y + 40, tz, 1.4);
    solid(G, tx, tz, 8, 8, 0, 40); out.adalet = [tx, tz]; }
  { const x = 175, z = 107, y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y, 0, 72, 6.5, 12, STONE);
    for (let i = 0; i < 9; i++) { const dx = -32 + i * 8; F.dome(dx, y + 6.5, 0, 3.2, LEAD, 2.3, 10, 3); F.frustum(dx + 2.8, y + 6.5, -3, 0.7, 0.75, 4.5, STONE, 6); }
    for (let i = 0; i < 9; i++) F.panel(-32 + i * 8, y, -6.03, 1.6, 2.6, '#2a221c', 'front', true);
    solid(G, x, z, 72, 12, 0, 12); out.kitchen = [x, z]; }

  // Third court: the Audience Hall, the Privy Chamber, the Treasury, dormitories and a mosque.
  { const x = 236, z = 10, y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y - 0.5, 0, 24, 0.9, 18, PAL.marble);
    F.box(0, y + 0.4, 0, 17, 5.6, 11, '#e9dcc0');
    for (const s of [-1, 1]) { colonnade(F, -10.5, 10.5, s * 7.8, y + 0.4, 5.2, 2.6); for (let z2 = -5.2; z2 <= 5.2; z2 += 2.6) F.cyl(s * 10.9, y + 0.4, z2, 0.28, 5.2, PAL.marble, 8); }
    F.roof(0, y + 5.6, 0, 27, 21, 4.6, LEAD);
    F.panel(0, y + 0.4, -5.53, 2, 3, '#4a3324', 'front', true);
    for (const dx of [-5, 5]) F.panel(dx, y + 2, -5.53, 1.5, 2.1, '#c9a94a', 'front', true);
    solid(G, x, z, 24, 18, 0, 11); }
  { const x = 266, z = -66, y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y, 0, 28, 7, 14, STONE);
    for (const dx of [-10.5, -3.5, 3.5, 10.5]) domeOn(F, dx, y + 7, 0, 3.2, LEAD, 0.9, STONE);
    F.frustum(12.5, y + 7, -5, 0.6, 0.8, 4, STONE, 6);
    F.box(0, y + 5, 9.5, 28.5, 0.35, 5, PLASTER); F.roof(0, y + 5.35, 9.5, 29, 5.4, 1, LEAD);
    colonnade(F, -13.5, 13.5, 11.6, y, 5, 3);
    F.panel(0, y, 7.03, 1.8, 3, '#4a3324', 'back', true);
    for (const dx of [-8, -4, 4, 8]) F.panel(dx, y + 1.5, 7.03, 1.2, 2, '#2b2522', 'back', true);
    solid(G, x, z, 28, 14, 0, 14); out.hasoda = [x, z + 14]; }
  { const x = 286, z = 44, y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y, 0, 12, 7, 30, STONE);
    for (const dz of [-10.5, -3.5, 3.5, 10.5]) domeOn(F, 0, y + 7, dz, 3.4, LEAD, 0.8, STONE);
    colonnade(F, -7.6, -7.6, -14, y, 5, 3); for (let dz = -14; dz <= 14; dz += 3.5) F.cyl(-7.6, y, dz, 0.28, 5, PAL.marble, 8);
    F.box(-7.2, y + 5, 0, 4, 0.35, 31, PLASTER);
    solid(G, x, z, 12, 30, 0, 14); }
  for (const z of [-89, 108]) { const x = 256, y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y, 0, 64, 6.5, 9, PLASTER); F.roof(0, y + 6.5, 0, 65.5, 10.5, 2.6, '#9b5038');
    for (let i = 0; i < 10; i++) window1(B, F, -29 + i * 6.4, y + 2.6, z < 0 ? 4.5 : -4.5, z < 0 ? 'back' : 'front');
    for (let i = 0; i < 4; i++) F.box(-24 + i * 16, y + 7.4, 0, 0.6, 2.4, 0.6, STONE);
    solid(G, x, z, 64, 9, 0, 11); }
  { const x = 248, z = 84, y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y, 0, 13, 7, 13, PLASTER); domeOn(F, 0, y + 7, 0, 4.4, LEAD, 1, PLASTER);
    minaret(B, x + 8.4, z - 6, y, 20, 0.9, PLASTER);
    solid(G, x, z, 13, 13, 0, 14); G.fillCircle(x + 8.4, z - 6, 1.6, BUILDING, 30); }

  // The Harem: walled, closed, its domes and chimneys showing over the wall.
  W(140, -95, 140, -168, 11); W(140, -168, 215, -168, 11); W(215, -168, 215, -95, 11);
  for (const [x, z, w, d, ht, dome] of [[156, -150, 24, 22, 9, 1], [190, -150, 26, 20, 8, 0], [160, -116, 22, 20, 7, 1], [196, -118, 20, 22, 10, 0]]) {
    const y = h(x, z) - 0.4, F = frame(B, x, z, 0);
    F.box(0, y, 0, w, ht, d, PLASTER);
    if (dome) { domeOn(F, -w / 4, y + ht, 0, 3.4); domeOn(F, w / 4, y + ht, 0, 3); }
    else F.roof(0, y + ht, 0, w + 1.4, d + 1.4, 3, '#9b5038');
    F.frustum(w / 2 - 1.5, y + ht, d / 2 - 1.5, 0.6, 0.8, 3.5, STONE, 6);
    for (let i = 0; i < Math.floor(w / 4); i++) B.lit(0.8, () => F.panel(-w / 2 + 2 + i * 4, y + ht - 3, -d / 2 - 0.03, 1, 1.6, '#2b2522', 'front', true));
    solid(G, x, z, w, d, 0, ht + 4);
  }
  gate(B, 140, -124, h(140, -124) - 0.3, -Math.PI / 2, { width: 4, height: 5, depth: 4, side: 2, h: 7, col: PLASTER, closed: true });

  // Pavilions in the gardens.
  for (const [x, z] of [[80, -196], [70, 170]]) {
    const y = h(x, z) - 0.3, F = frame(B, x, z, 0);
    F.box(0, y, 0, 7, 0.6, 7, PAL.marble);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; F.cyl(Math.cos(a) * 2.8, y + 0.6, Math.sin(a) * 2.8, 0.2, 3.4, PAL.marble, 6); }
    domeOn(F, 0, y + 4, 0, 3.6, LEAD, 0.5, PLASTER);
    G.fillCircle(x, z, 3.6, LOW);
  }
  fountain(B, 60, -2, h(60, -2), Math.PI / 2); G.fillOBB(60, -2, 2.6, 2, Math.PI / 2, LOW);
  fountain(B, 196, -12, h(196, -12), 0); G.fillOBB(196, -12, 2.6, 2, 0, LOW);
}
function window1(B, F, x, y, z, side) {
  F.panel(x, y - 0.1, z + (side === 'back' ? 0.02 : -0.02), 1.1, 1.7, '#e8dcc0', side, true);
  B.lit(0.6, () => F.panel(x, y, z + (side === 'back' ? 0.05 : -0.05), 0.8, 1.4, PAL.glass, side, true));
}

// ---------- Hagia Sophia ----------
export function ayasofya(B, T, G) {
  const cx = -66, cz = -14, y = T.height(cx, cz) - 0.6, wall = '#d6a587', dark = '#c08e70';
  B.box(cx, y, cz, 52, 25, 46, wall);
  for (const z of [cz - 27, cz + 27]) for (const x of [cx - 16, cx + 14]) B.box(x, y, z, 9, 22, 8, dark);
  B.box(cx - 30, y, cz, 8, 15, 44, wall); B.box(cx - 35.5, y, cz, 3, 9, 40, dark);
  B.cyl(cx + 26, y, cz, 7.5, 16, wall, 14); B.dome(cx + 26, y + 16, cz, 7.6, LEAD, 5, 14, 3);
  B.cyl(cx, y + 25, cz, 16, 3.4, wall, 28);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; B.lit(0.4, b => b.panel(cx + Math.cos(a) * 16.05, y + 25.6, cz + Math.sin(a) * 16.05, 1.2, 2.2, PAL.glass, Math.atan2(Math.cos(a), Math.sin(a)), true)); }
  B.dome(cx, y + 28.4, cz, 16.3, LEAD, 11, 28, 6); B.alem(cx, y + 39.3, cz, 2.6);
  B.semidome(cx + 14, y + 22, cz, 13.5, LEAD, Math.PI, 9.5); B.semidome(cx - 14, y + 22, cz, 13.5, LEAD, 0, 9.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { B.box(cx + sx * 15, y + 25, cz + sz * 15, 5, 6, 5, wall); B.hipRoof(cx + sx * 15, y + 31, cz + sz * 15, 5.4, 5.4, 2.2, LEAD); }
  for (const [x, z] of [[cx - 8, cz - 23], [cx + 8, cz - 23], [cx - 8, cz + 23], [cx + 8, cz + 23]]) B.semidome(x, y + 22, z, 6, LEAD, z < cz ? -Math.PI / 2 : Math.PI / 2, 4);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) B.lit(0.35, b => b.panel(cx - 20 + i * 10, y + 14, cz + s * 23.05, 2.2, 5, PAL.glass, s < 0 ? Math.PI : 0, true));
  B.panel(cx - 37.1, y, cz, 4, 6, '#3a2e28', -Math.PI / 2, true);
  minaret(B, cx + 30, cz + 26, y, 34, 1.6, '#b06a4c');
  minaret(B, cx - 35, cz - 25, y, 38, 1.45, '#e8dfcf');
  G.fillOBB(cx - 3, cz, 68, 62, 0, BUILDING, 40);
  G.fillCircle(cx + 30, cz + 26, 2.6, BUILDING, 45); G.fillCircle(cx - 35, cz - 25, 2.6, BUILDING, 45);
  fountain(B, cx + 52, cz + 18, T.height(cx + 52, cz + 18), Math.PI / 2); G.fillOBB(cx + 52, cz + 18, 2.6, 2, Math.PI / 2, LOW);
}

// ---------- The Hippodrome ----------
export const HIPPODROME = { cx: -215, cz: 175, rot: -0.585, len: 290, wid: 84 };
export function hippodrome(B, T, G) {
  const o = HIPPODROME, F = frame(B, o.cx, o.cz, o.rot), y = T.height(o.cx, o.cz);
  F.box(0, y - 0.3, 0, 4, 1.5, 200, '#b6a88e');
  G.fillOBB(o.cx, o.cz, 4.6, 202, o.rot, LOW);
  // Egyptian obelisk.
  F.box(0, y + 1.2, -55, 4.6, 2.6, 4.6, PAL.marble); F.box(0, y + 3.8, -55, 3.4, 1.3, 3.4, '#d8cfbe');
  { const [ox, oz] = F.at(0, -55); B.add(shapes.frustum(0.62, 4), ox, y + 5.1, oz, 1.9, 18, 1.9, '#caa57c', o.rot + Math.PI / 4); B.add(shapes.cone(4), ox, y + 23.1, oz, 1.18, 1.8, 1.18, '#caa57c', o.rot + Math.PI / 4); }
  // Serpent column.
  F.box(0, y + 1.2, -20, 2.6, 1, 2.6, PAL.marble);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; F.cyl(Math.cos(a) * 0.35, y + 2.2, -20 + Math.sin(a) * 0.35, 0.3, 6, PAL.bronze, 6); }
  F.sphere(0, y + 8.2, -20, 0.5, PAL.bronze, 6, 4);
  // Walled obelisk.
  { const [ox, oz] = F.at(0, 26); B.add(shapes.frustum(0.5, 4), ox, y + 1.2, oz, 2.6, 25, 2.6, '#9c8f7a', o.rot + Math.PI / 4); B.add(shapes.cone(4), ox, y + 26.2, oz, 1.3, 2, 1.3, '#9c8f7a', o.rot + Math.PI / 4); }
  for (const lz of [-55, -20, 26]) { const [px, pz] = F.at(0, lz); G.fillCircle(px, pz, 3, BUILDING, 20); }
  // The curved southern end (sphendone) with its arches.
  const R = 40, cz = 104;
  let prev = null;
  for (let i = 0; i <= 14; i++) {
    const a = i / 14 * Math.PI, lx = Math.cos(a) * R, lz = cz + Math.sin(a) * R, [px, pz] = F.at(lx, lz);
    if (prev) { const yy = Math.min(T.height(px, pz), T.height(prev[0], prev[1])) - 3; wallRun(B, prev[0], prev[1], px, pz, yy, 12, 3, '#b5a589', false); G.fillSegment(prev[0], prev[1], px, pz, 3, WALL, 10); B.panel((px + prev[0]) / 2, yy + 3, (pz + prev[1]) / 2, 3.4, 5, '#5a4e40', Math.atan2(px - prev[0], pz - prev[1]) - Math.PI / 2, true); }
    prev = [px, pz];
  }
  // İbrahim Paşa's palace across the square.
  { const P = frame(B, -280, 132, o.rot), yy = T.height(-280, 132) - 0.5;
    P.box(0, yy, 0, 38, 11, 62, '#c4b59a');
    for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { P.panel(19.05, yy + 1.8 + k * 4.6, -27 + i * 4.9, 1.4, 2.6, '#e8dcc0', 'right', true); B.lit(k ? 0.6 : 0, () => P.panel(19.08, yy + 2 + k * 4.6, -27 + i * 4.9, 1, 2.2, PAL.glass, 'right', true)); }
    P.roof(0, yy + 11, 0, 39.5, 63.5, 3.4, '#9b5038');
    for (const lz of [-26, 26]) P.box(16, yy, lz, 8, 14, 8, '#c4b59a');
    P.panel(19.05, yy, 0, 4, 5.4, '#3a2e28', 'right', true);
    G.fillOBB(-280, 132, 40, 64, o.rot, BUILDING, 16); }
}

// ---------- Çemberlitaş ----------
export function cemberlitas(B, T, G) {
  const x = -372, z = -30, y = T.height(x, z) - 0.2;
  B.box(x, y, z, 7, 1.2, 7, '#cfc4ae'); B.box(x, y + 1.2, z, 5.6, 1.2, 5.6, '#cfc4ae'); B.box(x, y + 2.4, z, 4.2, 2.2, 4.2, '#bfb39c');
  B.cyl(x, y + 4.6, z, 1.75, 28, '#7a3e37', 14);
  for (let k = 0; k < 9; k++) B.cyl(x, y + 5.4 + k * 3, z, 1.83, 0.28, '#3f3a36', 14);
  B.box(x, y + 32.6, z, 2.8, 1.2, 2.8, '#bfb39c');
  G.fillCircle(x, z, 3.8, BUILDING, 34);
}

// ---------- The bazaar ----------
export function bazaar(B, T, G, streets) {
  const x = -540, z = -79, y = T.height(x, z) - 0.4, F = frame(B, x, z, 0);
  F.box(0, y, 0, 40, 9, 24, '#b9ab92');
  for (const yy of [3, 6]) F.box(0, y + yy, 0, 40.1, 0.35, 24.1, PAL.brick);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) F.dome(-16 + i * 8, y + 9, -8 + j * 8, 3.3, LEAD, 2.4, 10, 3);
  for (const [px, pz, side] of [[0, -12, 'front'], [0, 12, 'back'], [-20, 0, 'left'], [20, 0, 'right']]) { F.panel(px, y, pz + (side === 'front' ? -0.03 : side === 'back' ? 0.03 : 0), 3.6, 5, PAL.marble, side, true); F.panel(px, y, pz + (side === 'front' ? -0.06 : side === 'back' ? 0.06 : 0), 2.8, 4.4, '#2a221c', side, true); }
  G.fillOBB(x, z, 40, 24, 0, BUILDING, 14);
  // Cloth canopies strung across the bazaar streets.
  const cloth = ['#b03a2e', '#d4ac0d', '#2f6b5a', '#e8dcc0', '#8a3a5a', '#2e5c8a', '#c0662e'];
  let k = 0;
  for (const s of streets.list) {
    if (s.kind !== 'bazaar') continue;
    for (let i = 1; i < s.pts.length; i++) {
      const [ax, az] = s.pts[i - 1], [bx, bz] = s.pts[i], L = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bx - ax, bz - az);
      for (let t = 2; t < L; t += 3.2) { const px = ax + (bx - ax) * t / L, pz = az + (bz - az) * t / L; B.add(shapes.box(), px, T.height(px, pz) + 4.4, pz, s.w + 1.4, 0.05, 1.5, cloth[k++ % cloth.length], rot + Math.PI / 2, 0, 0.18 * (k % 2 ? 1 : -1)); }
    }
  }
}

// ---------- Bayezid Mosque ----------
export function beyazit(B, T, G) {
  const x = -672, z = 0, y = T.height(x, z) - 0.5, stone = '#cdc2ab', F = frame(B, x, z, 0);
  F.box(0, y, 0, 36, 14, 36, stone);
  F.cyl(0, y + 14, 0, 10.4, 2.4, stone, 20); F.dome(0, y + 16.4, 0, 10.6, LEAD, 7.6, 20, 5); F.alem(0, y + 24, 0, 2);
  B.semidome(x + 9, y + 13.5, z, 9.4, LEAD, Math.PI, 7); B.semidome(x - 9, y + 13.5, z, 9.4, LEAD, 0, 7);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) domeOn(F, sx * 12.5, y + 14, sz * 12.5, 4.4, LEAD, 0.8, stone);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) B.lit(0.4, () => F.panel(-12 + i * 8, y + 7, s * 18.05, 1.6, 3.4, PAL.glass, s < 0 ? 'front' : 'back', true));
  // Courtyard to the west with its arcades and fountain.
  const cxz = -712, w = 40;
  for (const [ax, az, bx, bz] of [[cxz - w / 2, -w / 2, cxz + w / 2, -w / 2], [cxz - w / 2, w / 2, cxz + w / 2, w / 2], [cxz - w / 2, -w / 2, cxz - w / 2, -4], [cxz - w / 2, 4, cxz - w / 2, w / 2]]) { wallRun(B, ax, az, bx, bz, y - 0.5, 7, 1.6, stone, false); G.fillSegment(ax, az, bx, bz, 1.6, WALL, 8); }
  for (let t = -w / 2 + 3; t < w / 2 - 1; t += 4.2) { for (const s of [-1, 1]) { B.dome(cxz + t, y + 6.5, s * (w / 2 - 2.5), 1.9, LEAD, 1.3, 8, 3); B.cyl(cxz + t, y, s * (w / 2 - 4.6), 0.26, 4.8, PAL.marble, 8); } }
  B.cyl(cxz, y, 0, 3.4, 1.2, PAL.marble, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; B.cyl(cxz + Math.cos(a) * 3, y + 1.2, Math.sin(a) * 3, 0.16, 2.6, PAL.marble, 6); } B.cone(cxz, y + 3.8, 0, 4.2, 2.2, LEAD, 8);
  G.fillCircle(cxz, 0, 3.6, LOW);
  minaret(B, x - 20, z - 21, y, 34, 1.35, stone); minaret(B, x - 20, z + 21, y, 34, 1.35, stone);
  G.fillOBB(x, z, 36, 36, 0, BUILDING, 26); G.fillCircle(x - 20, z - 21, 2.4, BUILDING, 40); G.fillCircle(x - 20, z + 21, 2.4, BUILDING, 40);
  fountain(B, -640, -30, T.height(-640, -30), 0); G.fillOBB(-640, -30, 2.6, 2, 0, LOW);
}

// ---------- The Old Palace ----------
export function eskiSaray(B, T, G) {
  const [x0, z0, x1, z1] = [-760, -250, -620, -110], col = '#b9ab92';
  const runs = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x0, z1, -695, z1], [-685, z1, x1, z1], [x0, z0, x0, z1]];
  for (const [ax, az, bx, bz] of runs) { const y0 = Math.min(T.height(ax, az), T.height(bx, bz)) - 1; wallRun(B, ax, az, bx, bz, y0, 11, 2.6, col); G.fillSegment(ax, az, bx, bz, 2.6, WALL, 12); }
  gate(B, -690, z1, T.height(-690, z1) - 0.4, 0, { width: 5, height: 6, depth: 6, side: 2.5, h: 12, col, closed: true });
  for (const [x, z, w, d, ht] of [[-700, -180, 30, 18, 9], [-650, -220, 20, 16, 7], [-735, -140, 18, 14, 8]]) { const y = T.height(x, z) - 0.4; B.box(x, y, z, w, ht, d, PLASTER); B.hipRoof(x, y + ht, z, w + 1.6, d + 1.6, 3.4, '#9b5038'); G.fillOBB(x, z, w, d, 0, BUILDING, ht + 4); }
}

// ---------- Galata ----------
export function galata(B, T, G, galataWall) {
  const col = '#a99c86';
  const pts = galataWall.pts, gates = galataWall.gates;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
    // Leave the gate openings.
    let cuts = [[0, L]];
    for (const g of gates) { const t = ((g[0] - ax) * (bx - ax) + (g[1] - az) * (bz - az)) / L; const off = Math.abs((g[0] - ax) * (bz - az) - (g[1] - az) * (bx - ax)) / L; if (off < 4 && t > 0 && t < L) cuts = cuts.flatMap(([a, b]) => t > a && t < b ? [[a, t - 3.5], [t + 3.5, b]] : [[a, b]]); }
    for (const [a, b] of cuts) { const sx = ax + (bx - ax) * a / L, sz = az + (bz - az) * a / L, ex = ax + (bx - ax) * b / L, ez = az + (bz - az) * b / L; wallRun(B, sx, sz, ex, ez, Math.min(T.height(sx, sz), T.height(ex, ez)) - 1.5, 10, 3, col); }
    if (i < pts.length - 1) { tower(B, bx, bz, T.height(bx, bz) - 1.5, 6.5, 14, col); G.fillOBB(bx, bz, 6.5, 6.5, 0, WALL, 15); }
  }
  // The tower on the crown of the hill.
  { const x = -66, z = -760, y = T.height(x, z) - 0.5;
    B.cyl(x, y, z, 8.8, 44, '#a3978a', 20);
    for (let k = 0; k < 5; k++) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + k * 0.5; B.lit(k > 2 ? 0.5 : 0, b => b.panel(x + Math.cos(a) * 8.85, y + 8 + k * 7, z + Math.sin(a) * 8.85, 0.8, 1.6, PAL.glass, Math.atan2(Math.cos(a), Math.sin(a)), true)); }
    B.cyl(x, y + 44, z, 9.6, 1.2, '#958a7c', 20);
    B.cyl(x, y + 45.2, z, 8.2, 5.4, '#b3a796', 20);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; B.lit(0.6, b => b.panel(x + Math.cos(a) * 8.25, y + 46, z + Math.sin(a) * 8.25, 1.4, 3, PAL.glass, Math.atan2(Math.cos(a), Math.sin(a)), true)); }
    B.cone(x, y + 50.6, z, 9.4, 15, LEAD, 20); B.sphere(x, y + 65.8, z, 0.6, '#c9a94a', 6, 4);
    G.fillCircle(x, z, 9.2, BUILDING, 66); }
  // Churches and the old Podestà palace.
  for (const [x, z, rot, w, d, ht, bell] of [[-196, -640, 0.1, 13, 34, 13, [-196, -624]], [-18, -642, -0.15, 12, 30, 14, [-10, -656]]]) {
    const y = T.height(x, z) - 0.4, F = frame(B, x, z, rot);
    F.box(0, y, 0, w, ht, d, '#c2b59c'); F.roof(0, y + ht, 0, w + 1, d + 1, 4, '#9b5038');
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) B.lit(0.5, () => F.panel(s * (w / 2 + 0.03), y + 6, -12 + i * 6, 1.2, 3.6, PAL.glass, s < 0 ? 'left' : 'right', true));
    G.fillOBB(x, z, w, d, rot, BUILDING, ht + 4);
    const [bx, bz] = bell, by = T.height(bx, bz) - 0.4;
    B.box(bx, by, bz, 5.4, 24, 5.4, '#b9ab92'); B.hipRoof(bx, by + 24, bz, 6, 6, 5, '#8a5236'); G.fillOBB(bx, bz, 5.4, 5.4, 0, BUILDING, 30);
  }
  { const x = -146, z = -608, y = T.height(x, z) - 0.4;
    B.box(x, y, z, 24, 13, 14, '#bba98c');
    for (let i = 0; i < 10; i++) B.box(x - 11 + i * 2.45, y + 13, z - 6.8, 1.2, 1.2, 0.6, '#bba98c');
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) B.lit(k ? 0.6 : 0, b => b.panel(x - 10 + i * 4, y + 3 + k * 5, z + 7.03, 1.1, 2.4, PAL.glass, 0, true));
    G.fillOBB(x, z, 24, 14, 0, BUILDING, 16); }
}

// ---------- Tophane, the shipyard, the Maiden's Tower, Üsküdar ----------
export function shoreWorks(B, T, G) {
  { const x = 214, z = -640, y = T.height(x, z) - 0.4;
    B.box(x, y, z, 26, 10, 18, '#b2a48c');
    for (const dx of [-6.5, 6.5]) { B.cyl(x + dx, y + 10, z, 6, 1.5, '#b2a48c', 14); B.dome(x + dx, y + 11.5, z, 6.2, LEAD, 4.5, 14, 4); }
    for (const dx of [-11, 11]) B.frustum(x + dx, y + 10, z + 6, 1, 0.7, 9, '#8f8270', 8);
    G.fillOBB(x, z, 26, 18, 0, BUILDING, 18); }
  for (let i = 0; i < 6; i++) {
    const x = -680 + i * 26, z = -618, y = T.height(x, z) - 0.6;
    B.hipRoof(x, y + 7, z, 14, 36, 4, '#8e4832');
    for (const s of [-1, 1]) for (let k = -16; k <= 16; k += 8) B.box(x + s * 6, y - 2, z + k, 0.5, 9, 0.5, '#5a4030');
    G.fillOBB(x - 6.5, z, 1, 36, 0, LOW); G.fillOBB(x + 6.5, z, 1, 36, 0, LOW);
  }
  { const x = 560, z = 110;
    B.cyl(x, -2, z, 16.5, 4.6, '#a89a84', 20);
    B.box(x + 3, 2.6, z, 10, 14, 10, '#c4b59a'); B.box(x + 3, 16.6, z, 7, 5, 7, '#d2c5ab');
    for (const [px, pz, ry] of [[x + 3, z - 3.55, Math.PI], [x + 3, z + 3.55, 0], [x - 0.55, z, -Math.PI / 2], [x + 6.55, z, Math.PI / 2]]) B.lit(0.8, b => b.panel(px, 17.4, pz, 1.2, 2.4, PAL.glass, ry, true));
    B.hipRoof(x + 3, 21.6, z, 7.6, 7.6, 4.6, LEAD); B.alem(x + 3, 26.2, z, 1);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; B.box(x + Math.cos(a) * 15.6, 2.6, z + Math.sin(a) * 15.6, 1.2, 1.1, 1.2, '#a89a84'); }
    G.fillOBB(x + 3, z, 10, 10, 0, BUILDING, 26);
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI) < 0.3) continue; G.fillCircle(x + Math.cos(a) * 15.8, z + Math.sin(a) * 15.8, 0.8, LOW); } }
  { const x = 770, z = 40, y = T.height(x, z) - 0.5, F = frame(B, x, z, -Math.PI / 2);
    F.box(0, y, 0, 18, 9, 18, PLASTER); domeOn(F, 0, y + 9, 0, 7.4, LEAD, 1.4, PLASTER);
    F.box(0, y, -11.5, 18, 0.3, 5, PAL.marble); colonnade(F, -8, 8, -13.4, y + 0.3, 4.2, 4); F.box(0, y + 4.5, -11.4, 18.4, 0.35, 5.2, PLASTER); for (const dx of [-6, 0, 6]) F.dome(dx, y + 4.85, -11.4, 2, LEAD, 1.5, 8, 3);
    minaret(B, ...F.at(-11, -6), y, 26, 1.1, PLASTER);
    G.fillOBB(x, z, 18, 24, -Math.PI / 2, BUILDING, 18); }
  for (const p of PIERS) { pier(B, p.x, p.z, p.rot); }
}

// ---------- Walls ----------
export function seaWallMesh(B, T, data) {
  const col = '#b6a78d';
  for (const w of data.walls) for (let i = 1; i < w.length; i++) {
    const [ax, az] = w[i - 1], [bx, bz] = w[i];
    wallRun(B, ax, az, bx, bz, Math.min(T.height(ax, az), T.height(bx, bz)) - 2.5, 11.5, 3.6, col);
  }
  for (const [x, z] of data.towers) tower(B, x, z, T.height(x, z) - 2.5, 7, 15.5, col);
  for (const g of data.gates) gate(B, g.wx, g.wz, T.height(g.wx, g.wz) - 0.4, g.rot, { width: 5, height: 6, depth: 6, side: 3, h: 12, col });
}
export function landWallMesh(B, T, data, G) {
  const col = '#a8987e';
  const yIn = z => T.height(data.x, z) - 2;
  for (let z = data.z0; z < data.z1; z += 30) {
    const z2 = Math.min(data.z1, z + 30);
    if (z < data.gate[1] + 6 && z2 > data.gate[1] - 6) { wallRun(B, data.x, z, data.x, data.gate[1] - 6, yIn(z), 15, 5, col); wallRun(B, data.x, data.gate[1] + 6, data.x, z2, yIn(z2), 15, 5, col); }
    else wallRun(B, data.x, z, data.x, z2, Math.min(yIn(z), yIn(z2)), 15, 5, col);
    wallRun(B, data.x - 14, z, data.x - 14, z2, Math.min(yIn(z), yIn(z2)) - 1, 10, 3, '#9c8d74');
  }
  for (const [x, z] of data.towers) tower(B, x, z, yIn(z), 11, 21, col);
  gate(B, data.x, data.gate[1], T.height(data.x, data.gate[1]) - 0.5, Math.PI / 2, { width: 6, height: 8, depth: 8, side: 4, h: 16, col, closed: true });
  G.fillOBB(data.x + 3.5, data.gate[1], 1, 6, 0, WALL, 16);
}
