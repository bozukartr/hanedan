// Articulated people, drawn with one instanced mesh per body part: legs that stride, arms that
// swing, kaftans that flare when running, sword strokes, bows drawn, riders on horseback.
import * as THREE from '../three.js';
import { Builder, shapes } from '../world/geometry.js';
import { Pool, HIDDEN } from './pool.js';

const W = '#ffffff';
const geo = fn => { const b = new Builder(512); fn(b); return b.geometry(); };
const cyl = (b, r0, r1, h, col, seg = 7, open = false) => b.add(open ? new THREE.CylinderGeometry(r1, r0, h, seg, 1, true).translate(0, -h / 2, 0) : new THREE.CylinderGeometry(r1, r0, h, seg, 1).translate(0, -h / 2, 0), 0, 0, 0, 1, 1, 1, col);

// Part shapes in their joint frames (limbs hang down from the joint along -y; the body faces +z).
const PARTS = {
  hips: () => geo(b => b.add(shapes.box(), 0, -0.1, 0, 0.32, 0.2, 0.2, W)),
  thigh: () => geo(b => cyl(b, 0.098, 0.072, 0.44, W)),
  shin: () => geo(b => cyl(b, 0.07, 0.056, 0.43, W)),
  foot: () => geo(b => b.add(shapes.box(), 0, -0.07, 0.05, 0.11, 0.08, 0.27, W)),
  torso: () => geo(b => b.add(new THREE.CylinderGeometry(0.205, 0.165, 0.52, 9).translate(0, 0.26, 0), 0, 0, 0, 1, 1, 0.74, W).add(shapes.box(), 0, 0.3, 0.115, 0.1, 0.2, 0.02, '#e8dcc0')),
  skirtLong: () => geo(b => b.add(new THREE.CylinderGeometry(0.18, 0.32, 0.86, 10, 1, true).translate(0, -0.43, 0), 0, 0, 0, 1, 1, 0.82, W)),
  skirtShort: () => geo(b => b.add(new THREE.CylinderGeometry(0.18, 0.28, 0.52, 10, 1, true).translate(0, -0.26, 0), 0, 0, 0, 1, 1, 0.84, W)),
  sash: () => geo(b => b.add(new THREE.CylinderGeometry(0.182, 0.18, 0.1, 9).translate(0, 0, 0), 0, 0, 0, 1, 1, 0.76, W)),
  head: () => geo(b => b.add(new THREE.SphereGeometry(1, 8, 6), 0, 0.1, 0, 0.105, 0.125, 0.11, W).add(shapes.box(), 0, 0.075, 0.1, 0.035, 0.05, 0.04, '#e0cfc0')),
  beard: () => geo(b => b.add(shapes.ico(0), 0, 0.02, 0.07, 0.085, 0.08, 0.06, W)),
  upperArm: () => geo(b => cyl(b, 0.064, 0.052, 0.3, W)),
  foreArm: () => geo(b => cyl(b, 0.054, 0.042, 0.27, W)),
  hand: () => geo(b => b.add(shapes.ico(0), 0, -0.04, 0, 0.045, 0.055, 0.04, W)),
  // Headwear.
  turban: () => geo(b => b.add(new THREE.SphereGeometry(1, 9, 6), 0, 0.2, -0.005, 0.15, 0.115, 0.155, '#f4efe4').add(new THREE.CylinderGeometry(0.07, 0.075, 0.07, 8).translate(0, 0.035, 0), 0, 0.27, 0, 1, 1, 1, '#a8262f')),
  kavuk: () => geo(b => b.add(new THREE.CylinderGeometry(0.125, 0.13, 0.3, 10).translate(0, 0.15, 0), 0, 0.18, 0, 1, 1, 1, '#f4efe4').add(new THREE.SphereGeometry(1, 9, 5), 0, 0.2, 0, 0.15, 0.07, 0.155, '#ece4d2')),
  bork: () => geo(b => b.add(new THREE.CylinderGeometry(0.095, 0.105, 0.3, 9).translate(0, 0.15, 0), 0, 0.17, -0.01, 1, 1, 1, '#f1ece0').add(shapes.box(), 0, 0.2, -0.11, 0.17, 0.32, 0.03, '#f1ece0', 0, -0.35).add(new THREE.CylinderGeometry(0.108, 0.108, 0.05, 9).translate(0, 0.025, 0), 0, 0.17, -0.01, 1, 1, 1, '#c9a24a')),
  helmet: () => geo(b => b.add(shapes.dome(9, 3), 0, 0.15, 0, 0.13, 0.13, 0.13, '#aeb4b9').add(shapes.cone(5), 0, 0.27, 0, 0.025, 0.14, 0.025, '#aeb4b9').add(new THREE.CylinderGeometry(0.145, 0.145, 0.03, 9).translate(0, 0.015, 0), 0, 0.14, 0, 1, 1, 1, '#8f979e')),
  cap: () => geo(b => b.add(shapes.dome(8, 3), 0, 0.15, 0, 0.12, 0.085, 0.12, W)),
  sikke: () => geo(b => b.add(new THREE.CylinderGeometry(0.075, 0.095, 0.34, 8).translate(0, 0.17, 0), 0, 0.15, 0, 1, 1, 1, W)),
  veil: () => geo(b => b.add(new THREE.SphereGeometry(1, 8, 6), 0, 0.12, -0.02, 0.14, 0.16, 0.15, W).add(shapes.box(), 0, 0.12, -0.12, 0.26, 0.34, 0.06, W, 0, 0.12).add(shapes.box(), 0, 0.03, 0.1, 0.13, 0.08, 0.02, '#f4f1ea')),
  crown: () => geo(b => b.add(new THREE.SphereGeometry(1, 10, 7), 0, 0.24, 0, 0.2, 0.17, 0.2, '#f8f4ea').add(new THREE.CylinderGeometry(0.085, 0.09, 0.09, 8).translate(0, 0.045, 0), 0, 0.37, 0, 1, 1, 1, '#b3262f').add(shapes.cone(5), 0.05, 0.36, 0.12, 0.02, 0.32, 0.02, '#2f2b2a', 0, -0.35).add(shapes.sphere(6, 4), 0.04, 0.36, 0.15, 0.04, 0.04, 0.03, '#d8b35a')),
  beret: () => geo(b => b.add(new THREE.CylinderGeometry(0.16, 0.13, 0.06, 10).translate(0, 0.03, 0), 0, 0.2, -0.01, 1, 1, 1, W)),
  scarf: () => geo(b => b.add(new THREE.SphereGeometry(1, 8, 5), 0, 0.17, -0.01, 0.13, 0.1, 0.135, W).add(shapes.ico(0), 0, 0.15, -0.13, 0.05, 0.06, 0.04, W)),
  // Things people carry.
  sword: () => geo(b => {
    b.add(shapes.box(), 0, -0.13, 0, 0.035, 0.13, 0.03, '#4a3324'); b.add(shapes.box(), 0, 0, 0, 0.13, 0.02, 0.035, '#c9a24a');
    let y = 0, z = 0;
    for (let i = 0; i < 4; i++) { const a = i * 0.09; b.add(shapes.box(), 0, y, z, 0.012, 0.2, 0.034 - i * 0.004, '#d8dde2', 0, a); y += Math.cos(a) * 0.2; z -= Math.sin(a) * 0.2; }
  }),
  scabbard: () => geo(b => { let y = 0, z = 0; for (let i = 0; i < 4; i++) { const a = i * 0.08; b.add(shapes.box(), 0, y, z, 0.03, 0.17, 0.05, '#5a2a24', 0, a); y += Math.cos(a) * 0.17; z -= Math.sin(a) * 0.17; } b.add(shapes.box(), 0, -0.1, 0, 0.035, 0.11, 0.035, '#4a3324'); b.box(0, y, z, 0.04, 0.04, 0.06, '#c9a24a'); }),
  bow: () => geo(b => b.add(new THREE.TorusGeometry(0.42, 0.016, 4, 12, Math.PI * 0.8).rotateZ(Math.PI * 0.6).rotateY(Math.PI / 2), 0, 0, 0, 1, 1, 1, '#5a3d27').add(shapes.box(), 0, 0, -0.05, 0.004, 0.72, 0.004, '#e8e0d0')),
  spear: () => geo(b => { b.add(shapes.cyl(5), 0, -1.0, 0, 0.022, 2.3, 0.022, '#6b4a31'); b.add(shapes.cone(4), 0, 1.3, 0, 0.045, 0.3, 0.045, '#c9ced2'); }),
  musket: () => geo(b => { b.add(shapes.box(), 0, -0.55, 0, 0.04, 1.4, 0.05, '#5a3d27'); b.add(shapes.cyl(5), 0, 0.2, 0.01, 0.012, 0.7, 0.012, '#6f757a'); }),
  staff: () => geo(b => b.add(shapes.cyl(5), 0, -0.9, 0, 0.022, 1.7, 0.022, '#7a5a3a')),
  basket: () => geo(b => { b.add(new THREE.CylinderGeometry(0.2, 0.15, 0.2, 8).translate(0, 0.1, 0), 0, 0, 0, 1, 1, 1, '#b08a52'); b.add(shapes.sphere(6, 4), 0, 0.2, 0, 0.16, 0.06, 0.16, '#c0392b'); }),
  tray: () => geo(b => { b.add(shapes.cyl(10), 0, 0, 0, 0.26, 0.03, 0.26, '#c9873a'); b.add(shapes.dome(8, 3), 0, 0.03, 0, 0.14, 0.09, 0.14, '#e8dcc0'); }),
  lantern: () => geo(b => { b.add(shapes.box(), 0, -0.28, 0, 0.14, 0.2, 0.14, '#ffd58a'); b.add(shapes.cone(4), 0, -0.08, 0, 0.11, 0.08, 0.11, '#3a3028'); b.add(shapes.cyl(4), 0, 0, 0, 0.008, 0.2, 0.008, '#3a3028'); }),
  oar: () => geo(b => { b.add(shapes.cyl(5), 0, -1.3, 0, 0.025, 2.6, 0.025, '#8a6a46'); b.add(shapes.box(), 0, -1.45, 0, 0.02, 0.5, 0.14, '#8a6a46'); }),
  banner: () => geo(b => { b.add(shapes.cyl(5), 0, -1.2, 0, 0.025, 3.6, 0.025, '#6b4a31'); b.add(shapes.box(), 0.35, 1.9, 0, 0.7, 0.55, 0.02, W); b.add(shapes.sphere(5, 4), 0, 2.42, 0, 0.05, 0.05, 0.05, '#d8b35a'); }),
  sack: () => geo(b => b.add(shapes.sphere(7, 5), 0, 0.18, -0.16, 0.24, 0.3, 0.17, '#b9a27a'))
};
const HATS = ['turban', 'kavuk', 'bork', 'helmet', 'cap', 'sikke', 'veil', 'crown', 'beret', 'scarf'];
const PROPS = ['sword', 'scabbard', 'bow', 'spear', 'musket', 'staff', 'basket', 'tray', 'lantern', 'oar', 'banner', 'sack'];
const SKINS = ['#e2b48c', '#d6a47c', '#c8936c', '#e9c19c', '#b88460', '#a87656'];

