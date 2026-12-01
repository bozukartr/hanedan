// Entry point: build the renderer and the city while the title screen is up, then hand over to the interface.
import * as THREE from 'three';
import { Engine, attachControls, defaultQuality } from './world/engine.js';
import { World } from './world/world.js';
import { Effects } from './world/effects.js';
import { Director } from './world/scenes.js';
import { WarTable } from './world/wartable.js';
import { Battlefield } from './world/battlefield.js';
import { Sound } from './ui/audio.js';
import { App } from './ui/app.js';

const params = new URLSearchParams(location.search);
const debug = params.has('debug');
const saved = (() => { try { return JSON.parse(localStorage.getItem('hanedan.settings') || '{}'); } catch { return {}; } })();
const quality = ['low', 'medium', 'high'].includes(params.get('q')) ? params.get('q') : saved.quality || defaultQuality();
document.body.classList.toggle('q-low', quality === 'low');
const loading = document.getElementById('loading');

function fail(text) {
  loading.textContent = text;
  document.getElementById('newGame').disabled = true;
}

async function boot() {
  // Let the title screen paint before the heavy work starts.
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  let engine;
  try { engine = new Engine(document.getElementById('view'), quality); }
  catch { return fail('Bu cihazda 3B çizim (WebGL) açılamadı. Tarayıcını güncellemeyi dene.'); }
  const t0 = performance.now();
  const world = new World(engine);
  world.effects = new Effects(engine.scene, engine);
  world.director = new Director(world);
  const sound = new Sound();
  const app = new App({ engine, world, sound, war: new WarTable(engine), field: new Battlefield(engine) });
  attachControls(engine.canvas, engine.rig, { onTap: (x, y) => app.tap(x, y) });
  engine.onQualityDrop = q => { document.body.classList.toggle('q-low', q === 'low'); app.settings.quality = q; app.saveSettings(); };

  // The title shot: Topkapı at golden hour, slowly circling.
  world.setSeason(1); world.setHour(17.4, true);
  engine.rig.set(new THREE.Vector3(70, 12, -10), innerHeight > innerWidth ? 330 : 250, -0.35, 0.52, true);
  engine.add(dt => { if (!document.getElementById('title').hidden) engine.rig.rotate(dt * 0.035); });
  engine.start(engine.scene);
  app.ready();

  if (debug) {
    Object.assign(window, { __engine: engine, __world: world, __app: app, __build: Math.round(performance.now() - t0) });
    const cam = params.get('cam')?.split(',').map(Number);
    if (params.has('season')) world.setSeason(+params.get('season'));
    if (params.has('hour')) world.setHour(+params.get('hour'), true);
    if (params.has('weather')) { world.setWeather(params.get('weather')); world.effects.setWeather(params.get('weather') === 'clear' ? 'none' : params.get('weather')); }
    for (const p of (params.get('proj') || '').split(';').filter(Boolean)) { const [id, v] = p.split(':'); world.setProject(id, +v); }
    if (cam) { document.getElementById('title').hidden = true; engine.rig.set(new THREE.Vector3(cam[0], 0, cam[1]), cam[2] ?? 120, cam[3] ?? engine.rig.yaw, cam[4] ?? engine.rig.pitch, true); }
  }
}
boot();
