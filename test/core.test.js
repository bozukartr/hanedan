import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, Game, ACTIVITIES, PROJECTS, LAWS } from '../dist/src/core/game.js';
import { serialize, deserialize, LABELS, sultan, random } from '../dist/src/core/state.js';
import { CARDS } from '../dist/src/core/cards.js';
import { PLACES, TARGETS } from '../dist/src/core/content.js';
import { plan, nextIncident, chooseIncident, autoBattle, afterBattle, targets } from '../dist/src/core/campaign.js';

function fresh(seed = 7) { const g = new Game(newGame(seed)); g.beginSeason(); return g; }
function playDivan(g, pick = 0) { while (g.s.phase === 'divan') { const card = g.issue(); const opts = g.options(card).filter(o => o.ok); assert.ok(g.decide(opts[Math.min(pick, opts.length - 1)].i)); } }

test('Saltanat 1520 sonbaharında cülûs bahşişiyle başlar', () => {
  const g = fresh();
  assert.equal(g.s.year, 1520); assert.equal(g.s.season, 2);
  assert.equal(g.sultan.name, 'Süleyman');
  assert.equal(g.issue().id, 'culus');
  const before = g.s.hazine;
  g.decide(1);
  assert.equal(g.s.hazine, before - 180);
});

test('Üç vakitte üç faaliyet yapılır, sonra mevsim biter', () => {
  const g = fresh();
  playDivan(g);
  assert.equal(g.s.phase, 'vakit');
  const su = g.sultan, hp = su.saglik;
  su.saglik = 50;
  const r = g.doActivity('dinlen');
  assert.ok(r.changes.saglik > 0); assert.equal(g.s.slot, 1);
  assert.ok(g.doActivity('siir')); assert.ok(g.doActivity('divan'));
  assert.equal(g.s.phase, 'aksam');
  assert.equal(g.doActivity('hamam'), null);
  const rep = g.endSeason();
  assert.ok(rep.budget.income > 0);
  assert.equal(g.s.season, 3); assert.equal(g.s.year, 1520);
  void hp;
});

test('Cuma selamlığı mevsimde bir kez yapılabilir', () => {
  const g = fresh();
  playDivan(g);
  assert.ok(g.doActivity('cuma'));
  assert.equal(g.activities('ayasofya')[0].ok, false);
  assert.equal(g.doActivity('cuma'), null);
});

test('İmar projesi mevsimler içinde tamamlanır ve etkisini verir', () => {
  const g = fresh();
  g.s.hazine = 2000;
  assert.equal(g.build('selimiye'), '');
  assert.equal(g.build('selimiye'), 'İnşa ediliyor');
  const ulema = g.s.factions.ulema;
  for (let i = 0; i < 3; i++) { playDivan(g); g.endSeason(); if (g.s.phase === 'veraset') break; }
  assert.equal(g.s.buildings.selimiye.done, true);
  assert.ok(g.s.chronicle.some(c => c.text.includes('Yavuz Sultan Selim Camii tamamlandı')));
  void ulema;
});

test('Kanun çıkarmak siyaset ve derleme ister; beşinci kanun Kanuni unvanı getirir', () => {
  const g = fresh();
  g.s.hazine = 5000;
  assert.match(g.canEnact('arazi'), /derlenmeli|Siyaset/);
  g.s.flags.kanunname = true;
  g.sultan.xp.siyaset = 400;
  for (const id of ['narh', 'ceza', 'timar', 'reaya', 'esnaf']) assert.equal(g.enact(id), '');
  assert.ok(g.sultan.titles.includes('kanuni'));
});

test('Haseki gebeliği üç mevsim sonra doğumla sonuçlanır', () => {
  const g = fresh();
  const h = g.s.family.find(p => p.id === 'hurrem');
  h.pregnant = 3;
  const n = g.s.family.length;
  for (let i = 0; i < 3; i++) { g.s.phase = 'aksam'; g.endSeason(); }
  assert.equal(g.s.family.length, n + 1);
  const child = g.s.family.at(-1);
  assert.equal(child.mother, 'hurrem'); assert.equal(child.father, 'suleyman');
});

