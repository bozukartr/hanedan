// Instanced people and horses. Each figure is a handful of parts (robe, torso, head, arms,
// headgear, props) posed every frame; a whole crowd costs only a few draw calls.
import * as THREE from 'three';
import { Builder } from './geometry.js';

const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); if (b.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); return g; };
const W = '#ffffff';
const PARTS = {
  robe: () => geo(new Builder().frustum(0, 0, 0, 0.56, 0.62, 1.28, W, 8)),
  torso: () => geo(new Builder().frustum(0, 0, 0, 0.34, 0.82, 0.52, W, 8)),
  head: () => geo(new Builder().add(new THREE.IcosahedronGeometry(1, 1), 0, 0, 0, 0.26, 0.29, 0.26, W)),
  arm: () => geo(new Builder().box(0, -0.68, 0, 0.15, 0.7, 0.15, W)),
  hand: () => geo(new Builder().sphere(0, -0.72, 0, 0.09, W, 5, 4)),
  turban: () => geo(new Builder().sphere(0, 0.13, 0, 0.36, '#f6f1e6', 9, 6).cyl(0, 0.26, 0, 0.14, 0.22, '#a2242c', 8).add(new THREE.ConeGeometry(0.05, 0.42, 4).translate(0, 0.21, 0), 0.16, 0.3, 0.22, 1, 1, 1, '#f1e8d0', 0, -0.35).sphere(0.15, 0.27, 0.27, 0.06, '#c02f3a', 5, 4)),
  bigturban: () => geo(new Builder().sphere(0, 0.18, 0, 0.44, '#f8f4ea', 10, 7).cyl(0, 0.38, 0, 0.17, 0.2, '#b3262f', 8).add(new THREE.ConeGeometry(0.06, 0.62, 5).translate(0, 0.31, 0), 0.2, 0.36, 0.28, 1, 1, 1, '#f3ead2', 0, -0.4).add(new THREE.ConeGeometry(0.05, 0.55, 5).translate(0, 0.27, 0), 0.24, 0.34, 0.2, 1, 1, 1, '#2f2b2a', 0, -0.62).sphere(0.2, 0.33, 0.33, 0.08, '#d8b35a', 6, 4)),
  kavuk: () => geo(new Builder().cyl(0, 0, 0, 0.3, 0.62, '#f4efe4', 10).sphere(0, 0.06, 0, 0.32, '#f4efe4', 10, 4).cyl(0, 0.6, 0, 0.2, 0.08, '#8f1f27', 8)),
  bork: () => geo(new Builder().frustum(0, 0, 0, 0.27, 0.21, 0.82, '#f1ece0', 8).box(0, 0.36, -0.28, 0.32, 0.6, 0.06, '#f1ece0').cyl(0, 0, 0, 0.29, 0.12, '#d8b35a', 8)),
  plume: () => geo(new Builder().frustum(0, 0, 0, 0.27, 0.23, 0.6, '#c62f36', 8).add(new THREE.ConeGeometry(0.16, 1.1, 5).translate(0, 0.55, 0), 0, 0.55, -0.1, 1, 1, 1, '#f5efe0', 0, -0.25)),
  cap: () => geo(new Builder().sphere(0, 0.06, 0, 0.29, W, 8, 5)),
  veil: () => geo(new Builder().frustum(0, 0, 0, 0.27, 0.62, 0.55, W, 8).box(0, -0.62, -0.25, 0.46, 1.3, 0.06, W)),
  helmet: () => geo(new Builder().dome(0, 0, 0, 0.3, '#a9b0b6', 0.3, 8, 3).cone(0, 0.28, 0, 0.05, 0.26, '#a9b0b6', 5).cyl(0, -0.02, 0, 0.33, 0.06, '#8f979e', 8)),
  spear: () => geo(new Builder().cyl(0, -1.1, 0, 0.04, 3.6, '#6b4a31', 5).cone(0, 2.5, 0, 0.08, 0.38, '#c9ced2', 4)),
  banner: () => geo(new Builder().cyl(0, -1.1, 0, 0.05, 4.2, '#6b4a31', 5).box(0.5, 2.15, 0, 1.0, 0.75, 0.04, W).sphere(0, 3.1, 0, 0.1, '#d8b35a', 5, 4)),
  bow: () => geo(new Builder().add(new THREE.TorusGeometry(0.55, 0.035, 4, 10, Math.PI * 0.9).rotateZ(Math.PI * 0.55), 0, 0, 0, 1, 1, 1, '#5a3d27')),
  tray: () => geo(new Builder().cyl(0, 0, 0, 0.42, 0.05, '#d8b35a', 10).dome(0, 0.05, 0, 0.26, '#c8c0a8', 0.18, 8, 3))
};
const HORSE = {
  body: () => geo(new Builder().add(new THREE.CapsuleGeometry(0.55, 1.6, 3, 8).rotateX(Math.PI / 2), 0, 0, 0, 1, 1, 1, W)
    .add(new THREE.CylinderGeometry(0.26, 0.38, 1.2, 7).rotateX(-0.75), 0, 0.55, 1.15, 1, 1, 1, W)
    .add(new THREE.BoxGeometry(0.34, 0.36, 0.86).rotateX(0.45), 0, 0.98, 1.68, 1, 1, 1, W)
    .add(new THREE.BoxGeometry(0.1, 0.7, 0.3).rotateX(-0.5), 0, 0.85, 0.9, 1, 1, 1, '#3a2a20')
    .add(new THREE.ConeGeometry(0.16, 1.0, 5).rotateX(-2.4), 0, 0.12, -1.35, 1, 1, 1, '#3a2a20')
    .box(0, 0.42, -0.1, 0.95, 0.12, 0.95, '#a2242c').box(0, 0.5, -0.1, 0.7, 0.16, 0.7, '#d8b35a')),
  leg: () => geo(new Builder().box(0, -1.05, 0, 0.17, 1.1, 0.19, W).box(0, -1.62, 0.03, 0.2, 0.12, 0.25, '#2f2622'))
};