// Outfits: colours and pieces for each kind of person.
export const OUTFITS = {
  tebdil: { kaftan: '#4a5a3a', torso: '#4a5a3a', sleeve: '#4a5a3a', salvar: '#7a6a52', boots: '#3a2a20', sash: '#a8762f', hat: 'turban', hatColor: '#f4efe4', skirt: 'short', beard: '#3a2a20' },
  sultan: { kaftan: '#9e1f2b', torso: '#b02a33', sleeve: '#9e1f2b', salvar: '#e8dcc0', boots: '#c9a24a', sash: '#d8b35a', hat: 'crown', hatColor: '#ffffff', skirt: 'long', beard: '#3a2a20' },
  ibrahim: { kaftan: '#2e4f7a', torso: '#d8c9a8', sleeve: '#2e4f7a', salvar: '#e2d6bc', boots: '#5a2a24', sash: '#c9a24a', hat: 'turban', hatColor: '#ffffff', skirt: 'short', beard: null },
  janissary: { kaftan: '#2f4f86', torso: '#2f4f86', sleeve: '#2f4f86', salvar: '#9e2a2a', boots: '#2a1e18', sash: '#c8a24a', hat: 'bork', hatColor: '#ffffff', skirt: 'short', beard: '#2a2018' },
  sipahi: { kaftan: '#8f2a2a', torso: '#c9a24a', sleeve: '#8f2a2a', salvar: '#e0d4b8', boots: '#2a1e18', sash: '#2f4f86', hat: 'helmet', hatColor: '#ffffff', skirt: 'short', beard: '#2a2018' },
  merchant: { kaftan: '#6b3d5a', torso: '#d6c49a', sleeve: '#6b3d5a', salvar: '#d6c49a', boots: '#4a3324', sash: '#c9a24a', hat: 'turban', hatColor: '#ffffff', skirt: 'long', beard: '#3a2a20' },
  townsman: { kaftan: '#7a5a3a', torso: '#c9b48a', sleeve: '#e8dcc0', salvar: '#5a4a3a', boots: '#3a2a20', sash: '#9e2a2a', hat: 'cap', hatColor: '#e9e1cf', skirt: 'none', beard: '#3a2a20' },
  woman: { kaftan: '#2f6f8a', torso: '#2f6f8a', sleeve: '#2f6f8a', salvar: '#2f6f8a', boots: '#4a3324', sash: '#2f6f8a', hat: 'veil', hatColor: '#e8e2d6', skirt: 'long', beard: null },
  dervish: { kaftan: '#6b5a44', torso: '#6b5a44', sleeve: '#6b5a44', salvar: '#e8dcc0', boots: '#3a2a20', sash: '#3a3028', hat: 'sikke', hatColor: '#8a7356', skirt: 'long', beard: '#2f2a26' },
  imam: { kaftan: '#2b3a3a', torso: '#e8e2d6', sleeve: '#2b3a3a', salvar: '#e8e2d6', boots: '#2a1e18', sash: '#2f6b4f', hat: 'kavuk', hatColor: '#ffffff', skirt: 'long', beard: '#8a8a8a' },
  boatman: { kaftan: '#8a6a4a', torso: '#d8c9a8', sleeve: '#d8c9a8', salvar: '#3a4a5a', boots: '#8a6a4a', sash: '#9e2a2a', hat: 'cap', hatColor: '#9e2a2a', skirt: 'none', beard: '#2a2018' },
  frank: { kaftan: '#3a3a4a', torso: '#7a2a2a', sleeve: '#7a2a2a', salvar: '#2a2a2a', boots: '#2a1e18', sash: '#2a2a2a', hat: 'beret', hatColor: '#2a2a2a', skirt: 'short', beard: '#5a4030' },
  thug: { kaftan: '#3a332c', torso: '#5a4a3a', sleeve: '#3a332c', salvar: '#2a2622', boots: '#1f1a16', sash: '#6b2a24', hat: 'scarf', hatColor: '#4a2a24', skirt: 'short', beard: '#1f1a16' },
  hooded: { kaftan: '#1f1d1c', torso: '#1f1d1c', sleeve: '#1f1d1c', salvar: '#1f1d1c', boots: '#141210', sash: '#3a1a18', hat: 'scarf', hatColor: '#151413', skirt: 'short', beard: null }
};
const VARIANTS = {
  merchant: ['#6b3d5a', '#2f5a6b', '#7a4a2a', '#4a6b3a', '#8a6a2a', '#5a3a6b', '#2f4a5a'],
  townsman: ['#7a5a3a', '#5a6b4a', '#8a4a3a', '#6b6b5a', '#4a5a6b', '#9a7a4a'],
  woman: ['#2f6f8a', '#8a2f5e', '#6b8f4a', '#7b4fa0', '#c9862f', '#4a4a6b', '#8a6a5a', '#2f5a4a']
};

