// The renderer, quality tiers and the frame loop. The camera itself belongs to the game.
import * as THREE from '../three.js';

export const QUALITY = {
  low: { dpr: 1, shadows: 0, antialias: false, draw: 320, near: 160 },
  medium: { dpr: 1.5, shadows: 1024, antialias: true, draw: 480, near: 220 },
  high: { dpr: 2, shadows: 2048, antialias: true, draw: 650, near: 280 }
};

// Phones start on medium or low depending on how many cores they have; computers on high.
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
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.2, q.draw + 150);
    this.updaters = new Set();
    this.last = performance.now();
    this.time = 0;
    this.fps = { frames: 0, elapsed: 0, value: 60, slow: 0 };
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }
  // Changing tiers at run time only touches resolution and shadows; draw distance stays.
  setQuality(name) {
    this.quality = name;
    const q = QUALITY[name];
    this.renderer.shadowMap.enabled = q.shadows > 0;
    if (this.sun) {
      this.sun.castShadow = q.shadows > 0;
      if (q.shadows) { this.sun.shadow.mapSize.set(q.shadows, q.shadows); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    }
    this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, QUALITY[this.quality].dpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }
  add(fn) { this.updaters.add(fn); return () => this.updaters.delete(fn); }
  start(scene = this.scene) {
    this.active = scene;
    const loop = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      this.time += dt;
      for (const fn of this.updaters) fn(dt, this.time);
      this.renderer.render(this.active, this.camera);
      this.measure(dt);
      this.frame = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(loop);
  }
  // Drop a tier when the device cannot keep up.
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