const tmpC = new THREE.Color(), tmpM = new THREE.Matrix4();
const M = { base: new THREE.Matrix4(), hip: new THREE.Matrix4(), head: new THREE.Matrix4(), part: new THREE.Matrix4(), loc: new THREE.Matrix4(), hb: new THREE.Matrix4() };
const V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), E2 = new THREE.Euler();
const LEGS = [[0.32, 0.75, 0], [-0.32, 0.75, Math.PI], [0.32, -0.8, Math.PI], [-0.32, -0.8, 0]];
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

// A pool of instances for one part.
class Pool {
  constructor(scene, geometry, capacity, vertexColors) {
    this.mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ vertexColors }), capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = true; this.mesh.receiveShadow = false;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    for (let i = 0; i < capacity; i++) this.mesh.setColorAt(i, tmpC.set('#ffffff'));
    scene.add(this.mesh);
    this.owners = [];
  }
  take(owner, color) { const i = this.owners.length; this.owners.push(owner); this.mesh.count = this.owners.length; this.mesh.setColorAt(i, tmpC.set(color)); this.mesh.instanceColor.needsUpdate = true; return i; }
  release(i) {
    const last = this.owners.length - 1;
    if (i !== last) {
      const moved = this.owners[last];
      this.owners[i] = moved;
      this.mesh.getColorAt(last, tmpC); this.mesh.setColorAt(i, tmpC);
      this.mesh.getMatrixAt(last, tmpM); this.mesh.setMatrixAt(i, tmpM);
      for (const k in moved.slots) if (moved.slots[k].pool === this && moved.slots[k].i === last) moved.slots[k].i = i;
    }
    this.owners.pop(); this.mesh.count = this.owners.length;
  }
  color(i, color) { this.mesh.setColorAt(i, tmpC.set(color)); this.mesh.instanceColor.needsUpdate = true; }
}

