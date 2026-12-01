// The battlefield: the regiment simulation staged in 3D. Every regiment is a block of instanced
// soldiers who march, aim, clash, fall and flee; guns roar and smoke, walls crumble, mines go up.
import * as THREE from 'three';
import { Builder, lit, rand, shapes } from './geometry.js';
import { People } from './people.js';
import { LightRig, lightAt } from './sky.js';
import { KINDS, guns as gunsOf } from '../core/battle.js';

const SX = 2.4, LANE = 28, FIG = 1.9, MAX_BODIES = 240, CAP = 640, HORSE_CAP = 260;
const toX = x => (x - 50) * SX;
const WALL_X = toX(88), WALL_H = 13, WALL_T = 6, WALL_Z = 130, SEG = 32.5;
const TOWERS = [-130, -97.5, -65, -32.5, 0, 32.5, 65, 97.5, 130];
const FRAGILE = [0.55, 0.75, 1.0, 1.45, 1.35, 0.95, 0.7, 0.5];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const segOf = z => clamp(Math.floor((z + WALL_Z) / SEG), 0, 7);
const HORSES = ['#6b4a31', '#3a2a22', '#8a5a3a', '#d8d0c0', '#5a4636'];

// Ground, vegetation and the enemy's stronghold for each campaign.
const THEATRES = {
  belgrad: { ground: ['#6f9a46', '#80a852', '#628a3f'], dirt: '#9c8a60', hill: '#647a44', water: 'back', trees: 'oak', fort: 'danube', foe: 'macar', hour: 14.2 },
  rodos: { ground: ['#a39a60', '#b4a66c', '#8f8a58'], dirt: '#b39b72', hill: '#8c875e', water: 'back', trees: 'olive', fort: 'knights', foe: 'rodos', hour: 16.2 },
  mohac: { ground: ['#74a04a', '#86ad56', '#66903f'], dirt: '#9a8858', hill: '#6a8446', water: 'side', trees: 'oak', foe: 'macar', hour: 13.6, camp: true },
  viyana: { ground: ['#8f9650', '#a39a56', '#7f8a48'], dirt: '#94825a', hill: '#77784a', water: 'back', trees: 'autumn', fort: 'vienna', foe: 'habsburg', hour: 15.2 },
  bagdat: { ground: ['#c9a96c', '#d6b77c', '#bb9a5e'], dirt: '#c4a272', hill: '#ad8c5c', water: 'back', trees: 'palm', foe: 'safevi', hour: 10.4, camp: true }
};

// Uniforms of both armies. Each entry returns the figure's role, clothes, horse and banner.
const OWN = {
  yeniceri: i => ({ role: 'janissary', look: { robe: i % 6 === 5 ? '#8a2f2f' : i % 2 ? '#2f4f86' : '#365690' }, banner: '#b3262f' }),
  topcu: () => ({ role: 'topcu' }),
  sipahi: i => ({ role: 'sipahi', horse: HORSES[i % 5], banner: '#b3262f' }),
  timarli: i => { const c = ['#4f6b3a', '#9a7a3a', '#6b3d5a', '#7a5a3a'][i % 4]; return { role: 'sipahi', look: { robe: c, arm: c, torso: '#c9b48a', hat: i % 3 ? 'turban' : 'helmet' }, horse: HORSES[(i + 1) % 5], banner: '#2f6b4f' }; },
  akinci: i => ({ role: 'townsman', look: { robe: '#8a6a4a', arm: '#8a6a4a', torso: '#c9a26a', hat: 'cap', capColor: '#8a2f2f' }, horse: HORSES[(i + 2) % 5], banner: '#e8dcc0' })
};
const FOE = {
  macar: {
    piyade: i => { const c = ['#7a2f2f', '#2f5a3a', '#e3dccb'][i % 3]; return { role: 'pikeman', look: { robe: c, arm: c } }; },
    garnizon: i => ({ role: 'pikeman', look: { robe: ['#7a2f2f', '#5a5a5a'][i % 2] } }),
    sovalye: i => ({ role: 'knight', horse: ['#d8d0c0', '#3a2a22', '#8a5a3a'][i % 3] }),
    dusmanTop: () => ({ role: 'topcu', look: { capColor: '#7a2f2f', robe: '#5a4a3a', arm: '#5a4a3a' } })
  },
  rodos: {
    garnizon: i => ({ role: 'knight', look: { robe: '#9e2a2a', arm: '#9e2a2a', torso: '#e6e2da' }, prop: i % 2 ? 'spear' : undefined }),
    sovalye: i => ({ role: 'knight', look: { robe: '#9e2a2a', arm: '#9e2a2a', torso: '#e6e2da' }, horse: ['#d8d0c0', '#3a2a22'][i % 2] }),
    dusmanTop: () => ({ role: 'topcu', look: { capColor: '#9e2a2a' } })
  },
  habsburg: {
    garnizon: i => ({ role: 'pikeman', look: { robe: ['#c9a23a', '#2b2b2b', '#a83a2a'][i % 3], arm: ['#c9a23a', '#2b2b2b', '#a83a2a'][i % 3], torso: ['#2b2b2b', '#c9a23a', '#e8e0d0'][i % 3] } }),
    sovalye: i => ({ role: 'knight', horse: ['#3a2a22', '#d8d0c0'][i % 2] }),
    dusmanTop: () => ({ role: 'topcu', look: { capColor: '#2b2b2b' } })
  },
  safevi: {
    piyade: i => { const c = ['#6b3d5a', '#2f5a6b', '#8a5a2a'][i % 3]; return { role: 'townsman', look: { robe: c, arm: c, torso: '#d6c49a', hat: 'kavuk', capColor: '#c8342e' }, prop: 'spear' }; },
    kizilbas: i => ({ role: 'sipahi', look: { robe: '#a83a2a', arm: '#a83a2a', torso: '#c9a24a', hat: 'kavuk', capColor: '#d23a32' }, horse: HORSES[i % 5] }),
    dusmanTop: () => ({ role: 'topcu', look: { capColor: '#c8342e' } })
  }
};

// A soft, lumpy puff for smoke, dust and flashes.
let puffTex;
function puff() {
  if (puffTex) return puffTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = rand(7);
  for (let i = 0; i < 7; i++) {
    const x = 32 + (r() - 0.5) * 18, y = 32 + (r() - 0.5) * 18, s = 12 + r() * 12;
    const grad = g.createRadialGradient(x, y, 0, x, y, s);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  }
  return (puffTex = new THREE.CanvasTexture(c));
}

