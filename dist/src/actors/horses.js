// Articulated horses: walk, trot, canter and gallop with their own leg rhythms, the body rocking,
// the head nodding and the tail streaming; a saddle frame for the rider.
import * as THREE from '../three.js';
import { Builder, shapes } from '../world/geometry.js';
import { Pool, HIDDEN } from './pool.js';

const W = '#ffffff';
const geo = fn => { const b = new Builder(512); fn(b); return b.geometry(); };
const PARTS = {
  body: () => geo(b => {
    b.add(new THREE.SphereGeometry(1, 12, 8), 0, 0, 0, 0.31, 0.34, 0.92, W);
    b.add(new THREE.SphereGeometry(1, 10, 7), 0, 0.04, 0.58, 0.29, 0.35, 0.36, W);
    b.add(new THREE.SphereGeometry(1, 10, 7), 0, 0.06, -0.6, 0.31, 0.34, 0.38, W);
  }),
  neck: () => geo(b => {
    b.add(new THREE.CylinderGeometry(0.11, 0.18, 0.8, 8).translate(0, 0.4, 0), 0, 0, 0, 1, 1, 0.82, W);
    b.add(shapes.box(), 0, 0.05, -0.09, 0.05, 0.78, 0.09, '#2f241c', 0, -0.06);
  }),
  head: () => geo(b => {
    b.add(shapes.box(), 0, -0.08, 0.2, 0.17, 0.2, 0.5, W, 0, 0.35);
    b.add(shapes.box(), 0, -0.26, 0.41, 0.13, 0.13, 0.17, '#5a4a40', 0, 0.35);
    for (const s of [-1, 1]) b.add(shapes.cone(4), s * 0.06, 0.08, 0.0, 0.035, 0.13, 0.035, W, 0, -0.2, s * 0.2);
    b.add(shapes.box(), 0, 0.02, -0.02, 0.05, 0.12, 0.12, '#2f241c');
  }),
  tail: () => geo(b => b.add(new THREE.CylinderGeometry(0.04, 0.09, 0.8, 6).translate(0, -0.4, 0), 0, 0, 0, 1, 1, 1, '#2f241c')),
  uleg: () => geo(b => b.add(new THREE.CylinderGeometry(0.1, 0.065, 0.5, 7).translate(0, -0.25, 0), 0, 0, 0, 1, 1, 1, W)),
  lleg: () => geo(b => { b.add(new THREE.CylinderGeometry(0.05, 0.042, 0.56, 6).translate(0, -0.28, 0), 0, 0, 0, 1, 1, 1, W); b.add(shapes.box(), 0, -0.62, 0.02, 0.1, 0.07, 0.12, '#2a2420'); }),
  saddle: () => geo(b => {
    b.add(shapes.box(), 0, 0.31, -0.05, 0.42, 0.1, 0.5, '#6b4a31');
    b.add(shapes.box(), 0, 0.38, -0.27, 0.3, 0.1, 0.06, '#6b4a31'); b.add(shapes.box(), 0, 0.38, 0.17, 0.2, 0.08, 0.06, '#c9a24a');
    for (const s of [-1, 1]) b.add(shapes.box(), s * 0.3, 0.02, -0.06, 0.03, 0.4, 0.7, W, 0, 0, s * -0.25);
    b.add(shapes.box(), 0, 0.28, -0.06, 0.62, 0.04, 0.72, W);
  })
};
const GAITS = {
  walk: { stride: 1.7, A: 0.3, B: 0.55, off: [0.25, 0.75, 0, 0.5], heave: 0.02, rock: 0.01 },
  trot: { stride: 2.6, A: 0.42, B: 0.95, off: [0, 0.5, 0.5, 0], heave: 0.045, rock: 0.015 },
  canter: { stride: 3.6, A: 0.58, B: 1.1, off: [0.55, 0.3, 0.3, 0], heave: 0.06, rock: 0.06 },
  gallop: { stride: 5.4, A: 0.74, B: 1.3, off: [0.55, 0.4, 0.12, 0], heave: 0.07, rock: 0.08 }
};
// Leg order: LF, RF, LH, RH.
const LEGS = [[-0.16, -0.18, 0.6, 1], [0.16, -0.18, 0.6, 1], [-0.17, -0.12, -0.64, -1], [0.17, -0.12, -0.64, -1]];
const M = {}; for (const k of ['root', 'body', 'neck', 'head', 'leg', 'knee', 'loc', 'out']) M[k] = new THREE.Matrix4();
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();
function local(out, parent, tx, ty, tz, rx = 0, ry = 0, rz = 0) { E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); M.loc.compose(V.set(tx, ty, tz), Q, S.set(1, 1, 1)); return out.multiplyMatrices(parent, M.loc); }
export const COATS = { kir: '#d9d4ca', doru: '#7a4a2e', yagiz: '#2c2521', al: '#a8643a', boz: '#9a8f80', alaca: '#c9b49a' };