export const LOOKS = {
  sultan: { robe: '#9e1f2b', torso: '#b02a33', arm: '#9e1f2b', hat: 'bigturban', scale: 1.12 },
  vizier: { robe: '#2f6b4f', torso: '#e8dcc0', arm: '#2f6b4f', hat: 'kavuk', scale: 1.05 },
  scribe: { robe: '#4a6f8f', torso: '#dfd2b8', arm: '#4a6f8f', hat: 'kavuk', scale: 1 },
  janissary: { robe: '#2f4f86', torso: '#2f4f86', arm: '#2f4f86', hat: 'bork', scale: 1 },
  solak: { robe: '#b33a2c', torso: '#d8b35a', arm: '#b33a2c', hat: 'plume', scale: 1.05, prop: 'spear' },
  aga: { robe: '#efe8da', torso: '#efe8da', arm: '#efe8da', hat: 'kavuk', scale: 1 },
  eunuch: { robe: '#5a3a5e', torso: '#e8dcc0', arm: '#5a3a5e', hat: 'kavuk', scale: 1, skin: '#6a4a36' },
  page: { robe: '#c9862f', torso: '#a8382e', arm: '#c9862f', hat: 'turban', scale: 0.92 },
  gardener: { robe: '#a8382e', torso: '#a8382e', arm: '#a8382e', hat: 'cap', capColor: '#b3262f', scale: 1 },
  cook: { robe: '#e9e1cf', torso: '#c8b98f', arm: '#e9e1cf', hat: 'cap', capColor: '#f1ece0', scale: 1, prop: 'tray' },
  lady: { robe: '#2f6f8a', torso: '#c94f6d', arm: '#2f6f8a', hat: 'veil', capColor: '#f4efe6', scale: 0.95 },
  townsman: { robe: '#7a5a3a', torso: '#c9b48a', arm: '#7a5a3a', hat: 'cap', capColor: '#e9e1cf', scale: 0.98 },
  merchant: { robe: '#6b3d5a', torso: '#d6c49a', arm: '#6b3d5a', hat: 'turban', scale: 1 },
  imam: { robe: '#2b3a3a', torso: '#efe8da', arm: '#2b3a3a', hat: 'kavuk', scale: 1 },
  sipahi: { robe: '#8f2a2a', torso: '#c9a24a', arm: '#8f2a2a', hat: 'helmet', scale: 1 },
  topcu: { robe: '#6b4a31', torso: '#6b4a31', arm: '#6b4a31', hat: 'cap', capColor: '#a2242c', scale: 1 },
  knight: { robe: '#7d858c', torso: '#a9b0b6', arm: '#7d858c', hat: 'helmet', scale: 1.04 },
  pikeman: { robe: '#7a2f2f', torso: '#c7b9a2', arm: '#7a2f2f', hat: 'helmet', scale: 1, prop: 'spear' }
};
const SKIN = ['#e2b48c', '#d9a57d', '#c99470', '#e8bf9a', '#b9845f'];