// Particles with their own size, opacity and colour, sized in world units.
class Particles {
  constructor(scene, cap, additive) {
    this.cap = cap; this.next = 0; this.live = 0;
    this.pos = new Float32Array(cap * 3); this.size = new Float32Array(cap); this.alpha = new Float32Array(cap); this.tint = new Float32Array(cap * 3);
    this.p = Array.from({ length: cap }, () => ({ age: 1, life: 0 }));
    const g = new THREE.BufferGeometry();
    const attr = (name, arr, n) => g.setAttribute(name, new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage));
    attr('position', this.pos, 3); attr('size', this.size, 1); attr('alpha', this.alpha, 1); attr('tint', this.tint, 3);
    this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, scale: { value: 800 } }]),
      vertexShader: `attribute float size; attribute float alpha; attribute vec3 tint; uniform float scale; varying float vA; varying vec3 vT;
        #include <fog_pars_vertex>
        void main(){ vA = alpha; vT = tint; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * scale / max(1.0, -mvPosition.z); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; varying float vA; varying vec3 vT;
        #include <fog_pars_fragment>
        void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vT, t.a * vA);
          #include <fog_fragment>
        }`,
      transparent: true, depthWrite: false, fog: !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    this.mat.uniforms.map.value = puff();
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 3 : 2;
    g.setDrawRange(0, 0);
    scene.add(this.points);
    this.c = new THREE.Color();
  }
  emit(x, y, z, o) {
    const p = this.p[this.next]; this.next = (this.next + 1) % this.cap;
    this.c.set(o.color || '#ffffff');
    Object.assign(p, { x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, age: 0, life: o.life || 1, s0: o.s0 ?? 2, s1: o.s1 ?? o.s0 ?? 2, a: o.alpha ?? 1, r: this.c.r, g: this.c.g, b: this.c.b, drag: o.drag ?? 0.6, grav: o.grav || 0, flash: !!o.flash });
  }
  clear() { for (const p of this.p) p.age = p.life = 1; this.points.geometry.setDrawRange(0, 0); }
  update(dt) {
    let n = 0;
    const P = this.pos, S = this.size, A = this.alpha, T = this.tint;
    for (const p of this.p) {
      if (p.age >= p.life) continue;
      p.age += dt;
      if (p.age >= p.life) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = p.age / p.life;
      P[n * 3] = p.x; P[n * 3 + 1] = p.y; P[n * 3 + 2] = p.z;
      S[n] = p.s0 + (p.s1 - p.s0) * Math.sqrt(t);
      A[n] = p.a * (p.flash ? (1 - t) * (1 - t) : Math.min(1, t * 8) * (1 - t));
      T[n * 3] = p.r; T[n * 3 + 1] = p.g; T[n * 3 + 2] = p.b;
      n++;
    }
    const g = this.points.geometry;
    for (const k of ['position', 'size', 'alpha', 'tint']) g.attributes[k].needsUpdate = true;
    g.setDrawRange(0, n);
  }
}

// A field gun: carriage, wheels and a bronze barrel pointing along +x.
function gunGeometry() {
  const b = new Builder();
  b.box(-0.6, 0.5, 0, 3.6, 0.55, 1.5, '#5a3d27');
  b.box(-2.6, 0.2, 0, 1.6, 0.4, 0.8, '#4a3020');
  for (const z of [-0.95, 0.95]) b.add(shapes.cyl(10), 0, 1.0, z - 0.14, 1.0, 0.28, 1.0, '#4a3020', 0, Math.PI / 2);
  b.add(shapes.frustum(0.72, 9), -1.4, 1.35, 0, 0.5, 4.8, 0.5, '#9a7638', 0, 0, -Math.PI / 2);
  b.add(shapes.cyl(8), 3.3, 1.35, 0, 0.42, 0.25, 0.42, '#7a5a2a', 0, 0, -Math.PI / 2);
  return b;
}

export class Battlefield {
  constructor(engine) {
    this.engine = engine;
    this.scene = new THREE.Scene();
    const citySun = engine.sun;
    this.lights = new LightRig(this.scene, engine);
    engine.sun = citySun;
    this.scene.fog.near = 520; this.scene.fog.far = 1800;
    this.static = null;
    this.on = false;
    this.focus = new THREE.Vector3(); this.focusS = new THREE.Vector3();
    this.followFn = () => this.focusS;
    this.standY = (x, z) => this.stand(x, z);
  }

