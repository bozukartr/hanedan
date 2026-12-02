// Procedural low-poly toolkit. Every primitive is flat shaded and vertex coloured, and a whole
// district is merged into one mesh. Vertex data lives in growable typed arrays with compact
// normals and colours, so a city of thousands of houses stays light on a phone.
import * as THREE from '../three.js';

const color = new THREE.Color();
const cache = new Map();
function base(key, make) {
  let g = cache.get(key);
  if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); cache.set(key, g); }
  return g;
}
// A unit box standing on y = 0 without its bottom face (it is never seen).
function openBox() {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed();
  const p = g.attributes.position.array, keep = [];
  for (let i = 0; i < p.length; i += 9) { if (p[i + 1] < 0.01 && p[i + 4] < 0.01 && p[i + 7] < 0.01) continue; keep.push(...p.slice(i, i + 9)); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
  return out;
}
export const shapes = {
  box: () => base('box', openBox),
  cyl: (seg = 8) => base('cyl' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1).translate(0, 0.5, 0)),
  tube: (seg = 8) => base('tube' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1, true).translate(0, 0.5, 0)),
  cone: (seg = 8) => base('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg, 1).translate(0, 0.5, 0)),
  frustum: (top, seg = 8) => base('fr' + top + seg, () => new THREE.CylinderGeometry(top, 1, 1, seg, 1).translate(0, 0.5, 0)),
  dome: (seg = 12, rings = 4) => base('dome' + seg + rings, () => new THREE.SphereGeometry(1, seg, rings, 0, Math.PI * 2, 0, Math.PI / 2)),
  sphere: (seg = 8, rings = 6) => base('sph' + seg + rings, () => new THREE.SphereGeometry(1, seg, rings)),
  ico: (detail = 0) => base('ico' + detail, () => new THREE.IcosahedronGeometry(1, detail)),
  half: (seg = 10, rings = 4) => base('half' + seg + rings, () => new THREE.SphereGeometry(1, seg, rings, 0, Math.PI, 0, Math.PI / 2)),
  quarter: (seg = 6, rings = 4) => base('q' + seg + rings, () => new THREE.SphereGeometry(1, seg, rings, -Math.PI / 2, Math.PI, 0, Math.PI / 2))
};

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
// Indexed shapes are expanded to plain triangles once.
const flats = new WeakMap();
function flat(geo) { if (!geo.index) return geo; let f = flats.get(geo); if (!f) { f = geo.toNonIndexed(); flats.set(geo, f); } return f; }
export class Builder {
  constructor(capacity = 4096) {
    this.n3 = 0;
    this.p = new Float32Array(capacity * 3); this.nrm = new Int8Array(capacity * 3); this.c = new Uint8Array(capacity * 3); this.g = new Uint8Array(capacity);
    this.glow = 0; this.hasGlow = false;
  }
  get count() { return this.n3; }
  reserve(n) {
    if (this.n3 + n <= this.g.length) return;
    let cap = this.g.length; while (cap < this.n3 + n) cap *= 2;
    const grow = (a, k) => { const b = new a.constructor(cap * k); b.set(a); return b; };
    this.p = grow(this.p, 3); this.nrm = grow(this.nrm, 3); this.c = grow(this.c, 3); this.g = grow(this.g, 1);
  }
  // Window panes that light up at night carry a glow value (0..1).
  lit(value, fn) { const old = this.glow; this.glow = value; if (value) this.hasGlow = true; fn(this); this.glow = old; return this; }
  // Appends triangles from a flat position array and gives each its face normal.
  push(pos, count, r, g, b, tint) {
    this.reserve(count);
    const P = this.p, N = this.nrm, C = this.c, G = this.g, start = this.n3, gl = Math.round(this.glow * 255);
    P.set(pos.subarray ? pos.subarray(0, count * 3) : pos.slice(0, count * 3), start * 3);
    for (let i = start; i < start + count; i += 3) {
      const o = i * 3;
      const ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1;
      nx = Math.round(nx / l * 127); ny = Math.round(ny / l * 127); nz = Math.round(nz / l * 127);
      for (let k = 0; k < 3; k++) { N[o + k * 3] = nx; N[o + k * 3 + 1] = ny; N[o + k * 3 + 2] = nz; }
    }
    for (let i = start; i < start + count; i++) {
      const t = tint ? tint(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) : 1;
      C[i * 3] = Math.min(255, r * t * 255 + 0.5); C[i * 3 + 1] = Math.min(255, g * t * 255 + 0.5); C[i * 3 + 2] = Math.min(255, b * t * 255 + 0.5); G[i] = gl;
    }
    this.n3 += count;
  }
  // Adds a cached base geometry with position, rotation (yaw last) and scale.
  add(geo, x, y, z, sx, sy, sz, hex, ry = 0, rx = 0, rz = 0, tint) {
    geo = flat(geo);
    const pos = geo.attributes.position.array, n = pos.length / 3;
    e.set(rx, ry, rz, 'YXZ'); q.setFromEuler(e);
    const el = m4.compose(v.set(x, y, z), q, s.set(sx, sy, sz)).elements;
    const out = scratch(n * 3);
    for (let i = 0; i < pos.length; i += 3) {
      const px = pos[i], py = pos[i + 1], pz = pos[i + 2];
      out[i] = el[0] * px + el[4] * py + el[8] * pz + el[12];
      out[i + 1] = el[1] * px + el[5] * py + el[9] * pz + el[13];
      out[i + 2] = el[2] * px + el[6] * py + el[10] * pz + el[14];
    }
    color.set(hex);
    this.push(out, n, color.r, color.g, color.b, tint);
    return this;
  }
  tri(a, b, c, hex) {
    const out = scratch(9); out.set(a, 0); out.set(b, 3); out.set(c, 6);
    color.set(hex); this.push(out, 3, color.r, color.g, color.b);
    return this;
  }
  quad(a, b, c, d, hex) { return this.tri(a, b, c, hex).tri(a, c, d, hex); }

