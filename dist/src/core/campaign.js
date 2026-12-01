// Imperial campaigns: choosing a target, provisioning, the march with its incidents, the battle
// and the return to Istanbul with spoils or losses.
import { clamp, random, chance, weighted, apply, log, sultan, skillLevel } from './state.js';
import { TARGETS } from './content.js';
import { setupBattle, resolve, summary } from './battle.js';

export const ERZAK = [{ name: 'Az erzak', cost: 60, supplies: 45 }, { name: 'Yeterli erzak', cost: 130, supplies: 75 }, { name: 'Bol erzak', cost: 220, supplies: 100 }];

export function targets(s) {
  return Object.entries(TARGETS).map(([id, t]) => {
    let why = '';
    if (s.conquests.includes(id)) why = 'Fethedildi';
    else if (s.year < t.year && !(id === 'belgrad' && s.flags.belgrad_hazir) && !(id === 'rodos' && s.flags.rodos_hazir) && !(id === 'bagdat' && s.flags.bagdat_hazir)) why = `${t.year} yılından önce olmaz`;
    else if (t.after && !s.conquests.includes(t.after)) why = `Önce ${TARGETS[t.after].name}`;
    else if (t.naval && !s.buildings.tersane?.done && !s.flags.rodos_hazir) why = 'Donanma gerekiyor';
    else if (id === 'bagdat' && !s.flags.bagdat_hazir && s.year < 1534) why = 'Doğu meselesi henüz olgunlaşmadı';
    return { id, ...t, ok: !why, why };
  });
}
export function canCampaign(s) {
  if (s.campaign) return 'Bir sefer zaten hazırlanıyor';
  if (s.season > 1) return 'Seferler ilkbahar ve yazın başlar';
  if (s.phase !== 'divan' && s.phase !== 'vakit') return 'Şimdi olmaz';
  if (s.phase === 'vakit' && s.slot > 0) return 'Sefere mevsimin başında çıkılır';
  return '';
}
// Declaring a campaign uses the whole season: the palace day is replaced by the march.
export function plan(s, id, { lead = 'sultan', erzak = 1, akinci = false } = {}) {
  const why = canCampaign(s) || (targets(s).find(t => t.id === id)?.why ?? 'Hedef yok');
  if (why) return why;
  const cost = 150 + ERZAK[erzak].cost + (akinci ? 40 : 0);
  if (s.hazine < cost) return `${cost} kese gerekiyor`;
  s.hazine -= cost;
  const t = TARGETS[id];
  s.campaign = { id, lead, stage: 'plan', step: 0, supplies: ERZAK[erzak].supplies, moral: s.army.moral, akinci: akinci ? 8 : 0, flags: {}, events: [], rounds: 0, walls: null, garrison: null };
  if (akinci) apply(s, { halk: -2 });
  log(s, `${t.name} seferi için tuğlar dikildi${lead === 'sultan' ? '; padişah ordunun başında' : '; sadrazam serdar tayin edildi'}.`, 'sefer');
  if (s.phase === 'vakit') s.phase = 'sefer';
  return '';
}
export function cancel(s) { if (s.campaign?.stage === 'plan') { s.campaign = null; if (s.phase === 'sefer') s.phase = 'vakit'; } }

