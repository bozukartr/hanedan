// The story's data and the page's wiring: missions, the race track, watch stations and imports.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Terrain } from '../dist/src/world/map.js';
import { Streets } from '../dist/src/world/streets.js';
import { STORY, trackPoints } from '../dist/src/game/story.js';
import { STATIONS } from '../dist/src/game/law.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const T = new Terrain(4);
const S = new Streets(T);

test('missions have unique ids, a title, a script and prerequisites that exist', () => {
  const ids = new Set();
  for (const m of STORY) {
    assert.ok(m.id && !ids.has(m.id), `unique id ${m.id}`);
    ids.add(m.id);
    assert.ok(m.title, `${m.id} has a title`);
    assert.equal(typeof m.run, 'function', `${m.id} has a script`);
  }
  for (const m of STORY) for (const a of m.after || []) assert.ok(ids.has(a), `${m.id} waits for unknown ${a}`);
});

test('the story is six missions in one chain from Tebdil, plus the repeatable race', () => {
  const story = STORY.filter(m => !m.repeat);
  assert.equal(story.length, 6, 'the HUD and the menu count six story missions');
  assert.equal(story[0].id, 'tebdil');
  assert.ok(!story[0].after?.length, 'the first mission starts the game');
  const done = new Set();
  // Every mission becomes available once those before it are done: no cycles, nothing unreachable.
  for (let round = 0; round < story.length; round++) {
    for (const m of story) if (!done.has(m.id) && (m.after || []).every(a => done.has(a))) { done.add(m.id); break; }
  }
  assert.equal(done.size, story.length);
  for (const m of STORY.filter(m => m.repeat)) assert.ok(m.after?.length, `${m.id} unlocks during the story`);
});

test('mission markers stand on land, a short walk from the streets', () => {
  for (const m of STORY) {
    if (!m.at) continue;
    const [x, z] = m.at;
    assert.ok(T.height(x, z) > 0, `${m.title} marker is in the water`);
    // Squares such as the Atmeydanı are open ground beside the streets, so allow a little way.
    const st = S.near(x, z, 60);
    assert.ok(st && st.d < 40, `${m.title} marker is ${st ? st.d.toFixed(1) : '∞'} m from a street`);
  }
});

test('the race track is a flat closed loop around the hippodrome', () => {
  const pts = trackPoints();
  assert.equal(pts.length, 12);
  const hs = pts.map(([x, z]) => T.height(x, z));
  assert.ok(Math.max(...hs) - Math.min(...hs) < 0.6, `the track is level (${hs.map(h => h.toFixed(1))})`);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    assert.ok(d > 5 && d < 90, `leg ${i} is ${d.toFixed(1)} m`);
  }
});

test('watch stations, where the arrested are taken, are on land', () => {
  assert.ok(STATIONS.length >= 4);
  for (const [x, z] of STATIONS) assert.ok(T.height(x, z) > 1, `station at ${x},${z}`);
});

// Every relative import in the game resolves to a file, and the page loads one copy of three.js.
function jsFiles(dir) {
  return readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? jsFiles(p) : p.endsWith('.js') ? [p] : []; });
}
test('every module import points to an existing file', () => {
  const files = jsFiles(join(root, 'src'));
  assert.ok(files.length > 15);
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)[^;'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const target = normalize(join(dirname(f), m[1].split('?')[0]));
      assert.ok(existsSync(target), `${f.slice(root.length)} imports missing ${m[1]}`);
    }
  }
});

test('the page links its script, styles and the same three.js build the code imports', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const script = html.match(/<script type="module" src="([^"]+)"/)[1];
  const css = html.match(/<link rel="stylesheet" href="([^"]+)"/)[1];
  const preload = html.match(/<link rel="modulepreload" href="([^"]+)"/)[1];
  for (const href of [script, css, preload]) assert.ok(existsSync(join(root, href.split('?')[0])), `${href} exists`);
  const three = readFileSync(join(root, 'src', 'three.js'), 'utf8').match(/from '\.\.\/(vendor\/[^']+)'/)[1];
  assert.equal(preload, three, 'the preloaded three.js is the one the modules import');
  for (const id of ['view', 'hud', 'radar', 'minimap', 'objective', 'subs', 'pad', 'actBtn', 'dialog', 'mapview', 'title', 'loading', 'fader']) {
    assert.ok(html.includes(`id="${id}"`), `#${id} is on the page`);
  }
});
