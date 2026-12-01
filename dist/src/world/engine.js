// Renderer, quality tiers, the camera rig and touch/mouse controls for the diorama.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

export const QUALITY = {
  low: { dpr: 1, shadows: 0, antialias: false },
  medium: { dpr: 1.5, shadows: 1024, antialias: true },
  high: { dpr: 2, shadows: 2048, antialias: true }
};

export function defaultQuality() {
  const mobile = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile) return cores >= 6 ? 'medium' : 'low';
  return 'high';
}

export class Engine {
  constructor(canvas, quality = defaultQuality()) {
    this.canvas = canvas;
    this.quality = quality;
    const q = QUALITY[quality];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.antialias, powerPreference: 'high-performance', stencil: false });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = q.shadows > 0;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 1, 5000);
    this.rig = new CameraRig(this.camera);
    this.updaters = new Set();
    this.last = performance.now();
    this.time = 0;
    this.fps = { frames: 0, elapsed: 0, value: 60, slow: 0 };
    this.onResize = () => this.resize();
    new ResizeObserver(this.onResize).observe(canvas);
    this.resize();
  }
  setQuality(name) {
    this.quality = name;
    const q = QUALITY[name];
    this.renderer.shadowMap.enabled = q.shadows > 0;
    this.sun?.castShadow !== undefined && (this.sun.castShadow = q.shadows > 0);
    if (this.sun && q.shadows) { this.sun.shadow.mapSize.set(q.shadows, q.shadows); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, QUALITY[this.quality].dpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    // Portrait screens get a wider vertical field so the palace still fits.
    this.camera.fov = this.camera.aspect < 0.8 ? 52 : 42;
    this.camera.updateProjectionMatrix();
  }
  add(fn) { this.updaters.add(fn); return () => this.updaters.delete(fn); }
  // Switch to another scene (the war table, a battlefield) and back, keeping the city camera.
  pushView(scene, setup) {
    const r = this.rig;
    (this.views ||= []).push({ scene: this.active, target: r.goal.target.clone(), yaw: r.goal.yaw, pitch: r.goal.pitch, distance: r.goal.distance, bounds: { ...r.bounds }, groundAt: r.groundAt, follow: r.follow });
    this.active = scene;
    r.follow = null;
    setup?.(r);
  }
  popView() {
    const v = this.views?.pop();
    if (!v) return;
    const r = this.rig;
    this.active = v.scene; r.bounds = v.bounds; r.groundAt = v.groundAt; r.follow = v.follow; r.shake = 0;
    r.set(v.target, v.distance, v.yaw, v.pitch, true);
  }
  start(scene = this.scene) {
    this.active = scene;
    const loop = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      this.time += dt;
      for (const fn of this.updaters) fn(dt, this.time);
      this.rig.update(dt);
      this.renderer.render(this.active, this.camera);
      this.measure(dt);
      this.frame = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(loop);
  }
  // Drop a quality tier when the device cannot keep up.
  measure(dt) {
    const f = this.fps;
    f.frames++; f.elapsed += dt;
    if (f.elapsed < 2) return;
    f.value = f.frames / f.elapsed; f.frames = 0; f.elapsed = 0;
    if (document.hidden) return;
    f.slow = f.value < 24 ? f.slow + 1 : 0;
    if (f.slow >= 3 && this.autoQuality !== false) {
      const next = this.quality === 'high' ? 'medium' : this.quality === 'medium' ? 'low' : null;
      if (next) { this.setQuality(next); this.onQualityDrop?.(next); }
      f.slow = 0;
    }
  }
}

