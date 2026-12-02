// Small visual helpers: sparks from blades, dust, smoke, glowing mission beams and pickups,
// caiques on the water and the ships that sail past.
import * as THREE from '../three.js';
import { Builder, shapes } from '../world/geometry.js';

let soft;
function sprite() {
  if (soft) return soft;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (soft = new THREE.CanvasTexture(c));
}

export class Effects {
  constructor(scene) {
    this.scene = scene;
    const n = 400;
    this.p = Array.from({ length: n }, () => ({ life: 0 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, map: sprite(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.pts.frustumCulled = false; scene.add(this.pts);
    this.c = new THREE.Color();
    this.markers = new Map();
    this.beamGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, 0.5, 0);
    this.ringGeo = new THREE.RingGeometry(0.75, 1, 32).rotateX(-Math.PI / 2);
  }
  emit(x, y, z, n, color, speed = 3, life = 0.6, up = 1) {
    this.c.set(color);
    for (const p of this.p) { if (n <= 0) break; if (p.life > 0) continue; n--;
      Object.assign(p, { x, y, z, vx: (Math.random() - 0.5) * speed, vy: Math.random() * speed * up, vz: (Math.random() - 0.5) * speed, life, max: life, r: this.c.r, g: this.c.g, b: this.c.b }); }
  }
  sparks(x, y, z) { this.emit(x, y, z, 14, '#ffd27a', 5, 0.35); }
  dust(x, y, z) { this.emit(x, y, z, 6, '#7a6a52', 1.2, 0.8, 0.4); }
  coins(x, y, z) { this.emit(x, y, z, 20, '#f4ce6c', 2.4, 1.1, 1.6); }
  // A column of light marks where a mission starts or where to go.
  marker(id, x, z, y, color = '#f4ce6c', r = 1.4, h = 28) {
    let m = this.markers.get(id);
    if (!m) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const beam = new THREE.Mesh(this.beamGeo, mat), ring = new THREE.Mesh(this.ringGeo, mat.clone());
      ring.material.opacity = 0.8;
      m = { beam, ring }; this.scene.add(beam, ring); this.markers.set(id, m);
    }
    m.beam.position.set(x, y, z); m.beam.scale.set(r * 0.32, h, r * 0.32);
    m.ring.position.set(x, y + 0.08, z); m.ring.scale.setScalar(r);
    m.beam.material.color.set(color); m.ring.material.color.set(color);
    m.beam.visible = m.ring.visible = true;
    return m;
  }
  unmark(id) { const m = this.markers.get(id); if (!m) return; this.scene.remove(m.beam, m.ring); this.markers.delete(id); }
  update(dt, t) {
    const P = this.pts.geometry.attributes.position.array, C = this.pts.geometry.attributes.color.array;
    let k = 0;
    for (const p of this.p) {
      if (p.life <= 0) continue;
      p.life -= dt; p.vy -= 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const f = Math.max(0, p.life / p.max);
      P[k * 3] = p.x; P[k * 3 + 1] = p.y; P[k * 3 + 2] = p.z; C[k * 3] = p.r * f; C[k * 3 + 1] = p.g * f; C[k * 3 + 2] = p.b * f;
      k++;
    }
    this.pts.geometry.setDrawRange(0, k);
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true;
    for (const m of this.markers.values()) { m.ring.rotation.y = t; m.beam.material.opacity = 0.22 + Math.sin(t * 3) * 0.08; }
  }
}

// A caique: long and slender, painted, with its rower's thwart and oars.
export function caiqueGeometry(color = '#a8262f') {
  const b = new Builder(512);
  b.add(new THREE.CylinderGeometry(0.62, 0.62, 7.2, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.85, 1), 0, 0.3, 0, 1, 1, 1, '#8a6a46');
  b.add(shapes.cone(6), 0, 0.3, 3.6, 0.6, 1.1, 0.5, '#8a6a46', 0, Math.PI / 2);
  b.add(shapes.cone(6), 0, 0.3, -3.6, 0.6, 1.1, 0.5, '#8a6a46', 0, -Math.PI / 2);
  b.box(0, 0.25, 0, 1.3, 0.12, 7.0, color);
  b.box(0, 0.3, -0.2, 1.1, 0.12, 0.3, '#6b4a31'); b.box(0, 0.3, 1.6, 1.1, 0.12, 0.3, '#6b4a31');
  b.box(0, 0.32, -2.4, 0.9, 0.35, 1.4, '#c9a24a');
  for (const s of [-1, 1]) b.add(shapes.cyl(5), s * 0.62, 0.42, -0.2, 0.03, 2.8, 0.03, '#7a5a3c', 0, 0, s * 1.15);
  return b.geometry();
}
// A merchant ship (a lateen-rigged boat) for the busy waters.
export function shipGeometry() {
  const b = new Builder(1024);
  b.add(new THREE.CylinderGeometry(1.8, 1.8, 18, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 1.1, 1), 0, 1.1, 0, 1, 1, 1, '#6b4a31');
  b.box(0, 1.0, 0, 3.4, 0.4, 17, '#8a6a46');
  b.box(0, 1.4, -7.5, 3, 1.6, 3, '#7a5a3c');
  b.add(shapes.cyl(6), 0, 1.4, 1.5, 0.15, 13, 0.15, '#5a4030');
  b.add(shapes.box(), 0, 9, 1.4, 0.06, 0.25, 12, '#5a4030', 0, -0.5);
  b.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 3.2, 6.6, 0, 13.6, -3.6, 0, 3.0, -1.5, 0, 3.0, -1.5, 0, 13.6, -3.6, 0, 3.2, 6.6], 3)), 0.2, 0, 1.4, 1, 1, 1, '#efe6d2');
  return b.geometry();
}
export class Boats {
  constructor(game) {
    this.g = game; this.list = [];
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.caiqueGeo = caiqueGeometry(); this.shipGeo = shipGeometry();
    this.t = 0;
  }
  add(kind, x, z, yaw, opts = {}) {
    const mesh = new THREE.Mesh(kind === 'ship' ? this.shipGeo : this.caiqueGeo, this.mat);
    mesh.castShadow = true; this.g.engine.scene.add(mesh);
    const b = { kind, x, z, yaw, speed: 0, mesh, ...opts };
    this.list.push(b);
    return b;
  }
  remove(b) { this.g.engine.scene.remove(b.mesh); this.list.splice(this.list.indexOf(b), 1); }
  update(dt) {
    this.t += dt;
    for (const b of this.list) {
      // Ambient boats follow their loop across the water.
      if (b.path && !b.player) {
        const p = b.path, q = p[b.i % p.length], dx = q[0] - b.x, dz = q[1] - b.z, d = Math.hypot(dx, dz);
        if (d < 6) b.i++;
        const goal = Math.atan2(dx, dz); let dy = goal - b.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        b.yaw += dy * Math.min(1, dt * 0.6); b.x += Math.sin(b.yaw) * b.cruise * dt; b.z += Math.cos(b.yaw) * b.cruise * dt;
      }
      const bob = Math.sin(this.t * 1.3 + b.x * 0.1) * 0.06;
      b.mesh.position.set(b.x, bob, b.z);
      b.mesh.rotation.set(Math.sin(this.t * 0.9 + b.z) * 0.02, b.yaw, Math.sin(this.t * 1.1 + b.x) * 0.03);
      if (b.rower) { const f = b.rower; f.x = b.x - Math.sin(b.yaw) * 0.3; f.z = b.z - Math.cos(b.yaw) * 0.3; f.y = 0.05 + bob; f.yaw = b.yaw; }
    }
  }
}
