// Topkapı Palace, the old city's monuments and the building projects of the reign.
// Three merged layers: masonry (B), window glass that glows at night (W) and winter snow (S).
import * as THREE from 'three';
import { Builder, lit, rand, shade } from './geometry.js';
import { heightAt } from './terrain.js';
import { PLATEAU, land, plots } from './layout.js';

export const C = {
  stone: '#e7dcc4', stone2: '#dcd0b6', stoneDark: '#c4b598', plaster: '#efe6d3', marble: '#f3eee5',
  lead: '#a0abb6', leadDark: '#87939f', gold: '#d8b35a', wood: '#6e4a31', woodDark: '#4c3424',
  brick: '#a9604a', brick2: '#bb7559', tile: '#2f5f8e', turq: '#3a9a96', window: '#2c2620', door: '#3b2b20',
  roof: '#b45a3c', sofia: '#dcab8c', granite: '#b98a78', bronze: '#6d5a3c'
};
const P = PLATEAU;
const ground = (x, z) => heightAt(x, z);

// Layers shared by all builders in this module.
export function layers() { return { B: new Builder(), W: new Builder(), S: new Builder() }; }

// A dome on a windowed drum, crowned by a crescent finial. Returns the top height.
export function domeOnDrum(L, x, y, z, r, { drum = r * 0.35, h = r * 0.85, windows = 8, color = C.lead, drumColor = C.stone, alem = true } = {}) {
  const { B, W, S } = L;
  if (drum > 0) {
    B.cyl(x, y, z, r * 1.02, drum, drumColor, 12);
    for (let i = 0; i < windows; i++) {
      const a = (i / windows) * Math.PI * 2;
      const ox = Math.sin(a) * (r * 1.02 + 0.06), oz = Math.cos(a) * (r * 1.02 + 0.06);
      W.panel(x + ox, y + drum * 0.22, z + oz, Math.min(1.6, r * 0.28), drum * 0.6, C.window, a);
    }
  }
  B.dome(x, y + drum, z, r, color, h, 14, 5);
  S.dome(x, y + drum + 0.06, z, r * 1.035, '#f4f7f9', h * 1.04, 14, 5);
  if (alem) B.alem(x, y + drum + h, z, Math.max(1.2, r * 0.32));
  return y + drum + h;
}

export function minaret(L, x, y, z, h, r = 1.15, { balconies = 1, color = C.stone, cap = C.lead } = {}) {
  const { B } = L;
  B.box(x, y - 2, z, r * 2.6, 6, r * 2.6, shade(color, 0.95));
  B.cyl(x, y + 4, z, r, h - 4, color, 10);
  for (let i = 0; i < balconies; i++) {
    const by = y + h * (0.62 + i * 0.12);
    B.cyl(x, by, z, r * 1.55, 0.6, shade(color, 0.92), 10);
    B.frustum(x, by - 1.1, z, r * 1.1, 1.4, 1.1, shade(color, 0.88), 10);
  }
  B.cone(x, y + h, z, r * 1.05, h * 0.24, cap, 10);
  B.alem(x, y + h * 1.24, z, 1.4);
}