export class People {
  constructor(scene, capacity = 220, horses = 24) {
    this.scene = scene;
    this.list = [];
    this.pools = {};
    for (const [k, make] of Object.entries(PARTS)) {
      const g = make(), cap = ['robe', 'torso', 'head', 'arm', 'hand'].includes(k) ? capacity * (k === 'arm' || k === 'hand' ? 2 : 1) : k === 'bigturban' ? 4 : capacity;
      this.pools[k] = new Pool(scene, g, cap, !!g.attributes.color);
    }
    this.horsePools = { body: new Pool(scene, HORSE.body(), horses, true), leg: new Pool(scene, HORSE.leg(), horses * 4, true) };
    this.time = 0;
  }
  add(role, x, z, opts = {}) {
    const look = { ...LOOKS[role], ...opts.look };
    const c = {
      role, x, z, y: opts.y ?? 0, yaw: opts.yaw ?? Math.random() * 6.28, scale: (look.scale ?? 1) * (opts.scale ?? 1), hs: opts.horseScale ?? 1,
      state: 'idle', pose: opts.pose || 'stand', poseT: 0, sitT: 0, phase: Math.random() * 10, speed: opts.speed ?? 2.4,
      path: [], wait: Math.random() * 3, slots: {}, look, prop: opts.prop ?? look.prop, mounted: !!opts.horse, ...opts.data
    };
    const skin = look.skin || SKIN[Math.floor(Math.random() * SKIN.length)];
    const P = this.pools;
    c.slots.robe = { pool: P.robe, i: P.robe.take(c, look.robe) };
    c.slots.torso = { pool: P.torso, i: P.torso.take(c, look.torso) };
    c.slots.head = { pool: P.head, i: P.head.take(c, skin) };
    c.slots.armL = { pool: P.arm, i: P.arm.take(c, look.arm) };
    c.slots.armR = { pool: P.arm, i: P.arm.take(c, look.arm) };
    c.slots.handL = { pool: P.hand, i: P.hand.take(c, skin) };
    c.slots.handR = { pool: P.hand, i: P.hand.take(c, skin) };
    c.slots.hat = { pool: P[look.hat], i: P[look.hat].take(c, look.capColor || '#ffffff') };
    if (c.prop) c.slots.prop = { pool: P[c.prop], i: P[c.prop].take(c, opts.propColor || '#ffffff') };
    if (opts.horse) {
      const H = this.horsePools;
      c.slots.horse = { pool: H.body, i: H.body.take(c, opts.horse) };
      for (const k of ['l0', 'l1', 'l2', 'l3']) c.slots[k] = { pool: H.leg, i: H.leg.take(c, opts.horse) };
    }
    this.list.push(c);
    return c;
  }
  remove(c) {
    for (const s of Object.values(c.slots)) s.pool.release(s.i);
    c.slots = {};
    this.list.splice(this.list.indexOf(c), 1);
  }
  setProp(c, prop, color = '#ffffff') {
    if (c.slots.prop) { c.slots.prop.pool.release(c.slots.prop.i); delete c.slots.prop; }
    c.prop = prop;
    if (prop) c.slots.prop = { pool: this.pools[prop], i: this.pools[prop].take(c, color) };
  }
  // Change clothes and headgear (a disguise, a festive kaftan).
  setLook(c, look) {
    c.look = { ...c.look, ...look };
    const sl = c.slots;
    sl.robe.pool.color(sl.robe.i, c.look.robe); sl.torso.pool.color(sl.torso.i, c.look.torso);
    for (const k of ['armL', 'armR']) sl[k].pool.color(sl[k].i, c.look.arm);
    if (look.hat && sl.hat.pool !== this.pools[look.hat]) { sl.hat.pool.release(sl.hat.i); sl.hat = { pool: this.pools[look.hat], i: this.pools[look.hat].take(c, look.capColor || '#ffffff') }; }
  }
  mount(c, color) {
    if (c.slots.horse) return;
    const H = this.horsePools;
    c.slots.horse = { pool: H.body, i: H.body.take(c, color) };
    for (const k of ['l0', 'l1', 'l2', 'l3']) c.slots[k] = { pool: H.leg, i: H.leg.take(c, color) };
    c.mounted = true;
  }
  dismount(c) {
    for (const k of ['horse', 'l0', 'l1', 'l2', 'l3']) if (c.slots[k]) { c.slots[k].pool.release(c.slots[k].i); delete c.slots[k]; }
    c.mounted = false;
  }
  update(dt, ground) {
    this.time += dt;
    for (const c of this.list) {
      if (c.still) continue;
      if (c.state === 'walk' && c.path.length) this.walk(c, dt);
      c.y = ground(c.x, c.z);
      this.pose(c, dt);
    }
    for (const pool of [...Object.values(this.pools), ...Object.values(this.horsePools)]) pool.mesh.instanceMatrix.needsUpdate = true;
  }
  walk(c, dt) {
    const [tx, tz] = c.path[0];
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
    const step = c.speed * dt * (c.rush ? Math.min(3, 1 + c.pathLength * 0.004) : 1);
    const want = Math.atan2(dx, dz);
    let dy = want - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    c.yaw += dy * Math.min(1, dt * 9);
    if (d <= step) { c.x = tx; c.z = tz; c.path.shift(); if (!c.path.length) { c.state = 'idle'; c.onArrive?.(c); } }
    else { c.x += dx / d * step; c.z += dz / d * step; }
    c.phase += dt * c.speed * (c.mounted ? 1.4 : 3.1);
  }
  goTo(c, points, onArrive) {
    c.path = points.map(p => [p[0], p[1]]);
    c.pathLength = 0;
    let px = c.x, pz = c.z;
    for (const [x, z] of c.path) { c.pathLength += Math.hypot(x - px, z - pz); px = x; pz = z; }
    c.state = c.path.length ? 'walk' : 'idle';
    c.onArrive = onArrive;
    if (!c.path.length) onArrive?.(c);
  }
  // Compose every part's matrix from the figure's position, heading and posture (no allocations).
  pose(c, dt) {
    if (c.hidden) return;
    const moving = c.state === 'walk';
    const t = this.time + c.phase;
    const sw = moving ? Math.sin(c.phase) : 0;
    const s = c.scale, p = c.pose;
    let bend = 0, sit = 0, armX = sw * 0.55, armZ = 0, armFwd = 0;
    const bob = moving && !c.mounted ? Math.abs(Math.sin(c.phase)) * 0.07 : Math.sin(t * 1.6) * 0.008;
    if (p === 'bow') bend = 0.75;
    else if (p === 'salute') { bend = 0.18; armFwd = 1.2; }
    else if (p === 'sit') { sit = 1; armFwd = 0.55; }
    else if (p === 'read') { sit = 1; armFwd = 0.95; bend = 0.2; }
    else if (p === 'pray') { const ph = Math.floor(t / 2.6) % 4; bend = ph === 1 ? 0.95 : ph === 2 ? 1.45 : 0; sit = ph >= 2 ? 1 : 0; armFwd = ph === 2 ? 1.1 : 0.2; }
    else if (p === 'archer') { armFwd = 1.45; armZ = 0.15; }
    else if (p === 'wave') armFwd = 2.6 + Math.sin(t * 6) * 0.3;
    else if (p === 'talk') armFwd = 0.5 + Math.sin(t * 3) * 0.25;
    else if (p === 'fight') { armFwd = 1.0 + Math.sin(t * 9 + c.phase) * 0.7; bend = 0.15; }
    else if (p === 'work') { bend = 0.35 + Math.sin(t * 4) * 0.2; armFwd = 0.9; }
    c.poseT += (bend - c.poseT) * Math.min(1, dt * 5);
    c.sitT = (c.sitT ?? sit) + (sit - (c.sitT ?? sit)) * Math.min(1, dt * 6);
    bend = c.poseT; sit = c.sitT;
    const lift = c.mounted ? 1.62 : 0;
    E.set(p === 'fallen' ? -1.45 : 0, c.yaw, 0, 'YXZ');
    M.base.compose(V.set(c.x, c.y + (lift + bob - sit * 0.62 + (p === 'fallen' ? 0.32 : 0)) * s, c.z), Q.setFromEuler(E), S.set(s, s, s));
    const put = (slot, parent, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      M.loc.compose(V.set(x, y, z), Q.setFromEuler(E2.set(rx, ry, rz)), S.set(sx, sy, sz));
      M.part.multiplyMatrices(parent, M.loc);
      const sl = c.slots[slot]; if (sl) sl.pool.mesh.setMatrixAt(sl.i, M.part);
      return M.part;
    };
    put('robe', M.base, 0, 0, 0, sw * 0.03, 0, 0, 1 + sit * 0.35, c.mounted ? 0.55 : 1 - sit * 0.5, 1 + sit * 0.35);
    M.loc.compose(V.set(0, 1.18 - sit * 0.12, 0), Q.setFromEuler(E2.set(bend, 0, 0)), S.set(1, 1, 1));
    M.hip.multiplyMatrices(M.base, M.loc);
    put('torso', M.hip, 0, 0, 0);
    M.head.copy(put('head', M.hip, 0, 0.76, 0, -bend * 0.25, moving ? 0 : Math.sin(t * 0.4) * 0.25, 0));
    put('hat', M.head, 0, 0.2, 0, -0.05);
    for (const side of [-1, 1]) {
      const swing = side * armX;
      put(side < 0 ? 'armL' : 'armR', M.hip, side * 0.38, 0.5, 0, -armFwd + swing, 0, side * (0.12 + armZ));
      put(side < 0 ? 'handL' : 'handR', M.hip, side * 0.38, 0.5, 0, -armFwd + swing, 0, side * (0.12 + armZ));
    }
    if (c.slots.prop) {
      const k = c.prop;
      if (k === 'spear' || k === 'banner') put('prop', M.hip, 0.46, 0.1, 0.18, -armFwd * 0.4);
      else if (k === 'tray') put('prop', M.hip, 0, 0.18, 0.55);
      else if (k === 'bow') put('prop', M.hip, -0.15, 0.55, 0.95, 0, Math.PI / 2, 0);
      else put('prop', M.hip, 0, 0, 0.5);
    }
    if (c.slots.horse) {
      const gallop = moving ? Math.sin(c.phase) : 0;
      const hs = c.hs;
      M.hb.compose(V.set(c.x, c.y + (1.62 + Math.abs(gallop) * 0.08) * hs, c.z), Q.setFromEuler(E.set(gallop * 0.04, c.yaw, 0)), S.set(hs, hs, hs));
      const sl = c.slots.horse; sl.pool.mesh.setMatrixAt(sl.i, M.hb);
      LEGS.forEach(([lx, lz, ph], k) => put('l' + k, M.hb, lx, 0.05, lz, moving ? Math.sin(c.phase + ph) * 0.55 : 0));
    }
  }
  hide(c, hidden) {
    c.hidden = hidden;
    if (hidden) for (const s of Object.values(c.slots)) s.pool.mesh.setMatrixAt(s.i, ZERO);
  }
}
