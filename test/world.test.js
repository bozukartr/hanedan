// The open world's map data, terrain, street network and city layout (no WebGL needed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Terrain, PIERS, PLACES, ROADS, BOUNDS } from '../dist/src/world/map.js';
import { Streets } from '../dist/src/world/streets.js';
import { Grid, FREE } from '../dist/src/world/grid.js';
import { seaWalls, landWalls, galataWalls, placeLots, placeTrees } from '../dist/src/world/city.js';

const T = new Terrain(4);
const S = new Streets(T);
const G = new Grid(1);
seaWalls(T, G); landWalls(G); galataWalls(G);
const lots = placeLots(S, T, G);
const trees = placeTrees(S, T, G, lots);
// Join the networks the way the game does, here with land as the only test of a clear way.
const onLand = (ax, az, bx, bz) => {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
  for (let i = 0; i <= n; i++) if (T.height(ax + (bx - ax) * i / n, az + (bz - az) * i / n) < 0) return false;
  return true;
};
const networksBefore = S.count;
const links = S.stitch(onLand);
const inside = (x, z) => x > BOUNDS.x0 && x < BOUNDS.x1 && z > BOUNDS.z0 && z < BOUNDS.z1;

test('the old city, Galata and Üsküdar stand on land; the Golden Horn, Bosphorus and Marmara are water', () => {
  for (const [id, p] of Object.entries(PLACES)) {
    if (id === 'eminonu') continue; // the quay itself stands on piles over the water
    assert.ok(T.height(p.x, p.z) > 0, `${p.name} should be on land`);
  }
  for (const [name, x, z] of [['Haliç', -200, -470], ['Boğaz', 500, -40], ['Marmara', 0, 500], ['Marmara (batı)', -400, 500]]) {
    assert.ok(T.height(x, z) < -3, `${name} should be deep water`);
  }
});

test('terrain heights are finite everywhere and the hills stay within a believable range', () => {
  for (let x = BOUNDS.x0; x <= BOUNDS.x1; x += 50) for (let z = BOUNDS.z0; z <= BOUNDS.z1; z += 50) {
    const h = T.height(x, z);
    assert.ok(Number.isFinite(h), `height at ${x},${z}`);
    assert.ok(h > -20 && h < 90, `height ${h} at ${x},${z}`);
  }
});

test('every street lies on land inside the map', () => {
  assert.ok(S.list.length >= ROADS.length, 'the hand-drawn roads are all there');
  assert.ok(S.length > 30000, `the streets add up to a city (${Math.round(S.length)} m)`);
  for (const s of S.list) for (const [x, z] of s.pts) {
    assert.ok(inside(x, z), `${s.name || s.kind} leaves the map at ${x},${z}`);
    assert.ok(T.height(x, z) > 0, `${s.name || s.kind} runs into the water at ${x},${z}`);
  }
});

test('the bazaar\'s covered lanes are joined to the city streets through its gates', () => {
  assert.ok(networksBefore > S.count, 'stitching joins at least one separate network');
  assert.ok(links >= 3, `at least three gates are linked (${links})`);
  const near = (x, z) => S.nearestNode(x, z);
  const city = S.comp[near(-66, -14)];
  for (const [name, x, z] of [['Kapalıçarşı', -540, -95], ['Bâb-ı Hümâyun', 24, 30], ['Atmeydanı', -215, 175], ['Kumkapı', -608, 300], ['Beyazıt', -660, -40]]) {
    assert.equal(S.comp[near(x, z)], city, `${name} is reachable on foot from Ayasofya`);
  }
  // Galata and Üsküdar are across the water: separate networks reached by caique.
  assert.notEqual(S.comp[near(-90, -650)], city);
  assert.notEqual(S.comp[near(760, 0)], city);
});

test('routes follow the streets without jumps and lead as near as the streets go across the water', () => {
  const r = S.route(-300, -360, -540, -95);
  assert.ok(r.length > 10, 'a real route, not a straight line');
  for (let i = 2; i < r.length - 1; i++) {
    const gap = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
    assert.ok(gap <= 36, `step ${i} jumps ${gap.toFixed(1)} m`);
  }
  // Galata from the old city: the route stops on this side of the Golden Horn.
  const g = S.route(-66, -14, -90, -650), end = g[g.length - 1];
  assert.ok(T.height(end[0], end[1]) > 0 && end[1] > -470, `ends on the old city's shore, not at ${end}`);
});

test('houses keep off the streets and off each other', () => {
  assert.ok(lots.length > 2500, `a dense city (${lots.length} buildings)`);
  for (const L of lots) {
    const c = Math.cos(L.rot), s = Math.sin(L.rot);
    for (const [lx, lz] of [[0, 0], [-L.w / 2, -L.d / 2], [L.w / 2, -L.d / 2], [-L.w / 2, L.d / 2], [L.w / 2, L.d / 2]]) {
      const x = L.x + lx * c + lz * s, z = L.z - lx * s + lz * c;
      assert.ok(S.clearOf(x, z, 0), `${L.kind} at ${L.x.toFixed(0)},${L.z.toFixed(0)} stands in a street`);
    }
    assert.ok(T.height(L.x, L.z) > 0, `${L.kind} at ${L.x},${L.z} stands in the water`);
  }
  // Sample each footprint (a little inside its edges) on a half-metre lattice: no cell may belong
  // to two buildings.
  const owner = new Map();
  for (let k = 0; k < lots.length; k++) {
    const L = lots[k], c = Math.cos(L.rot), s = Math.sin(L.rot);
    for (let lx = -L.w / 2 + 0.6; lx < L.w / 2 - 0.5; lx += 1) for (let lz = -L.d / 2 + 0.6; lz < L.d / 2 - 0.5; lz += 1) {
      const x = L.x + lx * c + lz * s, z = L.z - lx * s + lz * c, key = Math.round(x * 2) * 100003 + Math.round(z * 2);
      const o = owner.get(key);
      if (o !== undefined && o !== k) assert.fail(`buildings ${o} and ${k} overlap near ${x.toFixed(0)},${z.toFixed(0)}`);
      owner.set(key, k);
    }
  }
  // And the occupancy grid knows about them, so people and horses collide with the walls.
  let built = 0; for (const L of lots) if (G.get(L.x, L.z) !== FREE) built++;
  assert.equal(built, lots.length);
});

test('trees grow on land, clear of the streets', () => {
  assert.ok(trees.length > 500, `${trees.length} trees`);
  for (const t of trees) {
    assert.ok(T.height(t.x, t.z) > 0, `tree in the water at ${t.x},${t.z}`);
    assert.ok(S.clearOf(t.x, t.z, 0), `tree in a street at ${t.x.toFixed(1)},${t.z.toFixed(1)}`);
  }
});

test('piers start at the shore and reach into deep enough water for a caique', () => {
  for (const p of PIERS) {
    const ex = p.x + Math.sin(p.rot) * 22, ez = p.z + Math.cos(p.rot) * 22;
    assert.ok(T.height(ex, ez) < -3, `${p.name} ends in deep water`);
    if (p.noLand || p.id === 'kizkulesi') continue;
    assert.ok(Math.abs(T.coastDist(p.x, p.z)) < 3, `${p.name} starts at the shore (${T.coastDist(p.x, p.z).toFixed(1)} m)`);
  }
});
