// Procedural low-poly toolkit. Every primitive is flat shaded, vertex coloured and merged,
// so a whole district renders in a single draw call.
import * as THREE from 'three';

const color = new THREE.Color();
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const v = new THREE.Vector3();
const s = new THREE.Vector3();
const cache = new Map();

function base(key, make) {
  let g = cache.get(key);
  if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); cache.set(key, g); }
  return g;
}
export const shapes = {
  box: () => base('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),
  cyl: (seg = 8) => base('cyl' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1).translate(0, 0.5, 0)),
  cone: (seg = 8) => base('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg, 1).translate(0, 0.5, 0)),
  frustum: (top, seg = 8) => base('fr' + top + seg, () => new THREE.CylinderGeometry(top, 1, 1, seg, 1).translate(0, 0.5, 0)),
  dome: (seg = 12, rings = 4) => base('dome' + seg + rings, () => new THREE.SphereGeometry(1, seg, rings, 0, Math.PI * 2, 0, Math.PI / 2)),
  sphere: (seg = 8, rings = 6) => base('sph' + seg + rings, () => new THREE.SphereGeometry(1, seg, rings)),
  ico: (detail = 0) => base('ico' + detail, () => new THREE.IcosahedronGeometry(1, detail)),
  half: (seg = 10, rings = 4) => base('half' + seg + rings, () => new THREE.SphereGeometry(1, seg, rings, 0, Math.PI, 0, Math.PI / 2)),
  quarter: (seg = 6, rings = 4) => base('q' + seg + rings, () => new THREE.SphereGeometry(1, seg, rings, -Math.PI / 2, Math.PI, 0, Math.PI / 2))
};

const flats = new WeakMap();
function flatCopy(geo) { let f = flats.get(geo); if (!f) { f = geo.toNonIndexed(); flats.set(geo, f); } return f; }
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; }
  get count() { return this.p.length / 3; }
  // Adds a cached base geometry with position, yaw and scale. `tint` may vary per vertex.
  add(geo, x, y, z, sx, sy, sz, hex, ry = 0, rx = 0, rz = 0, tint) {
    if (geo.index) geo = flatCopy(geo);
    e.set(rx, ry, rz); q.setFromEuler(e);
    m4.compose(v.set(x, y, z), q, s.set(sx, sy, sz));
    const pos = geo.attributes.position.array;
    const start = this.p.length;
    for (let i = 0; i < pos.length; i += 3) {
      v.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(m4);
      this.p.push(v.x, v.y, v.z);
    }
    this.normals(start);
    color.set(hex);
    for (let i = start; i < this.p.length; i += 3) {
      if (tint) { const t = tint(this.p[i], this.p[i + 1], this.p[i + 2]); this.c.push(color.r * t, color.g * t, color.b * t); }
      else this.c.push(color.r, color.g, color.b);
    }
    return this;
  }
  normals(start) {
    const p = this.p;
    for (let i = start; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2];
      const bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    }
  }
  tri(a, b, c, hex) {
    const start = this.p.length;
    this.p.push(...a, ...b, ...c);
    this.normals(start);
    color.set(hex);
    for (let i = 0; i < 3; i++) this.c.push(color.r, color.g, color.b);
    return this;
  }
  quad(a, b, c, d, hex) { return this.tri(a, b, c, hex).tri(a, c, d, hex); }

  box(x, y, z, w, h, d, hex, ry = 0) { return this.add(shapes.box(), x, y, z, w, h, d, hex, ry); }
  cyl(x, y, z, r, h, hex, seg = 8, ry = 0) { return this.add(shapes.cyl(seg), x, y, z, r, h, r, hex, ry); }
  cone(x, y, z, r, h, hex, seg = 8, ry = 0) { return this.add(shapes.cone(seg), x, y, z, r, h, r, hex, ry); }
  frustum(x, y, z, r, top, h, hex, seg = 8, ry = 0) { return this.add(shapes.frustum(top, seg), x, y, z, r, h, r, hex, ry); }
  dome(x, y, z, r, hex, h = r, seg = 12, rings = 4) { return this.add(shapes.dome(seg, rings), x, y, z, r, h, r, hex); }
  sphere(x, y, z, r, hex, seg = 8, rings = 6) { return this.add(shapes.sphere(seg, rings), x, y, z, r, r, r, hex); }
  // A half dome opening towards +z after rotation `ry`.
  semidome(x, y, z, r, hex, ry = 0, h = r) { return this.add(shapes.quarter(8, 4), x, y, z, r, h, r, hex, ry); }

  // A hip roof over a w × d rectangle, with a ridge along the longer side.
  hipRoof(x, y, z, w, d, h, hex, ry = 0) {
    const c = Math.cos(ry), sn = Math.sin(ry);
    const P = (px, py, pz) => [x + px * c + pz * sn, y + py, z - px * sn + pz * c];
    const hw = w / 2, hd = d / 2;
    const r = w >= d ? hw - hd : hd - hw;
    const A = P(-hw, 0, -hd), B = P(hw, 0, -hd), C = P(hw, 0, hd), D = P(-hw, 0, hd);
    if (w >= d) {
      const R1 = P(-r, h, 0), R2 = P(r, h, 0);
      this.quad(A, R1, R2, B, hex).quad(C, R2, R1, D, hex).tri(D, R1, A, hex).tri(B, R2, C, hex);
    } else {
      const R1 = P(0, h, -r), R2 = P(0, h, r);
      this.quad(B, R1, R2, C, hex).quad(D, R2, R1, A, hex).tri(A, R1, B, hex).tri(C, R2, D, hex);
    }
    return this;
  }
  // A flat dark panel standing on a wall, used for doors and windows (optionally pointed).
  panel(x, y, z, w, h, hex, ry = 0, pointed = true) {
    const c = Math.cos(ry), sn = Math.sin(ry);
    const P = (px, py) => [x + px * c, y + py, z - px * sn];
    const hw = w / 2, top = pointed ? h * 0.72 : h;
    this.quad(P(-hw, 0), P(hw, 0), P(hw, top), P(-hw, top), hex);
    if (pointed) this.tri(P(-hw, top), P(hw, top), P(0, h), hex);
    return this;
  }
  // The crescent finial (alem) on domes and minarets.
  alem(x, y, z, size, hex = '#d9b45a') {
    this.cyl(x, y, z, size * 0.08, size * 0.9, hex, 4);
    this.sphere(x, y + size * 0.55, z, size * 0.16, hex, 6, 4);
    this.add(shapes.sphere(6, 4), x, y + size * 1.0, z, size * 0.2, size * 0.26, size * 0.06, hex);
    return this;
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    return mesh;
  }
}

export function lit(opts = {}) {
  return new THREE.MeshLambertMaterial({ vertexColors: true, ...opts });
}

// Deterministic pseudo-random numbers for placement.
export function rand(seed) {
  let n = seed >>> 0 || 1;
  return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
}
export function shade(hex, f) { color.set(hex); return '#' + color.multiplyScalar(f).getHexString(); }
export function mix(a, b, t) { const c1 = new THREE.Color(a), c2 = new THREE.Color(b); return '#' + c1.lerp(c2, t).getHexString(); }