export class Horses {
  constructor(scene, capacity = 40) {
    this.list = [];
    this.pools = {};
    const per = { uleg: 4, lleg: 4 };
    for (const [k, make] of Object.entries(PARTS)) this.pools[k] = new Pool(scene, make(), capacity * (per[k] || 1) + 2);
  }
  add({ x = 0, z = 0, y = 0, yaw = 0, coat = '#7a4a2e', cloth = '#a8262f', saddled = true } = {}) {
    const h = { x, y, z, yaw, coat, cloth, speed: 0, phase: Math.random() * 6, gait: 'walk', amp: 0, t: Math.random() * 10, slots: {}, visible: true, headDown: 0, pitchV: 0, saddleM: new THREE.Matrix4(), rear: 0 };
    const take = (key, part, color) => { const pool = this.pools[part], i = pool.take(h, key, color); if (i >= 0) h.slots[key] = { pool, i }; };
    take('body', 'body', coat); take('neck', 'neck', coat); take('head', 'head', coat); take('tail', 'tail', coat);
    for (let i = 0; i < 4; i++) { take('u' + i, 'uleg', coat); take('l' + i, 'lleg', coat); }
    if (saddled) take('saddle', 'saddle', cloth);
    this.list.push(h);
    return h;
  }
  remove(h) { for (const s of Object.values(h.slots)) s.pool.release(s.i); h.slots = {}; const i = this.list.indexOf(h); if (i >= 0) this.list.splice(i, 1); }
  hide(h, hidden) { h.visible = !hidden; if (hidden) for (const s of Object.values(h.slots)) s.pool.mesh.setMatrixAt(s.i, HIDDEN); }
  gaitFor(speed) { return speed < 2.4 ? 'walk' : speed < 5.2 ? 'trot' : speed < 9 ? 'canter' : 'gallop'; }
  update(dt, camera, maxDist = 220) {
    const cx = camera ? camera.position.x : 0, cz = camera ? camera.position.z : 0;
    for (const h of this.list) {
      if (!h.visible) continue;
      if (Math.hypot(h.x - cx, h.z - cz) > maxDist) { for (const s of Object.values(h.slots)) s.pool.mesh.setMatrixAt(s.i, HIDDEN); continue; }
      this.pose(h, dt);
    }
    for (const p of Object.values(this.pools)) p.mesh.instanceMatrix.needsUpdate = true;
  }
  pose(h, dt) {
    h.t += dt;
    const sp = Math.abs(h.speed), moving = sp > 0.25, g = GAITS[h.gait = moving ? this.gaitFor(sp) : h.gait];
    h.amp += ((moving ? 1 : 0) - h.amp) * Math.min(1, dt * 5);
    h.phase += (moving ? sp / g.stride : 0) * Math.PI * 2 * dt * Math.sign(h.speed || 1);
    const ph = h.phase, a = h.amp, gallop = h.gait === 'gallop' || h.gait === 'canter';
    const heave = -Math.abs(Math.sin(gallop ? ph : ph * 2)) * g.heave * a, rock = Math.sin(ph) * g.rock * a;
    h.rear += ((h.rearing ? 1 : 0) - h.rear) * Math.min(1, dt * 4);
    const rear = h.rear;
    E.set(-rear * 0.7, h.yaw, 0, 'YXZ'); Q.setFromEuler(E); M.root.compose(V.set(h.x, h.y, h.z), Q, S.set(1, 1, 1));
    local(M.body, M.root, 0, 1.25 + heave + rear * 0.45, rear * -0.5, rock + h.pitchV, 0, 0);
    const put = (k, m) => { const s = h.slots[k]; if (s) s.pool.mesh.setMatrixAt(s.i, m); };
    put('body', M.body); put('saddle', M.body);
    local(h.saddleM, M.body, 0, 0.36, -0.08);
    // Neck and head nod with the stride, drop to graze when idle.
    h.headDown += ((h.grazing && !moving ? 1 : 0) - h.headDown) * Math.min(1, dt * 1.5);
    const nod = Math.sin(gallop ? ph : ph * 2) * (gallop ? 0.14 : 0.06) * a;
    local(M.neck, M.body, 0, 0.2, 0.72, 0.62 + h.headDown * 1.1 + nod + a * (gallop ? 0.35 : 0.1) - rear * 0.4, 0, 0);
    put('neck', M.neck);
    local(M.head, M.neck, 0, 0.78, 0.02, -0.55 - h.headDown * 0.3 - nod * 0.5, Math.sin(h.t * 0.5) * 0.1 * (1 - a), 0);
    put('head', M.head);
    local(M.out, M.body, 0, 0.18, -0.95, -0.35 - a * (gallop ? 0.7 : 0.25) + Math.sin(h.t * 1.3) * 0.08, Math.sin(h.t * 0.9 + ph) * 0.18, 0);
    put('tail', M.out);
    LEGS.forEach(([lx, ly, lz, front], i) => {
      const th = ph + g.off[i] * Math.PI * 2;
      let up = g.A * Math.sin(th) * a, low = g.B * Math.max(0, Math.cos(th)) ** 1.3 * a;
      if (rear && front > 0) { up = -1.2 * rear; low = 1.6 * rear; }
      if (rear && front < 0) { up = 0.5 * rear; low = -0.3 * rear; }
      local(M.leg, M.body, lx, ly, lz, -up, 0, 0); put('u' + i, M.leg);
      local(M.knee, M.leg, 0, -0.5, 0, front > 0 ? low : -low * 0.8, 0, 0); put('l' + i, M.knee);
    });
  }
}
