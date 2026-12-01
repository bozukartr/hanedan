// Particles and small moving life: weather, chimney smoke, hamam steam, festival fireworks,
// gulls over the water, galleys and caiques on the Bosphorus.
import * as THREE from 'three';
import { Builder } from './geometry.js';
import { heightAt } from './terrain.js';

let sprite;
function softSprite() {
  if (sprite) return sprite;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.45, 'rgba(255,255,255,0.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return (sprite = new THREE.CanvasTexture(c));
}
function points(n, opts) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  if (opts.colors) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const mat = new THREE.PointsMaterial({ size: opts.size, map: softSprite(), transparent: true, depthWrite: false, color: opts.color || '#ffffff', vertexColors: !!opts.colors, opacity: opts.opacity ?? 1, sizeAttenuation: true, blending: opts.add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; return p;
}

export class Effects {
  constructor(scene, engine) {
    this.scene = scene; this.engine = engine;
    // Weather fills a box that travels with the camera target.
    this.weather = points(1600, { size: 0.9, color: '#ffffff', opacity: 0.9 });
    this.weatherKind = 'none';
    this.wv = new Float32Array(1600 * 3);
    scene.add(this.weather);
    // Smoke from the palace kitchens.
    this.chimneys = Array.from({ length: 10 }, (_, i) => [33.8 + i * 6.55, 29.5, 61.5]);
    this.smoke = points(160, { size: 5, color: '#d9d4cc', opacity: 0.32 });
    this.sm = Array.from({ length: 160 }, (_, i) => ({ k: i % 10, t: Math.random() * 6 }));
    scene.add(this.smoke);
    // Steam, sparkles and fireworks share one additive cloud of colored points.
    this.fx = points(900, { size: 2.2, colors: true, add: true });
    this.fp = Array.from({ length: 900 }, () => ({ life: 0 }));
    scene.add(this.fx);
    this.steam = points(80, { size: 6, color: '#ffffff', opacity: 0.4 });
    this.st = Array.from({ length: 80 }, () => ({ life: 0 })); this.steamOn = 0; this.steamAt = [91, 22, -70];
    scene.add(this.steam);
    this.gulls = this.makeGulls();
    this.boats = this.makeBoats();
    this.time = 0;
  }
  makeGulls() {
    const b = new Builder();
    b.tri([0, 0, 0.6], [-2.2, 0.5, -0.2], [0, 0.1, -0.3], '#f4f4f0').tri([0, 0, 0.6], [0, 0.1, -0.3], [2.2, 0.5, -0.2], '#f4f4f0');
    const mesh = new THREE.InstancedMesh(b.mesh().geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 14);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return { mesh, list: Array.from({ length: 14 }, (_, i) => ({ cx: 140 + (i % 3) * 120, cz: -120 + (i % 4) * 80, r: 30 + (i * 13) % 50, h: 30 + (i * 7) % 25, ph: i * 1.7, sp: 0.18 + (i % 5) * 0.03 })) };
  }
  makeBoats() {
    const galley = new Builder();
    galley.add(new THREE.CylinderGeometry(1, 1.4, 22, 8, 1).rotateZ(Math.PI / 2).scale(1, 0.6, 1.1), 0, 1, 0, 1, 1, 1, '#6b4a31');
    galley.box(0, 1.6, 0, 20, 0.5, 3.4, '#8a6a46');
    galley.box(-9, 1.8, 0, 3, 2, 3.2, '#7a3a2a');
    galley.cyl(1, 1.8, 0, 0.22, 16, '#5a3d27', 5);
    galley.add(new THREE.ConeGeometry(1, 1, 3).scale(6, 13, 0.1).rotateY(Math.PI / 2), 2, 11, 0, 1, 1, 1, '#f2eadb', 0, 0, -0.5);
    for (let i = -7; i <= 7; i += 1.6) for (const s of [-1, 1]) galley.box(i, 0.8, s * 3.2, 0.18, 0.18, 3.6, '#4c3424', 0, s * 0.5);
    const caique = new Builder();
    caique.add(new THREE.CylinderGeometry(0.5, 0.8, 9, 6, 1).rotateZ(Math.PI / 2).scale(1, 0.6, 1), 0, 0.6, 0, 1, 1, 1, '#7a4a2a');
    caique.box(0, 1, 0, 8, 0.25, 1.6, '#c9a46a');
    caique.box(2.5, 1.3, 0, 1.2, 1.5, 1.1, '#a8262f');
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const gm = galley.mesh(mat), cm = caique.mesh(mat);
    const list = [];
    const route = [[[-260, -240], [-60, -235], [160, -250], [320, -150], [330, 60], [180, 180], [-40, 230]], [[300, -400], [340, -100], [360, 150], [300, 300]], [[-500, -250], [-300, -255], [-100, -245]]];
    const make = (proto, path, speed, phase) => { const m = proto.clone(); m.castShadow = true; this.scene.add(m); list.push({ m, path, speed, t: phase }); };
    make(gm, route[0], 6, 0); make(gm, route[1], 5, 0.4); make(gm, route[2], 4, 0.2);
    for (let i = 0; i < 7; i++) make(cm, [[200 + i * 10, -200 + i * 40], [460, -60 + i * 20], [200 + i * 10, -200 + i * 40]], 7 + i, i * 0.13);
    return list;
  }
  setWeather(kind) { this.weatherKind = kind; this.weather.visible = kind !== 'none'; this.respawn = true; }
  steamAtHamam(on) { this.steamOn = on ? 6 : 0; }
  // Bursts of light over the Bosphorus for festivals and victories.
  fireworks(seconds = 8) { this.fireworksT = seconds; this.nextBurst = 0; }
  sparkle(x, y, z, color = '#ffd86b', n = 60) {
    const c = new THREE.Color(color);
    for (const p of this.fp) { if (n <= 0) break; if (p.life > 0) continue; n--;
      Object.assign(p, { x, y, z, vx: (Math.random() - 0.5) * 6, vy: 2 + Math.random() * 5, vz: (Math.random() - 0.5) * 6, life: 1.4 + Math.random(), max: 2.4, r: c.r, g: c.g, b: c.b, drag: 0.9, grav: 2 }); }
  }
  burst(x, y, z) {
    const hues = ['#ff5a4a', '#ffd86b', '#7ad1ff', '#b8ff7a', '#ff8ae0', '#ffffff'], c = new THREE.Color(hues[Math.floor(Math.random() * hues.length)]);
    let n = 90;
    for (const p of this.fp) { if (n <= 0) break; if (p.life > 0) continue; n--;
      const a = Math.random() * Math.PI * 2, e = Math.acos(Math.random() * 2 - 1), sp = 16 + Math.random() * 6;
      Object.assign(p, { x, y, z, vx: Math.sin(e) * Math.cos(a) * sp, vy: Math.cos(e) * sp, vz: Math.sin(e) * Math.sin(a) * sp, life: 1.8 + Math.random() * 0.6, max: 2.4, r: c.r, g: c.g, b: c.b, drag: 0.97, grav: 6 }); }
  }
  update(dt, target, night) {
    this.time += dt;
    const t = this.time;
    // Weather.
    if (this.weatherKind !== 'none') {
      const pos = this.weather.geometry.attributes.position.array, v = this.wv, k = this.weatherKind;
      const fall = k === 'rain' ? 70 : k === 'snow' ? 6 : 3, box = 140;
      this.weather.material.size = k === 'rain' ? 0.6 : k === 'snow' ? 1.1 : 0.8;
      this.weather.geometry.setDrawRange(0, k === 'leaves' || k === 'petals' ? 420 : 1600);
      this.weather.material.color.set(k === 'rain' ? '#c9d6e0' : k === 'snow' ? '#ffffff' : k === 'petals' ? '#f4b6c8' : '#d88a3a');
      this.weather.material.opacity = k === 'rain' ? 0.55 : 0.9;
      for (let i = 0; i < pos.length; i += 3) {
        if (this.respawn || pos[i + 1] < target.y - 5) {
          pos[i] = target.x + (Math.random() - 0.5) * box * 2; pos[i + 2] = target.z + (Math.random() - 0.5) * box * 2;
          pos[i + 1] = this.respawn ? target.y + Math.random() * 90 : target.y + 80 + Math.random() * 10;
          v[i] = (Math.random() - 0.5) * (k === 'leaves' || k === 'petals' ? 3 : 1); v[i + 2] = (Math.random() - 0.5) * 1.5;
        }
        pos[i] += (v[i] + Math.sin(t + i) * (k === 'snow' ? 0.6 : 0.2)) * dt;
        pos[i + 1] -= fall * dt * (0.8 + (i % 7) * 0.05);
        pos[i + 2] += v[i + 2] * dt;
      }
      this.respawn = false;
      this.weather.geometry.attributes.position.needsUpdate = true;
    }
    // Kitchen smoke.
    const sp = this.smoke.geometry.attributes.position.array;
    this.sm.forEach((p, i) => {
      p.t += dt; if (p.t > 6) p.t -= 6;
      const [x, y, z] = this.chimneys[p.k], u = p.t / 6;
      sp[i * 3] = x + Math.sin(p.t * 0.8 + i) * u * 2 + u * 6; sp[i * 3 + 1] = y + u * 18; sp[i * 3 + 2] = z + Math.cos(p.t + i) * u * 2;
    });
    this.smoke.material.opacity = night > 0.6 ? 0.12 : 0.3;
    this.smoke.geometry.attributes.position.needsUpdate = true;
    // Hamam steam.
    const st = this.steam.geometry.attributes.position.array;
    this.steamOn = Math.max(0, this.steamOn - dt);
    this.st.forEach((p, i) => {
      if (p.life <= 0 && this.steamOn > 0 && Math.random() < dt * 6) Object.assign(p, { x: this.steamAt[0] + (Math.random() - 0.5) * 6, y: this.steamAt[1], z: this.steamAt[2] + (Math.random() - 0.5) * 6, life: 3 });
      if (p.life > 0) { p.life -= dt; p.y += dt * 4; p.x += dt * 0.6; }
      st[i * 3] = p.x ?? 0; st[i * 3 + 1] = p.life > 0 ? p.y : -999; st[i * 3 + 2] = p.z ?? 0;
    });
    this.steam.geometry.attributes.position.needsUpdate = true;
    // Fireworks and sparkles.
    if (this.fireworksT > 0) {
      this.fireworksT -= dt; this.nextBurst -= dt;
      if (this.nextBurst <= 0) { this.nextBurst = 0.35 + Math.random() * 0.5; this.burst(240 + Math.random() * 140, 70 + Math.random() * 40, -80 + Math.random() * 160); }
    }
    const fp = this.fx.geometry.attributes.position.array, fc = this.fx.geometry.attributes.color.array;
    this.fp.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt; p.vx *= Math.pow(p.drag, dt * 60); p.vy = p.vy * Math.pow(p.drag, dt * 60) - p.grav * dt; p.vz *= Math.pow(p.drag, dt * 60);
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const a = Math.max(0, p.life / p.max);
        fp[i * 3] = p.x; fp[i * 3 + 1] = p.y; fp[i * 3 + 2] = p.z; fc[i * 3] = p.r * a; fc[i * 3 + 1] = p.g * a; fc[i * 3 + 2] = p.b * a;
      } else fp[i * 3 + 1] = -999;
    });
    this.fx.geometry.attributes.position.needsUpdate = true; this.fx.geometry.attributes.color.needsUpdate = true;
    // Gulls circle; boats sail and rock.
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1);
    this.gulls.list.forEach((g, i) => {
      const a = t * g.sp + g.ph, x = g.cx + Math.cos(a) * g.r, z = g.cz + Math.sin(a) * g.r, flap = Math.sin(t * 9 + i) * 0.5;
      e.set(0, -a, flap * 0.3); q.setFromEuler(e); sc.set(1, 1 + flap * 0.3, 1);
      m.compose(new THREE.Vector3(x, g.h + Math.sin(t + i) * 2, z), q, sc); this.gulls.mesh.setMatrixAt(i, m);
    });
    this.gulls.mesh.instanceMatrix.needsUpdate = true;
    this.gulls.mesh.visible = night < 0.6;
    for (const bt of this.boats) {
      const seg = bt.path.length - 1, total = seg;
      bt.t = (bt.t + dt * bt.speed * 0.004) % 1;
      const f = bt.t * total, i = Math.floor(f), u = f - i, [ax, az] = bt.path[i], [bx, bz] = bt.path[Math.min(seg, i + 1)];
      const x = ax + (bx - ax) * u, z = az + (bz - az) * u;
      if (heightAt(x, z) > -0.5) { bt.m.visible = false; continue; }
      bt.m.visible = true;
      bt.m.position.set(x, Math.sin(t * 1.3 + bt.speed) * 0.25, z);
      bt.m.rotation.set(Math.sin(t * 0.9 + bt.speed) * 0.04, Math.atan2(-(bz - az), bx - ax), Math.sin(t * 1.1) * 0.03);
    }
  }
}
