// The open world: terrain, streets, buildings, landmarks, trees, water, sky and light, and the
// questions the game asks of it (how high is the ground here, can I walk there, what blocks the view).
import * as THREE from '../three.js';
import { Builder, rand, shapes } from './geometry.js';
import { Terrain, BOUNDS, PIERS, ISLETS, EXCLUDE, pointInPoly, smooth } from './map.js';
import { Streets } from './streets.js';
import { Grid, LOW } from './grid.js';
import { seaWalls, landWalls, galataWalls, placeLots, placeTrees } from './city.js';
import { house, houseLod, genoese, mescit, hamam, han, fountain, stall, frame } from './models.js';
import * as LM from './landmarks.js';
import { buildSky, lightAt } from './sky.js';

export const CHUNK = 160;
const NOISE = `
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }`;

// Lambert with a little world-space grain (plaster, stone, earth) and windows that glow at night.
function grainMaterial(shared, { strength = 0.2, scale = 0.9, glow = false, map = null, extra = '' } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, map });
  if (map) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = shared.night; sh.uniforms.uGlow = shared.glow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + (glow ? 'attribute float glow; varying float vGlow;' : '') + '\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (glow ? 'vGlow = glow;' : '') + '\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight; uniform vec3 uGlow; varying vec3 vWPos;' + (glow ? 'varying float vGlow;' : '') + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nz = vn(vWPos.xz * ${scale.toFixed(2)} + vWPos.y * 0.61) * 0.55 + vn(vWPos.xz * ${(scale * 3.4).toFixed(2)} + vWPos.yy * 2.3) * 0.45;
        diffuseColor.rgb *= ${(1 - strength / 2).toFixed(3)} + ${strength.toFixed(3)} * nz; ${extra}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (glow ? 'totalEmissiveRadiance += uGlow * vGlow * uNight;' : ''));
  };
  return m;
}