function windowsAround(L, x, y, z, w, d, h, { spacing = 4.5, rows = 1, size = 1.3, color = C.window } = {}) {
  const { W } = L;
  for (let row = 0; row < rows; row++) {
    const wy = y + h * (rows === 1 ? 0.35 : 0.22 + row * 0.42);
    const wh = Math.min(h * 0.32, size * 1.8);
    for (let i = -w / 2 + spacing / 2; i <= w / 2 - spacing / 2 + 0.01; i += spacing) {
      W.panel(x + i, wy, z + d / 2 + 0.06, size, wh, color, 0);
      W.panel(x + i, wy, z - d / 2 - 0.06, size, wh, color, Math.PI);
    }
    for (let i = -d / 2 + spacing / 2; i <= d / 2 - spacing / 2 + 0.01; i += spacing) {
      W.panel(x + w / 2 + 0.06, wy, z + i, size, wh, color, Math.PI / 2);
      W.panel(x - w / 2 - 0.06, wy, z + i, size, wh, color, -Math.PI / 2);
    }
  }
}
// A rectangular hall with a lead hip roof and broad eaves.
export function hall(L, x, y, z, w, d, h, { roof = C.lead, wall = C.stone, eave = 1.6, roofH, windows = true, ry = 0 } = {}) {
  const { B, S } = L;
  B.box(x, y - 3, z, w, h + 3, d, wall, ry);
  B.box(x, y + h - 0.6, z, w + 0.6, 0.6, d + 0.6, shade(wall, 0.9), ry);
  const rh = roofH ?? Math.min(w, d) * 0.32;
  B.hipRoof(x, y + h, z, w + eave * 2, d + eave * 2, rh, roof, ry);
  S.hipRoof(x, y + h + 0.14, z, w + eave * 2 + 0.2, d + eave * 2 + 0.2, rh, '#f4f7f9', ry);
  if (windows && !ry) windowsAround(L, x, y, z, w, d, h);
  return y + h + rh;
}
function colonnade(L, x0, z0, x1, z1, y, h, step = 3.2, color = C.marble) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    L.B.cyl(x, y, z, 0.42, h, color, 6);
    L.B.box(x, y + h - 0.4, z, 1.2, 0.4, 1.2, shade(color, 0.9));
  }
}
// Crenellated wall between two points; towers are placed by the caller.
export function wall(L, ax, az, bx, bz, h, thick = 2.6, color = C.stone2, crenel = true) {
  const { B } = L;
  const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  const steps = Math.max(1, Math.ceil(len / 14));
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps, sx = ax + (bx - ax) * (t0 + t1) / 2, sz = az + (bz - az) * (t0 + t1) / 2;
    const g = Math.min(ground(ax + (bx - ax) * t0, az + (bz - az) * t0), ground(ax + (bx - ax) * t1, az + (bz - az) * t1), ground(sx, sz));
    const top = Math.max(g, ground(sx, sz)) + h;
    B.box(sx, g - 4, sz, len / steps + 0.3, top - g + 4, thick, color, ry);
    if (crenel) {
      const n = Math.floor(len / steps / 2.4);
      for (let k = 0; k < n; k++) {
        const tt = t0 + (t1 - t0) * (k + 0.5) / n;
        B.box(ax + (bx - ax) * tt, top, az + (bz - az) * tt, 1.2, 1.2, thick, shade(color, 0.96), ry);
      }
    }
  }
  return { mx, mz };
}
function tower(L, x, z, h, { r = 3.4, round = false, cap = null, color = C.stone2, y } = {}) {
  const g = y ?? ground(x, z);
  if (round) L.B.cyl(x, g - 4, z, r, h + 4, color, 12); else L.B.box(x, g - 4, z, r * 2, h + 4, r * 2, color);
  if (cap) { L.B.cone(x, g + h, z, r * 1.15, r * 2.4, cap, round ? 12 : 4, round ? 0 : Math.PI / 4); }
  else for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; L.B.box(x + Math.cos(a) * r * 0.7, g + h, z + Math.sin(a) * r * 0.7, 1.3, 1.3, 1.3, shade(color, 0.95)); }
  return g + h;
}
// A gatehouse with a real passage. `alongX` gates sit in walls running east-west.
function gate(L, x, z, { d = 9, w = 16, h = 15, open = 6, openH = 8, y = P, alongX = false, color = C.stone } = {}) {
  const side = (w - open) / 2;
  for (const s of [-1, 1]) {
    const o = s * (open / 2 + side / 2);
    if (alongX) L.B.box(x + o, y - 3, z, side, h + 3, d, color); else L.B.box(x, y - 3, z + o, d, h + 3, side, color);
  }
  if (alongX) L.B.box(x, y + openH, z, open + 0.2, h - openH, d, color); else L.B.box(x, y + openH, z, d, h - openH, open + 0.2, color);
  const n = Math.floor(w / 2.4);
  for (let i = 0; i < n; i++) {
    const t = -w / 2 + (i + 0.5) * w / n;
    if (alongX) L.B.box(x + t, y + h, z, 1.2, 1.2, d + 0.2, shade(color, 0.95)); else L.B.box(x, y + h, z + t, d + 0.2, 1.2, 1.2, shade(color, 0.95));
  }
  // A pointed arch frame around the passage on both faces.
  for (const s of [-1, 1]) {
    if (alongX) L.B.panel(x, y + openH - 0.2, z + s * (d / 2 + 0.05), open + 1.4, 2.4, shade(color, 0.86), s > 0 ? 0 : Math.PI);
    else L.B.panel(x + s * (d / 2 + 0.05), y + openH - 0.2, z, open + 1.4, 2.4, shade(color, 0.86), s > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
}
function chimney(L, x, y, z, h = 5) {
  L.B.cyl(x, y, z, 1.05, h, C.stone, 8);
  L.B.cyl(x, y + h, z, 1.3, 0.5, C.stone2, 8);
  L.B.cone(x, y + h + 0.5, z, 1.25, 2, C.lead, 8);
}
// A covered walkway: columns along a line and a lead lean-to roof.
function portico(L, x0, z0, x1, z1, ry) {
  const len = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  colonnade(L, x0, z0, x1, z1, P, 4.6, 3.4);
  const w = ry ? 4.4 : len + 1, d = ry ? len + 1 : 4.4;
  L.B.box(mx, P + 4.4, mz, w, 0.5, d, C.wood);
  L.B.hipRoof(mx, P + 4.9, mz, w + 0.8, d + 0.8, 1.3, C.lead);
  L.S.hipRoof(mx, P + 5.05, mz, w + 1, d + 1, 1.3, '#f4f7f9');
}

// A mosque: prayer hall, central dome, optional half domes, minarets and an arcaded court.
export function mosque(L, x, z, o = {}) {
  const { r = 9, halfDomes = 0, minarets = 2, minaretH = 34, balconies = 1, court = true, wall = C.stone, ry = 0, extra = 0, scale = 1 } = o;
  const y = o.y ?? ground(x, z);
  const { B, W } = L;
  const side = r * 2.5;
  B.box(x, y - 4, z, side, r * 1.05 + 4, side, wall);
  windowsAround(L, x, y, z, side, side, r * 1.05, { spacing: r * 0.55, rows: 2, size: 1.3 });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    domeOnDrum(L, x + dx * side * 0.36, y + r * 1.05, z + dz * side * 0.36, r * 0.26, { drum: 0.6, windows: 0, alem: false });
    B.box(x + dx * side * 0.5, y + r * 1.05 - 0.5, z + dz * side * 0.5, 2.2, r * 0.5 + 0.5, 2.2, shade(wall, 0.95));
    B.cone(x + dx * side * 0.5, y + r * 1.55, z + dz * side * 0.5, 1.1, 2.2, C.lead, 8);
  }
  const top = y + r * 1.05;
  if (halfDomes >= 1) B.semidome(x, top, z - r * 0.95, r * 0.95, C.lead, Math.PI / 2, r * 0.75);
  if (halfDomes >= 2) B.semidome(x, top, z + r * 0.95, r * 0.95, C.lead, -Math.PI / 2, r * 0.75);
  if (halfDomes >= 1) { L.S.semidome(x, top + 0.06, z - r * 0.95, r * 0.98, '#f4f7f9', Math.PI / 2, r * 0.78); }
  if (halfDomes >= 2) { L.S.semidome(x, top + 0.06, z + r * 0.95, r * 0.98, '#f4f7f9', -Math.PI / 2, r * 0.78); }
  const peak = domeOnDrum(L, x, top, z, r, { drum: r * 0.32 + extra, h: r * 0.8, windows: 14 });
  W.panel(x, y, z + side / 2 + 0.08, r * 0.35, r * 0.55, C.door, 0);
  // Courtyard with a domed arcade towards the north.
  if (court) {
    const cz = z - side / 2 - r * 1.3, cw = side, cd = r * 2.4;
    for (const [ax, az, bx, bz] of [[x - cw / 2, cz - cd / 2, x + cw / 2, cz - cd / 2], [x - cw / 2, cz - cd / 2, x - cw / 2, cz + cd / 2], [x + cw / 2, cz - cd / 2, x + cw / 2, cz + cd / 2]]) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(len / (r * 0.5)));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
        B.box(px, y - 3, pz, len / n + 0.2, 5.5, len / n + 0.2, shade(wall, 0.97));
        B.dome(px, y + 2.5, pz, len / n * 0.42, C.lead, len / n * 0.35, 8, 3);
      }
    }
    B.box(x, y - 0.2, cz, 3.2, 1.2, 3.2, C.marble);
    B.dome(x, y + 1, cz, 2, C.lead, 1.6, 8, 3);
  }
  const mx = side / 2 + 1.6, jz = -side / 2 - 0.6, fz = -side / 2 - r * 2.55;
  const spots = minarets >= 4 ? [[-mx, jz, 1.12, balconies + 1], [mx, jz, 1.12, balconies + 1], [-mx, fz, 0.9, balconies], [mx, fz, 0.9, balconies]]
    : minarets === 2 ? [[-mx, jz, 1, balconies], [mx, jz, 1, balconies]] : minarets === 1 ? [[mx, jz, 1, balconies]] : [];
  for (const [dx, dz, k, n] of spots) minaret(L, x + dx, y, z + dz, minaretH * scale * k, 1.15 * scale, { balconies: n });
  return peak;
}