// Incidents on the road. Effects apply to the campaign (supplies, morale, troops) or the realm.
export const MARCH = [
  { id: 'yagmur', title: 'Sağanak', text: 'Günlerdir süren yağmur yolları çamura çevirdi; toplar tekerleklerine kadar battı.',
    options: [{ t: 'Konaklayıp bekle', c: { supplies: -10, moral: 2 } }, { t: 'Zorla ilerle', c: { moral: -7, top: -4 } }] },
  { id: 'kopru', title: 'Taşkın nehir', text: 'Nehir taşmış, eski köprü yıkılmış. Ordu karşı kıyıya geçemiyor.',
    options: [{ t: 'Köprü kurdur', c: { supplies: -6 }, e: { hazine: -40 }, log: 'Ordu için yeni bir köprü kuruldu.' }, { t: 'Sallarla geç', c: { yeniceri: -0.5, moral: -4 } }] },
  { id: 'bey', title: 'Sancakbeyi katılıyor', text: 'Serhat sancakbeyi akıncılarıyla orduya katılmak için izin istiyor.',
    options: [{ t: 'Kabul et', c: { akinci: 4, supplies: -4 } }, { t: 'Serhadi korusun', c: { moral: 1 } }] },
  { id: 'salgin', title: 'Ordugâhta hastalık', text: 'Ordugâhta dizanteri yayılıyor.',
    options: [{ t: 'Hekimleri seferber et', c: { yeniceri: -0.2 }, e: { hazine: -40 } }, { t: 'Yürümeye devam', c: { yeniceri: -0.8, timarli: -1, moral: -6 } }] },
  { id: 'firar', title: 'Firariler', text: 'Bazı tımarlı sipahiler geceleyin ordudan kaçtı.',
    options: [{ t: 'Dirliklerini elinden al', c: { timarli: -1, moral: 2 }, e: { adalet: 1 } }, { t: 'Bahşişle gönül al', c: { moral: 6 }, e: { hazine: -50 } }] },
  { id: 'casus', title: 'Casus raporu', text: 'Casuslar düşmanın zayıf noktasını haber verdi.',
    options: [{ t: 'Topçulara bildir', c: { weak: 1 } }, { t: 'Öncüleri hazırla', c: { moral: 5 } }] },
  { id: 'kitlik', title: 'Erzak çürüdü', text: 'Islanan arpa ve peksimetler küflendi.',
    options: [{ t: 'Köylülerden satın al', c: { supplies: 15 }, e: { hazine: -60 } }, { t: 'Zorla topla', c: { supplies: 20, moral: 2 }, e: { halk: -4, adalet: -3 } }, { t: 'Tayınları azalt', c: { moral: -8 } }] },
  { id: 'pusu', title: 'Pusu', text: 'Düşman süvarisi artçılara pusu kurdu.',
    options: [{ t: 'Sipahiler peşine düşsün', c: { sipahi: -0.3, moral: 5 } }, { t: 'Saf tutup savun', c: { yeniceri: -0.3, timarli: -0.5 } }] },
  { id: 'mehter', title: 'Mehter', text: 'Konakta mehter gece boyu çaldı; askerin gönlü coştu.', options: [{ t: 'Devam', c: { moral: 6 } }] },
  { id: 'teslim', title: 'Teslim teklifi', text: 'Kale kumandanından bir mektup geldi: can ve mal güvencesi verilirse anahtarları teslim edecek.', siege: true, rare: true,
    options: [{ t: 'Aman ver', c: { surrender: 1 } }, { t: 'Reddet, kuşatma sürsün', c: { moral: 4 } }] }
];
// The army sets out: one incident per stage, then the battle.
export function nextIncident(s) {
  const k = s.campaign, t = TARGETS[k.id];
  if (k.stage === 'plan') { k.stage = 'march'; k.step = 0; s.lastCampaign = s.turn; }
  if (k.step >= t.stages.length) { k.stage = 'battle'; return null; }
  const size = s.army.yeniceri + s.army.sipahi + s.army.timarli + k.akinci;
  k.supplies = clamp(k.supplies - (6 + size * 0.12));
  if (k.supplies <= 0) { k.moral = clamp(k.moral - 8); k.casualties = (k.casualties || 0) + 1; }
  const used = new Set(k.events);
  const pool = MARCH.filter(m => !used.has(m.id) && (!m.siege || t.kind === 'siege') && (!m.rare || (k.step === t.stages.length - 1 && chance(s, 0.25))));
  const ev = weighted(s, pool, m => m.rare ? 3 : 1);
  k.events.push(ev.id);
  k.current = ev.id;
  return { ...ev, place: t.stages[k.step] };
}
export function chooseIncident(s, index) {
  const k = s.campaign, ev = MARCH.find(m => m.id === k.current);
  if (!ev) return null;
  const o = ev.options[index] ?? ev.options[0];
  const c = o.c || {};
  if (c.supplies) k.supplies = clamp(k.supplies + c.supplies);
  if (c.moral) k.moral = clamp(k.moral + c.moral);
  if (c.akinci) k.akinci += c.akinci;
  if (c.weak) k.flags.weakWall = true;
  if (c.surrender) k.flags.surrender = true;
  for (const u of ['yeniceri', 'sipahi', 'timarli']) if (c[u]) s.army[u] = Math.max(0, +(s.army[u] + c[u]).toFixed(1));
  if (c.top) s.army.top = Math.max(0, s.army.top + c.top);
  const changes = o.e ? apply(s, o.e) : {};
  if (o.log) log(s, o.log, 'sefer');
  k.current = null; k.step++;
  if (k.flags.surrender) k.stage = 'battle';
  return { changes, c };
}
// The battlefield for the player, or a full auto-resolve when a serdar leads.
export function battle(s) {
  const k = s.campaign, t = TARGETS[k.id], su = sultan(s);
  const vz = s.court.find(v => v.id === s.sadrazam);
  const b = setupBattle({
    army: { ...s.army, moral: k.moral }, target: t, leader: k.lead, kilic: skillLevel(su.xp.kilic), serdar: vz?.yetenek ?? 5,
    supplies: k.supplies, akinci: k.akinci, tophane: !!s.buildings.tophane?.done, weakWall: !!k.flags.weakWall, cold: !!t.winter && k.rounds > 0,
    seed: (s.rng ^ (s.turn * 2654435761)) >>> 0
  });
  // A siege resumed in a later round keeps the breaches and the garrison's losses.
  if (b.kind === 'siege' && k.walls != null) {
    b.walls = k.walls;
    const g = b.regs.filter(r => r.kind === 'garnizon');
    for (const r of g) r.men = r.max = Math.max(200, k.garrison / g.length);
  }
  return b;
}
export function autoBattle(s) {
  const vz = s.court.find(v => v.id === s.sadrazam), b = battle(s);
  const rng = () => random(s);
  return { b, result: resolve(b, s.campaign.lead === 'sultan' ? 4 + skillLevel(sultan(s).xp.kilic) * 0.5 : vz?.yetenek ?? 5, rng) };
}
// After a battle: either victory, another round of siege, or retreat.
export function afterBattle(s, b) {
  const k = s.campaign, t = TARGETS[k.id], r = summary(b);
  // Losses come out of the standing army.
  const L = r.lost[0];
  s.army.yeniceri = Math.max(0, +(s.army.yeniceri - (L.yeniceri || 0) / 1000).toFixed(1));
  s.army.sipahi = Math.max(0, +(s.army.sipahi - (L.sipahi || 0) / 1000).toFixed(1));
  s.army.timarli = Math.max(0, +(s.army.timarli - (L.timarli || 0) / 1000).toFixed(1));
  s.army.top = Math.max(0, s.army.top - Math.round((L.topcu || 0) / 30));
  k.akinci = Math.max(0, k.akinci - (L.akinci || 0) / 1000);
  if (r.wounds && k.lead === 'sultan') { const su = sultan(s); su.saglik = clamp(su.saglik - 22 * r.wounds); log(s, 'Padişah savaşta yaralandı.', 'sefer'); }
  if (r.winner === 0) return { outcome: 'zafer', summary: r, ...win(s) };
  if (b.kind === 'siege') {
    k.rounds++;
    k.walls = b.walls;
    k.garrison = b.regs.filter(x => x.kind === 'garnizon').reduce((a, x) => a + Math.max(0, x.men), 0);
    k.supplies = clamp(k.supplies - 25);
    k.moral = clamp(k.moral - 8);
    const can = k.supplies > 0 && k.rounds < (t.winter ? 2 : 3);
    return can ? { outcome: 'devam', summary: r } : { outcome: 'ricat', summary: r, ...lose(s, true) };
  }
  return { outcome: 'hezimet', summary: r, ...lose(s, false) };
}
export function surrender(s) { return { outcome: 'zafer', summary: null, ...win(s, true) }; }
export function retreat(s) { return { outcome: 'ricat', ...lose(s, true) }; }
function win(s, terms = false) {
  const k = s.campaign, t = TARGETS[k.id], su = sultan(s);
  const reward = { ...t.reward };
  if (terms) reward.hazine = Math.round(reward.hazine * 0.6);
  if (k.lead !== 'sultan') { reward.sohret = Math.round(reward.sohret * 0.6); apply(s, { divan: 4 }); }
  const changes = apply(s, { ...reward, ordu_moral: 12 });
  s.conquests.push(k.id);
  if (k.lead === 'sultan') { su.zafer = (su.zafer || 0) + 1; su.xp.kilic += 30; }
  log(s, `${t.name} fethedildi!${terms ? ' Kale aman dileyerek teslim oldu.' : ''}`, 'sefer');
  s.campaign = null; s.phase = 'aksam';
  return { changes, target: k.id };
}
function lose(s, orderly) {
  const k = s.campaign, t = TARGETS[k.id];
  const changes = apply(s, orderly ? { sohret: -5, yeniceri: -5, ordu_moral: -8 } : { sohret: -10, yeniceri: -10, ordu_moral: -16, asayis: -4 });
  log(s, `${t.name} seferi ${orderly ? 'geri çekilmeyle' : 'hezimetle'} sonuçlandı.`, 'sefer');
  s.campaign = null; s.phase = 'aksam';
  return { changes, target: k.id };
}