  box(x, y, z, w, h, d, hex, ry = 0) { return this.add(shapes.box(), x, y, z, w, h, d, hex, ry); }
  cyl(x, y, z, r, h, hex, seg = 8, ry = 0) { return this.add(shapes.cyl(seg), x, y, z, r, h, r, hex, ry); }
  cone(x, y, z, r, h, hex, seg = 8, ry = 0) { return this.add(shapes.cone(seg), x, y, z, r, h, r, hex, ry); }
  frustum(x, y, z, r, top, h, hex, seg = 8, ry = 0) { return this.add(shapes.frustum(top, seg), x, y, z, r, h, r, hex, ry); }
  dome(x, y, z, r, hex, h = r, seg = 12, rings = 4) { return this.add(shapes.dome(seg, rings), x, y, z, r, h, r, hex); }
  sphere(x, y, z, r, hex, seg = 8, rings = 6) { return this.add(shapes.sphere(seg, rings), x, y, z, r, r, r, hex); }
  // A half dome: its round back faces -x before the rotation `ry`.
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
  // A flat panel standing on a wall, for doors and windows (optionally pointed). Faces +z at ry = 0.
  panel(x, y, z, w, h, hex, ry = 0, pointed = false) {
    if (w <= 0 || h <= 0) return this;
    const c = Math.cos(ry), sn = Math.sin(ry);
    const P = (px, py) => [x + px * c, y + py, z - px * sn];
    const hw = w / 2, top = pointed ? h * 0.74 : h;
    this.quad(P(-hw, 0), P(hw, 0), P(hw, top), P(-hw, top), hex);
    if (pointed) this.tri(P(-hw, top), P(hw, top), P(0, h), hex);
    return this;
  }
  // The crescent finial (alem) on domes and minarets.
  alem(x, y, z, size, hex = '#d9b45a') {
    this.cyl(x, y, z, size * 0.08, size * 0.9, hex, 4);
    this.add(shapes.sphere(6, 4), x, y + size * 0.55, z, size * 0.16, size * 0.16, size * 0.16, hex);
    this.add(shapes.sphere(6, 4), x, y + size * 1.0, z, size * 0.2, size * 0.26, size * 0.06, hex);
    return this;
  }
  geometry() {
    const n = this.n3, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm.slice(0, n * 3), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, n * 3), 3, true));
    if (this.hasGlow) g.setAttribute('glow', new THREE.BufferAttribute(this.g.slice(0, n), 1, true));
    g.computeBoundingSphere();
    return g;
  }
  mesh(material) { return new THREE.Mesh(this.geometry(), material); }
}
let scr = new Float32Array(4096);
function scratch(n) { if (scr.length < n) scr = new Float32Array(n * 2); return scr; }

export function lit(opts = {}) { return new THREE.MeshLambertMaterial({ vertexColors: true, ...opts }); }

// Deterministic pseudo-random numbers for placement.
export function rand(seed) {
  let n = seed >>> 0 || 1;
  return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
}
export function shade(hex, f) { color.set(hex); return '#' + color.multiplyScalar(f).getHexString(); }
export function mix(a, b, t) { const c1 = new THREE.Color(a), c2 = new THREE.Color(b); return '#' + c1.lerp(c2, t).getHexString(); }
