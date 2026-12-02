// The third-person camera: it trails the player, swings behind when they move, keeps clear of
// walls and roofs, and hands over to scripted shots in cutscenes.
import * as THREE from '../three.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const tall = () => innerHeight > innerWidth;
// Shots are framed for a wide screen. On a tall one, open the view up so the same people stay in frame.
const shotFov = f => {
  const a = innerWidth / Math.max(1, innerHeight);
  if (a >= 1) return f;
  return Math.min(80, 2 * Math.atan(Math.tan(f * Math.PI / 360) * 0.98 / a) * 180 / Math.PI);
};

export class FollowCamera {
  constructor(camera, world) {
    this.camera = camera; this.world = world;
    this.yaw = 0; this.pitch = 0.32; this.dist = 4.6; this.zoom = 1;
    this.target = new THREE.Vector3(); this.goal = new THREE.Vector3(); this.pos = new THREE.Vector3();
    this.shake = 0; this.fov = 58; this.fovGoal = 58;
    this.shot = null; this.mode = 'follow';
    this.tmp = new THREE.Vector3();
  }
  // Instantly place the camera behind a point facing yaw.
  snap(p, yaw) { this.yaw = yaw; this.target.copy(p); this.goal.copy(p); this.update(0, null, { look: { x: 0, y: 0 }, zoom: 1, idleLook: 1e9 }, true); }
  // A scripted shot: from pos looking at look, optionally gliding to pos2/look2 over dur seconds.
  // Heights in a shot are metres above the ground (or the water) under each point, unless `abs`.
  setShot(s) {
    if (s && !s.abs) {
      const W = this.world, lift = p => p && [p[0], Math.max(0, W.height(p[0], p[2])) + p[1], p[2]];
      s = { ...s, pos: lift(s.pos), pos2: lift(s.pos2), look: lift(s.look), look2: lift(s.look2) };
    }
    this.shot = s ? { t: 0, ...s } : null; this.mode = s ? 'shot' : 'follow';
  }
  update(dt, P, input, instant = false) {
    const cam = this.camera;
    if (this.mode === 'shot' && this.shot) {
      const s = this.shot; s.t += dt;
      const k = s.dur ? Math.min(1, s.t / s.dur) : 1, e = k * k * (3 - 2 * k);
      const from = s.pos, to = s.pos2 || s.pos, lf = s.look, lt = s.look2 || s.look;
      cam.position.set(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + (to[2] - from[2]) * e);
      cam.lookAt(lf[0] + (lt[0] - lf[0]) * e, lf[1] + (lt[1] - lf[1]) * e, lf[2] + (lt[2] - lf[2]) * e);
      this.fovGoal = shotFov(s.fov || 50);
      if (s.t <= dt) this.fov = this.fovGoal;
      this.applyFov(dt);
      return;
    }
    if (!P) return;
    // Look input: drag or mouse.
    const sens = input.look ? 0.0055 * (innerWidth < 700 ? 1.25 : 1) : 0;
    this.yaw -= input.look.x * sens; this.pitch = clamp(this.pitch + input.look.y * sens * 0.8, -0.32, 1.15);
    this.zoom = clamp(this.zoom * (input.zoom || 1), 0.55, 2.2);
    // Riding and rowing pull the camera back.
    const mode = P.mode, base = mode === 'horse' ? 6.8 : mode === 'boat' ? 8.5 : P.aiming ? 2.2 : 4.6;
    const height = mode === 'horse' ? 2.55 : mode === 'boat' ? 1.9 : 1.55;
    this.goal.set(P.x, P.y + height, P.z);
    if (P.aiming) { const r = -Math.cos(this.yaw), rz = Math.sin(this.yaw); this.goal.x += r * 0.55; this.goal.z += rz * 0.55; }
    // Swing behind a moving player when the camera is left alone.
    if (P.speed > 1.2 && input.idleLook > 1100 && !P.aiming) {
      const behind = wrap(P.yaw - this.yaw), rate = Math.min(1, dt * (mode === 'horse' ? 1.6 : 0.9) * Math.min(1, P.speed / 5));
      this.yaw += behind * rate;
      this.pitch += (0.3 - this.pitch) * rate * 0.5;
    }
    if (instant) this.target.copy(this.goal); else this.target.lerp(this.goal, 1 - Math.exp(-14 * dt));
    // Held upright, the phone shows more of the street with the camera a little further back.
    let dist = base * this.zoom * (tall() && !P.aiming ? 1.18 : 1);
    const cp = Math.cos(this.pitch), dir = this.tmp.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
    // Keep the boom out of walls and roofs.
    const W = this.world;
    for (let t = 0.6; t < dist; t += 0.35) {
      const x = this.target.x + dir.x * t, y = this.target.y + dir.y * t, z = this.target.z + dir.z * t;
      const v = W.grid.get(x, z);
      if ((v === 1 || v === 2) && W.roofAt(x, z) > y - 0.3) { dist = Math.max(0.8, t - 0.35); break; }
      if (y < W.height(x, z) + 0.35) { dist = Math.max(0.8, t - 0.2); break; }
    }
    this.curDist = instant || this.curDist === undefined ? dist : dist < this.curDist ? dist : this.curDist + (dist - this.curDist) * Math.min(1, dt * 3);
    const d = this.curDist;
    this.pos.set(this.target.x + dir.x * d, this.target.y + dir.y * d, this.target.z + dir.z * d);
    const floor = W.height(this.pos.x, this.pos.z) + 0.3;
    if (this.pos.y < floor) this.pos.y = floor;
    cam.position.copy(this.pos);
    if (this.shake > 0.01) { cam.position.x += (Math.random() - 0.5) * this.shake; cam.position.y += (Math.random() - 0.5) * this.shake; this.shake *= Math.exp(-dt * 7); }
    // Upright, aim a little below the head so the hero sits low and the road ahead fills the screen.
    cam.lookAt(this.target.x, this.target.y + (P.aiming ? 0.1 : tall() ? -0.5 : 0), this.target.z);
    this.fovGoal = (tall() ? 70 : 56) + (P.sprinting ? 5 : 0) + (mode === 'horse' && P.speed > 9 ? 6 : 0) - (P.aiming ? 14 : 0);
    this.applyFov(dt);
  }
  applyFov(dt) {
    this.fov += (this.fovGoal - this.fov) * Math.min(1, dt * 4);
    if (Math.abs(this.camera.fov - this.fov) > 0.05) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
  }
  // Movement relative to the camera: joystick x is right, y is forward.
  toWorld(mx, my) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return { x: my * s - mx * c, z: my * c + mx * s };
  }
}