  // ---------- Terrain ----------
  height(x, z) {
    const t = this.th;
    let h = Math.sin(x * 0.019 + 1.3) * Math.cos(z * 0.025 - 0.4) * 1.1 + Math.sin(x * 0.043 + z * 0.031) * 0.6;
    const ex = Math.max(0, -x - 205, x - (t.water === 'back' ? 600 : 235)), ez = Math.max(0, Math.abs(z) - 150);
    const e = Math.min(1, Math.hypot(ex, ez) / 170);
    h += e * e * (36 + Math.sin(x * 0.011 + z * 0.017) * 16);
    if (t.water === 'back') { const w = smooth(236, 262, x) * (1 - smooth(430, 470, x)); h = h * (1 - w) - 4.5 * w + smooth(430, 520, x) * 10; }
    if (t.water === 'side') { const w = smooth(158, 182, z) * (1 - smooth(330, 370, z)); h = h * (1 - w) - 4.5 * w + smooth(330, 420, z) * 8; }
    if (t.fort) h += smooth(WALL_X - 34, WALL_X - 6, x) * (1 - smooth(WALL_X + 102, WALL_X + 118, x)) * (1 - smooth(132, 150, Math.abs(z))) * 2.4;
    return h;
  }
  stand(x, z) {
    const g = this.height(x, z);
    if (this.th.fort && Math.abs(x - WALL_X) < WALL_T / 2 + 0.4 && Math.abs(z) < WALL_Z) return g + WALL_H * this.segH[segOf(z)];
    return g;
  }
  groundColor(x, z, h, out) {
    const t = this.th, C = this.C;
    const n = Math.sin(x * 0.05 + z * 0.03) + Math.sin(x * 0.013 - z * 0.041) * 0.8 + Math.sin(z * 0.09 + x * 0.002) * 0.4;
    out.copy(n > 0.75 ? C.g1 : n < -0.75 ? C.g2 : C.g0);
    const hash = (Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    const front = t.fort ? WALL_X - 8 : 165;
    if (Math.abs(z) < 112 && x > -150 && x < front) out.lerp(C.dirt, 0.05 + Math.abs(hash) * 0.08 + Math.max(0, Math.sin(x * 0.03 + z * 0.05)) * 0.12);
    const road = Math.abs(z - Math.sin(x * 0.012) * 9);
    if (road < 4 && x < (t.fort ? WALL_X : 600)) out.lerp(C.road, 0.55);
    const e = Math.min(1, Math.max(0, h - 3) / 30);
    if (e > 0) out.lerp(C.hill, e);
    if (t.fort && x > WALL_X + 3 && x < WALL_X + 102 && Math.abs(z) < WALL_Z - 2) out.lerp(C.pave, 0.75);
    if (h < 0.7 && h > -1.6) out.lerp(C.shore, 0.7);
    if (h <= -1.6) out.copy(C.mud);
    return out;
  }
  buildGround() {
    const X0 = -560, X1 = 640, Z0 = -460, Z1 = 460, N = 10;
    const nx = (X1 - X0) / N, nz = (Z1 - Z0) / N;
    const H = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = this.height(X0 + i * N, Z0 + j * N);
    const pos = new Float32Array(nx * nz * 18), col = new Float32Array(nx * nz * 18), c = new THREE.Color();
    let k = 0;
    const put = (x, y, z) => { pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; k += 3; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = X0 + i * N, z = Z0 + j * N;
      const a = H[j * (nx + 1) + i], b = H[(j + 1) * (nx + 1) + i], d = H[j * (nx + 1) + i + 1], e = H[(j + 1) * (nx + 1) + i + 1];
      for (const [tri, hs] of [[0, (a + b + d) / 3], [1, (d + b + e) / 3]]) {
        this.groundColor(x + (tri ? 6.6 : 3.3), z + (tri ? 6.6 : 3.3), hs, c);
        c.multiplyScalar(0.95 + Math.abs(Math.sin(x * 3.1 + z * 1.7 + tri)) * 0.08);
        if (!tri) { put(x, a, z); put(x, b, z + N); put(x + N, d, z); }
        else { put(x + N, d, z); put(x, b, z + N); put(x + N, e, z + N); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, lit()); m.receiveShadow = true;
    return m;
  }
  buildWater() {
    const t = this.th;
    const g = t.water === 'side' ? new THREE.PlaneGeometry(1400, 260).rotateX(-Math.PI / 2).translate(40, -1.1, 290) : new THREE.PlaneGeometry(240, 1100).rotateX(-Math.PI / 2).translate(360, -1.1, 0);
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: t.fort === 'knights' ? '#2f6f8c' : t.trees === 'palm' ? '#5f7f6a' : '#4a7a86', transparent: true, opacity: 0.93 }));
  }
  // Trees and rocks around the edges of the field.
  buildFlora(group) {
    const t = this.th, r = rand(41);
    const kinds = {
      oak: () => new Builder().cyl(0, 0, 0, 0.55, 3.4, '#5a4030', 6).add(shapes.ico(0), 0, 5.6, 0, 3.6, 3.2, 3.6, '#ffffff').add(shapes.ico(0), 1.2, 7.2, 0.4, 2.4, 2.2, 2.4, '#f2f2f2'),
      autumn: () => new Builder().cyl(0, 0, 0, 0.5, 3.6, '#5a4030', 6).add(shapes.ico(0), 0, 5.6, 0, 3.2, 3.4, 3.2, '#ffffff').add(shapes.ico(0), -1, 7.4, 0.6, 2.2, 2.0, 2.2, '#f0f0f0'),
      olive: () => new Builder().cyl(0, 0, 0, 0.45, 2.2, '#6b5a4a', 6).add(shapes.ico(0), 0, 3.4, 0, 3.0, 1.9, 3.0, '#ffffff'),
      palm: () => {
        const b = new Builder().frustum(0, 0, 0, 0.45, 0.6, 10, '#8a6a48', 6);
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2 + (i % 2) * 0.2, s = Math.sin(a), c = Math.cos(a), L = 5.5 + (i % 3);
          const base = [0, 9.8, 0], tip = [s * L, 7.4 + (i % 2) * 1.2, c * L], l = [s * L * 0.45 + c * 1.1, 10.3, c * L * 0.45 - s * 1.1], r = [s * L * 0.45 - c * 1.1, 10.3, c * L * 0.45 + s * 1.1];
          b.tri(base, l, tip, '#ffffff').tri(base, tip, r, '#ffffff').tri(base, tip, l, '#e8e8e8').tri(base, r, tip, '#e8e8e8');
        }
        return b;
      },
      poplar: () => new Builder().cyl(0, 0, 0, 0.4, 2, '#5a4030', 6).add(shapes.cone(7), 0, 1.6, 0, 1.9, 11, 1.9, '#ffffff')
    };
    const tints = { oak: ['#5f8a3e', '#6f9446', '#527a38'], autumn: ['#d88a3a', '#c9a640', '#b8642e', '#7f8a3e'], olive: ['#8a9a6a', '#9aa47a', '#7a8a5e'], palm: ['#5f8a3e', '#6f8a40'], poplar: ['#5f8a3e', '#6a9040'] };
    const place = (kind, count, accept) => {
      const geo = kinds[kind]().mesh().geometry, mesh = new THREE.InstancedMesh(geo, lit(), count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
      let n = 0;
      for (let tries = 0; tries < count * 20 && n < count; tries++) {
        const x = -540 + r() * 1150, z = -440 + r() * 880, h = this.height(x, z);
        if (!accept(x, z, h)) continue;
        const k = 0.8 + r() * 0.7;
        m.compose(p.set(x, h - 0.3, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), s.set(k, k * (0.85 + r() * 0.3), k));
        mesh.setMatrixAt(n, m); mesh.setColorAt(n, c.set(tints[kind][n % tints[kind].length]));
        n++;
      }
      mesh.count = n; mesh.castShadow = true; mesh.receiveShadow = true;
      group.add(mesh);
    };
    const outside = (x, z, h) => h > 0.8 && !(Math.abs(z) < 150 && x > -250 && x < (t.fort ? WALL_X + 110 : 250)) && !(x < -170 && x > -250 && Math.abs(z) < 140);
    place(t.trees, 150, outside);
    if (t.trees !== 'palm') place('poplar', 40, (x, z, h) => outside(x, z, h) && h < 4 && (t.water === 'back' ? x > 180 : t.water === 'side' ? z > 120 : true));
    else place('palm', 60, (x, z, h) => h > 0.6 && h < 3 && x > 200);
    // Rocks on the slopes.
    const rock = new THREE.InstancedMesh(new Builder().add(shapes.ico(0), 0, 0, 0, 1, 0.7, 1, '#9a948a').mesh().geometry, lit(), 60), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < 400 && n < 60; i++) { const x = -540 + r() * 1150, z = -440 + r() * 880, h = this.height(x, z); if (h < 8) continue; m.compose(p.set(x, h, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), s.setScalar(2 + r() * 4)); rock.setMatrixAt(n++, m); }
    rock.count = n; rock.castShadow = true; group.add(rock);
  }
  // The Ottoman camp behind our lines: the sultan's red tent, the horse-tail standards and rows of tents.
  buildCamp(B) {
    const g = (x, z) => this.height(x, z), r = rand(5);
    const ox = -200;
    B.cyl(ox, g(ox, 0) - 0.5, 0, 9, 5.5, '#b3262f', 12).cone(ox, g(ox, 0) + 5, 0, 10.6, 7.5, '#c8343a', 12).cyl(ox, g(ox, 0) + 5, 0, 10.4, 0.6, '#d8b35a', 12).alem(ox, g(ox, 0) + 12.4, 0, 2.6);
    for (const z of [-7, 0, 7]) { const x = ox + 15, y = g(x, z); B.cyl(x, y, z, 0.22, 11, '#6b4a31', 5).cone(x, y + 7.6, z, 1.0, 3.2, '#2a2420', 7).sphere(x, y + 11.3, z, 0.6, '#d8b35a', 6, 4); }
    for (let i = 0; i < 46; i++) {
      const x = -178 - r() * 70, z = (r() < 0.5 ? -1 : 1) * (24 + r() * 120), y = g(x, z), s = 0.8 + r() * 0.5;
      B.cyl(x, y - 0.3, z, 3.1 * s, 2.6 * s, i % 3 ? '#efe6d2' : '#e6d6b4', 9).cone(x, y + 2.2 * s, z, 3.6 * s, 3.6 * s, i % 4 ? '#efe6d2' : '#c8343a', 9).cyl(x, y + 2.15 * s, z, 3.55 * s, 0.35, '#b3262f', 9);
    }
  }
  // Enemy laager: a ring of wagons and tents in the enemy colours.
  buildEnemyCamp(B, color) {
    const g = (x, z) => this.height(x, z), r = rand(9);
    for (let z = -112; z <= 112; z += 9.5) {
      const x = 172 + Math.sin(z * 0.04) * 6, y = g(x, z);
      B.box(x, y + 1.1, z, 3.2, 1.6, 7, '#6b4a31').box(x, y + 2.7, z, 3.0, 0.3, 6.6, '#8a6a46');
      for (const dz of [-2.6, 2.6]) for (const dx of [-1.6, 1.85]) B.add(shapes.cyl(8), x + dx, y + 1.05, z + dz, 1.05, 0.25, 1.05, '#3a2a20', 0, 0, Math.PI / 2);
      if (r() < 0.55) B.hipRoof(x, y + 3.0, z, 3.0, 6.6, 1.7, '#e8e0d0');
    }
    for (let i = 0; i < 26; i++) {
      const x = 190 + r() * 40, z = -100 + r() * 200, y = g(x, z), s = 0.8 + r() * 0.4;
      B.cyl(x, y - 0.3, z, 3 * s, 2.4 * s, '#e8e0d0', 8).cone(x, y + 2.1 * s, z, 3.5 * s, 3.4 * s, i % 2 ? color : '#e8e0d0', 8);
    }
    for (const z of [-60, 0, 60]) { const x = 182, y = g(x, z); B.cyl(x, y, z, 0.2, 10, '#5a4030', 5).box(x + 1.6, y + 7.4, z, 3.2, 2.2, 0.15, color); }
  }
  // The fortress: towers, gatehouse, side and back walls, the town inside and a landmark per city.
  buildFortress(B, style, color) {
    const g = (x, z) => this.height(x, z), r = rand(13);
    const stone = style === 'knights' ? '#cdb791' : style === 'vienna' ? '#b8ab94' : '#bdae92', roof = style === 'knights' ? '#b99a70' : '#9a4a3a';
    const merl = (x0, z0, x1, z1, y) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 3.4); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; B.box(x, y, z, 1.6, 1.8, 1.6, stone); } };
    const back = WALL_X + 100;
    // Side and back walls (the front wall is built in segments that can fall).
    for (const s of [-1, 1]) { const z = s * WALL_Z, y = Math.min(g(WALL_X, z), g(back, z)) - 1; B.box((WALL_X + back) / 2, y, z, back - WALL_X, WALL_H + 1, WALL_T, stone); merl(WALL_X, z + s * 2.4, back, z + s * 2.4, y + WALL_H + 1); }
    { const y = g(back, 0) - 1; B.box(back, y, 0, WALL_T, WALL_H + 1, WALL_Z * 2, stone); merl(back + 2.4, -WALL_Z, back + 2.4, WALL_Z, y + WALL_H + 1); }
    const tower = (x, z, big) => {
      const y = g(x, z) - 1, h = WALL_H + (big ? 9 : 6);
      if (style === 'knights') { B.box(x, y, z, big ? 14 : 11, h, big ? 14 : 11, stone); merl(x - 5.6, z - 5.6, x - 5.6, z + 5.6, y + h); merl(x + 5.6, z - 5.6, x + 5.6, z + 5.6, y + h); merl(x - 5.6, z - 5.6, x + 5.6, z - 5.6, y + h); merl(x - 5.6, z + 5.6, x + 5.6, z + 5.6, y + h); }
      else { B.cyl(x, y, z, big ? 6.5 : 5.4, h, stone, 12).cone(x, y + h, z, (big ? 6.5 : 5.4) + 0.8, big ? 9 : 7, roof, 12); }
    };
    for (const z of TOWERS) if (z) tower(WALL_X, z);
    for (const z of [-WALL_Z, WALL_Z]) tower(back, z);
    tower(back, 0, true);
    // Gatehouse with its dark arch.
    { const y = g(WALL_X, 0) - 1; B.box(WALL_X, y, 0, 13, WALL_H + 10, 18, stone); merl(WALL_X - 6, -8.4, WALL_X - 6, 8.4, y + WALL_H + 10); B.panel(WALL_X - 6.6, y + 1, 0, 7, 11, '#2a2420', -Math.PI / 2, true); B.cyl(WALL_X, y + WALL_H + 10, 0, 0.2, 7, '#5a4030', 5).box(WALL_X, y + WALL_H + 14.6, 1.8, 0.15, 2.4, 3.6, color); }
    // The town inside.
    const spots = [];
    for (let i = 0; i < 160 && spots.length < 52; i++) {
      const x = WALL_X + 14 + r() * 80, z = -118 + r() * 236;
      if (spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 10) || (Math.abs(x - (WALL_X + 58)) < 22 && Math.abs(z) < 30)) continue;
      spots.push([x, z]);
    }
    for (const [x, z] of spots) {
      const w = 6 + r() * 5, d = 6 + r() * 4, h = 5 + r() * 5, y = g(x, z) - 0.5;
      const wall = ['#e3d7bd', '#d6c6a4', '#e8dfca', '#cdb995'][Math.floor(r() * 4)];
      B.box(x, y, z, w, h, d, wall);
      if (style === 'knights') { if (r() < 0.2) B.dome(x, y + h, z, Math.min(w, d) * 0.35, '#e8dfca', Math.min(w, d) * 0.3, 8, 3); }
      else B.hipRoof(x, y + h, z, w + 0.8, d + 0.8, 3 + r() * 1.6, ['#9a4a3a', '#a85a40', '#8a4232'][Math.floor(r() * 3)]);
    }
    const cx = WALL_X + 58, y0 = g(cx, 0) - 0.5;
    if (style === 'vienna') {
      // St. Stephen's: a long nave under a steep roof and the tall south spire.
      B.box(cx, y0, 0, 44, 18, 16, '#cbbd9e').hipRoof(cx, y0 + 18, 0, 45, 17, 17, '#5f7258');
      B.box(cx - 10, y0, 12, 11, 40, 11, '#c2b394').box(cx - 10, y0 + 40, 12, 7.5, 18, 7.5, '#c2b394').cone(cx - 10, y0 + 58, 12, 5, 30, '#b8a988', 8).alem(cx - 10, y0 + 88, 12, 1.6, '#d8b35a');
    } else if (style === 'knights') {
      // The Grand Master's palace with its round corner towers.
      B.box(cx, y0, 0, 34, 18, 34, '#cdb791'); merl(cx - 17, -17, cx + 17, -17, y0 + 18); merl(cx - 17, 17, cx + 17, 17, y0 + 18); merl(cx - 17, -17, cx - 17, 17, y0 + 18);
      for (const [dx, dz] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) B.cyl(cx + dx, y0, dz, 4.6, 24, '#c9b28a', 10);
      B.cyl(cx, y0 + 18, 0, 0.25, 8, '#5a4030', 5).box(cx + 2, y0 + 24, 0, 4, 2.6, 0.15, color);
    } else {
      // Belgrade's upper town: a great keep and a church with a lead spire.
      B.box(cx, y0, -14, 18, 34, 18, stone); merl(cx - 9, -23, cx + 9, -23, y0 + 34); merl(cx - 9, -5, cx + 9, -5, y0 + 34); merl(cx - 9, -23, cx - 9, -5, y0 + 34); merl(cx + 9, -23, cx + 9, -5, y0 + 34);
      B.box(cx + 4, y0, 22, 26, 12, 12, '#dccfb2').hipRoof(cx + 4, y0 + 12, 22, 27, 13, 6, '#9a4a3a').box(cx - 9, y0, 22, 7, 24, 7, '#dccfb2').cone(cx - 9, y0 + 24, 22, 4.6, 12, '#6a7a82', 8);
      B.cyl(cx, y0 + 34, -14, 0.25, 8, '#5a4030', 5).box(cx + 2, y0 + 40, -14, 4, 2.6, 0.15, color);
    }
  }
  buildSegments(group, style) {
    const stone = style === 'knights' ? '#cdb791' : style === 'vienna' ? '#b8ab94' : '#bdae92';
    const mat = lit();
    this.segs = [];
    for (let i = 0; i < 8; i++) {
      const z0 = -WALL_Z + i * SEG, z1 = z0 + SEG, zc = (z0 + z1) / 2;
      const B = new Builder(), len = SEG - (TOWERS[i] === 0 || TOWERS[i + 1] === 0 ? 9 : 5);
      B.box(0, 0, 0, WALL_T, WALL_H + 1.5, len, stone).box(-WALL_T / 2 - 0.1, 0.2, 0, 0.3, 3, len, '#a89a80');
      for (let z = -len / 2 + 1; z <= len / 2 - 1; z += 3.4) B.box(-WALL_T / 2 + 0.8, WALL_H + 1.5, z, 1.6, 1.9, 1.7, stone);
      const wall = B.mesh(mat);
      wall.position.set(WALL_X, Math.min(this.height(WALL_X, z0), this.height(WALL_X, z1)) - 1.5, zc + (TOWERS[i] === 0 ? 2 : TOWERS[i + 1] === 0 ? -2 : 0));
      wall.castShadow = true; wall.receiveShadow = true;
      const R = new Builder(), rr = rand(31 + i);
      for (let k = 0; k < 9; k++) R.add(shapes.ico(0), (rr() - 0.5) * 6, -1, (rr() - 0.5) * len * 0.9, 3 + rr() * 3, 2.2 + rr() * 2.5, 3 + rr() * 3, ['#a69a84', '#968b78', '#b4a88f'][k % 3]);
      const rubble = R.mesh(mat);
      rubble.position.set(WALL_X - 4.5, this.height(WALL_X - 4.5, zc), zc); rubble.castShadow = true; rubble.receiveShadow = true; rubble.visible = false;
      group.add(wall, rubble);
      this.segs.push({ wall, rubble, zc, len });
    }
  }
  build(id, color) {
    if (this.static) { this.scene.remove(this.static); this.static.traverse(o => { o.geometry?.dispose(); }); }
    this.th = THEATRES[id] || THEATRES.mohac;
    const t = this.th;
    this.C = { g0: new THREE.Color(t.ground[0]), g1: new THREE.Color(t.ground[1]), g2: new THREE.Color(t.ground[2]), dirt: new THREE.Color(t.dirt), hill: new THREE.Color(t.hill), road: new THREE.Color('#b19a6c'), shore: new THREE.Color('#b9a97c'), mud: new THREE.Color('#6f6a52'), pave: new THREE.Color('#a39880') };
    this.segH = new Array(8).fill(1);
    const group = new THREE.Group();
    group.add(this.buildGround(), this.buildWater());
    this.buildFlora(group);
    const B = new Builder();
    this.buildCamp(B);
    if (t.fort) { this.buildFortress(B, t.fort, color); this.buildSegments(group, t.fort); }
    else { this.segs = []; if (t.camp) this.buildEnemyCamp(B, color); }
    const statics = B.mesh(lit()); statics.castShadow = true; statics.receiveShadow = true;
    group.add(statics);
    this.scene.add(group);
    this.static = group; this.builtId = id;
    // Instanced guns and cannonballs.
    if (!this.gunMesh) {
      this.gunMesh = new THREE.InstancedMesh(gunGeometry().mesh().geometry, lit(), 30); this.gunMesh.castShadow = true; this.gunMesh.frustumCulled = false; this.scene.add(this.gunMesh);
      this.ballMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.7, 6, 4), new THREE.MeshLambertMaterial({ color: '#2a2622' }), 48); this.ballMesh.frustumCulled = false; this.scene.add(this.ballMesh);
      this.smoke = new Particles(this.scene, 1100, false);
      this.glow = new Particles(this.scene, 420, true);
    }
  }

  // ---------- Armies ----------
  show(b, target, { id, season = 1 } = {}) {
    if (this.builtId !== id) this.build(id, target.color);
    this.clearArmies();
    this.b = b; this.target = target; this.time = 0; this.on = true; this.over = false;
    this.rnd = rand((b.rng ^ 0x5bd1e995) >>> 0);
    this.people = this.people || new People(this.scene, CAP, HORSE_CAP);
    this.horses = 0; this.units = []; this.bodies = []; this.balls = []; this.guns = []; this.spot = null; this.started = false;
    this.foe = FOE[this.th.foe];
    for (const r of b.regs) this.spawn(r);
    this.spawnCourt(b);
    this.updateWalls(b, true);
    this.started = true;
    for (const u of this.units) this.updateUnit(u, 0, b, true);
    this.people.update(0, this.standY);
    const L = lightAt(this.th.hour, season, 'clear');
    this.L = L;
    this.focusFrom(b); this.focusS.copy(this.focus);
    this.lights.apply(L, this.focusS);
    const portrait = innerHeight > innerWidth;
    this.engine.pushView(this.scene, r => {
      r.bounds = { minX: -300, maxX: 320, minZ: -240, maxZ: 240, minD: 40, maxD: 560, minP: 0.3, maxP: 1.3 };
      r.groundAt = (x, z) => Math.max(-1, this.height(x, z));
      r.set(new THREE.Vector3(this.focus.x - 120, 0, 0), portrait ? 440 : 360, Math.PI / 2 + 0.55, 0.95, true);
      r.set(this.focusS, portrait ? 300 : 230, Math.PI / 2, 0.74);
      r.touched = 0; r.follow = this.followFn;
    });
  }
  hide() {
    if (!this.on) return;
    this.on = false;
    this.clearArmies();
    this.engine.popView();
  }
  clearArmies() {
    if (!this.people) return;
    for (const c of [...this.people.list]) this.people.remove(c);
    this.units = []; this.bodies = []; this.balls = []; this.court = null; this.horses = 0;
    if (this.gunMesh) { this.gunMesh.count = 0; this.ballMesh.count = 0; this.smoke.clear(); this.glow.clear(); }
  }
  addFigure(L, x, z, side) {
    if (this.people.list.length >= CAP - 8) return null;
    const horse = L.horse && this.horses < HORSE_CAP - 4 ? L.horse : undefined;
    if (horse) this.horses++;
    const f = this.people.add(L.role, x, z, { look: L.look, horse, horseScale: FIG, scale: FIG, prop: L.prop, yaw: side ? -Math.PI / 2 : Math.PI / 2, pose: 'stand' });
    f.jx = (this.rnd() - 0.5) * 1.3; f.jz = (this.rnd() - 0.5) * 1.3; f.ph = this.rnd() * 10;
    return f;
  }
  spawn(r) {
    const k = KINDS[r.kind], side = r.side;
    const pick = side === 0 ? OWN[r.kind] : (this.foe[r.kind] || FOE.macar[r.kind] || FOE.macar.piyade);
    const u = { r, k, side, cav: !!k.cav, figs: [], cols: 1, timer: this.rnd() * 2, flee: 0, contact: false, firing: false, cx: toX(r.x), cz: r.lane * LANE, guns: [], banner: side ? this.target.color : (pick(0).banner || '#b3262f') };
    let n;
    if (k.guns) {
      const ng = clamp(Math.round(gunsOf(r) / (side ? 6 : 5)), 2, 10);
      for (let i = 0; i < ng && this.guns.length < 30; i++) { const gun = { u, i, x: 0, z: 0, y: 0, yaw: side ? Math.PI : 0, recoil: 0 }; u.guns.push(gun); this.guns.push(gun); }
      n = u.guns.length * 2;
    } else n = clamp(Math.round(r.max / (k.cav ? 250 : 200)), 4, k.cav ? 32 : 40);
    u.per = r.max / n;
    for (let i = 0; i < n; i++) { const f = this.addFigure(pick(i), u.cx, u.cz, side); if (f) u.figs.push(f); }
    u.per = r.max / Math.max(1, u.figs.length);
    if (!k.guns && u.figs.length > 3) { this.layout(u); const f = u.figs[Math.min(u.figs.length - 1, u.cols + Math.floor(u.cols / 2))]; this.people.setProp(f, 'banner', u.banner); }
    this.units.push(u);
    return u;
  }
  // The sultan with his guards, and the mehter band by the imperial tent.
  spawnCourt(b) {
    const c = { band: [], guards: [] };
    if (b.sultan.present) {
      c.sultan = this.people.add('sultan', -160, 0, { horse: '#f2efe8', horseScale: FIG, scale: FIG, yaw: Math.PI / 2 });
      for (const s of [-1, 1]) { const g = this.people.add('sipahi', -164, s * 4.5, { look: { robe: '#9e1f2b', arm: '#9e1f2b', torso: '#d8b35a' }, horse: s < 0 ? '#3a2a22' : '#8a5a3a', horseScale: FIG, scale: FIG, yaw: Math.PI / 2 }); g.side = s; c.guards.push(g); }
      this.people.setProp(c.guards[0], 'banner', '#b3262f');
      this.horses += 3;
    }
    for (let i = 0; i < 6; i++) { const f = this.people.add('janissary', -176 + (i % 2) * 3.4, -12 + Math.floor(i / 2) * 3.2 + (i % 2) * 1.5, { look: { robe: '#a8262f', arm: '#a8262f', torso: '#d8b35a' }, scale: FIG, yaw: Math.PI / 2 }); c.band.push(f); }
    this.court = c;
  }
  layout(u) {
    const n = u.figs.length, wide = u.r.kind === 'garnizon' ? 6 : u.cav ? 1.6 : 2.6;
    u.cols = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * wide))));
  }
  nearest(b, r) {
    const siege = b.kind === 'siege';
    let best = null, bd = Infinity;
    for (const o of b.regs) {
      if (o.side === r.side || o.state === 'gone' || o.state === 'rout' || o.men <= 1) continue;
      if (siege && r.side === 0 && KINDS[r.kind].cav && !KINDS[o.kind].cav) continue;
      const d = Math.abs(o.x - r.x) + Math.abs(o.lane - r.lane) * 14;
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  updateUnit(u, dt, b, instant = false) {
    const r = u.r, k = u.k, dir = u.side ? -1 : 1, t = this.time;
    if (r.state === 'gone') { if (u.figs.length) { for (const f of u.figs) { if (f.mounted) this.horses--; this.people.remove(f); } u.figs = []; } return; }
    const want = r.men > 1 ? Math.max(1, Math.round(r.men / u.per)) : 0;
    while (u.figs.length > want && !instant) this.kill(u);
    u.cx = toX(r.x); u.cz = r.lane * LANE;
    if (this.th.fort && u.side === 1) { if (r.kind === 'garnizon' || r.kind === 'dusmanTop') u.cx = WALL_X; else if (u.cav) u.cx = Math.min(u.cx, WALL_X - 18); }
    const lost = b.over && b.winner !== u.side;
    if (lost) u.flee += dt * 9;
    const o = this.nearest(b, r), dist = o ? Math.abs(o.x - r.x) : 999;
    const routing = r.state === 'rout' || lost;
    u.contact = !!o && dist <= 3.6 && !routing && !b.over;
    u.firing = !!o && !!k.fire && dist <= k.range && dist > 3 && !routing && !b.over;
    if (k.guns) return this.updateGuns(u, dt, b, o, instant);
    this.layout(u);
    const cols = u.cols, sx = u.cav ? 4.8 : r.kind === 'garnizon' ? 2.2 : 3.0, sz = u.cav ? 3.8 : 2.8;
    const loose = routing ? 3.5 : u.contact ? 1.7 : 1;
    const facing = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    const musket = r.kind === 'yeniceri' || r.kind === 'piyade' || r.kind === 'garnizon';
    const storming = this.th.fort && u.side === 0 && u.contact && o?.kind === 'garnizon';
    for (let i = 0; i < u.figs.length; i++) {
      const f = u.figs[i], row = Math.floor(i / cols), col = i % cols, inRow = Math.min(cols, u.figs.length - row * cols);
      let tx = u.cx - dir * (row * sx + u.flee) + f.jx * loose, tz = u.cz + (col - (inRow - 1) / 2) * sz + f.jz * loose;
      if (u.contact && row < 2) { tx += Math.sin(t * 2.1 + f.ph) * 1.3 * dir; tz += Math.cos(t * 1.7 + f.ph) * 0.9; }
      if (storming && row < 2 && this.segH[segOf(tz)] < 0.45) tx = WALL_X - 1.2 - row * 2.6;
      if (instant) { f.x = tx; f.z = tz; f.yaw = facing; continue; }
      const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
      const spd = ((k.speed || 2) * SX * (r.state === 'charge' ? 1.25 : 1) * (routing ? 1.3 : 1)) + d * 0.9;
      let want = facing;
      if (d > 0.35) {
        const st = Math.min(d, spd * dt); f.x += dx / d * st; f.z += dz / d * st;
        f.state = 'walk'; f.phase += dt * Math.min(spd, 34) * (f.mounted ? 0.42 : 1.05);
        if (d > 1.2) want = Math.atan2(dx, dz);
        if (f.mounted && spd > 14 && this.rnd() < dt * 1.4) this.smoke.emit(f.x - dx / d * 3, this.height(f.x, f.z) + 1, f.z - dz / d * 3, { color: this.th.dirt, s0: 3, s1: 10, alpha: 0.32, life: 1.8, vy: 1.5, drag: 1.2 });
      } else f.state = 'idle';
      let dy = want - f.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      f.yaw += dy * Math.min(1, dt * 6);
      f.pose = lost ? 'stand' : b.over ? (i % 3 === 0 ? 'wave' : 'stand') : u.contact && row < 2 ? 'fight' : u.firing && musket && row < 2 ? 'archer' : 'stand';
      // Musket fire from the front ranks.
      if (u.firing && musket && row < 2 && this.rnd() < dt * 0.55) {
        const y = this.stand(f.x, f.z) + 3.1, mx = f.x + Math.sin(f.yaw) * 2.6, mz = f.z + Math.cos(f.yaw) * 2.6;
        this.glow.emit(mx, y, mz, { color: '#ffcf6a', s0: 2.6, s1: 1.2, life: 0.12, flash: true });
        this.smoke.emit(mx, y, mz, { color: '#ecebe6', s0: 1.6, s1: 7, alpha: 0.5, life: 2.4, vx: Math.sin(f.yaw) * 3, vz: Math.cos(f.yaw) * 3, vy: 0.8, drag: 1.4 });
      }
    }
  }
  updateGuns(u, dt, b, o, instant) {
    const dir = u.side ? -1 : 1, n = u.guns.length;
    for (const g of u.guns) {
      g.x = u.cx; g.z = u.cz + (g.i - (n - 1) / 2) * 9;
      g.y = this.stand(g.x, g.z);
      if (g.recoil > 0) g.recoil = Math.max(0, g.recoil - dt * 2.2);
    }
    u.figs.forEach((f, i) => {
      const g = u.guns[Math.floor(i / 2) % n], s = i % 2 ? 1 : -1;
      const tx = g.x - dir * 4.6, tz = g.z + s * 1.7;
      if (instant) { f.x = tx; f.z = tz; } else { f.x += (tx - f.x) * Math.min(1, dt * 3); f.z += (tz - f.z) * Math.min(1, dt * 3); }
      f.yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      f.state = 'idle'; f.pose = b.over ? (b.winner === u.side ? 'wave' : 'stand') : g.recoil > 0.2 ? 'work' : 'stand';
    });
    // Steady fire whenever an enemy is within range.
    if (!instant && u.firing && u.figs.length) {
      u.timer -= dt;
      if (u.timer <= 0) { u.timer = (u.side ? 2.6 : 2.0) + this.rnd() * 1.4; const ou = this.units.find(x => x.r === o); this.fire(u.guns[Math.floor(this.rnd() * n)], ou ? ou.cx : toX(o.x), ou ? ou.cz : o.lane * LANE, false); }
    }
  }
  fire(g, tx, tz, wall) {
    const c = Math.cos(g.yaw), s = Math.sin(g.yaw), k = FIG * 0.85;
    const mx = g.x + c * 3.6 * k, my = g.y + 1.35 * k, mz = g.z - s * 3.6 * k;
    g.recoil = 1;
    for (let i = 0; i < 2; i++) this.glow.emit(mx, my, mz, { color: '#ffb44a', s0: 9, s1: 3, life: 0.16, flash: true });
    for (let i = 0; i < 6; i++) this.smoke.emit(mx + c * i * 1.5, my, mz - s * i * 1.5, { color: '#e6e4de', s0: 4, s1: 16 + this.rnd() * 6, alpha: 0.62, life: 3.2 + this.rnd() * 1.5, vx: c * (8 - i) + (this.rnd() - 0.5) * 2, vz: -s * (8 - i) + (this.rnd() - 0.5) * 2, vy: 1 + this.rnd(), drag: 1.1 });
    const jx = (this.rnd() - 0.5) * 14, jz = (this.rnd() - 0.5) * 16;
    const x1 = wall ? WALL_X - WALL_T / 2 : tx + jx, z1 = wall ? tz : tz + jz;
    const y1 = wall ? this.height(x1, z1) + WALL_H * this.segH[segOf(z1)] * (0.3 + this.rnd() * 0.6) : this.height(x1, z1) + 0.5;
    const d = Math.hypot(x1 - mx, z1 - mz);
    if (this.balls.length < 46) this.balls.push({ x0: mx, y0: my, z0: mz, x1, y1, z1, t: 0, dur: 0.5 + d / 280, h: 4 + d * 0.05, wall });
    if (this.engine.active === this.scene) this.engine.rig.shake = Math.max(this.engine.rig.shake, 0.5);
  }
  volley(u, wall, targetId) {
    if (!u) return;
    const target = this.units.find(x => x.r.id === targetId) || this.units.find(x => x.side !== u.side && x.figs.length);
    u.guns.forEach((g, i) => setTimeout(() => {
      if (!this.on) return;
      if (wall) this.fire(g, WALL_X, -SEG * 2 + this.rnd() * SEG * 4, true);
      else this.fire(g, target ? target.cx : toX(70), target ? target.cz : 0, false);
    }, i * 90 + this.rnd() * 120));
    this.engine.rig.shake = 1.4;
  }
  kill(u) {
    const cols = Math.max(1, u.cols), i = Math.min(u.figs.length - 1, Math.floor(this.rnd() * Math.min(cols, u.figs.length)));
    const f = u.figs.splice(i, 1)[0];
    if (f.prop === 'banner' && u.figs.length) this.people.setProp(u.figs[Math.floor(u.figs.length / 2)], 'banner', u.banner);
    if (f.prop) this.people.setProp(f, null);
    if (f.mounted) { this.people.dismount(f); this.horses--; }
    if (this.th.fort && Math.abs(f.x - WALL_X) < WALL_T) f.x = WALL_X - WALL_T / 2 - 1.5 - this.rnd() * 3;
    f.pose = 'fallen'; f.state = 'idle'; f.yaw = this.rnd() * 6.28; f.stillAt = this.time + 1.2;
    this.bodies.push(f);
    if (this.bodies.length > MAX_BODIES) this.people.remove(this.bodies.shift());
    if (this.rnd() < 0.35) this.smoke.emit(f.x, this.height(f.x, f.z) + 1, f.z, { color: this.th.dirt, s0: 2, s1: 6, alpha: 0.4, life: 1.2, vy: 1 });
  }

  // ---------- Walls, projectiles and events ----------
  updateWalls(b, quiet = false) {
    if (!this.th.fort) return;
    const frac = clamp(b.walls / b.wallsMax, 0, 1);
    for (let i = 0; i < 8; i++) {
      const h = clamp(1 - (1 - frac) * FRAGILE[i] * 1.25, 0.12, 1);
      if (Math.abs(h - this.segH[i]) < 0.003) continue;
      const seg = this.segs[i];
      if (!quiet && h < this.segH[i] - 0.004) for (let k = 0; k < 5; k++) {
        const z = seg.zc + (this.rnd() - 0.5) * seg.len, y = this.height(WALL_X, z) + WALL_H * h;
        this.smoke.emit(WALL_X - 2, y, z, { color: '#b9ae98', s0: 5, s1: 18, alpha: 0.55, life: 3, vy: 2, vx: -3, drag: 0.9 });
        this.smoke.emit(WALL_X - 3, y + 2, z, { color: '#8a8070', s0: 1.4, s1: 1.2, alpha: 0.9, life: 1.1, vx: -4 - this.rnd() * 5, vy: 6 + this.rnd() * 5, vz: (this.rnd() - 0.5) * 6, grav: 22, drag: 0.1 });
      }
      this.segH[i] = h;
      seg.wall.scale.y = h;
      seg.rubble.visible = h < 0.97;
      seg.rubble.scale.set(1, Math.max(0.08, (1 - h) * 1.1), 1);
    }
  }
  updateBalls(dt) {
    const m = new THREE.Matrix4(), M = this.ballMesh;
    let n = 0;
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i];
      ball.t += dt / ball.dur;
      if (ball.t >= 1) { this.impact(ball); this.balls.splice(i, 1); continue; }
      const t = ball.t;
      m.makeTranslation(ball.x0 + (ball.x1 - ball.x0) * t, ball.y0 + (ball.y1 - ball.y0) * t + ball.h * 4 * t * (1 - t), ball.z0 + (ball.z1 - ball.z0) * t);
      M.setMatrixAt(n++, m);
    }
    M.count = n; M.instanceMatrix.needsUpdate = true;
  }
  impact(ball) {
    const { x1: x, y1: y, z1: z } = ball;
    this.glow.emit(x, y + 1, z, { color: '#ffa040', s0: 6, s1: 2, life: 0.18, flash: true });
    for (let i = 0; i < 5; i++) this.smoke.emit(x + (this.rnd() - 0.5) * 3, y + 1, z + (this.rnd() - 0.5) * 3, { color: ball.wall ? '#b8ae9a' : this.th.dirt, s0: 3, s1: 12, alpha: 0.55, life: 2.4, vy: 2 + this.rnd() * 2, vx: (this.rnd() - 0.5) * 4, vz: (this.rnd() - 0.5) * 4, drag: 1.2 });
    for (let i = 0; i < 6; i++) this.smoke.emit(x, y + 1, z, { color: ball.wall ? '#8f8574' : '#5f5038', s0: 1.1, s1: 1, alpha: 0.95, life: 1, vx: (this.rnd() - 0.5) * 10 - (ball.wall ? 4 : 0), vy: 6 + this.rnd() * 6, vz: (this.rnd() - 0.5) * 10, grav: 24, drag: 0.1 });
  }
  explode(z) {
    const x = WALL_X, y = this.height(x, z) + 3;
    for (let i = 0; i < 26; i++) this.glow.emit(x + (this.rnd() - 0.5) * 10, y + this.rnd() * 10, z + (this.rnd() - 0.5) * 14, { color: i % 2 ? '#ffb040' : '#ff7a2a', s0: 14, s1: 6, life: 0.5 + this.rnd() * 0.4, flash: true, vy: 8 });
    for (let i = 0; i < 46; i++) this.smoke.emit(x + (this.rnd() - 0.5) * 12, y + this.rnd() * 6, z + (this.rnd() - 0.5) * 18, { color: i % 3 ? '#6f665a' : '#a49a88', s0: 8, s1: 30 + this.rnd() * 14, alpha: 0.75, life: 4 + this.rnd() * 3, vx: (this.rnd() - 0.5) * 10, vy: 6 + this.rnd() * 14, vz: (this.rnd() - 0.5) * 12, drag: 0.8 });
    for (let i = 0; i < 40; i++) this.smoke.emit(x, y + 4, z, { color: '#7f7564', s0: 1.8, s1: 1.4, alpha: 1, life: 2, vx: (this.rnd() - 0.6) * 30, vy: 14 + this.rnd() * 22, vz: (this.rnd() - 0.5) * 30, grav: 26, drag: 0.05 });
    this.engine.rig.shake = 6;
    this.spotAt(x - 20, z, 5, 190);
  }
  spotAt(x, z, sec, dist) {
    this.spot = { x, z, until: this.time + sec, dist };
    const r = this.engine.rig;
    if (dist && performance.now() - r.touched > 4000) { this.spot.back = r.goal.distance; r.goal.distance = Math.min(r.goal.distance, dist); }
  }
  feed(b) {
    for (const f of b.feed) {
      if (f.fx) continue;
      f.fx = true;
      const u = f.id && this.units.find(x => x.r.id === f.id);
      if (f.type === 'volley') this.volley(u, !!f.wall, f.target);
      else if (f.type === 'breach') { this.spotAt(WALL_X - 30, 0, 5, 200); this.engine.rig.shake = 2.5; }
      else if (f.type === 'mine-start') this.mine = { z: this.segH[3] <= this.segH[4] ? -16 : 16, t: 0 };
      else if (f.type === 'mine') { this.explode(this.mine?.z ?? 16); this.mine = null; }
      else if (f.type === 'impact' && u) {
        const x = u.cx + (u.side ? -1 : 1) * 4, y = this.height(x, u.cz) + 2.5;
        for (let i = 0; i < 8; i++) this.glow.emit(x, y, u.cz + (this.rnd() - 0.5) * 14, { color: '#ffe2a0', s0: 2, s1: 0.6, life: 0.3, flash: true, vx: (this.rnd() - 0.5) * 14, vy: 4 + this.rnd() * 6, vz: (this.rnd() - 0.5) * 14 });
        for (let i = 0; i < 10; i++) this.smoke.emit(x, y - 2, u.cz + (this.rnd() - 0.5) * 18, { color: this.th.dirt, s0: 4, s1: 14, alpha: 0.45, life: 2.2, vy: 2, drag: 1 });
      }
      else if (f.type === 'sultan' && this.court?.sultan) this.spotAt(this.court.sultan.x + 40, 0, 4, 160);
    }
  }
  focusFrom(b) {
    let own = -Infinity, foe = Infinity;
    for (const r of b.regs) {
      if (r.state === 'gone' || r.state === 'rout' || r.men <= 1) continue;
      if (r.side === 0 && r.kind !== 'topcu') own = Math.max(own, r.x);
      if (r.side === 1) foe = Math.min(foe, r.x);
    }
    if (!isFinite(own)) own = 20;
    if (!isFinite(foe)) foe = 85;
    const mid = b.kind === 'siege' ? clamp((own + 88) / 2, 32, 76) : clamp((own + foe) / 2, 26, 78);
    this.focus.set(toX(mid) - 26, 0, 0);
  }
  update(dt, b) {
    if (!this.on) return;
    this.time += dt;
    this.feed(b);
    for (const u of this.units) this.updateUnit(u, dt, b);
    // Sultan, guards and the band.
    const c = this.court;
    if (c?.sultan) {
      const yen = this.units.filter(u => u.r.kind === 'yeniceri' && u.figs.length);
      const front = yen.length ? Math.max(...yen.map(u => u.cx)) : toX(20);
      const tx = b.sultan.line ? front - 16 : -160;
      for (const f of [c.sultan, ...c.guards]) {
        const gx = tx - (f === c.sultan ? 0 : 4), gz = f === c.sultan ? 0 : f.side * 4.5, dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz);
        if (d > 0.5) { const st = Math.min(d, 26 * dt); f.x += dx / d * st; f.z += dz / d * st; f.state = 'walk'; f.phase += dt * 10; } else f.state = 'idle';
        f.yaw = Math.PI / 2;
        f.pose = b.over && b.winner === 0 ? 'wave' : 'stand';
      }
    }
    if (c) for (const f of c.band) f.pose = b.cd.mehter > 18 || (b.over && b.winner === 0) ? 'work' : 'stand';
    if (this.mine) { this.mine.t += dt; if (this.rnd() < dt * 3) this.smoke.emit(WALL_X - 26 + this.rnd() * 6, this.height(WALL_X - 24, this.mine.z) + 1, this.mine.z + (this.rnd() - 0.5) * 6, { color: this.th.dirt, s0: 2, s1: 7, alpha: 0.5, life: 1.6, vy: 2 }); }
    this.updateWalls(b);
    for (const g of this.guns) if (g.u.figs.length && g.u.r.kind === 'dusmanTop') g.y = this.stand(g.x, g.z);
    this.syncGuns();
    this.updateBalls(dt);
    for (const f of this.bodies) if (!f.still && this.time > f.stillAt) f.still = true;
    this.people.update(dt, this.standY);
    this.smoke.update(dt); this.glow.update(dt);
    // Point sizes follow the screen height and the camera's field of view.
    const cam = this.engine.camera, s = this.engine.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    this.smoke.mat.uniforms.scale.value = s; this.glow.mat.uniforms.scale.value = s;
    // Camera: follow the front line unless the player is steering.
    const r = this.engine.rig;
    if (this.spot && this.time < this.spot.until) this.focus.set(this.spot.x, 0, this.spot.z);
    else { if (this.spot?.back && performance.now() - r.touched > 4000) r.goal.distance = this.spot.back; this.spot = null; this.focusFrom(b); }
    this.focusS.lerp(this.focus, 1 - Math.exp(-1.4 * dt));
    if (!r.follow && performance.now() - r.touched > 6000) r.follow = this.followFn;
    if ((this.lightT = (this.lightT || 0) + dt) > 0.8) { this.lightT = 0; this.lights.apply(this.L, r.target); }
  }
  syncGuns() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(FIG * 0.85, FIG * 0.85, FIG * 0.85), Y = new THREE.Vector3(0, 1, 0);
    let n = 0;
    for (const g of this.guns) {
      if (g.u.r.state === 'gone' && !g.u.figs.length && g.u.side === 1 && this.th.fort) continue;
      const back = g.recoil * g.recoil * 1.6;
      m.compose(p.set(g.x - Math.cos(g.yaw) * back, g.y, g.z + Math.sin(g.yaw) * back), q.setFromAxisAngle(Y, g.yaw), s);
      this.gunMesh.setMatrixAt(n++, m);
    }
    this.gunMesh.count = n; this.gunMesh.instanceMatrix.needsUpdate = true;
  }
}
