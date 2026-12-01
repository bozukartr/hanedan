// Ground and sea. Heights come from the signed distance to the coastline, the city hills and the
// palace plateau; the water shader reads the same field to find shallows and surf.
import * as THREE from 'three';
import { land, islets, hills, plateau, courts, roads, PLATEAU, landmarks, plots } from './layout.js';

const polys = Object.values(land);
function inside(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}
export function polyDist(poly, x, z, closed = true) {
  let d = Infinity;
  const n = closed ? poly.length : poly.length - 1;
  for (let i = 0; i < n; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; d = Math.min(d, segDist(x, z, ax, az, bx, bz)); }
  return d;
}
// Positive on land, negative at sea.
export function coast(x, z) {
  let d = Infinity, on = false;
  for (const p of polys) { d = Math.min(d, polyDist(p, x, z)); if (inside(p, x, z)) on = true; }
  for (const i of islets) { const r = Math.hypot(x - i.x, z - i.z) - i.r; if (r < 0) on = true; d = Math.min(d, Math.abs(r)); }
  return on ? d : -d;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function noise(x, z) {
  return Math.sin(x * 0.013 + Math.sin(z * 0.009) * 1.7) * 0.5 + Math.sin(z * 0.017 - x * 0.006) * 0.35 + Math.sin((x + z) * 0.031) * 0.15;
}
export function plateauMask(x, z) {
  const d = polyDist(plateau, x, z);
  return inside(plateau, x, z) ? smooth(0, 14, d) : 0;
}
export function heightAt(x, z) {
  const d = coast(x, z);
  if (d < 0) return -1.2 - smooth(0, 70, -d) * 14;
  let h = 10.5 + noise(x, z) * 2.2;
  for (const k of hills) { const r = Math.hypot(x - k.x, z - k.z) / k.r; if (r < 1.6) h += k.h * Math.exp(-r * r * 2.2); }
  const ramp = smooth(0, 42, d);
  h = 0.6 + (h - 0.6) * ramp;
  const m = plateauMask(x, z);
  return h * (1 - m) + PLATEAU * m;
}

export const GROUND = {
  0: { grass: '#6f9a48', lawn: '#79a84f', earth: '#a98d66', path: '#d8cbb0', sand: '#d6c49a', rock: '#9b927f', court: '#cfc2a6', snow: 0 },
  1: { grass: '#8f9b4c', lawn: '#7c9e4b', earth: '#b39467', path: '#ddd0b4', sand: '#ddcb9d', rock: '#a09683', court: '#d6c9ad', snow: 0 },
  2: { grass: '#9a8a4a', lawn: '#82924c', earth: '#a5845e', path: '#d3c5a9', sand: '#d2bf95', rock: '#968b78', court: '#cbbfa6', snow: 0 },
  3: { grass: '#a7ad9e', lawn: '#b9c0b4', earth: '#a99a86', path: '#e4e6e6', sand: '#cfc6b2', rock: '#8f8a82', court: '#e8ebec', snow: 1 }
};
const inRect = (r, x, z, pad = 0) => x >= r[0] - pad && x <= r[2] + pad && z >= r[1] - pad && z <= r[3] + pad;
function roadDist(x, z) { let d = Infinity; for (const r of roads) d = Math.min(d, polyDist(r, x, z, false)); return d; }

// Ground categories decide the colour of each terrain vertex.
function category(x, z, h, d) {
  if (d < 0) return 'sea';
  if (d < 7 || h < 1.6) return 'sand';
  const pm = plateauMask(x, z);
  if (pm > 0.5) {
    if (inRect(courts.hasbahce, x, z) || inRect(courts.fourth, x, z) || inRect(courts.harem, x, z, -10)) return 'lawn';
    if (inRect(courts.second, x, z) || inRect(courts.third, x, z)) {
      const path = Math.abs(z - 10) < 3.2 || Math.abs(Math.abs(x - 59) - Math.abs(z - 10) * 0.9) < 2 && inRect(courts.second, x, z);
      return path ? 'path' : 'lawn';
    }
    if (inRect(courts.first, x, z)) return Math.abs(z - 10) < 4 ? 'path' : 'grass';
    return 'lawn';
  }
  if (inRect(courts.gulhane, x, z, 20)) return 'grass';
  const a = landmarks.atmeydani.rect;
  if (inRect(a, x, z)) return 'path';
  for (const p of Object.values(plots)) if (p.r && Math.hypot(x - p.x, z - p.z) < p.r * 0.8) return 'earth';
  if (roadDist(x, z) < 4.5) return 'path';
  if (x > 440) return (noise(x * 1.2, z * 1.2) > 0.1) ? 'grass' : 'earth';
  return noise(x * 0.9, z * 0.9) > 0.55 ? 'grass' : 'earth';
}

const grid = {};
// Bilinear lookup in the terrain grid; much cheaper than heightAt for bulk work.
export function groundFast(x, z) {
  if (!grid.data) return heightAt(x, z);
  const fx = Math.max(0, Math.min(grid.nx - 1.001, (x - grid.x0) / grid.cx)), fz = Math.max(0, Math.min(grid.nz - 1.001, (z - grid.z0) / grid.cz));
  const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, d = grid.data, n = grid.nx;
  const a = d[iz * n + ix], b = d[iz * n + ix + 1], c = d[(iz + 1) * n + ix], e = d[(iz + 1) * n + ix + 1];
  return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + e * tx) * tz;
}
// Darken surfaces close to the ground so buildings sit in the landscape.
export function occlude(geometry, reach = 7, floor = 0.66) {
  const p = geometry.attributes.position, col = geometry.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) - Math.max(0, groundFast(p.getX(i), p.getZ(i)));
    const t = Math.max(0, Math.min(1, y / reach)), k = floor + (1 - floor) * t * t * (3 - 2 * t);
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
  col.needsUpdate = true;
}
export function buildTerrain() {
  const sx = 230, sz = 190, x0 = -1060, x1 = 900, z0 = -900, z1 = 700;
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, sx, sz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = geo.attributes.position;
  const cats = new Array(pos.count), shadeK = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), d = coast(x, z), h = heightAt(x, z);
    pos.setY(i, h);
    cats[i] = category(x, z, h, d);
    shadeK[i] = 0.9 + 0.08 * noise(x * 3.1, z * 3.3) + 0.04 * Math.sin(x * 0.9) * Math.sin(z * 0.8);
  }
  grid.data = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) grid.data[i] = pos.getY(i);
  Object.assign(grid, { x0, z0, nx: sx + 1, nz: sz + 1, cx: (x1 - x0) / sx, cz: (z1 - z0) / sz });
  geo.computeVertexNormals();
  const flat = geo.toNonIndexed();
  // Remember the category of each corner so the ground can be repainted for every season.
  const idx = geo.index.array, catsFlat = [], kFlat = new Float32Array(idx.length);
  for (let i = 0; i < idx.length; i++) { catsFlat.push(cats[idx[i]]); kFlat[i] = shadeK[idx[i]]; }
  flat.computeVertexNormals();
  flat.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(idx.length * 3), 3));
  const mesh = new THREE.Mesh(flat, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true;
  mesh.userData.paint = season => paintGround(flat, catsFlat, kFlat, season);
  mesh.userData.paint(2);
  return mesh;
}
const tmp = new THREE.Color();
function paintGround(geo, cats, k, season) {
  const g = GROUND[season], col = geo.attributes.color, pos = geo.attributes.position;
  const sea = new THREE.Color('#5d6b5f');
  for (let i = 0; i < cats.length; i++) {
    const c = cats[i];
    if (c === 'sea') tmp.copy(sea).lerp(tmp.set(g.sand), Math.max(0, 1 + pos.getY(i) / 6));
    else tmp.set(g[c]);
    if (g.snow && c !== 'sea' && c !== 'sand' && pos.getY(i) > 2) tmp.lerp(tmp.clone().set('#f1f4f6'), 0.55 + 0.35 * (k[i] - 0.93) / 0.07);
    tmp.multiplyScalar(k[i]);
    col.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  col.needsUpdate = true;
}

// The sea: gentle waves, depth-tinted colour, surf at the shore and the sun's glitter.
export function buildWater() {
  // Cells are small near the city and grow towards the horizon.
  const n = 150, size = 2400, half = size / 2, warp = u => half * (0.55 * u + 0.45 * u * u * u);
  const geo = new THREE.PlaneGeometry(size, size, n, n);
  const pos = geo.attributes.position, depth = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) pos.setXY(i, warp(pos.getX(i) / half), warp(pos.getY(i) / half));
  geo.rotateX(-Math.PI / 2).translate(-80, 0, -150);
  for (let i = 0; i < pos.count; i++) depth[i] = Math.max(0, -heightAt(pos.getX(i), pos.getZ(i)));
  geo.setAttribute('depth', new THREE.BufferAttribute(depth, 1));
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    time: { value: 0 }, deep: { value: new THREE.Color('#1d5872') }, shallow: { value: new THREE.Color('#4fa6a3') },
    sky: { value: new THREE.Color('#bcd6e2') }, sunColor: { value: new THREE.Color('#fff1d6') }, sunDir: { value: new THREE.Vector3(0.4, 0.6, -0.5) },
    foam: { value: 1 }, gloss: { value: 1 }
  }]);
  const mat = new THREE.ShaderMaterial({
    uniforms, fog: true, transparent: false,
    vertexShader: `
      attribute float depth; uniform float time; varying float vDepth; varying vec3 vWorld; varying vec3 vNormal;
      #include <fog_pars_vertex>
      void main(){
        vec3 p = position; vDepth = depth;
        float k = clamp(depth/3.0, 0.0, 1.0);
        float w1 = sin(p.x*0.045 + time*0.9) * 0.22, w2 = sin(p.z*0.06 - time*1.15 + p.x*0.01) * 0.18;
        p.y += (w1 + w2) * k;
        vNormal = normalize(vec3(-cos(p.x*0.045 + time*0.9)*0.01*k, 1.0, -cos(p.z*0.06 - time*1.15)*0.011*k));
        vec4 wp = modelMatrix * vec4(p, 1.0); vWorld = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 deep, shallow, sky, sunColor, sunDir; uniform float time, foam, gloss;
      varying float vDepth; varying vec3 vWorld; varying vec3 vNormal;
      #include <fog_pars_fragment>
      void main(){
        vec3 n = normalize(vNormal + vec3(sin(vWorld.x*0.31+time*1.7)*0.03, 0.0, cos(vWorld.z*0.27-time*1.3)*0.03));
        vec3 view = normalize(cameraPosition - vWorld);
        float shallowK = 1.0 - smoothstep(0.0, 9.0, vDepth);
        vec3 col = mix(deep, shallow, shallowK);
        float fres = pow(1.0 - max(dot(view, n), 0.0), 3.0);
        col = mix(col, sky, fres * 0.55);
        vec3 h = normalize(normalize(sunDir) + view);
        float spec = pow(max(dot(n, h), 0.0), 180.0) * gloss;
        col += sunColor * spec * 1.4;
        float band = smoothstep(1.6, 0.0, vDepth);
        float ripple = 0.5 + 0.5 * sin(vDepth * 9.0 - time * 2.4);
        col = mix(col, vec3(0.97, 0.98, 0.96), band * (0.35 + 0.45 * ripple) * foam);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = false;
  // A far skirt carries the sea to the horizon without extra vertices.
  const skirt = new THREE.Mesh(new THREE.RingGeometry(1150, 5200, 48, 1).rotateX(-Math.PI / 2).translate(-80, -0.05, -150), new THREE.MeshBasicMaterial({ color: '#1d5872', fog: true }));
  mesh.add(skirt);
  mesh.userData.skirt = skirt;
  return mesh;
}