// Cobblestones drawn once on a canvas.
function cobbles() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rand(31);
  g.fillStyle = '#6f675c'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 11; row++) for (let col = 0; col < 11; col++) {
    const x = col * 24 + (row % 2) * 12 + (r() - 0.5) * 5, y = row * 24 + (r() - 0.5) * 5, w = 9 + r() * 3, h = 8 + r() * 3, v = 160 + r() * 70;
    g.fillStyle = `rgb(${v},${v * 0.95},${v * 0.86})`;
    for (const [ox, oy] of [[0, 0], [256, 0], [0, 256], [-256, 0], [0, -256]]) { g.beginPath(); g.ellipse(x + ox, y + oy, w, h, r() * 3, 0, Math.PI * 2); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

class Chunks {
  constructor(size) { this.size = size; this.map = new Map(); }
  get(x, z) {
    const i = Math.floor(x / this.size), j = Math.floor(z / this.size), k = i * 1000 + j;
    let b = this.map.get(k); if (!b) this.map.set(k, b = Object.assign(new Builder(8192), { ci: i, cj: j }));
    return b;
  }
}
// A Builder look-alike that sends each primitive to the chunk under it: the detailed set (near),
// the simple far-away set (far) or both (the great buildings, which make the skyline).
function chunked(near, far) {
  const P = { g: 0, mode: 'near' };
  const sets = () => P.mode === 'both' ? [near, far] : P.mode === 'far' ? [far] : [near];
  const each = (x, z, fn) => { for (const ch of sets()) { const b = ch.get(x, z); b.glow = P.g; if (P.g) b.hasGlow = true; fn(b); } };
  for (const m of ['box', 'cyl', 'cone', 'frustum', 'dome', 'sphere', 'semidome', 'hipRoof', 'panel', 'alem']) P[m] = (x, y, z, ...a) => { each(x, z, b => b[m](x, y, z, ...a)); return P; };
  P.add = (geo, x, y, z, ...a) => { each(x, z, b => b.add(geo, x, y, z, ...a)); return P; };
  P.tri = (a, b, c, hex) => { each(a[0], a[2], k => k.tri(a, b, c, hex)); return P; };
  P.quad = (a, b, c, d, hex) => { each(a[0], a[2], k => k.quad(a, b, c, d, hex)); return P; };
  P.lit = (v, fn) => { const old = P.g; P.g = v; fn(P); P.g = old; return P; };
  P.as = (mode, fn) => { const old = P.mode; P.mode = mode; fn(P); P.mode = old; return P; };
  return P;
}

function tree(B, t, T) {
  const r = rand(t.seed), y = T.height(t.x, t.z) - 0.2, s = t.s;
  const greens = ['#4f7a3a', '#5d8a42', '#46703a', '#678f45', '#577f3c'];
  const g = greens[Math.floor(r() * greens.length)], ico = shapes.ico(0), trunk = shapes.tube(5);
  if (t.kind === 'cypress') {
    B.add(trunk, t.x, y, t.z, 0.22 * s, 1.4 * s, 0.22 * s, '#5a4232');
    B.cone(t.x, y + 0.9 * s, t.z, 1.05 * s, 8.5 * s, '#34522f', 6);
    B.cone(t.x + 0.2, y + 3.5 * s, t.z - 0.1, 0.8 * s, 6.5 * s, '#3c5c33', 5);
  } else if (t.kind === 'plane') {
    B.add(trunk, t.x, y, t.z, 0.5 * s, 4.8 * s, 0.5 * s, '#7d7060');
    for (let i = 0; i < 3; i++) { const a = r() * 6.28, d = 1.6 * s, k = (2.6 + r()) * s; B.add(ico, t.x + Math.cos(a) * d, y + (5.6 + r() * 1.6) * s, t.z + Math.sin(a) * d, k, k * 0.85, k, g, r() * 3); }
  } else if (t.kind === 'fig') {
    B.add(trunk, t.x, y, t.z, 0.3 * s, 1.8 * s, 0.3 * s, '#6b5a48');
    B.add(ico, t.x, y + 2.6 * s, t.z, 2.6 * s, 1.7 * s, 2.6 * s, g, r() * 3);
  } else {
    B.add(trunk, t.x, y, t.z, 0.25 * s, 2 * s, 0.25 * s, '#6b5440');
    B.add(ico, t.x, y + 3 * s, t.z, 1.9 * s, 1.7 * s, 1.9 * s, g, r() * 3);
    if (r() < 0.5) for (let i = 0; i < 3; i++) B.box(t.x + (r() - 0.5) * 2.4 * s, y + (2.4 + r() * 1.3) * s, t.z + (r() - 0.5) * 2.4 * s, 0.2, 0.2, 0.2, r() < 0.5 ? '#c0392b' : '#e67e22');
  }
}
function treeLod(B, t, T) {
  const y = T.height(t.x, t.z) - 0.2, s = t.s;
  if (t.kind === 'cypress') B.cone(t.x, y, t.z, 1.05 * s, 9.5 * s, '#34522f', 5);
  else B.add(shapes.ico(0), t.x, y + (t.kind === 'plane' ? 5 : 2.4) * s, t.z, (t.kind === 'plane' ? 3.8 : 2.1) * s, (t.kind === 'plane' ? 3.2 : 1.8) * s, (t.kind === 'plane' ? 3.8 : 2.1) * s, '#4f7a3a');
}
export class OpenWorld {
  // With `defer`, the caller drives stages() itself and can show progress between the steps.
  constructor(engine, { quality = 'medium', defer = false } = {}) {
    this.engine = engine; this.scene = engine.scene; this.quality = quality;
    if (!defer) for (const step of this.stages()) void step;
  }
  *stages() {
    const times = this.times = {}, mark = (k, t) => { times[k] = Math.round(performance.now() - t); };
    let t = performance.now();
    const T = this.T = new Terrain(4); mark('terrain', t);
    yield 'Sokaklar çiziliyor'; t = performance.now();
    const S = this.streets = new Streets(T); mark('streets', t);
    yield 'Surlar ve camiler yükseliyor'; t = performance.now();
    const G = this.grid = new Grid(1);
    this.walls = seaWalls(T, G); this.landw = landWalls(G); this.galataw = galataWalls(G);
    const ch = new Chunks(CHUNK), chFar = new Chunks(CHUNK), B = chunked(ch, chFar);
    this.spots = {};
    B.as('both', () => {
      LM.palace(B, T, G, this.spots); LM.ayasofya(B, T, G); LM.hippodrome(B, T, G); LM.cemberlitas(B, T, G); LM.bazaar(B, T, G, S);
      LM.beyazit(B, T, G); LM.eskiSaray(B, T, G); LM.galata(B, T, G, this.galataw); LM.shoreWorks(B, T, G);
      LM.seaWallMesh(B, T, this.walls); LM.landWallMesh(B, T, this.landw, G);
    });
    mark('landmarks', t);
    yield 'Mahalleler kuruluyor'; t = performance.now();
    this.lots = placeLots(S, T, G); mark('lots', t); t = performance.now();
    for (const L of this.lots) { if (L.kind === 'genoese') genoese(B, L, T); else if (L.kind === 'mescit') mescit(B, L, T); else if (L.kind === 'hamam') hamam(B, L, T); else if (L.kind === 'han') han(B, L, T); else house(B, L, T); }
    B.as('far', () => { for (const L of this.lots) houseLod(B, L, T); });
    mark('houses', t);
    yield 'Çınarlar ve çeşmeler'; t = performance.now();
    this.props(B);
    this.trees = placeTrees(S, T, G, this.lots);
    for (const tr of this.trees) tree(B, tr, T);
    B.as('far', () => { for (const tr of this.trees) treeLod(B, tr, T); });
    this.links = S.stitch((ax, az, bx, bz) => this.clearLine(ax, az, bx, bz));
    mark('trees', t);
    yield 'Şehir boyanıyor'; t = performance.now();
    // Shared uniforms and materials.
    this.u = { night: { value: 0 }, glow: { value: new THREE.Color('#ffb25a').multiplyScalar(1.15) } };
    this.cityMat = grainMaterial(this.u, { strength: 0.22, scale: 0.9, glow: true });
    this.chunks = []; this.farChunks = [];
    let tris = 0, farTris = 0;
    for (const [map, list, far] of [[ch.map, this.chunks, false], [chFar.map, this.farChunks, true]]) for (const b of map.values()) {
      if (!b.count) continue;
      const m = b.mesh(this.cityMat); m.castShadow = !far && this.quality !== 'low'; m.receiveShadow = true; m.matrixAutoUpdate = false;
      m.userData.c = new THREE.Vector2((b.ci + 0.5) * CHUNK, (b.cj + 0.5) * CHUNK);
      this.scene.add(m); list.push(m);
      if (far) farTris += b.count / 3; else tris += b.count / 3;
    }
    this.tris = Math.round(tris); this.farTris = Math.round(farTris);
    mark('meshes', t);
    yield 'Deniz ve gökyüzü'; t = performance.now();
    this.buildTerrain(); mark('ground', t); t = performance.now();
    this.buildRoads(); mark('roads', t); t = performance.now();
    this.buildWater(); this.buildSky();
    this.platforms = PIERS.map(p => ({ cx: p.x + Math.sin(p.rot) * 11, cz: p.z + Math.cos(p.rot) * 11, w: 4.2, d: 22.5, rot: p.rot, top: 1.2 }));
    for (const i of ISLETS) this.platforms.push({ circle: true, cx: i.x, cz: i.z, r: 16.4, top: 2.6 });
  }

  // ---------- Street furniture ----------
  props(B) {
    const S = this.streets, T = this.T, G = this.grid, r = rand(77);
    this.fountains = [];
    for (const n of S.nodes) {
      if (n.edges.length < 3 || r() > 0.3) continue;
      const widths = n.edges.map(e => S.edges[e].w), wmax = Math.max(...widths);
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2 + 0.39, d = wmax / 2 + 2.4, x = n.x + Math.cos(a) * d, z = n.z + Math.sin(a) * d;
        if (!G.freeCircle(x, z, 1.8) || !S.clearOf(x, z, 0.8) || T.coastDist(x, z) < 6) continue;
        const rot = Math.atan2(n.x - x, n.z - z) + Math.PI;
        fountain(B, x, z, T.height(x, z) - 0.1, rot); G.fillOBB(x, z, 2.6, 1.8, rot, LOW);
        this.fountains.push([x, z]);
        break;
      }
    }
    // Fish and fruit stalls on the Eminönü quay, outside the walls.
    this.stalls = [];
    for (let x = -390; x <= -210; x += 8.5) {
      if (Math.abs(x + 300) < 9) continue;
      let z = -380; for (let k = 0; k < 40 && T.coastDist(x, z) > 6.5; k++) z -= 1;
      if (!G.freeCircle(x, z, 1.6)) continue;
      stall(B, x, z, T.height(x, z), Math.PI, Math.floor(r() * 1e6)); G.fillOBB(x, z, 2.6, 1.4, 0, LOW);
      this.stalls.push([x, z]);
    }
    // Lantern posts along the avenues.
    this.lanterns = [];
    for (const s of S.list) {
      if (s.kind !== 'main' && s.kind !== 'path') continue;
      let acc = 0;
      for (let i = 1; i < s.pts.length; i++) {
        const [ax, az] = s.pts[i - 1], [bx, bz] = s.pts[i], L = Math.hypot(bx - ax, bz - az);
        acc += L; if (acc < 26) continue; acc = 0;
        const nx = -(bz - az) / L, nz = (bx - ax) / L, side = i % 2 ? 1 : -1, x = bx + nx * side * (s.w / 2 + 0.6), z = bz + nz * side * (s.w / 2 + 0.6);
        if (!G.freeCircle(x, z, 0.5) || T.coastDist(x, z) < 3) continue;
        const y = T.height(x, z);
        B.box(x, y, z, 0.16, 3.4, 0.16, '#3a3028'); B.box(x, y + 3.4, z, 0.5, 0.06, 0.5, '#3a3028');
        B.lit(1, b => b.box(x, y + 2.75, z, 0.36, 0.55, 0.36, '#f3d9a0'));
        G.fillCircle(x, z, 0.3, LOW);
        this.lanterns.push([x, y + 3.05, z]);
      }
    }
  }

  // ---------- Ground ----------
  buildTerrain() {
    const T = this.T, step = 4, N = CHUNK / step, mat = grainMaterial(this.u, { strength: 0.34, scale: 0.55, extra: 'diffuseColor.rgb *= 0.92 + 0.16 * vn(vWPos.xz * 0.06);' });
    // Where people live the ground is trodden earth; elsewhere grass and scrub.
    const us = 8, unx = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / us), unz = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / us), urban = new Float32Array(unx * unz);
    for (const L of this.lots) { const ci = Math.floor((L.x - BOUNDS.x0) / us), cj = Math.floor((L.z - BOUNDS.z0) / us); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = (cj + j) * unx + ci + i; if (k >= 0 && k < urban.length) urban[k] = Math.min(1, urban[k] + 0.35 / (1 + Math.abs(i) + Math.abs(j))); } }
    const urb = (x, z) => urban[Math.floor((z - BOUNDS.z0) / us) * unx + Math.floor((x - BOUNDS.x0) / us)] || 0;
    const palace = EXCLUDE.find(e => e.id === 'saray').poly;
    const C = k => new THREE.Color(k), col = { earth: C('#9c8664'), grass: C('#6f8c48'), lush: C('#5f8a3e'), scrub: C('#8b8a5a'), sand: C('#c2ab7f'), shore: C('#b5a37f'), paved: C('#b2a68f'), mud: C('#6d6750') };
    const c = new THREE.Color();
    const colorAt = (x, z, h) => {
      const n = Math.sin(x * 0.031 + z * 0.017) + Math.sin(x * 0.011 - z * 0.023) * 0.8;
      if (h < -0.3) return c.copy(col.mud).lerp(col.shore, Math.max(0, 1 + h / 3));
      const cd = T.coastDist(x, z);
      if (cd < 7 && h < 3) return c.copy(col.shore);
      for (const f of T.flats) {
        const lx = (x - f.cx) * Math.cos(f.rot) - (z - f.cz) * Math.sin(f.rot), lz = (x - f.cx) * Math.sin(f.rot) + (z - f.cz) * Math.cos(f.rot);
        if (Math.abs(lx) < f.w / 2 - 2 && Math.abs(lz) < f.d / 2 - 2) return c.copy(f.id === 'atmeydani' ? col.sand : f.id === 'saray' || f.id === 'alay' ? col.grass : col.paved);
      }
      if (x > -60 && x < 320 && z > -380 && z < 260 && pointInPoly(x, z, palace)) return c.copy(col.lush).lerp(col.grass, 0.5 + n * 0.25);
      const u = Math.min(1, urb(x, z) * 1.6);
      c.copy(n > 0.3 ? col.grass : col.scrub).lerp(col.earth, u);
      return c;
    };
    this.ground = [];
    for (let cx = BOUNDS.x0; cx < BOUNDS.x1; cx += CHUNK) for (let cz = BOUNDS.z0; cz < BOUNDS.z1; cz += CHUNK) {
      const V = (N + 1) * (N + 1), pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), cols = new Uint8Array(V * 3);
      let land = false;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const x = cx + i * step, z = cz + j * step, h = T.height(x, z), k = (j * (N + 1) + i);
        if (h > -3) land = true;
        pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
        const dx = T.height(x + 2, z) - T.height(x - 2, z), dz = T.height(x, z + 2) - T.height(x, z - 2), l = Math.hypot(dx, 4, dz);
        nor[k * 3] = -dx / l; nor[k * 3 + 1] = 4 / l; nor[k * 3 + 2] = -dz / l;
        colorAt(x, z, h); cols[k * 3] = c.r * 255; cols[k * 3 + 1] = c.g * 255; cols[k * 3 + 2] = c.b * 255;
      }
      if (!land) continue;
      const idx = new Uint16Array(N * N * 6);
      let o = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1; idx.set([a, d, b, b, d, e], o); o += 6; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cols, 3, true));
      g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false;
      m.userData.c = new THREE.Vector2(cx + CHUNK / 2, cz + CHUNK / 2);
      this.scene.add(m); this.ground.push(m);
    }
  }
  buildRoads() {
    const T = this.T, tex = cobbles(), mat = grainMaterial(this.u, { strength: 0.12, scale: 0.4, map: tex });
    const tint = { main: new THREE.Color('#e4d8c0'), street: new THREE.Color('#d0c3aa'), alley: new THREE.Color('#bcae96'), bazaar: new THREE.Color('#d6c7aa'), path: new THREE.Color('#ece2cc') };
    const lift = { main: 0.1, street: 0.08, alley: 0.065, bazaar: 0.09, path: 0.11 };
    const parts = new Map();
    const get = (x, z) => { const k = Math.floor(x / CHUNK) * 1000 + Math.floor(z / CHUNK); let p = parts.get(k); if (!p) parts.set(k, p = { pos: [], uv: [], col: [], idx: [], cx: (Math.floor(x / CHUNK) + 0.5) * CHUNK, cz: (Math.floor(z / CHUNK) + 0.5) * CHUNK }); return p; };
    for (const s of this.streets.list) {
      const pts = s.pts, hw = s.w / 2 + (s.kind === 'main' ? 0.6 : 0.25), L = lift[s.kind] ?? 0.08, tc = tint[s.kind] || tint.street;
      let dist = 0;
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 3)), dx = (bx - ax) / len, dz = (bz - az) / len;
        const p = get((ax + bx) / 2, (az + bz) / 2);
        for (let k = 0; k < n; k++) {
          const f0 = k / n, f1 = (k + 1) / n, base = p.pos.length / 3;
          for (const f of [f0, f1]) for (const side of [-1, 1]) {
            const x = ax + (bx - ax) * f - dz * hw * side, z = az + (bz - az) * f + dx * hw * side;
            p.pos.push(x, T.height(x, z) + L, z);
            p.uv.push((side + 1) / 2 * s.w / 3, (dist + len * f) / 3);
            const edge = 0.86;
            p.col.push(tc.r * edge * 255, tc.g * edge * 255, tc.b * edge * 255);
          }
          p.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
        dist += len;
      }
    }
    this.roads = [];
    for (const p of parts.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(p.col), 3, true));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(p.pos.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
      g.setIndex(new THREE.BufferAttribute(p.idx.length > 65535 ? new Uint32Array(p.idx) : new Uint16Array(p.idx), 1));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1;
      m.userData.c = new THREE.Vector2(p.cx, p.cz);
      this.scene.add(m); this.roads.push(m);
    }
  }
  // ---------- Water ----------
  buildWater() {
    const T = this.T, data = new Uint8Array(T.nx * T.nz);
    for (let k = 0; k < data.length; k++) data[k] = Math.max(0, Math.min(255, -T.h[k] * 14));
    const tex = new THREE.DataTexture(data, T.nx, T.nz, THREE.RedFormat, THREE.UnsignedByteType);
    tex.unpackAlignment = 1; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const half = 1300, n = 120, warp = u => half * (0.42 * u + 0.58 * u * u * u);
    const geo = new THREE.PlaneGeometry(half * 2, half * 2, n, n);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXY(i, warp(p.getX(i) / half), warp(p.getY(i) / half));
    geo.rotateX(-Math.PI / 2);
    const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      time: { value: 0 }, depthTex: { value: null }, rect: { value: new THREE.Vector4(BOUNDS.x0, BOUNDS.z0, 1 / (T.nx - 1) / T.step, 1 / (T.nz - 1) / T.step) },
      deep: { value: new THREE.Color('#1d5872') }, shallow: { value: new THREE.Color('#4fa6a3') }, sky: { value: new THREE.Color('#bcd6e2') },
      sunColor: { value: new THREE.Color('#fff1d6') }, sunDir: { value: new THREE.Vector3(0.4, 0.6, -0.5) }
    }]);
    uniforms.depthTex.value = tex;
    const mat = new THREE.ShaderMaterial({
      uniforms, fog: true,
      vertexShader: `uniform float time; uniform sampler2D depthTex; uniform vec4 rect; varying float vDepth; varying vec3 vWorld;
        #include <fog_pars_vertex>
        void main(){
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec2 uv = vec2((wp.x - rect.x) * rect.z, (wp.z - rect.y) * rect.w);
          float d = texture2D(depthTex, uv).r * 255.0 / 14.0;
          vDepth = d;
          float k = clamp(d / 3.0, 0.0, 1.0);
          wp.y += (sin(wp.x * 0.09 + time * 1.2) * 0.14 + sin(wp.z * 0.07 - time * 0.9 + wp.x * 0.02) * 0.11) * k;
          vWorld = wp.xyz;
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform vec3 deep, shallow, sky, sunColor, sunDir; uniform float time; varying float vDepth; varying vec3 vWorld;
        #include <fog_pars_fragment>
        ${NOISE}
        void main(){
          float d = vDepth;
          vec3 base = mix(shallow, deep, smoothstep(0.0, 7.0, d));
          vec2 q = vWorld.xz;
          float n1 = vn(q * 0.3 + vec2(time * 0.3, time * 0.17)), n2 = vn(q * 0.85 - vec2(time * 0.45, -time * 0.28));
          vec3 nrm = normalize(vec3((n1 - 0.5) * 0.4 + (n2 - 0.5) * 0.22, 1.0, (n2 - 0.5) * 0.4 - (n1 - 0.5) * 0.22));
          vec3 V = normalize(cameraPosition - vWorld);
          float fres = pow(1.0 - max(dot(V, nrm), 0.0), 4.0);
          vec3 col = mix(base, sky, 0.12 + fres * 0.62);
          vec3 R = reflect(-V, nrm);
          col += sunColor * pow(max(dot(R, normalize(sunDir)), 0.0), 140.0) * 1.8;
          float foam = smoothstep(1.0, 0.05, d) * (0.5 + 0.5 * sin(time * 1.7 - d * 5.0 + vn(q * 0.5) * 5.0));
          col = mix(col, vec3(0.92, 0.94, 0.93), clamp(foam, 0.0, 1.0) * 0.75);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`
    });
    this.water = new THREE.Mesh(geo, mat);
    this.water.frustumCulled = false;
    this.scene.add(this.water);
  }
  // ---------- Sky and light ----------
  buildSky() {
    const S = this.scene;
    this.sky = buildSky(); this.sky.renderOrder = -10; S.add(this.sky);
    this.hemi = new THREE.HemisphereLight('#d6e6f2', '#857158', 1);
    this.sun = new THREE.DirectionalLight('#fff6e6', 2.6);
    const q = { low: 0, medium: 1024, high: 2048 }[this.quality] || 0;
    this.shadowSize = q === 2048 ? 55 : 40;
    this.sun.castShadow = q > 0;
    if (q) { this.sun.shadow.mapSize.set(q, q); const c = this.sun.shadow.camera; c.left = c.bottom = -this.shadowSize; c.right = c.top = this.shadowSize; c.near = 1; c.far = 400; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.04; }
    S.add(this.hemi, this.sun, this.sun.target);
    this.engine.sun = this.sun;
    S.fog = new THREE.Fog('#cfe4ee', 150, 650);
    const lp = new Float32Array(this.lanterns.flat());
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    this.lanternGlow = new THREE.Points(lg, new THREE.PointsMaterial({ size: 3.2, map: glowSprite(), color: '#ffc070', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    this.lanternGlow.frustumCulled = false;
    S.add(this.lanternGlow);
    this.focus = new THREE.Vector3();
    this.setTime(10, 'clear');
  }
  setDrawDistance(d) { this.drawDist = d; this.scene.fog.far = d; this.scene.fog.near = Math.min(140, d * 0.3); }
  setTime(hour, weather = 'clear') {
    const L = this.L = lightAt(hour, 2, weather);
    const { uniforms, stars, moon } = this.sky.userData;
    uniforms.top.value.copy(L.top); uniforms.hor.value.copy(L.hor); uniforms.sunColor.value.copy(L.sun); uniforms.sunDir.value.copy(L.sunDir); uniforms.glow.value = L.glow;
    stars.material.opacity = L.stars; moon.visible = L.night > 0.3; moon.position.copy(L.sunDir).multiplyScalar(3600); moon.lookAt(0, 0, 0);
    this.hemi.color.copy(L.hs); this.hemi.groundColor.copy(L.hg); this.hemi.intensity = L.hi;
    this.sun.color.copy(L.sun); this.sun.intensity = L.si;
    this.scene.fog.color.copy(L.fog);
    const w = this.water.material.uniforms;
    w.sky.value.copy(L.hor); w.sunColor.value.copy(L.sun).multiplyScalar(Math.min(1, L.si)); w.sunDir.value.copy(L.sunDir);
    w.deep.value.set('#1c5670').lerp(new THREE.Color('#0a1824'), L.night * 0.85);
    w.shallow.value.set('#4aa0a0').lerp(new THREE.Color('#14303e'), L.night * 0.8);
    const glow = Math.max(0, L.night - 0.12) / 0.88;
    this.u.night.value = glow;
    this.lanternGlow.material.opacity = glow;
  }
  // Called every frame with the camera and the point of interest (the player).
  update(dt, camera, focus) {
    this.water.material.uniforms.time.value += dt;
    this.water.position.set(Math.round(camera.position.x / 16) * 16, 0, Math.round(camera.position.z / 16) * 16);
    this.sky.position.copy(camera.position);
    this.sky.scale.setScalar(camera.far * 0.9 / 4200);
    // Keep the shadow box on the player, snapped to texels to avoid shimmer.
    if (this.sun.castShadow) {
      const unit = this.shadowSize * 2 / this.sun.shadow.mapSize.x, fx = Math.round(focus.x / unit) * unit, fz = Math.round(focus.z / unit) * unit;
      this.sun.target.position.set(fx, focus.y, fz);
      this.sun.position.set(fx + this.L.sunDir.x * 200, focus.y + Math.max(0.2, this.L.sunDir.y) * 200, fz + this.L.sunDir.z * 200);
      this.sun.target.updateMatrixWorld();
    }
    // Detailed chunks near the camera, simple ones further out, nothing beyond the fog.
    const cx = camera.position.x, cz = camera.position.z, lim = (this.drawDist || 650) + CHUNK * 0.75, near = this.nearDist || 260;
    for (const list of [this.ground, this.roads]) for (const m of list) m.visible = Math.hypot(m.userData.c.x - cx, m.userData.c.y - cz) < lim;
    for (const m of this.chunks) m.visible = Math.hypot(m.userData.c.x - cx, m.userData.c.y - cz) < near;
    for (const m of this.farChunks) { const d = Math.hypot(m.userData.c.x - cx, m.userData.c.y - cz); m.visible = d >= near && d < lim; }
  }

  // ---------- Questions ----------
  height(x, z) {
    let h = this.T.height(x, z);
    for (const p of this.platforms) {
      if (p.circle) { if (Math.hypot(x - p.cx, z - p.cz) < p.r) h = Math.max(h, p.top); continue; }
      const c = Math.cos(p.rot), s = Math.sin(p.rot), dx = x - p.cx, dz = z - p.cz, lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) < p.w / 2 && Math.abs(lz) < p.d / 2) h = Math.max(h, p.top);
    }
    return h;
  }
  // A circle of radius r can stand here: nothing solid, not in deep water, inside the world.
  walkable(x, z, r = 0.4) {
    if (x < BOUNDS.x0 + 150 || x > BOUNDS.x1 - 60 || z < BOUNDS.z0 + 60 || z > BOUNDS.z1 - 60) return false;
    if (!this.grid.freeCircle(x, z, r)) return false;
    return this.height(x, z) > -0.9;
  }
  // Nothing solid and no deep water along a straight line (for joining street networks).
  clearLine(ax, az, bx, bz, r = 0.45) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.5));
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      if (!this.grid.freeCircle(x, z, r) || this.T.height(x, z) < -0.4) return false;
    }
    return true;
  }
  roofAt(x, z) { const r = this.grid.roofAt(x, z); return r ? this.T.height(x, z) + r : -Infinity; }
  sight(ax, az, bx, bz) { return this.grid.sight(ax, az, bx, bz); }
  // A route along the streets; the last step off the street is kept only if the way to it is open.
  route(fx, fz, tx, tz) {
    const r = this.streets.route(fx, fz, tx, tz);
    if (r.length > 2) { const a = r[r.length - 2], b = r[r.length - 1]; if (!this.clearLine(a[0], a[1], b[0], b[1], 0.3)) r.pop(); }
    return r;
  }
}

let glowTex;
function glowSprite() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}
void frame; void smooth;