test('Padişah ölünce veraset başlar ve veliaht tahta çıkar', () => {
  const g = fresh();
  g.sultan.saglik = 0;
  g.s.phase = 'aksam';
  const rep = g.endSeason();
  assert.ok(rep.death);
  assert.equal(g.s.phase, 'veraset');
  const heirs = g.heirs();
  assert.equal(heirs[0].name, 'Mustafa');
  assert.ok(g.succeed(heirs[0].id));
  assert.equal(sultan(g.s).name, 'Mustafa');
  assert.equal(g.s.reigns[0].name, 'Süleyman');
  assert.equal(g.s.family.find(p => p.id === 'mahidevran').role, 'valide');
});

test('Belgrad seferi menzil olaylarıyla yürür ve güçlü orduyla fethedilir', () => {
  const g = fresh(11);
  playDivan(g);
  const s = g.s;
  s.season = 0; s.year = 1521; s.phase = 'vakit'; s.slot = 0;
  Object.assign(s.army, { yeniceri: 12, sipahi: 8, timarli: 28, top: 50, moral: 72, egitim: 70 });
  s.hazine = 3000;
  assert.ok(targets(s).find(t => t.id === 'belgrad').ok);
  assert.equal(plan(s, 'belgrad', { erzak: 2 }), '');
  assert.equal(s.phase, 'sefer');
  let ev;
  while ((ev = nextIncident(s))) chooseIncident(s, 0);
  assert.equal(s.campaign.stage, 'battle');
  let out;
  do { const { b } = autoBattle(s); out = afterBattle(s, b); } while (out.outcome === 'devam');
  assert.equal(out.outcome, 'zafer');
  assert.ok(s.conquests.includes('belgrad'));
  assert.equal(s.phase, 'aksam');
  assert.ok(new Game(s).budget().income > 0);
});

test('Kayıt yazılır ve aynı durumla geri yüklenir', () => {
  const g = fresh(5);
  playDivan(g); g.doActivity('okuma');
  const raw = serialize(g.s);
  const back = deserialize(raw, newGame);
  assert.deepEqual(back, g.s);
  assert.equal(deserialize('{bozuk', newGame), null);
});

test('Uzun bir saltanat hata vermeden sürer ve değerler sınırda kalır', () => {
  const g = fresh(3);
  const acts = Object.keys(ACTIVITIES);
  for (let season = 0; season < 200 && g.s.phase !== 'son'; season++) {
    if (g.s.phase === 'veraset') { const h = g.heirs(); if (!h.length) { g.endDynasty(); break; } g.succeed(h[0].id); continue; }
    playDivan(g, Math.floor(random(g.s) * 3));
    if (g.s.phase === 'veraset') continue;
    for (let i = 0; i < 3 && g.s.phase === 'vakit'; i++) {
      const ok = g.activities().filter(a => a.ok);
      const a = ok[Math.floor(random(g.s) * ok.length)];
      g.doActivity(a.id, a.choose ? g.s.family.find(p => p.alive && ['haseki', 'cariye'].includes(p.role))?.id : undefined);
    }
    if (g.s.phase === 'aksam' || g.s.phase === 'vakit') { g.s.phase = 'aksam'; g.endSeason(); }
    for (const v of [...Object.values(g.s.stats), ...Object.values(g.s.factions)]) assert.ok(v >= 0 && v <= 100);
    assert.ok(g.s.hazine >= 0);
  }
  assert.ok(g.s.year > 1550);
  void acts;
});

test('İçerik tutarlıdır', () => {
  const keys = new Set([...Object.keys(LABELS)]);
  for (const c of CARDS) for (const o of c.options) for (const k of Object.keys(o.e || {})) assert.ok(keys.has(k), c.id + ':' + k);
  for (const [id, a] of Object.entries(ACTIVITIES)) { assert.ok(PLACES[a.place], id); for (const k of Object.keys(a.e)) assert.ok(keys.has(k), id + ':' + k); }
  for (const p of Object.values(PROJECTS)) for (const k of Object.keys(p.e)) assert.ok(keys.has(k));
  for (const l of Object.values(LAWS)) for (const k of Object.keys(l.e)) assert.ok(keys.has(k));
  assert.equal(Object.keys(TARGETS).length, 5);
});