// Houses are instanced: a plastered body and a tiled hip roof with simple variety.
export function houseGeometries() {
  const body = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed();
  const b = new Builder();
  b.hipRoof(0, 0, 0, 1.22, 1.22, 0.42, '#ffffff');
  b.box(-0.42, 0.18, 0.15, 0.12, 0.28, 0.12, '#ffffff');
  const roof = new THREE.BufferGeometry();
  roof.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
  roof.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
  // A projecting upper storey (cumba) makes the street fronts read as Ottoman wooden houses.
  const bay = new THREE.BoxGeometry(0.5, 0.36, 0.22).translate(0, 0.68, 0.6).toNonIndexed();
  return { body, roof, bay };
}

export function buildPalace(L) {
  const { B, W, S } = L;
  // Sur-ı Sultani: the land wall with the Imperial Gate facing Ayasofya.
  const outer = [[-68, -150], [-65, -60], [-63, 0], [-63, 22], [-62, 50], [-44, 104], [-2, 158], [6, 182]];
  for (let i = 0; i < outer.length - 1; i++) {
    const [ax, az] = outer[i], [bx, bz] = outer[i + 1];
    if (az === 0 && bz === 22) continue;
    wall(L, ax, az, bx, bz, 9.5, 3);
    tower(L, ax, az, 12, { r: 3.4 });
  }
  // Bab-ı Hümayun
  gate(L, -63, 11, { d: 13, w: 18, h: 17, open: 7, openH: 11, color: C.stone2 });
  B.box(-69.7, P + 12.6, 11, 0.4, 2.6, 8, C.gold);

  // First court: Aya İrini and the Mint.
  const iy = ground(-28, -28);
  B.box(-28, iy - 3, -28, 32, 13, 17, C.brick);
  B.box(-28, iy + 10, -28, 33, 0.8, 18, shade(C.brick, 0.9));
  B.hipRoof(-28, iy + 10, -28, 33, 18, 3.5, C.brick2);
  S.hipRoof(-28, iy + 10.15, -28, 33.4, 18.4, 3.5, '#f4f7f9');
  domeOnDrum(L, -22, iy + 13, -28, 6.2, { drum: 3, windows: 12, color: C.leadDark, drumColor: C.brick2, alem: false });
  B.cyl(-11.5, iy - 3, -28, 6, 13, C.brick, 10);
  B.dome(-11.5, iy + 10, -28, 6, C.brick2, 3.5, 10, 3);
  windowsAround(L, -28, iy, -28, 32, 17, 10, { spacing: 4, rows: 2, size: 1.2 });
  hall(L, -32, ground(-32, 48), 48, 22, 12, 7, { roof: C.lead });

  // Babüsselam: the Gate of Salutation with its two conical towers.
  gate(L, 22, 10, { d: 9, w: 16, h: 13, open: 6, openH: 8 });
  for (const tz of [0, 20]) {
    B.cyl(22, P - 2, tz, 4.3, 22, C.stone, 8);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; B.box(22 + Math.cos(a) * 3.9, P + 20, tz + Math.sin(a) * 3.9, 1.3, 1.3, 1.3, C.stone2); }
    B.cone(22, P + 20, tz, 4.8, 15, C.lead, 8);
    B.alem(22, P + 35, tz, 1.6);
    for (let k = 0; k < 4; k++) W.panel(22 + Math.cos(k * Math.PI / 2) * 4.35, P + 12, tz + Math.sin(k * Math.PI / 2) * 4.35, 1, 2.2, C.window, Math.PI / 2 - k * Math.PI / 2);
  }
  B.hipRoof(22, P + 13, 10, 10, 17, 2, C.lead);
  wall(L, 22, -46, 22, -4, 9); wall(L, 22, 24, 22, 66, 9);

  // Second court walls with the kitchens to the south, lined with porticoes.
  wall(L, 22, -46, 30, -46, 8, 2.2, C.stone, false); wall(L, 52, -46, 55, -46, 8, 2.2, C.stone, false); wall(L, 61, -46, 96, -46, 8, 2.2, C.stone, false);
  portico(L, 63, -43.4, 94, -43.4, 0); portico(L, 93.4, -42, 93.4, 0, Math.PI / 2); portico(L, 93.4, 20, 93.4, 52, Math.PI / 2);
  gate(L, 58, -46, { d: 5, w: 9, h: 11, open: 4.4, openH: 6.5, alongX: true }); wall(L, 22, 66, 96, 66, 8, 2.2, C.stone, false); wall(L, 96, -46, 96, 2, 8, 2.2, C.stone, false); wall(L, 96, 18, 96, 66, 8, 2.2, C.stone, false);
  // Kubbealtı and the Tower of Justice.
  hall(L, 41, P, -43, 22, 13, 8, { roofH: 2.6 });
  for (const dx of [-6, 0, 6]) domeOnDrum(L, 41 + dx, P + 9.6, -44, 3.1, { drum: 0.9, windows: 4 });
  colonnade(L, 30.5, -35.2, 51.5, -35.2, P, 6.2);
  B.box(41, P + 6.2, -34.6, 23, 0.6, 3, C.wood);
  B.hipRoof(41, P + 6.8, -34.6, 24, 3.6, 1.2, C.lead);
  W.panel(41, P, -36.4, 2.6, 4.6, C.door, 0);
  const ty = P;
  B.box(44, ty - 2, -55, 7.4, 23, 7.4, C.stone);
  for (const k of [0.45, 0.75]) windowsAround(L, 44, ty + 21 * k - 3, -55, 7.4, 7.4, 4, { spacing: 7.4, size: 1 });
  B.cyl(44, ty + 21, -55, 3.3, 12, C.stone, 8);
  B.cyl(44, ty + 28, -55, 3.9, 0.7, C.stone2, 8);
  for (let i = 0; i < 8; i++) W.panel(44 + Math.sin(i * Math.PI / 4) * 3.36, ty + 23, -55 + Math.cos(i * Math.PI / 4) * 3.36, 1.1, 3.6, C.window, i * Math.PI / 4);
  B.cone(44, ty + 33, -55, 3.9, 14, C.lead, 8);
  B.alem(44, ty + 47, -55, 2);
  // Matbah-ı Âmire: the kitchens with their row of domes and tall chimneys.
  B.box(60, P - 3, 61, 66, 12, 11, C.stone);
  B.box(60, P + 8.6, 61, 66.6, 0.6, 11.6, C.stone2);
  for (let i = 0; i < 10; i++) {
    const kx = 30.5 + i * 6.55;
    domeOnDrum(L, kx, P + 9.2, 61.5, 2.6, { drum: 0.5, windows: 0, alem: false });
    chimney(L, kx + 3.27, P + 9.2, 61.5, 7.5);
  }
  windowsAround(L, 60, P, 61, 66, 11, 9, { spacing: 6.55, size: 1.2 });

  // Babüssaade with its broad eave towards the second court.
  gate(L, 96, 10, { d: 8, w: 17, h: 11, open: 7, openH: 8 });
  for (const cz of [2.5, 17.5]) for (const cx of [86, 90]) B.cyl(cx, P, cz, 0.45, 8.4, C.marble, 6);
  B.hipRoof(90, P + 8.4, 10, 15, 21, 2.2, C.lead);
  S.hipRoof(90, P + 8.55, 10, 15.2, 21.2, 2.2, '#f4f7f9');
  B.box(90, P + 8.1, 10, 14, 0.4, 20, C.gold);
  domeOnDrum(L, 99, P + 11, 10, 3.4, { drum: 0.8, windows: 4 });

  // Third court: Arz Odası, Enderun wards, Has Oda and the Conqueror's pavilion.
  wall(L, 96, -46, 100, -46, 8, 2.2, C.stone, false); wall(L, 96, 66, 160, 66, 8, 2.2, C.stone, false); wall(L, 160, -46, 160, 2, 8, 2.2, C.stone, false); wall(L, 160, 18, 160, 66, 8, 2.2, C.stone, false);
  portico(L, 157.4, -30, 157.4, 0, Math.PI / 2); portico(L, 157.4, 20, 157.4, 38, Math.PI / 2);
  hall(L, 114, P, 14, 15, 11, 7, { eave: 0.4, roofH: 0.1, windows: false });
  colonnade(L, 104.5, 6.2, 123.5, 6.2, P, 6.6, 3.1);
  colonnade(L, 104.5, 21.8, 123.5, 21.8, P, 6.6, 3.1);
  colonnade(L, 104.5, 6.2, 104.5, 21.8, P, 6.6, 3.1);
  colonnade(L, 123.5, 6.2, 123.5, 21.8, P, 6.6, 3.1);
  B.hipRoof(114, P + 6.6, 14, 24, 20, 4.2, C.lead);
  S.hipRoof(114, P + 6.75, 14, 24.3, 20.3, 4.2, '#f4f7f9');
  B.box(114, P + 6.3, 14, 23, 0.4, 19, C.wood);
  windowsAround(L, 114, P, 14, 15, 11, 7, { spacing: 3.6, size: 1.1 });
  hall(L, 111, P, -41, 22, 9, 7, { roofH: 0.2, eave: 0.3, windows: true });
  for (let i = 0; i < 3; i++) domeOnDrum(L, 103.5 + i * 7.5, P + 7, -41, 2.6, { drum: 0.5, windows: 0, alem: false });
  hall(L, 147, P, -39, 18, 11, 8, { roofH: 0.2, eave: 0.3 });
  for (const [dx, dz] of [[-4.5, -2.5], [4.5, -2.5], [-4.5, 2.6], [4.5, 2.6]]) domeOnDrum(L, 147 + dx, P + 8, -39 + dz, 2.6, { drum: 0.8, windows: 4 });
  colonnade(L, 138.5, -32.6, 155.5, -32.6, P, 5.6, 2.8);
  B.hipRoof(147, P + 5.6, -32, 19, 3, 1, C.lead);
  hall(L, 128, P, 56, 52, 8, 7, { roofH: 0.2, eave: 0.3 });
  for (let i = 0; i < 6; i++) domeOnDrum(L, 106 + i * 8.6, P + 7, 56, 2.4, { drum: 0.4, windows: 0, alem: false });
  hall(L, 153, P, 46, 12, 12, 8, { roofH: 0.2, eave: 0.3, windows: false });
  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) domeOnDrum(L, 153 + dx, P + 8, 46 + dz, 2.4, { drum: 0.6, windows: 0, alem: false });
  colonnade(L, 159.6, 40, 159.6, 52, P, 6, 2.4);
  for (let i = 0; i < 5; i++) W.panel(159.2, P + 1, 41 + i * 2.6, 1.3, 3.6, C.window, Math.PI / 2);
  mosque(L, 104, -29, { r: 3.4, minarets: 1, minaretH: 20, court: false, y: P });

  // Fourth court terraces and the Sofa Köşkü looking out over the Bosphorus.
  B.box(178, P - 1.2, -2, 12, 1.6, 12, C.marble);
  colonnade(L, 173, -7, 183, -7, P + 0.4, 5, 2.5); colonnade(L, 173, 3, 183, 3, P + 0.4, 5, 2.5);
  B.hipRoof(178, P + 5.4, -2, 15, 15, 3.4, C.lead);
  S.hipRoof(178, P + 5.55, -2, 15.3, 15.3, 3.4, '#f4f7f9');
  B.box(178, P + 5.1, -2, 14, 0.3, 14, C.wood);
  B.cyl(172, P - 0.5, 30, 7, 0.9, C.marble, 16);
  B.cyl(172, P - 0.4, 30, 6.1, 0.9, '#4b9aa0', 16);
  wall(L, 160, -46, 186, -60, 3, 2.2, C.stone2, false);
  wall(L, 186, 60, 160, 66, 3, 2.2, C.stone2, false);

  // The Harem: domes, chimneys and inner courts behind the second court.
  B.box(76, P - 3, -91, 44, 11, 8, C.plaster);
  B.hipRoof(76, P + 8, -91, 45, 9, 2.6, C.lead);
  S.hipRoof(76, P + 8.15, -91, 45.4, 9.4, 2.6, '#f4f7f9');
  windowsAround(L, 76, P, -91, 44, 8, 8, { spacing: 3.8, rows: 2, size: 1 });
  for (const cx of [58, 64, 88, 95]) chimney(L, cx, P + 8.4, -91, 5);
  hall(L, 63, P, -77, 16, 10, 9, { roofH: 0.2, eave: 0.4 });
  for (const dx of [-4, 4]) domeOnDrum(L, 63 + dx, P + 9, -77, 3, { drum: 0.8, windows: 4 });
  chimney(L, 70, P + 9, -80, 4);
  hall(L, 91, P, -70, 10, 10, 6, { roofH: 0.2, eave: 0.3, windows: false });
  for (const [dx, dz] of [[0, 0], [-2.8, 3], [2.8, 3]]) {
    const top = domeOnDrum(L, 91 + dx, P + 6, -70 + dz, dx ? 1.8 : 3, { drum: 0.4, windows: 0, alem: !dx });
    for (let k = 0; k < 6; k++) W.sphere(91 + dx + Math.cos(k) * 1.2, top - 1, -70 + dz + Math.sin(k) * 1.2, 0.22, '#e8f3ff', 4, 3);
  }
  W.panel(91, P, -64.9, 2, 3.4, C.door, 0);
  hall(L, 78, P, -49.5, 24, 5, 7, { roofH: 0.2, eave: 0.3 });
  for (let i = 0; i < 4; i++) domeOnDrum(L, 69 + i * 6, P + 7, -49.5, 1.9, { drum: 0.3, windows: 0, alem: false });
  B.cyl(78, P - 0.5, -64, 3.4, 0.9, C.marble, 12); B.cyl(78, P - 0.4, -64, 2.7, 0.9, '#4b9aa0', 12);
  wall(L, 52, -96, 100, -96, 6, 2.2); wall(L, 52, -96, 52, -46, 6, 2.2); wall(L, 100, -96, 100, -60, 6, 2.2);

  // Hasbahçe kiosk and pool.
  B.box(140, P - 1, -86, 9, 1.4, 9, C.marble);
  colonnade(L, 136.5, -89.5, 143.5, -89.5, P + 0.4, 4.2, 2.3); colonnade(L, 136.5, -82.5, 143.5, -82.5, P + 0.4, 4.2, 2.3);
  domeOnDrum(L, 140, P + 4.6, -86, 4.6, { drum: 0.6, windows: 0 });
  B.cyl(126, P - 0.5, -74, 6, 0.9, C.marble, 14);
  B.cyl(126, P - 0.4, -74, 5.1, 0.9, '#4b9aa0', 14);
  B.cyl(126, P + 0.4, -74, 1, 1.2, C.marble, 8);

  // Sea walls along the palace shore.
  const shore = land.oldCity.filter(([x, z]) => x > -70 || (z > 100 && x > -30));
  const ring = shore.map(([x, z]) => { const dx = x - 60, dz = z - 10, l = Math.hypot(dx, dz); return [x - dx / l * 7, z - dz / l * 7]; });
  for (let i = 0; i < ring.length - 1; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
    wall(L, ax, az, bx, bz, 6, 2.6, C.stone2);
    if (i % 2 === 0) tower(L, ax, az, 9, { r: 3 });
  }
  // Archery ground on the Gülhane meadow.
  for (let i = 0; i < 3; i++) {
    const x = -24 + i * 9, z = -124, g = ground(x, z);
    B.box(x, g, z, 0.5, 4, 0.5, C.wood);
    B.cyl(x, g + 3.3, z + 0.3, 1.6, 0.3, '#e9dcc2', 12, 0);
    B.add(shapesCircle(), x, g + 3.3, z + 0.45, 1.1, 1.1, 1, '#a8382e', 0, Math.PI / 2);
  }
  for (let i = 0; i < 5; i++) { const x = 6 + i * 4, z = -100 - i * 2, g = ground(x, z); B.box(x, g - 1, z, 0.8, 4.2, 0.8, C.marble); B.cone(x, g + 3.2, z, 0.6, 1, C.marble, 4); }
}
let circleGeo;
function shapesCircle() {
  if (!circleGeo) circleGeo = new THREE.CylinderGeometry(1, 1, 0.12, 12).toNonIndexed();
  return circleGeo;
}