// An orbiting camera around a ground target with smoothing, focus flights and follow mode.
export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.target = new THREE.Vector3(60, 12, 10);
    this.yaw = -0.62; this.pitch = 0.6; this.distance = 190;
    this.goal = { target: this.target.clone(), yaw: this.yaw, pitch: this.pitch, distance: this.distance };
    this.bounds = { minX: -760, maxX: 620, minZ: -560, maxZ: 520, minD: 22, maxD: 620, minP: 0.32, maxP: 1.32 };
    this.follow = null;
    this.shake = 0;
    this.touched = 0;
  }
  set(target, distance = this.goal.distance, yaw = this.goal.yaw, pitch = this.goal.pitch, instant = false) {
    this.goal.target.copy(target);
    Object.assign(this.goal, { distance, yaw, pitch });
    if (instant) { this.target.copy(target); this.distance = distance; this.yaw = yaw; this.pitch = pitch; }
  }
  pan(dx, dz) {
    const c = Math.cos(this.goal.yaw), s = Math.sin(this.goal.yaw);
    this.goal.target.x += dx * c - dz * s;
    this.goal.target.z += dx * s + dz * c;
    this.follow = null;
    this.touched = performance.now();
  }
  zoom(factor) { this.goal.distance *= factor; this.touched = performance.now(); }
  rotate(dyaw, dpitch = 0) { this.goal.yaw += dyaw; this.goal.pitch += dpitch; }
  update(dt) {
    const b = this.bounds, g = this.goal;
    if (this.follow) { const p = this.follow(); if (p) g.target.lerp(p, 1 - Math.exp(-4 * dt)); }
    g.distance = clamp(g.distance, b.minD, b.maxD);
    g.pitch = clamp(g.pitch, b.minP, b.maxP);
    g.target.x = clamp(g.target.x, b.minX, b.maxX);
    g.target.z = clamp(g.target.z, b.minZ, b.maxZ);
    if (this.groundAt) g.target.y = this.groundAt(g.target.x, g.target.z);
    const k = 7;
    this.target.x = damp(this.target.x, g.target.x, k, dt);
    this.target.y = damp(this.target.y, g.target.y, k, dt);
    this.target.z = damp(this.target.z, g.target.z, k, dt);
    this.distance = damp(this.distance, g.distance, k, dt);
    this.yaw = damp(this.yaw, g.yaw, k, dt);
    this.pitch = damp(this.pitch, g.pitch, k, dt);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    this.camera.position.set(
      this.target.x - Math.sin(this.yaw) * cp * this.distance,
      this.target.y + sp * this.distance,
      this.target.z + Math.cos(this.yaw) * cp * this.distance
    );
    this.camera.lookAt(this.target);
    // A short tremor for cannon fire and mines.
    if (this.shake > 0.02) {
      const k = this.shake;
      this.camera.position.x += (Math.random() - 0.5) * k; this.camera.position.y += (Math.random() - 0.5) * k;
      this.camera.lookAt(this.target);
      this.shake *= Math.exp(-5 * dt);
    }
  }
}

// One finger pans, two fingers pinch and twist, the wheel zooms. A short touch is a tap.
export function attachControls(canvas, rig, { onTap } = {}) {
  const pointers = new Map();
  let start = null, last = null, moved = false;
  const worldPerPixel = () => rig.distance * 0.0016 * (900 / Math.max(500, canvas.clientHeight));
  const metrics = () => {
    const pts = [...pointers.values()];
    const [a, b] = pts;
    return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x) };
  };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button });
    if (pointers.size === 1) { start = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = false; last = null; }
    else { last = metrics(); moved = true; }
  });
  canvas.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 1) {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) moved = true;
      if (!moved) return;
      if (p.button === 2 || e.shiftKey) rig.rotate(-dx * 0.006, dy * 0.004);
      else { const s = worldPerPixel(); rig.pan(-dx * s, -dy * s / Math.max(0.45, Math.sin(rig.pitch))); }
    } else if (pointers.size === 2 && last) {
      const m = metrics();
      if (m.d > 0 && last.d > 0) rig.zoom(last.d / m.d);
      rig.rotate((m.ang - last.ang) * -1, (m.cy - last.cy) * 0.003);
      rig.touched = performance.now();
      last = m;
    }
  });
  const end = e => {
    const had = pointers.delete(e.pointerId);
    if (!had) return;
    if (pointers.size === 0 && start && !moved && performance.now() - start.t < 450) onTap?.(e.clientX, e.clientY);
    if (pointers.size < 2) last = null;
    if (pointers.size === 1) { const [p] = pointers.values(); start = { x: p.x, y: p.y, t: 0 }; }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', e => { e.preventDefault(); rig.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
}