const M = {}; for (const k of ['root', 'pelvis', 'spine', 'head', 'shL', 'shR', 'elL', 'elR', 'hdL', 'hdR', 'hipL', 'hipR', 'knL', 'knR', 'loc', 'out']) M[k] = new THREE.Matrix4();
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();
function local(out, parent, tx, ty, tz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); M.loc.compose(V.set(tx, ty, tz), Q, S.set(sx, sy, sz));
  return out.multiplyMatrices(parent, M.loc);
}
const lerp = (a, b, t) => a + (b - a) * t;

export class Figures {
  constructor(scene, capacity = 220) {
    this.list = [];
    this.pools = {};
    const cap = { thigh: 2, shin: 2, foot: 2, upperArm: 2, foreArm: 2, hand: 2 };
    for (const [k, make] of Object.entries(PARTS)) {
      const n = Math.ceil(capacity * (cap[k] || (HATS.includes(k) ? (k === 'crown' ? 0.03 : 0.45) : PROPS.includes(k) ? 0.25 : 1))) + 4;
      this.pools[k] = new Pool(scene, make(), n, { shadow: !PROPS.includes(k) || k === 'sword' });
    }
    this.time = 0;
  }
  // Create a person. `outfit` is a key of OUTFITS or an outfit object; colours may be overridden.
  add(outfit = 'townsman', opts = {}) {
    const base = typeof outfit === 'string' ? OUTFITS[outfit] : outfit;
    const r = opts.seed ?? Math.random();
    const o = { ...base, ...opts.colors };
    if (typeof outfit === 'string' && VARIANTS[outfit] && !opts.colors) { const c = VARIANTS[outfit][Math.floor(r * 97) % VARIANTS[outfit].length]; o.kaftan = c; if (outfit !== 'townsman') o.sleeve = c; if (outfit === 'woman') { o.torso = c; o.salvar = c; o.sash = c; } }
    const f = {
      x: opts.x || 0, y: opts.y || 0, z: opts.z || 0, yaw: opts.yaw || 0, scale: opts.scale || (0.94 + (r * 13 % 1) * 0.12),
      outfit: o, slots: {}, visible: true, kind: typeof outfit === 'string' ? outfit : 'custom',
      anim: { mode: 'move', speed: 0, phase: r * 10, t: r * 100, action: null, gesture: opts.gesture || null, look: 0, lean: 0, skirt: 0, fallT: 0 },
      prop: null, sheathed: null, j: {}
    };
    const skin = opts.skin || SKINS[Math.floor(r * 31) % SKINS.length];
    const take = (key, part, color) => { const pool = this.pools[part], i = pool.take(f, key, color); if (i >= 0) f.slots[key] = { pool, i }; };
    take('hips', 'hips', o.salvar); take('thighL', 'thigh', o.salvar); take('thighR', 'thigh', o.salvar);
    take('shinL', 'shin', o.boots); take('shinR', 'shin', o.boots); take('footL', 'foot', o.boots); take('footR', 'foot', o.boots);
    take('torso', 'torso', o.torso); take('sash', 'sash', o.sash);
    if (o.skirt === 'long') take('skirt', 'skirtLong', o.kaftan); else if (o.skirt === 'short') take('skirt', 'skirtShort', o.kaftan);
    take('head', 'head', skin);
    if (o.beard && r * 7 % 1 < 0.75) take('beard', 'beard', o.beard);
    take('armL', 'upperArm', o.sleeve); take('armR', 'upperArm', o.sleeve); take('fArmL', 'foreArm', o.sleeve); take('fArmR', 'foreArm', o.sleeve);
    take('handL', 'hand', skin); take('handR', 'hand', skin);
    if (o.hat) take('hat', o.hat, o.hatColor || '#ffffff');
    this.list.push(f);
    if (opts.prop) this.setProp(f, opts.prop, opts.propColor);
    if (opts.sheathed) this.setSheath(f, true);
    return f;
  }
  remove(f) {
    for (const s of Object.values(f.slots)) s.pool.release(s.i);
    f.slots = {};
    const i = this.list.indexOf(f); if (i >= 0) this.list.splice(i, 1);
  }
  setProp(f, prop, color = '#ffffff') {
    if (f.slots.prop) { f.slots.prop.pool.release(f.slots.prop.i); delete f.slots.prop; }
    f.prop = prop;
    if (prop) { const pool = this.pools[prop], i = pool.take(f, 'prop', color); if (i >= 0) f.slots.prop = { pool, i }; }
  }
  // A sword at the hip.
  setSheath(f, on) {
    if (f.slots.sheath) { f.slots.sheath.pool.release(f.slots.sheath.i); delete f.slots.sheath; }
    f.sheathed = on;
    if (on) { const pool = this.pools.scabbard, i = pool.take(f, 'sheath', '#ffffff'); if (i >= 0) f.slots.sheath = { pool, i }; }
  }
  setColors(f, colors) {
    Object.assign(f.outfit, colors);
    const o = f.outfit, sl = f.slots, set = (k, c) => sl[k]?.pool.color(sl[k].i, c);
    set('hips', o.salvar); set('thighL', o.salvar); set('thighR', o.salvar); set('shinL', o.boots); set('shinR', o.boots); set('footL', o.boots); set('footR', o.boots);
    set('torso', o.torso); set('sash', o.sash); set('skirt', o.kaftan); for (const k of ['armL', 'armR', 'fArmL', 'fArmR']) set(k, o.sleeve);
  }
  hide(f, hidden) { f.visible = !hidden; if (hidden) for (const s of Object.values(f.slots)) s.pool.mesh.setMatrixAt(s.i, HIDDEN); }
  // Start a timed action (attack, hit, bow, throw...).
  act(f, kind, dur = 0.5, extra = {}) { f.anim.action = { kind, t: 0, dur, ...extra }; }