export function buildCity(L) {
  const { B, W, S } = L;
  // Ayasofya, still with the two minarets it had in 1520.
  const sy = ground(-150, 2);
  B.box(-150, sy - 4, 2, 46, 22, 44, C.sofia);
  windowsAround(L, -150, sy, 2, 46, 44, 18, { spacing: 4.2, rows: 2, size: 1.4 });
  for (const dz of [-26, 26]) for (const dx of [-14, 14]) {
    B.box(-150 + dx, sy - 4, 2 + dz, 9, 27, 8, shade(C.sofia, 0.95));
    B.box(-150 + dx, sy - 4, 2 + dz * 1.22, 7, 17, 6, shade(C.sofia, 0.9));
    B.hipRoof(-150 + dx, sy + 23, 2 + dz, 9.6, 8.6, 2.4, C.lead);
  }
  B.box(-150, sy + 18, 2, 30, 4, 30, C.sofia);
  const dTop = domeOnDrum(L, -150, sy + 22, 2, 13.5, { drum: 2.6, h: 7.2, windows: 24, drumColor: C.sofia });
  B.semidome(-163, sy + 18, 2, 12, C.lead, 0, 8);
  B.semidome(-137, sy + 18, 2, 12, C.lead, Math.PI, 8);
  S.semidome(-163, sy + 18.06, 2, 12.4, '#f4f7f9', 0, 8.3);
  S.semidome(-137, sy + 18.06, 2, 12.4, '#f4f7f9', Math.PI, 8.3);
  B.box(-177, sy - 4, 2, 8, 17, 40, C.sofia);
  B.hipRoof(-177, sy + 13, 2, 9, 41, 2.4, C.lead);
  B.semidome(-120, sy + 6, 2, 7, C.lead, Math.PI, 5);
  B.cyl(-123, sy - 4, 2, 7, 10, C.sofia, 10);
  minaret(L, -124, sy, -22, 40, 1.4, { color: C.brick2, cap: C.lead });
  minaret(L, -124, sy, 26, 42, 1.3);
  void dTop;

  // Atmeydanı: the spina with the Obelisk of Theodosius, the Serpent Column and the walled obelisk.
  const hy = ground(-235, 95);
  B.box(-235, hy - 2, 95, 150, 2.8, 3.2, C.stone2);
  B.box(-210, hy, 95, 5, 4.5, 5, C.marble);
  B.add(shapesObelisk(), -210, hy + 4.5, 95, 1.7, 16, 1.7, C.granite, Math.PI / 4);
  B.cyl(-236, hy, 95, 0.75, 7, C.bronze, 6);
  B.box(-262, hy, 95, 5, 3, 5, C.stone2);
  B.add(shapesObelisk(), -262, hy + 3, 95, 2.4, 26, 2.4, C.stoneDark, Math.PI / 4);
  for (const [ax, az, bx, bz] of [[-320, 68, -150, 68], [-320, 124, -150, 124]]) wall(L, ax, az, bx, bz, 3, 2.4, C.stone2, false);
  // Pargalı İbrahim Paşa's palace on the Hippodrome.
  const iy = ground(-235, 152);
  hall(L, -235, iy, 160, 62, 10, 9, { roof: C.roof, eave: 1 });
  hall(L, -261, iy, 145, 10, 22, 9, { roof: C.roof, eave: 1 });
  hall(L, -209, iy, 145, 10, 22, 9, { roof: C.roof, eave: 1 });

  // Bayezid and Fatih mosques with their schools, and the Grand Bazaar.
  mosque(L, -400, 20, { r: 8.5, halfDomes: 2, minarets: 2, minaretH: 34 });
  mosque(L, -650, -16, { r: 10, halfDomes: 1, minarets: 2, minaretH: 38 });
  for (const dx of [-38, 38]) {
    const mx = -650 + dx, g = ground(mx, -16);
    B.box(mx, g - 3, -16, 12, 9, 46, C.stone);
    for (let i = 0; i < 6; i++) domeOnDrum(L, mx, g + 6, -36 + i * 8, 2.6, { drum: 0.4, windows: 0, alem: false });
  }
  const by = ground(-478, 48);
  B.box(-478, by - 3, 48, 44, 10, 30, C.stone2);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) domeOnDrum(L, -496 + i * 7.2, by + 7, 37 + j * 7.4, 3, { drum: 0.3, windows: 0, alem: false });
  windowsAround(L, -478, by, 48, 44, 30, 7, { spacing: 6, size: 1.2 });
  // Bozdoğan aqueduct: two tiers of arches striding across the valley.
  const top = 36;
  for (let x = -676; x <= -504; x += 6) {
    const g = ground(x, 71);
    B.box(x, g - 3, 71, 2.6, top - g + 3, 5, C.stone2);
  }
  B.box(-590, top, 71, 176, 2.2, 5.4, C.stone);
  for (let x = -673; x <= -507; x += 6) {
    const g = ground(x, 71);
    if (top - g > 8) { B.panel(x, g, 73.6, 3.2, Math.min(14, top - g - 4), '#4a443c', 0, false); B.panel(x, g, 68.4, 3.2, Math.min(14, top - g - 4), '#4a443c', Math.PI, false); }
  }
  // Galata Tower above its quarter.
  const gy = ground(-40, -400);
  B.cyl(-40, gy - 3, -400, 6.2, 34, C.stone2, 12);
  B.cyl(-40, gy + 30, -400, 7, 0.8, C.stone, 12);
  for (let i = 0; i < 12; i++) W.panel(-40 + Math.sin(i * Math.PI / 6) * 6.25, gy + 24, -400 + Math.cos(i * Math.PI / 6) * 6.25, 1.4, 3, C.window, i * Math.PI / 6);
  B.cone(-40, gy + 30.8, -400, 7.2, 15, C.leadDark, 12);
  // Kız Kulesi on its islet.
  B.frustum(398, -3, 34, 13, 0.75, 4.6, '#8f877a', 10);
  B.box(398, 1.2, 34, 12, 6, 9, C.plaster);
  B.hipRoof(398, 7.2, 34, 12.6, 9.6, 2, C.lead);
  B.cyl(398, 1.2, 30, 2.6, 15, C.plaster, 10);
  B.cone(398, 16.2, 30, 3, 6, C.lead, 10);
  W.panel(398, 9, 32.65, 1, 2, C.window, 0);
  // Rum Mehmed Paşa mosque in Üsküdar.
  mosque(L, 510, 40, { r: 5, minarets: 1, minaretH: 24, court: false });
}
let obeliskGeo;
function shapesObelisk() {
  if (!obeliskGeo) {
    const g = new THREE.CylinderGeometry(0.62, 1, 1, 4, 1).translate(0, 0.5, 0);
    const tip = new THREE.ConeGeometry(0.62, 0.09, 4).translate(0, 1.045, 0);
    const a = g.toNonIndexed(), b = tip.toNonIndexed();
    const pos = new Float32Array(a.attributes.position.array.length + b.attributes.position.array.length);
    pos.set(a.attributes.position.array); pos.set(b.attributes.position.array, a.attributes.position.array.length);
    obeliskGeo = new THREE.BufferGeometry(); obeliskGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }
  return obeliskGeo;
}

