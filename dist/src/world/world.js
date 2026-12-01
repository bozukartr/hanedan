// Assembles the diorama and drives season, hour, weather and the city's growth.
import * as THREE from 'three';
import { buildTerrain, buildWater, heightAt, occlude, groundFast } from './terrain.js';
import { Court } from './life.js';
import { LightRig, lightAt } from './sky.js';
import { layers, buildPalace, buildCity, projectModels, scaffold, fence, materials } from './architecture.js';
import { buildNature, buildHouses } from './nature.js';
import { plots, places } from './layout.js';

export class World {
  constructor(engine) {
    this.engine = engine;
    const scene = this.scene = engine.scene;
    this.lights = new LightRig(scene, engine);
    this.terrain = buildTerrain();
    this.water = buildWater();
    scene.add(this.terrain, this.water);
    const L = layers();
    buildPalace(L); buildCity(L);
    this.masonry = L.B.mesh(materials.masonry());
    occlude(this.masonry.geometry);
    this.masonry.castShadow = true; this.masonry.receiveShadow = true;
    this.glassMat = materials.glass();
    this.glass = L.W.mesh(this.glassMat);
    this.snow = L.S.mesh(materials.snow());
    this.snow.receiveShadow = true;
    scene.add(this.masonry, this.glass, this.snow);
    this.nature = buildNature(scene);
    this.houses = buildHouses(scene);
    this.projects = {};
    this.court = new Court(scene, (x, z) => Math.max(0, groundFast(x, z)));
    engine.add((dt, t) => { if (engine.active === scene) this.court.update(dt, t); });
    this.hour = 9; this.season = 2; this.weather = 'clear';
    this.targetHour = 9;
    engine.rig.groundAt = (x, z) => Math.max(0, heightAt(x, z));
    this.setSeason(2);
    this.applyLight();
    engine.add(dt => this.update(dt));
  }
  setSeason(season) {
    this.season = season;
    this.terrain.userData.paint(season);
    this.nature.userData.season(season);
    this.houses.userData.season(season);
    this.snow.visible = season === 3;
    this.applyLight();
  }
  setHour(hour, instant = false) { this.targetHour = hour; if (instant) { this.hour = hour; this.applyLight(); } }
  setWeather(w) { this.weather = w; this.applyLight(); }
  applyLight() {
    const L = lightAt(this.hour, this.season, this.weather);
    this.light = L;
    this.lights.apply(L, this.engine.rig.target);
    const u = this.water.material.uniforms;
    u.sky.value.copy(L.hor); u.sunColor.value.copy(L.sun).multiplyScalar(Math.min(1, L.si)); u.sunDir.value.copy(L.sunDir);
    const night = L.night;
    u.deep.value.set(this.season === 3 ? '#21495a' : '#1d5872').lerp(new THREE.Color('#0b1a26'), night * 0.85);
    u.shallow.value.set(this.season === 3 ? '#4c8b8e' : '#4fa6a3').lerp(new THREE.Color('#163040'), night * 0.8);
    this.water.userData.skirt.material.color.copy(u.deep.value).lerp(L.fog, 0.35);
    // Window glass is dark by day and glows with lamplight after dusk.
    const glow = Math.max(0, night - 0.15) / 0.85;
    this.glassMat.color.setRGB(1 + glow * 36, 1 + glow * 22, 1 + glow * 9);
    this.houses.userData.night(glow);
  }
  update(dt) {
    if (this.engine.active !== this.scene) return;
    this.water.material.uniforms.time.value += dt;
    if (Math.abs(this.targetHour - this.hour) > 0.01) {
      let d = this.targetHour - this.hour;
      if (d < -12) d += 24;
      this.hour = (this.hour + Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(1.5, Math.abs(d) * 0.9)) + 24) % 24;
      this.applyLight();
    } else if (this.engine.time - (this.lastShadow || 0) > 0.5) {
      this.lastShadow = this.engine.time;
      this.lights.apply(this.light, this.engine.rig.target);
    }
  }
  // Show the state of a building project: nothing, a fenced plot, a rising building or the finished work.
  setProject(id, progress) {
    const prev = this.projects[id];
    const stage = progress <= 0 ? 'plot' : progress >= 1 ? 'done' : 'build';
    if (prev && prev.stage === stage && (stage !== 'build' || Math.abs(prev.progress - progress) < 0.01)) return;
    if (prev) { this.scene.remove(prev.group); prev.group.traverse(o => o.geometry?.dispose()); }
    const group = new THREE.Group(), p = plots[id];
    const L = layers();
    if (stage === 'plot') { if (p.r) fence(L, p.x, p.z, p.r * 0.9); }
    else {
      const peak = projectModels[id](L) ?? 0;
      if (stage === 'build' && p.r) scaffold(L, p.x, p.z, p.r * 0.75, progress);
      void peak;
    }
    const mats = { B: materials.masonry(), W: this.glassMat, S: materials.snow() };
    if (stage === 'build') {
      const base = heightAt(p.x, p.z) - 2, top = base + 8 + progress * (p.r ? p.r * 1.4 : 30);
      mats.B.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), top)];
      this.engine.renderer.localClippingEnabled = true;
    }
    for (const k of ['B', 'W', 'S']) {
      if (!L[k].count) continue;
      const m = L[k].mesh(mats[k]);
      if (k === 'B') occlude(m.geometry);
      m.castShadow = k === 'B'; m.receiveShadow = true;
      if (k === 'S') m.visible = this.season === 3;
      if (k === 'S') m.userData.snow = true;
      group.add(m);
    }
    this.scene.add(group);
    this.projects[id] = { group, stage, progress };
  }
  clearProject(id) {
    const prev = this.projects[id];
    if (!prev) return;
    this.scene.remove(prev.group); prev.group.traverse(o => o.geometry?.dispose());
    delete this.projects[id];
  }
  syncSnow() { for (const p of Object.values(this.projects)) p.group.traverse(o => { if (o.userData.snow) o.visible = this.season === 3; }); }
  place(id) { return places[id]; }
  ground(x, z) { return Math.max(0, heightAt(x, z)); }
}
