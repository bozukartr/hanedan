// Trees, flower beds, the city's houses and the lights that come on at night. All instanced.
import * as THREE from 'three';
import { Builder, rand } from './geometry.js';
import { heightAt, coast, polyDist } from './terrain.js';
import { houseGeometries } from './architecture.js';
import { courts, roads, landmarks, plots, nodes, edges, PLATEAU, land, plazas } from './layout.js';

function geoFrom(builder) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(builder.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(builder.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(builder.c, 3));
  return g;
}
const cypressGeo = () => { const b = new Builder(); b.cyl(0, 0, 0, 0.25, 1.4, '#5b4331', 5); b.cone(0, 0.9, 0, 1.15, 4.6, '#ffffff', 7); b.cone(0, 3.6, 0, 0.8, 4.2, '#ffffff', 7); b.cone(0, 6.4, 0, 0.45, 2.8, '#ffffff', 6); return geoFrom(b); };
const trunkGeo = () => { const b = new Builder(); b.frustum(0, 0, 0, 0.5, 0.55, 3.6, '#6b543f', 6); b.add(shapesBranch(), 0, 3.2, 0, 1, 1, 1, '#6b543f', 0.4, 0.5); b.add(shapesBranch(), 0, 3.0, 0, 1, 1, 1, '#6b543f', 2.6, -0.55); b.add(shapesBranch(), 0, 3.4, 0, 0.8, 0.9, 0.8, '#6b543f', 4.3, 0.45); return geoFrom(b); };
let branch, icoGeo;
const ico = () => icoGeo || (icoGeo = new THREE.IcosahedronGeometry(1, 0));
function shapesBranch() { if (!branch) branch = new THREE.CylinderGeometry(0.12, 0.22, 3, 5).translate(0, 1.5, 0).toNonIndexed(); return branch; }
const canopyGeo = () => { const b = new Builder(); for (const [x, y, z, r] of [[0, 5.4, 0, 2.6], [1.5, 4.6, 0.6, 1.9], [-1.4, 4.8, -0.5, 2], [0.3, 4.4, -1.5, 1.8], [-0.4, 6.6, 0.4, 1.7]]) b.add(ico(), x, y, z, r, r * 0.86, r, '#ffffff'); return geoFrom(b); };

const SEASON = {
  plane: ['#7ea54c', '#58803f', '#c9822f', null],
  erguvan: ['#c25d9e', '#6a8f45', '#d6a13a', null],
  fruit: ['#f2e4ea', '#6c9246', '#b98d3d', null]
};

function farFromEdges(x, z, d) {
  for (const [a, b] of edges) {
    const [ax, az] = nodes[a], [bx, bz] = nodes[b];
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < d) return false;
  }
  return true;
}
const inRect = (r, x, z, pad = 0) => x >= r[0] - pad && x <= r[2] + pad && z >= r[1] - pad && z <= r[3] + pad;
const roadDist = (x, z) => Math.min(...roads.map(r => polyDist(r, x, z, false)));
function clearOfMonuments(x, z, pad = 6) {
  for (const p of plazas) if (inRect(p, x, z, pad * 0.5)) return false;
  for (const m of Object.values(landmarks)) {
    if (m.rect && inRect(m.rect, x, z, pad)) return false;
    if (m.r && Math.hypot(x - m.x, z - m.z) < m.r + pad) return false;
  }
  for (const p of Object.values(plots)) {
    if (p.rect && inRect(p.rect, x, z, pad)) return false;
    if (p.r && Math.hypot(x - p.x, z - p.z) < p.r + pad) return false;
  }
  return true;
}
// The palace interior is placed by hand; elsewhere trees grow where nothing else stands.
function palaceTrees() {
  const list = [];
  for (let x = 32; x <= 86; x += 6.5) for (const z of [2.6, 17.4]) if (Math.abs(x - 58) > 4) list.push(['cypress', x, z]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; list.push(['cypress', 58 + Math.cos(a) * 14, 34 + Math.sin(a) * 6]); }
  for (const [x, z] of [[-40, -6], [-48, 28], [-30, 22], [-14, 40], [-2, -10], [8, 30], [-46, 60], [6, 56], [-10, -36], [-50, -32]]) list.push(['plane', x, z]);
  for (const [x, z] of [[108, 42], [150, 30], [134, -16], [146, 30], [110, -8]]) list.push(['plane', x, z]);
  for (let z = -40; z <= 46; z += 7) for (const x of [166, 188]) list.push(['cypress', x, z]);
  for (let x = 108; x <= 164; x += 7) list.push(['cypress', x, -56], ['cypress', x, -94]);
  for (const [x, z] of [[112, -66], [118, -84], [150, -66], [156, -82], [146, -74], [114, -76]]) list.push(['erguvan', x, z]);
  for (const [x, z] of [[62, -62], [86, -80], [70, -86]]) list.push(['fruit', x, z]);
  return list.filter(([, x, z]) => farFromEdges(x, z, 3.2));
}