// Building projects. Each returns a function that draws the finished work into fresh layers.
export const projectModels = {
  selimiye: L => { const p = plots.selimiye; return mosque(L, p.x, p.z, { r: 10.5, minarets: 2, minaretH: 36 }); },
  suleymaniye: L => {
    const p = plots.suleymaniye, g = ground(p.x, p.z);
    const peak = mosque(L, p.x, p.z, { r: 13, halfDomes: 2, minarets: 4, minaretH: 44, balconies: 2, y: g });
    for (const dx of [-52, 52]) {
      L.B.box(p.x + dx, g - 3, p.z - 6, 14, 9, 58, C.stone);
      for (let i = 0; i < 7; i++) domeOnDrum(L, p.x + dx, g + 6, p.z - 32 + i * 8.4, 2.7, { drum: 0.4, windows: 0, alem: false });
    }
    domeOnDrum(L, p.x + 16, g + 4, p.z + 40, 4, { drum: 4, windows: 8, drumColor: C.stone });
    return peak;
  },
  haseki: L => {
    const p = plots.haseki, g = ground(p.x, p.z);
    mosque(L, p.x, p.z, { r: 5.5, minarets: 1, minaretH: 24, court: false });
    L.B.box(p.x + 26, g - 3, p.z, 20, 9, 16, C.stone);
    for (let i = 0; i < 3; i++) domeOnDrum(L, p.x + 19 + i * 7, g + 6, p.z, 2.8, { drum: 0.4, windows: 0, alem: false });
    chimney(L, p.x + 30, g + 6, p.z + 6, 5); chimney(L, p.x + 22, g + 6, p.z + 6, 5);
  },
  suyolu: L => {
    const top = 26;
    for (let x = -1000; x <= -760; x += 6) { const g = heightAt(x, 40); L.B.box(x, g - 3, 40, 2.4, top - g + 3, 4.4, C.stone2); }
    L.B.box(-880, top, 40, 246, 2, 4.8, C.stone);
    for (let x = -997; x <= -763; x += 6) { const g = heightAt(x, 40); if (top - g > 6) L.B.panel(x, g, 42.3, 3.4, top - g - 3, '#4a443c', 0, false); }
    for (const [fx, fz] of [[-300, 110], [-380, -60], [-520, -40], [-600, 120], [-250, 0]]) { const g = ground(fx, fz); L.B.box(fx, g, fz, 3.4, 3, 3.4, C.marble); domeOnDrum(L, fx, g + 3, fz, 1.6, { drum: 0, windows: 0, alem: false }); }
  },
  tersane: L => {
    const p = plots.tersane;
    for (let i = 0; i < 9; i++) {
      const x = p.x - 52 + i * 13, z = p.z - 22, g = Math.max(1, ground(x, z));
      L.B.box(x, g - 3, z, 10, 9, 30, C.stone2);
      L.B.hipRoof(x, g + 6, z, 11.5, 31, 4, C.roof, 0);
      L.S.hipRoof(x, g + 6.15, z, 11.8, 31.3, 4, '#f4f7f9');
      L.B.panel(x, g - 1, z + 15.1, 7, 6.5, '#3a332c', 0, false);
    }
  },
  tophane: L => {
    const p = plots.tophane, g = ground(p.x, p.z);
    L.B.box(p.x, g - 3, p.z, 30, 12, 18, C.stone2);
    for (const dx of [-8, 0, 8]) domeOnDrum(L, p.x + dx, g + 9, p.z, 4.2, { drum: 0.6, windows: 0, alem: false });
    for (const dx of [-12, 12]) chimney(L, p.x + dx, g + 9, p.z + 6, 9);
    for (let i = 0; i < 6; i++) L.B.add(shapesCannon(), p.x - 10 + i * 4, g + 0.6, p.z + 14, 1, 1, 1, '#3d3a36', Math.PI / 2);
  },
  bedesten: L => {
    const p = plots.bedesten, g = ground(p.x, p.z);
    L.B.box(p.x, g - 3, p.z, 36, 11, 24, C.stone2);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) domeOnDrum(L, p.x - 13.5 + i * 9, g + 8, p.z - 8 + j * 8, 3.6, { drum: 0.3, windows: 0, alem: false });
    windowsAround(L, p.x, g, p.z, 36, 24, 8, { spacing: 4.5, size: 1.1 });
  },
  mihrimah: L => { const p = plots.mihrimah; return mosque(L, p.x, p.z, { r: 8, minarets: 1, minaretH: 32, extra: 2 }); }
};
let cannonGeo;
function shapesCannon() {
  if (!cannonGeo) cannonGeo = new THREE.CylinderGeometry(0.35, 0.5, 3.4, 8).rotateZ(Math.PI / 2).toNonIndexed();
  return cannonGeo;
}

