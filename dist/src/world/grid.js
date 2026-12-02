// Occupancy and roof-height grids: what blocks walking, what blocks sight, how tall the roofs are.
import { BOUNDS } from './map.js';

export const FREE = 0, BUILDING = 1, WALL = 2, TRUNK = 3, LOW = 4;

export class Grid {
  constructor(cell = 1) {
    const B = BOUNDS;
    this.cell = cell; this.x0 = B.x0; this.z0 = B.z0;
    this.nx = Math.ceil((B.x1 - B.x0) / cell); this.nz = Math.ceil((B.z1 - B.z0) / cell);
    this.occ = new Uint8Array(this.nx * this.nz);
    // Roof heights on a coarser 2 m grid, in metres above the ground.
    this.hc = 2; this.hnx = Math.ceil(this.nx * cell / 2); this.hnz = Math.ceil(this.nz * cell / 2);
    this.roof = new Uint8Array(this.hnx * this.hnz);
  }
  index(x, z) {
    const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((z - this.z0) / this.cell);
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }
  get(x, z) { const k = this.index(x, z); return k < 0 ? WALL : this.occ[k]; }
  set(x, z, v) { const k = this.index(x, z); if (k >= 0) this.occ[k] = v; }
  roofAt(x, z) {
    const i = Math.floor((x - this.x0) / this.hc), j = Math.floor((z - this.z0) / this.hc);
    return i < 0 || j < 0 || i >= this.hnx || j >= this.hnz ? 0 : this.roof[j * this.hnx + i];
  }
  setRoof(x, z, h) {
    const i = Math.floor((x - this.x0) / this.hc), j = Math.floor((z - this.z0) / this.hc);
    if (i >= 0 && j >= 0 && i < this.hnx && j < this.hnz) { const k = j * this.hnx + i; this.roof[k] = Math.max(this.roof[k], Math.min(255, Math.round(h))); }
  }
  // Visit every cell centre inside a rotated rectangle (local x along w, local z along d).
  eachOBB(cx, cz, w, d, rot, fn, step = this.cell * 0.5) {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let lx = -w / 2 + step / 2; lx < w / 2; lx += step) for (let lz = -d / 2 + step / 2; lz < d / 2; lz += step) {
      if (fn(cx + lx * c + lz * s, cz - lx * s + lz * c) === false) return false;
    }
    return true;
  }
  fillOBB(cx, cz, w, d, rot, v, roof = 0) { this.eachOBB(cx, cz, w, d, rot, (x, z) => { this.set(x, z, v); if (roof) this.setRoof(x, z, roof); }); }
  anyInOBB(cx, cz, w, d, rot) { return !this.eachOBB(cx, cz, w, d, rot, (x, z) => this.get(x, z) === FREE); }
  fillCircle(x, z, r, v, roof = 0) {
    for (let i = -r; i <= r; i += this.cell * 0.5) for (let j = -r; j <= r; j += this.cell * 0.5) if (i * i + j * j <= r * r) { this.set(x + i, z + j, v); if (roof) this.setRoof(x + i, z + j, roof); }
  }
  // A wall from a to b with the given thickness.
  fillSegment(ax, az, bx, bz, t, v, roof = 0) {
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.01) return;
    this.fillOBB((ax + bx) / 2, (az + bz) / 2, t, L, Math.atan2(bx - ax, bz - az), v, roof);
  }
  clearCircle(x, z, r) { this.fillCircle(x, z, r, FREE); }
  blocks(v) { return v === BUILDING || v === WALL || v === TRUNK || v === LOW; }
  // A circle of radius r is free of anything solid.
  freeCircle(x, z, r) {
    if (this.blocks(this.get(x, z))) return false;
    for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; if (this.blocks(this.get(x + Math.cos(t) * r, z + Math.sin(t) * r))) return false; }
    return true;
  }
  // Walls and buildings hide what lies behind them.
  sight(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / (this.cell * 0.8));
    for (let k = 1; k < n; k++) { const v = this.get(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (v === BUILDING || v === WALL) return false; }
    return true;
  }
}