export function buildNature(scene) {
  const r = rand(1520);
  const trees = { cypress: [], plane: [], erguvan: [], fruit: [] };
  for (const [k, x, z] of palaceTrees()) trees[k].push([x, heightAt(x, z), z, 0.9 + r() * 0.3]);
  // Gülhane and the palace slopes.
  for (let i = 0; i < 520; i++) {
    const x = -70 + r() * 290, z = -170 + r() * 360, d = coast(x, z);
    if (d < 6 || d > 60) continue;
    const pm = x > -64 && heightAt(x, z) > PLATEAU - 0.5;
    if (pm) continue;
    if (x < -60 && !inRect(courts.gulhane, x, z, 10)) continue;
    if (!farFromEdges(x, z, 4) || Math.hypot(x + 4, z + 112) < 16) continue;
    trees[r() < 0.45 ? 'cypress' : r() < 0.7 ? 'plane' : 'erguvan'].push([x, heightAt(x, z), z, 0.85 + r() * 0.45]);
  }
  // City squares, gardens and graveyards, and the cypress forest of Üsküdar.
  for (let i = 0; i < 1600; i++) {
    const x = -1000 + r() * 1850, z = -700 + r() * 1250, d = coast(x, z);
    if (d < 9) continue;
    const palace = x > -72 && x < 230 && z > -170 && z < 200 && d > 0;
    if (palace || !clearOfMonuments(x, z, 4) || roadDist(x, z) < 6) continue;
    const graveyard = Math.hypot(x - 640, z + 210) < 95;
    const shore = x > 440 && d < 45;
    if (!graveyard && r() > 0.32) continue;
    trees[graveyard ? 'cypress' : shore ? (r() < 0.6 ? 'erguvan' : 'plane') : r() < 0.4 ? 'cypress' : r() < 0.8 ? 'plane' : 'fruit'].push([x, heightAt(x, z), z, 0.8 + r() * 0.6]);
  }
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const make = (geo, list, color) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach(([x, y, z, s], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (x * 7.1 + z * 3.3) % 6.28);
      mtx.compose(new THREE.Vector3(x, y - 0.2, z), q, new THREE.Vector3(s, s * (0.9 + ((x * 13 + z) % 1 + 1) % 1 * 0.25), s));
      m.setMatrixAt(i, mtx);
      m.setColorAt(i, c.set(color));
    });
    m.count = list.length;
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const cypress = make(cypressGeo(), trees.cypress, '#2e4d38');
  const trunks = make(trunkGeo(), [...trees.plane, ...trees.erguvan.map(t => [t[0], t[1], t[2], t[3] * 0.7]), ...trees.fruit.map(t => [t[0], t[1], t[2], t[3] * 0.65])], '#ffffff');
  const canopies = {
    plane: make(canopyGeo(), trees.plane, SEASON.plane[0]),
    erguvan: make(canopyGeo(), trees.erguvan.map(t => [t[0], t[1], t[2], t[3] * 0.7]), SEASON.erguvan[0]),
    fruit: make(canopyGeo(), trees.fruit.map(t => [t[0], t[1], t[2], t[3] * 0.65]), SEASON.fruit[0])
  };
  void trunks;
  // Flower beds in the privy garden, the terraces and the harem court.
  const beds = [[110, -66, 12, 6], [110, -82, 12, 6], [142, -66, 10, 5], [150, -84, 10, 5], [166, 20, 10, 4], [166, 40, 10, 4], [180, 26, 6, 10], [64, -64, 8, 4]];
  const fl = [];
  for (const [bx, bz, w, d] of beds) for (let i = 0; i < w * d * 1.6; i++) fl.push([bx - w / 2 + r() * w, bz - d / 2 + r() * d, r()]);
  const flowerGeo = new THREE.ConeGeometry(0.32, 0.8, 5).rotateX(Math.PI).translate(0, 1.0, 0).toNonIndexed();
  const flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshLambertMaterial(), fl.length);
  const mtx = new THREE.Matrix4();
  fl.forEach(([x, z], i) => { mtx.makeTranslation(x, heightAt(x, z) - 0.1, z); flowers.setMatrixAt(i, mtx); });
  const bedMesh = new Builder();
  for (const [bx, bz, w, d] of beds) bedMesh.box(bx, heightAt(bx, bz) - 0.3, bz, w + 1, 0.5, d + 1, '#6b5a43');
  const bedsObj = bedMesh.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
  bedsObj.receiveShadow = true;
  group.add(flowers, bedsObj);
  const flowerColors = [['#d8343a', '#f2c230', '#f4efe6', '#b23a7a', '#e8662b'], ['#c8304a', '#e8a0b0', '#f4efe6', '#d65a6a'], ['#b0663a', '#c89a3a'], ['#ffffff']];
  group.userData.season = season => {
    const c = new THREE.Color(), white = new THREE.Color('#eef2f4');
    for (const [kind, mesh] of Object.entries(canopies)) {
      const hex = SEASON[kind][season];
      mesh.visible = !!hex;
      if (hex) { for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, c.set(hex).multiplyScalar(0.9 + ((i * 37) % 10) / 45)); mesh.instanceColor.needsUpdate = true; }
    }
    for (let i = 0; i < cypress.count; i++) cypress.setColorAt(i, c.set('#2e4d38').lerp(white, season === 3 ? 0.42 : 0).multiplyScalar(0.92 + ((i * 17) % 10) / 60));
    cypress.instanceColor.needsUpdate = true;
    flowers.visible = season < 3;
    const pal = flowerColors[season];
    for (let i = 0; i < fl.length; i++) {
      const show = season === 2 ? fl[i][2] < 0.25 : true;
      flowers.setColorAt(i, c.set(pal[Math.floor(fl[i][2] * pal.length) % pal.length]));
      mtx.makeScale(show ? 1 : 0.001, show ? 1 : 0.001, show ? 1 : 0.001).setPosition(fl[i][0], heightAt(fl[i][0], fl[i][1]) - 0.1, fl[i][1]);
      flowers.setMatrixAt(i, mtx);
    }
    flowers.instanceMatrix.needsUpdate = true; flowers.instanceColor.needsUpdate = true;
  };
  scene.add(group);
  return group;
}