// Scaffolding and a fence for a site under construction.
export function scaffold(L, x, z, r, progress) {
  const g = ground(x, z), h = 6 + progress * r * 1.8;
  const n = Math.max(6, Math.round(r / 2.5));
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    const px = x + Math.cos(a) * r * 0.95, pz = z + Math.sin(a) * r * 0.95;
    L.B.box(px, g - 1, pz, 0.35, h + 1, 0.35, C.wood);
    if (i % 2 === 0) L.B.box(px, g + h * 0.5, pz, 3.2, 0.25, 0.25, C.wood, a);
  }
  for (let k = 1; k <= 3; k++) L.B.cyl(x, g + h * k / 3.2, z, r * 0.97, 0.22, C.wood, 16);
  for (let i = 0; i < 10; i++) { const a = i * 0.7, d = r * 1.15; L.B.box(x + Math.cos(a) * d, g, z + Math.sin(a) * d, 2.4, 1, 1.6, C.stone, a); }
}
export function fence(L, x, z, r) {
  const g = ground(x, z), n = Math.max(10, Math.round(r));
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    L.B.box(px, ground(px, pz) - 0.5, pz, 0.3, 2, 0.3, C.wood);
  }
  for (let i = 0; i < 5; i++) L.B.box(x - 4 + i * 2, g, z + 3, 1.8, 0.9, 1.4, C.stone);
}

export const materials = {
  masonry: () => lit(),
  glass: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
  snow: () => new THREE.MeshLambertMaterial({ color: '#ffffff' })
};
export { rand };