  update(dt, camera, maxDist = 160) {
    this.time += dt;
    const cx = camera ? camera.position.x : 0, cz = camera ? camera.position.z : 0;
    for (const f of this.list) {
      if (!f.visible) continue;
      const d = Math.hypot(f.x - cx, f.z - cz);
      if (d > maxDist) { if (!f.culled) { f.culled = true; for (const s of Object.values(f.slots)) s.pool.mesh.setMatrixAt(s.i, HIDDEN); } continue; }
      f.culled = false;
      // Far figures animate at a lower rate.
      f.skip = (f.skip || 0) + 1;
      const every = d > 70 ? 3 : 1;
      if (f.skip < every) continue;
      const step = dt * f.skip; f.skip = 0;
      this.animate(f, step);
      this.compose(f);
    }
    for (const p of Object.values(this.pools)) p.mesh.instanceMatrix.needsUpdate = true;
  }

  // Joint angles from the state: locomotion, riding, sitting, gestures and timed actions.
  animate(f, dt) {
    const a = f.anim, j = f.j, t = (a.t += dt), sp = a.speed || 0;
    const stride = 0.9 + 0.34 * sp;
    a.phase += sp / stride * Math.PI * 2 * dt;
    const ph = a.phase;
    // Defaults: standing.
    let bob = Math.sin(t * 1.7) * 0.004, pitch = 0, roll = 0, spP = 0, spY = 0, spR = 0, hdP = 0, hdY = a.look || 0;
    // Rolls (r) are abductions: positive moves a limb away from the body on either side.
    let hipL = 0, hipR = 0, rollL = 0.03, rollR = 0.03, knL = 0.05, knR = 0.05, ankL = 0, ankR = 0;
    let shLp = 0.05, shRp = 0.05, shLr = 0.1, shRr = 0.1, shLy = 0, shRy = 0, elL = 0.15, elR = 0.15, skirt = 0;
    let lift = 0, rootPitch = 0, sit = 0;
    if (a.mode === 'move' && sp > 0.15) {
      const run = Math.min(1, Math.max(0, (sp - 2.2) / 3)), sprint = Math.min(1, Math.max(0, (sp - 5.5) / 2));
      const A = lerp(0.42, 0.85, run) + sprint * 0.15, K = lerp(0.65, 1.7, run) + sprint * 0.2;
      const sL = Math.sin(ph), sR = Math.sin(ph + Math.PI), cL = Math.cos(ph), cR = Math.cos(ph + Math.PI);
      hipL = -A * sL; hipR = -A * sR;
      knL = 0.08 + K * Math.max(0, cL) ** 1.4 + (run ? 0.25 : 0); knR = 0.08 + K * Math.max(0, cR) ** 1.4 + (run ? 0.25 : 0);
      ankL = -hipL * 0.35 - 0.1 * Math.max(0, cL); ankR = -hipR * 0.35 - 0.1 * Math.max(0, cR);
      const arm = lerp(0.32, 0.7, run);
      shLp = arm * sL * 1.1; shRp = arm * sR * 1.1; elL = lerp(0.25, 1.35, run) + Math.max(0, -sL) * 0.2; elR = lerp(0.25, 1.35, run) + Math.max(0, -sR) * 0.2;
      bob = -Math.abs(Math.cos(ph)) * lerp(0.025, 0.07, run) + lerp(0, 0.05, run);
      pitch = lerp(0.03, 0.2, run) + sprint * 0.1; spP = lerp(0.02, 0.08, run); spY = Math.sin(ph) * lerp(0.08, 0.18, run);
      hdP = -pitch * 0.6;
      skirt = -lerp(0.08, 0.35, run);
    }
    if (a.mode === 'jump') { hipL = -0.7; hipR = -0.2; knL = 1.3; knR = 0.7; shLp = -0.5; shRp = -0.6; elL = elR = 0.8; skirt = 0.2; }
    if (a.mode === 'ride') {
      const g = a.gallop || 0, b = Math.sin(ph * 2) * 0.04 * (0.3 + g);
      hipL = hipR = -1.25; rollL = 0.5; rollR = 0.5; knL = knR = 1.35; ankL = ankR = -0.25;
      shLp = shRp = -0.55 - g * 0.25; shLr = 0.18; shRr = 0.18; elL = elR = 0.95; pitch = 0.08 + g * 0.22 + b; bob = b * 0.5; skirt = 0.5;
    }
    if (a.mode === 'row') { const s = Math.sin(t * 2.6); hipL = hipR = -1.5; knL = knR = 1.5; sit = 1; shLp = shRp = -0.9 - s * 0.5; elL = elR = 0.6 + s * 0.4; pitch = 0.15 + s * 0.15; }
    if (a.mode === 'sit') { hipL = hipR = -1.55; knL = knR = 1.6; rollL = 0.25; rollR = 0.25; sit = 1; shLp = shRp = -0.35; elL = elR = 0.6; skirt = 0.8; }
    if (a.mode === 'kneel') { hipL = -1.3; knL = 2.4; hipR = 0.2; knR = 1.9; ankR = 0.5; sit = 0.55; pitch = 0.3; shLp = shRp = -0.2; }
    if (a.mode === 'fallen') { rootPitch = -Math.PI / 2 * Math.min(1, (a.fallT += dt) * 2.2); hipL = -0.2; hipR = 0.1; knL = 0.4; knR = 0.1; shLp = -2.6; shRp = -0.4; shLr = 0.6; shRr = 0.9; elL = 0.3; elR = 0.4; }
    // Gestures layered on the upper body.
    const gs = a.gesture;
    if (gs === 'talk') { shRp = -0.45 + Math.sin(t * 2.3) * 0.25; elR = 1.1 + Math.sin(t * 3.1) * 0.3; shRy = 0.3; shLp = -0.15 + Math.sin(t * 1.7 + 1) * 0.1; elL = 0.6; hdY += Math.sin(t * 0.8) * 0.15; }
    else if (gs === 'point') { shRp = -1.45; shRr = 0.15; elR = 0.05; }
    else if (gs === 'wave' || gs === 'cheer') { shRp = -2.7 + Math.sin(t * 7) * 0.2; shRr = 0.3; elR = 0.3 + Math.sin(t * 7) * 0.25; if (gs === 'cheer') { shLp = -2.6 + Math.cos(t * 7) * 0.2; shLr = 0.3; elL = 0.3; } }
    else if (gs === 'bow') { spP = 0.7; hdP = 0.2; shRp = -0.9; shRr = -0.5; elR = 1.6; shLp = 0.1; }
    else if (gs === 'kneelbow') { spP = 1.0; hdP = 0.3; shLp = shRp = -0.6; elL = elR = 0.5; }
    else if (gs === 'pray') { const c = Math.floor(t / 3) % 4; spP = c === 1 ? 1.2 : 0; if (c >= 2) { hipL = hipR = -1.6; knL = knR = 2.6; sit = 0.75; spP = c === 2 ? 1.5 : 0.2; } shLp = shRp = c === 0 ? -1.2 : -0.4; elL = elR = c === 0 ? 1.6 : 0.4; }
    else if (gs === 'work') { const s = Math.sin(t * 5); spP = 0.35 + s * 0.1; shRp = -1.3 + s * 0.8; elR = 0.8; shLp = -0.8; elL = 0.9; }
    else if (gs === 'carry') { shLp = shRp = -2.8; shLr = 0.25; shRr = 0.25; elL = elR = 1.0; }
    else if (gs === 'cower') { hipL = hipR = -1.0; knL = knR = 1.9; sit = 0.45; spP = 0.6; shLp = shRp = -2.2; elL = elR = 2.2; shLr = 0.5; shRr = 0.5; }
    else if (gs === 'hands') { shLp = shRp = -0.35; shLr = -0.2; shRr = -0.2; elL = elR = 1.7; }
    else if (gs === 'guard') { shRp = -0.25; elR = 1.2; shLp = 0.05; }
    else if (gs === 'aim') { spY = 0.9; hdY = -0.85; shLp = -1.55; shLy = 0.75; elL = 0.05; shRp = -1.45; shRy = -0.35; elR = 2.3; }
    // Timed actions override.
    const ac = a.action;
    if (ac) {
      ac.t += dt;
      const k = Math.min(1, ac.t / ac.dur);
      if (ac.kind === 'attack') {
        const v = ac.variant || 0;
        const wind = k < 0.35 ? k / 0.35 : 1, strike = k < 0.35 ? 0 : Math.min(1, (k - 0.35) / 0.3), back = k > 0.75 ? (k - 0.75) / 0.25 : 0;
        if (v === 2) { shRp = lerp(lerp(-0.4, -1.0, wind), -1.6, strike); elR = lerp(lerp(1.6, 2.2, wind), 0.1, strike); spY = lerp(lerp(0, 0.4, wind), -0.3, strike); }
        else { shRp = lerp(lerp(0.05, -2.7, wind), -0.5, strike); shRr = lerp(lerp(0.1, v ? 1.1 : 0.5, wind), v ? -0.6 : -0.25, strike); elR = lerp(lerp(0.15, 0.7, wind), 0.15, strike); spY = lerp(lerp(0, -0.55, wind), 0.45, strike); spP = 0.12 * strike; }
        if (back) { shRp = lerp(shRp, -0.4, back); spY = lerp(spY, 0, back); }
        shLp = -0.4; elL = 0.9;
      } else if (ac.kind === 'hit') { const s = Math.sin(k * Math.PI); spP = -0.35 * s; shLp = shRp = -0.5 * s; shLr = 0.6 * s; shRr = 0.6 * s; hdP = -0.3 * s; }
      else if (ac.kind === 'shoot') { spY = 0.9; hdY = -0.85; shLp = -1.55; shLy = 0.75; elL = 0.05; shRp = lerp(-1.45, -1.1, k); shRy = lerp(-0.35, 0.3, k); elR = lerp(2.3, 0.6, k); }
      else if (ac.kind === 'tackle') { pitch = 0.6 * Math.sin(k * Math.PI); shLp = shRp = -1.6; elL = elR = 0.3; }
      else if (ac.kind === 'dodge') { const s = Math.sin(k * Math.PI); pitch = 0.9 * s; hipL = hipR = -1.4 * s; knL = knR = 2.0 * s; shLp = shRp = -1.0 * s; elL = elR = 1.6 * s; lift = -0.35 * s; }
      if (ac.t >= ac.dur) a.action = null;
    }
    // Skirt hangs behind the legs and swings with them.
    a.skirt += (skirt + Math.min(hipL, hipR) * 0.35 - a.skirt) * Math.min(1, dt * 8);
    Object.assign(j, { bob, pitch, roll, spP, spY, spR, hdP, hdY, hipL, hipR, rollL, rollR, knL, knR, ankL, ankR, shLp, shRp, shLr, shRr, shLy, shRy, elL, elR, lift, rootPitch, sit });
  }