const WALLS = ['#efe5d3', '#e8d6b8', '#e2c6a2', '#d4b28c', '#c99a72', '#b8835f', '#9c6a4d', '#8a5a42', '#e9dcc9', '#d9c6a6'];
const ROOFS = ['#b35a3b', '#a9523a', '#bf6a45', '#9e4b35', '#b8664a'];
export function buildHouses(scene) {
  const r = rand(1453), list = [];
  const cell = 12, grid = new Map();
  const key = (cx, cz) => cx + ',' + cz;
  const crowded = (x, z, rad) => {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const h of grid.get(key(cx + i, cz + j)) || []) if (Math.hypot(h.x - x, h.z - z) < rad + h.rad) return true;
    return false;
  };
  const try_ = (x, z, galata) => {
    const d = coast(x, z);
    if (d < 9) return;
    if (x > -74 && x < 230 && z > -175 && z < 200 && d > 0 && z > -170) return; // palace grounds
    if (!clearOfMonuments(x, z, 5)) return;
    const rd = roadDist(x, z);
    if (rd < 6.5) return;
    if (Math.hypot(x - 640, z + 210) < 95) return;
    const w = 6 + r() * 4.5, dpt = 6 + r() * 3.5, h = 5 + r() * 3.6, rad = Math.max(w, dpt) * 0.62;
    if (crowded(x, z, rad)) return;
    // Face the nearest street when one is close, otherwise follow a loose grid.
    let ry = Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.25;
    if (rd < 20) {
      let best = null, bd = Infinity;
      for (const road of roads) for (let i = 0; i < road.length - 1; i++) {
        const [ax, az] = road[i], [bx, bz] = road[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), px = ax + t * dx, pz = az + t * dz, dd = Math.hypot(x - px, z - pz);
        if (dd < bd) { bd = dd; best = [px, pz]; }
      }
      ry = Math.atan2(best[0] - x, best[1] - z);
    }
    const h0 = { x, z, w, d: dpt, h, ry, rad, y: heightAt(x, z), wall: WALLS[Math.floor(r() * (galata ? 4 : WALLS.length))], roof: ROOFS[Math.floor(r() * ROOFS.length)], bay: r() < 0.55 };
    list.push(h0);
    const k = key(Math.floor(x / cell), Math.floor(z / cell));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(h0);
  };
  for (let i = 0; i < 16000 && list.length < 1500; i++) {
    const zone = r();
    if (zone < 0.62) try_(-1000 + r() * 930, -185 + r() * 440, false);
    else if (zone < 0.82) try_(-300 + r() * 520, -560 + r() * 260, true);
    else try_(455 + r() * 330, -420 + r() * 820, false);
  }
  const { body, roof, bay } = houseGeometries();
  const shadeBody = geo => { const p = geo.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = 0.62 + 0.38 * Math.min(1, Math.max(0, p.getY(i) * 1.6)); col.set([k, k, k], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); };
  shadeBody(body); shadeBody(bay);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const bodies = new THREE.InstancedMesh(body, mat, list.length);
  const roofs = new THREE.InstancedMesh(roof, new THREE.MeshLambertMaterial(), list.length);
  const bays = new THREE.InstancedMesh(bay, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  list.forEach((h, i) => {
    q.setFromAxisAngle(up, h.ry);
    m.compose(new THREE.Vector3(h.x, h.y - 2.2, h.z), q, new THREE.Vector3(h.w, h.h + 2.2, h.d));
    bodies.setMatrixAt(i, m); bodies.setColorAt(i, c.set(h.wall));
    m.compose(new THREE.Vector3(h.x, h.y + h.h, h.z), q, new THREE.Vector3(h.w, Math.min(h.w, h.d) * 0.9, h.d));
    roofs.setMatrixAt(i, m); roofs.setColorAt(i, c.set(h.roof));
    const s = h.bay ? 1 : 0.0001;
    m.compose(new THREE.Vector3(h.x, h.y, h.z), q, new THREE.Vector3(h.w * s, h.h * s, h.d * s));
    bays.setMatrixAt(i, m); bays.setColorAt(i, c.set(h.wall).multiplyScalar(0.86));
  });
  for (const mesh of [bodies, roofs, bays]) { mesh.castShadow = true; mesh.receiveShadow = true; }
  const group = new THREE.Group();
  group.add(bodies, roofs, bays);
  // Lamplight in the windows after dark.
  const lights = new Float32Array(list.length * 3);
  list.forEach((h, i) => lights.set([h.x + Math.sin(h.ry) * (h.d / 2 + 0.3), h.y + h.h * 0.55, h.z + Math.cos(h.ry) * (h.d / 2 + 0.3)], i * 3));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lights, 3));
  const lamp = new THREE.Points(lg, new THREE.PointsMaterial({ color: '#ffc46b', size: 2.2, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false }));
  group.add(lamp);
  group.userData = {
    houses: list,
    season: season => {
      for (let i = 0; i < list.length; i++) roofs.setColorAt(i, season === 3 ? c.set('#eef1f3').multiplyScalar(0.94 + (i % 7) / 100) : c.set(list[i].roof));
      roofs.instanceColor.needsUpdate = true;
    },
    night: k => { lamp.material.opacity = k; lamp.visible = k > 0.02; }
  };
  scene.add(group);
  return group;
}
export { land };