  compose(f) {
    const j = f.j, s = f.scale, sl = f.slots;
    const put = (key, m) => { const x = sl[key]; if (x) x.pool.mesh.setMatrixAt(x.i, m); };
    // Root: on a horse the saddle frame is given; otherwise feet on the ground.
    if (f.mount) M.root.copy(f.mount).multiply(M.loc.makeScale(s, s, s));
    else { E.set(j.rootPitch, f.yaw, 0, 'YXZ'); Q.setFromEuler(E); M.root.compose(V.set(f.x, f.y + j.lift * s, f.z), Q, S.set(s, s, s)); }
    const hipY = f.mount ? 0.06 : 0.95 - j.sit * 0.48 + j.bob;
    local(M.pelvis, M.root, 0, hipY, j.rootPitch ? 0.25 : 0, j.pitch * 0.6, 0, j.roll);
    put('hips', M.pelvis);
    local(M.spine, M.pelvis, 0, 0.02, 0, j.spP + j.pitch * 0.4, j.spY, j.spR);
    put('torso', M.spine);
    local(M.out, M.spine, 0, 0, 0); put('sash', M.out);
    local(M.out, M.pelvis, 0, 0.02, 0, j.rootPitch ? 0 : f.anim.skirt, 0, 0, 1 + Math.abs(f.anim.skirt) * 0.3, 1, 1 + Math.abs(f.anim.skirt) * 0.2); put('skirt', M.out);
    local(M.head, M.spine, 0, 0.53, 0.01, j.hdP, j.hdY, 0);
    put('head', M.head); put('beard', M.head); put('hat', M.head);
    // Arms.
    local(M.shL, M.spine, -0.215, 0.46, 0, j.shLp, j.shLy, -(j.shLr + 0.04)); put('armL', M.shL);
    local(M.elL, M.shL, 0, -0.3, 0, -j.elL, 0, 0); put('fArmL', M.elL);
    local(M.hdL, M.elL, 0, -0.27, 0); put('handL', M.hdL);
    local(M.shR, M.spine, 0.215, 0.46, 0, j.shRp, j.shRy, j.shRr + 0.04); put('armR', M.shR);
    local(M.elR, M.shR, 0, -0.3, 0, -j.elR, 0, 0); put('fArmR', M.elR);
    local(M.hdR, M.elR, 0, -0.27, 0); put('handR', M.hdR);
    // Legs.
    local(M.hipL, M.pelvis, -0.1, -0.03, 0, j.hipL, 0, -j.rollL); put('thighL', M.hipL);
    local(M.knL, M.hipL, 0, -0.44, 0, j.knL, 0, 0); put('shinL', M.knL);
    local(M.out, M.knL, 0, -0.43, 0, j.ankL, 0, 0); put('footL', M.out);
    local(M.hipR, M.pelvis, 0.1, -0.03, 0, j.hipR, 0, j.rollR); put('thighR', M.hipR);
    local(M.knR, M.hipR, 0, -0.44, 0, j.knR, 0, 0); put('shinR', M.knR);
    local(M.out, M.knR, 0, -0.43, 0, j.ankR, 0, 0); put('footR', M.out);
    // Things in hand or at the belt.
    if (sl.prop) {
      const p = f.prop;
      if (p === 'sword') local(M.out, M.hdR, 0, -0.06, 0.02, -Math.PI / 2 + 0.25, 0, 0);
      else if (p === 'bow') local(M.out, M.hdL, 0, -0.06, 0, 0, Math.PI / 2, 0);
      else if (p === 'spear' || p === 'staff' || p === 'banner' || p === 'musket') local(M.out, M.hdR, 0, -0.05, 0, p === 'musket' ? 0.2 : 0, 0, 0);
      else if (p === 'basket' || p === 'sack') local(M.out, M.head, 0, 0.18, 0);
      else if (p === 'tray') local(M.out, M.head, 0, 0.3, 0);
      else if (p === 'lantern') local(M.out, M.hdL, 0, -0.05, 0);
      else if (p === 'oar') local(M.out, M.hdR, 0, -0.05, 0, 0.9, 0, 0);
      else local(M.out, M.hdR, 0, -0.05, 0);
      put('prop', M.out);
    }
    if (sl.sheath) { local(M.out, M.pelvis, -0.21, 0.02, 0.04, 2.55, 0, -0.18); put('sheath', M.out); }
  }
  // Where a figure's right hand is (for hits, muzzle flashes and pickups).
  handPos(f, out = new THREE.Vector3()) { return out.setFromMatrixPosition(M.hdR); }
}
