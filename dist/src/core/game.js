// The rules of a reign: the season cycle, Divan decisions, daily activities, the treasury,
// the factions, the dynasty and succession. Pure logic, no rendering.
import { VERSION, SEASONS, SLOTS, clamp, random, chance, pick, weighted, apply, merge, log, sultan, age, skillLevel, STATS, FACTIONS } from './state.js';
import { START, FAMILY, COURT, TALENTS, NAMES, ACTIVITIES, PROJECTS, LAWS, TITLES, ageOf, consorts, children } from './content.js';
import { CARDS, EVENTS, PRESENTERS, appoint } from './cards.js';

export function newGame(seed = Date.now() % 2147483647) {
  return {
    version: VERSION, rng: seed >>> 0, seed,
    year: START.year, season: START.season, turn: 0, reignTurn: 0,
    phase: 'divan', slot: 0, hazine: START.hazine, tax: START.tax,
    stats: { ...START.stats }, factions: { ...START.factions }, army: { ...START.army },
    family: FAMILY.map(p => ({ ...p, alive: true, ...(p.xp ? { xp: { ...p.xp } } : {}), role: p.role === 'sultan' ? 'padisah' : p.role })),
    sultan: 'suleyman', court: COURT.map(v => ({ ...v })), sadrazam: 'piri',
    buildings: {}, laws: [], conquests: [], titles: [], flags: {}, used: {}, recent: [],
    issues: [], pending: [], chronicle: [], reigns: [], campaign: null, lastCampaign: -1,
    weather: 'clear', report: null, over: null
  };
}

const BASE_TAX = [300, 400, 520];
const TAX_HALK = [3, 0, -5];
export const TAX_NAMES = ['Hafif', 'Mutedil', 'Ağır'];

export class Game {
  constructor(state) { this.s = state; }
  get sultan() { return sultan(this.s); }
  level(skill) { return skillLevel(this.sultan.xp[skill]); }

  // ---- Season start: weather and the Divan's agenda.
  beginSeason() {
    const s = this.s;
    s.slot = 0; s.used = {}; s.report = null;
    s.weather = s.season === 3 ? (chance(s, 0.45) ? 'snow' : 'clear') : chance(s, s.season === 0 || s.season === 2 ? 0.2 : 0.06) ? 'rain' : 'clear';
    const forced = s.pending.splice(0).filter(p => dynamicCard(s, p));
    const pool = CARDS.filter(c => (!c.once || !s.flags['card_' + c.id]) && (!c.cool || (s.flags['cool_' + c.id] ?? -99) + c.cool <= s.turn) && (!c.when || c.when(s)));
    const urgent = pool.filter(c => (c.prio || 0) >= 40).sort((a, b) => (b.prio || 0) - (a.prio || 0));
    const rest = pool.filter(c => (c.prio || 0) < 40);
    const picks = [...forced, ...urgent.slice(0, 2)];
    while (picks.length < 2 && rest.length) {
      const c = weighted(s, rest); picks.push(c); rest.splice(rest.indexOf(c), 1);
    }
    // Dynasty issues are stored as plain descriptors so the save stays JSON.
    s.issues = picks.slice(0, 3).map(c => c.kind ? { kind: c.kind, who: c.who } : c.id);
    s.phase = s.issues.length ? 'divan' : 'vakit';
    if (s.campaign?.stage === 'plan') s.phase = s.issues.length ? 'divan' : 'sefer';
  }
  issue() {
    const id = this.s.issues[0];
    if (!id) return null;
    return typeof id === 'string' ? CARDS.find(c => c.id === id) : dynamicCard(this.s, id);
  }
  presenter(card) { return (PRESENTERS[card.who] || PRESENTERS.sadrazam)(this.s); }
  options(card) { return card.options.map((o, i) => ({ ...o, i, ok: !o.when || o.when(this.s) })); }
  decide(index) {
    const s = this.s, card = this.issue();
    if (!card) return null;
    const o = card.options[index];
    if (!o || (o.when && !o.when(s))) return null;
    // Good statecraft makes gains a little larger and losses a little smaller.
    const lv = this.level('siyaset'), e = {};
    for (const [k, v] of Object.entries(o.e || {})) e[k] = k === 'hazine' ? v : v > 0 ? v * (1 + (lv - 4) * 0.03) : v * (1 - (lv - 4) * 0.02);
    const changes = apply(s, e);
    if (o.then) o.then(s, this);
    if (card.dynamic && card.run) card.run(s, index, this);
    if (o.log) log(s, o.log, 'divan');
    if (card.once) s.flags['card_' + card.id] = true;
    if (card.cool) s.flags['cool_' + card.id] = s.turn;
    s.issues.shift();
    if (!s.issues.length) s.phase = s.campaign?.stage === 'plan' ? 'sefer' : s.flags.feragat ? 'veraset' : 'vakit';
    this.titles();
    return { changes, text: o.log };
  }

  // ---- Daily activities.
  activities(place) {
    const s = this.s;
    return Object.entries(ACTIVITIES).filter(([, a]) => !place || a.place === place).map(([id, a]) => {
      let why = '';
      if (a.when && !a.when(s)) why = 'Şu an mümkün değil';
      else if (a.once && s.used[id]) why = 'Bu mevsim yapıldı';
      else if (id === 'musahip' && !s.court.some(v => v.id === 'ibrahim' && !v.gone)) why = 'Musahip yok';
      return { id, ...a, ok: !why, why };
    });
  }
  doActivity(id, choice) {
    const s = this.s, a = ACTIVITIES[id];
    if (!a || s.phase !== 'vakit' || s.slot > 2) return null;
    const avail = this.activities().find(x => x.id === id);
    if (!avail?.ok) return null;
    let mult = 1, text = a.desc;
    const repeats = s.recent.filter(x => x === id).length;
    if (repeats >= 2) mult = 0.6;
    const e = {};
    for (const [k, v] of Object.entries(a.e)) e[k] = v * (k === 'keyif' ? mult : 1);
    if (a.seasonal) e.keyif = Math.round(e.keyif * [1.5, 1.2, 0.9, 0.45][s.season]);
    const extra = OUTCOMES[id]?.(s, this, choice) || {};
    if (extra.text) text = extra.text;
    const changes = merge(apply(s, merge(e, extra.e || {})), apply(s, scaleXp(a.xp, mult)));
    if (extra.xp) Object.assign(changes, merge(changes, apply(s, extra.xp)));
    if (a.kin) for (const [who, d] of Object.entries(a.kin)) kin(s, who, d);
    s.used[id] = true;
    s.recent.push(id); if (s.recent.length > 8) s.recent.shift();
    if (extra.log) log(s, extra.log, 'saray');
    s.slot++;
    if (s.slot > 2) s.phase = 'aksam';
    this.titles();
    return { id, changes, text, title: a.name, event: extra.event };
  }

  // ---- State actions.
  setTax(level) { this.s.tax = clamp(level, 0, 2); }
  canBuild(id) {
    const s = this.s, p = PROJECTS[id];
    if (!p) return 'Böyle bir eser yok';
    if (s.buildings[id]) return s.buildings[id].done ? 'Tamamlandı' : 'İnşa ediliyor';
    if (p.when && !p.when(s)) return 'Şartları henüz oluşmadı';
    if (s.hazine < p.cost) return `${p.cost} kese gerekiyor`;
    return '';
  }
  build(id) {
    const why = this.canBuild(id);
    if (why) return why;
    const s = this.s, p = PROJECTS[id];
    s.hazine -= p.cost;
    s.buildings[id] = { progress: 0, done: false, start: s.turn };
    log(s, `${p.name} için temel atıldı.`, 'imar');
    return '';
  }
  canEnact(id) {
    const s = this.s, l = LAWS[id];
    if (!l) return 'Böyle bir kanun yok';
    if (s.laws.includes(id)) return 'Yürürlükte';
    if (!s.flags.kanunname && this.level('siyaset') < 5) return 'Önce kanunlar derlenmeli';
    if (this.level('siyaset') < l.level) return `Siyaset ${l.level} gerekiyor`;
    if (s.hazine < l.cost) return `${l.cost} kese gerekiyor`;
    return '';
  }
  enact(id) {
    const why = this.canEnact(id);
    if (why) return why;
    const s = this.s, l = LAWS[id];
    s.hazine -= l.cost; s.laws.push(id);
    apply(s, l.e);
    if (l.timarli) s.army.timarli += l.timarli;
    log(s, `${l.name} yürürlüğe girdi.`, 'kanun');
    this.titles();
    return '';
  }
  recruit(kind) {
    const s = this.s, cost = { yeniceri: 140, sipahi: 120, top: 90 }[kind];
    if (!cost || s.hazine < cost) return `${cost} kese gerekiyor`;
    s.hazine -= cost;
    if (kind === 'yeniceri') { s.army.yeniceri += 2; s.factions.yeniceri = clamp(s.factions.yeniceri + 1); }
    if (kind === 'sipahi') s.army.sipahi += 2;
    if (kind === 'top') s.army.top += 12;
    return '';
  }
  drill() {
    const s = this.s;
    if (s.hazine < 60 || s.flags.talim === s.turn) return 'Bu mevsim talim yapıldı';
    s.hazine -= 60; s.flags.talim = s.turn;
    s.army.egitim = clamp(s.army.egitim + 8); s.army.moral = clamp(s.army.moral + 3);
    return '';
  }
  appointVizier(id) {
    const s = this.s, v = s.court.find(x => x.id === id && !x.gone);
    if (!v || s.sadrazam === id) return 'Atanamaz';
    appoint(s, id);
    apply(s, { divan: v.yetenek >= 8 ? 4 : 1 });
    log(s, `${v.name} sadrazamlığa getirildi.`, 'divan');
    return '';
  }

  // ---- Economy forecast for the season report and the treasury panel.
  budget() {
    const s = this.s, a = s.army;
    const lawMul = s.laws.reduce((m, id) => m + (LAWS[id].income || 0), 0);
    const statecraft = this.level('siyaset') * 0.012;
    const base = BASE_TAX[s.tax] * (0.55 + s.factions.halk / 220 + s.stats.asayis / 440);
    const provinces = s.conquests.reduce((t, id) => t + (TARGETS_INCOME[id] || 0), 0);
    const works = Object.entries(s.buildings).reduce((t, [id, b]) => t + (b.done ? PROJECTS[id].income || 0 : 0), 0);
    const vz = s.court.find(v => v.id === s.sadrazam);
    const leak = vz ? Math.max(0, vz.tamah - 4) * 9 : 0;
    const income = Math.round((base + provinces + works) * (1 + lawMul + statecraft) - leak);
    const ulufe = Math.round(a.yeniceri * 10 + a.sipahi * 12 + a.top * 0.5 + a.zam);
    const saray = 70 + s.family.filter(p => p.alive).length * 6;
    return { income, ulufe, saray, net: income - ulufe - saray, leak };
  }

  // ---- The end of a season: accounts, factions, family, works, events and succession.
  endSeason() {
    const s = this.s, su = this.sultan, rep = { year: s.year, season: s.season, lines: [], events: [], births: [], deaths: [], done: [], changes: {} };
    const add = (e, scale = 1) => { rep.changes = merge(rep.changes, apply(s, e, scale)); };
    const b = this.budget();
    rep.budget = b;
    s.hazine += b.income;
    if (s.hazine >= b.ulufe) { s.hazine -= b.ulufe; }
    else { s.hazine = 0; add({ yeniceri: -20, asayis: -6, ordu_moral: -12 }); rep.lines.push('Hazine ulûfeye yetmedi; ocak öfkeli.'); log(s, 'Ulûfe ödenemedi.', 'hazine'); }
    s.hazine = Math.max(0, s.hazine - b.saray);
    // Factions regress toward the middle and react to the way the realm is run.
    for (const f of FACTIONS) s.factions[f] = clamp(s.factions[f] + (50 - s.factions[f]) * 0.07);
    const avgLove = (() => { const c = consorts(s); return c.length ? c.reduce((t, p) => t + p.sevgi, 0) / c.length : 50; })();
    const vz = s.court.find(v => v.id === s.sadrazam);
    add({
      halk: TAX_HALK[s.tax] + (s.stats.adalet > 70 ? 1 : 0) + (s.stats.asayis > 70 ? 1 : 0) - (s.stats.adalet < 30 ? 2 : 0),
      yeniceri: (s.turn - s.lastCampaign > 8 ? -2 : 0) + (s.army.moral > 70 ? 1 : 0),
      ulema: this.level('takva') >= 7 ? 2 : this.level('takva') <= 2 ? -2 : 0,
      divan: vz ? (vz.yetenek >= 8 ? 1 : 0) + (vz.sadakat <= 3 ? -2 : 0) : -3,
      harem: Math.round((avgLove - 55) / 15)
    });
    const avgF = FACTIONS.reduce((t, f) => t + s.factions[f], 0) / FACTIONS.length;
    s.stats.asayis = clamp(s.stats.asayis + (avgF - s.stats.asayis) * 0.18);
    s.stats.sohret = clamp(s.stats.sohret - 1);
    s.stats.adalet = clamp(s.stats.adalet + (50 - s.stats.adalet) * 0.03);
    // The sultan grows older; stress and age wear on his health.
    const yrs = age(s, su);
    su.keyif = clamp(su.keyif - 5 + (s.stats.sohret > 70 ? 2 : 0));
    su.saglik = clamp(su.saglik - Math.max(0, yrs - 42) * 0.45 - (su.keyif < 25 ? 4 : 0) - random(s) * 2 + (su.keyif > 70 ? 1 : 0));
    if (su.saglik < 25) rep.lines.push('Hekimbaşı padişahın sıhhatinden endişeli.');
    // Army: morale settles, training fades.
    s.army.moral = clamp(s.army.moral + (60 - s.army.moral) * 0.1);
    s.army.egitim = clamp(s.army.egitim - 1);
    // Works in progress.
    for (const [id, w] of Object.entries(s.buildings)) {
      if (w.done) continue;
      w.progress = Math.min(1, w.progress + (s.flags.sinan ? 1.3 : 1) / PROJECTS[id].seasons);
      if (w.progress >= 1) {
        w.done = true; add(PROJECTS[id].e);
        rep.done.push(id); log(s, `${PROJECTS[id].name} tamamlandı.`, 'imar');
      }
    }
    this.family(rep);
    // Random events (at most two).
    let n = 0;
    for (const ev of EVENTS) {
      if (n >= 2) break;
      const p = ev.p(s);
      if (p > 0 && chance(s, p)) {
        n++; add(ev.e || {}); ev.then?.(s);
        rep.events.push({ id: ev.id, title: ev.title, text: ev.text });
        log(s, ev.title + ': ' + ev.text, 'olay');
        if (ev.sick) for (const p2 of s.family) if (p2.alive && chance(s, ev.sick * 0.3)) p2.saglik = clamp((p2.saglik ?? 80) - 25);
      }
    }
    // Death of the sultan: old age, illness or the plague.
    const death = (su.saglik <= 0) || chance(s, Math.max(0, yrs - 56) * 0.006 + (su.saglik < 20 ? 0.05 : 0));
    this.titles();
    s.report = rep;
    if (death) { su.alive = false; su.died = s.year; rep.death = true; log(s, `Sultan ${su.name} vefat etti.`, 'hanedan'); }
    // Advance the calendar.
    s.season = (s.season + 1) % 4;
    if (s.season === 0) s.year++;
    s.turn++; s.reignTurn++;
    if (death || s.flags.feragat) { s.phase = 'veraset'; return rep; }
    this.beginSeason();
    return rep;
  }
  family(rep) {
    const s = this.s, su = this.sultan;
    for (const p of s.family.filter(x => x.alive && x.id !== su.id)) {
      const a = ageOf(s, p);
      // Births after three seasons.
      if (p.pregnant > 0 && --p.pregnant === 0) {
        const sex = chance(s, 0.52) ? 'm' : 'f';
        const used = new Set(s.family.map(x => x.name));
        const name = NAMES[sex].find(nm => !used.has(nm) && !used.has(nm + ' Sultan')) || pick(s, NAMES[sex]);
        const child = { id: 'c' + s.turn + '_' + Math.floor(random(s) * 1e5), name, sex, role: sex === 'm' ? 'sehzade' : 'sultan', born: s.year + s.season * 0.25 + 0.75, mother: p.id, father: su.id, alive: true, sevgi: 70, saglik: 75 + Math.floor(random(s) * 20), xp: { siyaset: 0, kilic: 0, kalem: 0, takva: 0 }, hirs: 20 + Math.floor(random(s) * 60) };
        s.family.push(child);
        p.sevgi = clamp(p.sevgi + 10);
        rep.births.push(child.id);
        apply(s, { harem: 4, keyif: 10, sohret: sex === 'm' ? 3 : 1 });
        log(s, `${p.name}’den ${sex === 'm' ? 'Şehzade' : ''} ${name}${sex === 'f' ? ' Sultan' : ''} dünyaya geldi.`, 'hanedan');
        if (p.role === 'cariye' && sex === 'm') p.role = 'haseki';
      }
      // Childhood is fragile; old age comes for everyone.
      const risk = a < 5 ? 0.018 : a > 60 ? (a - 60) * 0.012 : 0.002;
      if (chance(s, risk + ((p.saglik ?? 80) < 25 ? 0.08 : 0))) {
        p.alive = false; p.died = s.year;
        rep.deaths.push(p.id);
        apply(s, { keyif: p.role === 'valide' || a < 16 ? -14 : -6 });
        log(s, `${p.name} vefat etti.`, 'hanedan');
        continue;
      }
      if (p.sevgi !== undefined && ['haseki', 'cariye'].includes(p.role)) p.sevgi = clamp(p.sevgi - 2);
      // Princes grow up: lessons, their own household, ambition.
      if (p.sex === 'm' && p.xp) {
        if (a >= 6) for (const k of Object.keys(p.xp)) p.xp[k] += p.sancak ? 4 : 1.5;
        if (a >= 16 && !p.sancak && !s.pending.some(x => x.who === p.id)) s.pending.push({ kind: 'sancak', who: p.id });
        if (p.sancak) p.hirs = clamp((p.hirs ?? 40) + 1);
      }
      if (p.sex === 'f' && p.role === 'sultan' && a >= 17 && !p.esi && !s.pending.some(x => x.who === p.id)) s.pending.push({ kind: 'evlilik', who: p.id });
    }
  }
  titles() {
    const s = this.s, su = this.sultan, t = su.titles || (su.titles = []);
    const grant = (id, ok) => { if (ok && !t.includes(id)) { t.push(id); log(s, `${su.name}’a “${TITLES[id].name}” unvanı yakıştırıldı.`, 'unvan'); } };
    grant('kanuni', s.laws.length >= 5);
    grant('gazi', (su.zafer || 0) >= 3);
    grant('bani', Object.values(s.buildings).filter(b => b.done).length >= 3);
    grant('muhtesem', s.stats.sohret >= 88);
    grant('sair', this.level('kalem') >= 8);
    grant('adil', s.stats.adalet >= 88);
  }

  // ---- Succession: the eldest suitable prince, or the end of the dynasty.
  heirs() {
    const s = this.s, men = s.family.filter(p => p.alive && p.sex === 'm' && p.id !== s.sultan);
    const sons = men.filter(p => p.role === 'sehzade' || p.father === s.sultan);
    return (sons.length ? sons : men.filter(p => p.role === 'kardes')).sort((a, b) => a.born - b.born);
  }
  succeed(id) {
    const s = this.s, old = s.family.find(p => p.id === s.sultan), heir = s.family.find(p => p.id === id && p.alive);
    if (!heir) return false;
    s.reigns.push({ id: old.id, name: old.name, from: old.reignFrom ?? 1520, to: s.year, titles: [...(old.titles || [])], conquests: s.conquests.filter(c => !s.reigns.some(r => r.conquests?.includes(c))), abdicated: old.alive });
    if (old.alive) { old.role = 'eski'; }
    for (const p of s.family) {
      if (!p.alive) continue;
      if (p.role === 'valide') p.role = 'eski';
      if (['haseki', 'cariye'].includes(p.role)) p.role = p.id === heir.mother ? 'valide' : 'eski';
      if (p.role === 'sehzade' && p.id !== heir.id) p.role = 'kardes';
    }
    heir.role = 'padisah'; heir.reignFrom = s.year; heir.titles = [];
    heir.keyif = 70; heir.saglik = Math.max(heir.saglik ?? 80, 70);
    heir.xp = heir.xp || { siyaset: 0, kilic: 0, kalem: 0, takva: 0 };
    s.sultan = heir.id; s.reignTurn = 0; s.flags.feragat = false;
    for (const k of Object.keys(s.flags)) if (k === 'card_culus') delete s.flags[k];
    apply(s, { yeniceri: -10, asayis: -6 });
    // Young consorts for the new sultan's harem.
    const used = new Set(s.family.map(x => x.name));
    const nm = ['Nurbanu', 'Safiye', 'Kösem', 'Handan', 'Mahfiruze', 'Gülbahar'].find(n => !used.has(n));
    if (nm && ageOf(s, heir) >= 16) s.family.push({ id: 'k' + s.turn, name: nm, sex: 'f', role: 'haseki', born: s.year - 18, alive: true, sevgi: 60, saglik: 85 });
    log(s, `${heir.name} tahta çıktı.`, 'hanedan');
    this.beginSeason();
    return true;
  }
  endDynasty() { this.s.over = { year: this.s.year, reason: 'Hanedanın erkek varisi kalmadı.' }; this.s.phase = 'son'; }
}

// Activity outcomes with a dash of chance. They return extra effects, text and chronicle lines.
const OUTCOMES = {
  okuma: s => chance(s, 0.2) ? { text: 'Nizâmülmülk’ün Siyasetnâmesi’nde aradığın cevabı buldun.', xp: { siyaset: 6 } } : null,
  divan: s => chance(s, 0.25) ? { text: 'Kafesin ardından bir defterdarın hesabındaki oyunu fark ettin. Haksız kazanç hazineye döndü.', e: { adalet: 4, divan: -3, hazine: 60 }, log: 'Padişah Divan’daki bir yolsuzluğu bizzat ortaya çıkardı.' } : null,
  arz: s => chance(s, 0.22) ? { text: 'Bir dul kadının yıllardır sürünen davasını hemen çözdün; dualarla uğurlandın.', e: { halk: 3, adalet: 2 } } : null,
  valide: s => {
    const low = Object.entries(s.factions).sort((a, b) => a[1] - b[1])[0][0];
    const words = { halk: 'Halkın derdine kulak ver, oğlum.', yeniceri: 'Ocağı küstürme; kul sevgisi tahtın direğidir.', ulema: 'Ulemanın gönlünü al; minber senin sesin olsun.', divan: 'Vezirlerin arasındaki dargınlığı gider.', harem: 'Haremin huzuru senin huzurundur.' };
    return { text: `Valide Sultan elini öptürdü ve nasihat etti: “${words[low]}”`, e: { [low]: 2 } };
  },
  haseki: (s, g, who) => {
    const c = consorts(s).find(p => p.id === who) || consorts(s)[0];
    if (!c) return null;
    c.sevgi = clamp(c.sevgi + 8);
    for (const o of consorts(s)) if (o !== c) o.sevgi = clamp(o.sevgi - 2);
    const a = ageOf(s, c), su = sultan(s);
    let text = `${c.name} ile Hasbahçe’ye bakan sofada vakit geçirdin.`;
    if (a >= 16 && a <= 40 && !c.pregnant && (s.turn - (c.lastBirth ?? -9)) >= 3 && ageOf(s, su) < 62 && chance(s, 0.3 * (c.sevgi / 80))) {
      c.pregnant = 3; c.lastBirth = s.turn;
      text += ' Birkaç hafta sonra müjde geldi: ' + c.name + ' hamile.';
      return { text, log: `${c.name} hamile olduğu müjdelendi.`, event: 'hamile' };
    }
    return { text };
  },
  cocuklar: s => {
    const kids = children(s);
    for (const k of kids) k.sevgi = clamp((k.sevgi ?? 60) + 5);
    const young = kids.filter(k => k.sex === 'm' && k.xp && ageOf(s, k) >= 6);
    if (young.length) { const k = pick(s, young); const sk = pick(s, ['siyaset', 'kilic', 'kalem', 'takva']); k.xp[sk] += 10; return { text: `Şehzade ${k.name} ile vakit geçirdin; ${{ siyaset: 'devlet işlerini', kilic: 'kılıç talimini', kalem: 'hat derslerini', takva: 'Kur’an derslerini' }[sk]} birlikte gözden geçirdiniz.` }; }
    return { text: 'Çocuklarınla oynadın; harem neşe içinde.' };
  },
  hamam: s => chance(s, 0.12) ? { text: 'Hekimbaşı, hamamdan sonra bir rahatsızlığı erken fark etti.', e: { saglik: 5 } } : null,
  bahce: s => ({ text: ['Lâleler açmış; bahçıvanbaşı yeni bir lâle soğanına adını vermek istiyor.', 'Güller ve sümbüller arasında yürüdün.', 'Hazan mevsiminin renkleri bahçeyi sarmış.', 'Karla örtülü bahçede kısa bir yürüyüş yaptın.'][s.season] }),
  siir: (s, g) => {
    const lv = g.level('kalem');
    if (chance(s, 0.05 + lv * 0.035)) {
      const first = !s.flags.beyit;
      s.flags.beyit = true;
      return { text: first ? 'Kaleminden şu beyit döküldü ve dilden dile yayıldı: “Halk içinde muteber bir nesne yok devlet gibi / Olmaya devlet cihanda bir nefes sıhhat gibi.”' : 'Yazdığın gazel İstanbul’un meclislerinde ezberlendi.', e: { sohret: 3, keyif: 4 }, log: 'Padişahın Muhibbî mahlasıyla yazdığı bir gazel dilden dile yayıldı.' };
    }
    return { text: 'Muhibbî mahlasıyla yeni bir gazel yazdın.' };
  },
  musahip: s => { const ib = s.court.find(v => v.id === 'ibrahim'); return { text: ib?.makam === 'Sadrazam' ? 'Sadrazam İbrahim Paşa ile hem devleti hem musikiyi konuştunuz.' : 'İbrahim kemanını çaldı; Boğaz’ın ışıkları sofaya düştü.', e: ib?.makam === 'Sadrazam' ? { divan: 1 } : {} }; },
  enderun: s => {
    const known = new Set(s.court.map(v => v.id));
    const t = TALENTS.find(x => !known.has(x.id));
    if (t && chance(s, 0.35)) { s.court.push({ ...t, born: s.year - 20, makam: 'Enderun' }); return { text: `İçoğlanları arasında ${t.name} adlı birinin zekâsı dikkatini çekti. Onu yanına aldın.`, log: `${t.name} Enderun’da padişahın dikkatini çekti.` }; }
    return { text: 'İçoğlanlarının hattını, okçuluğunu ve musikisini denetledin.' };
  },
  egitim: s => {
    const ks = children(s).filter(k => k.sex === 'm' && k.xp && ageOf(s, k) >= 6 && ageOf(s, k) < 18);
    for (const k of ks) { for (const sk of Object.keys(k.xp)) k.xp[sk] += 6; k.sevgi = clamp(k.sevgi + 3); }
    return { text: `Şehzadelerin hocalarıyla dersleri dinledin. ${ks.map(k => k.name).join(', ')} gayretle çalışıyor.` };
  },
  cuma: s => chance(s, 0.2) ? { text: 'Dönüş yolunda bir arzuhalci yolunu kesti; derdini dinleyip ferman verdin.', e: { adalet: 3, halk: 2 } } : { text: 'Atlı alayla Ayasofya’ya gittin. Halk yol boyunca dualar etti.' },
  tebdil: s => {
    const r = random(s);
    if (r < 0.3) return { text: 'Kılık değiştirmiş hâlde, bir muhtesibin esnaftan rüşvet aldığını gördün. Ertesi gün azledildi.', e: { adalet: 5, halk: 4 }, log: 'Padişah tebdil-i kıyafetle bir rüşvetçiyi yakaladı.' };
    if (r < 0.55) return { text: s.tax === 2 ? 'Kahve kokan dükkânlarda herkes vergilerin ağırlığından yakınıyordu.' : 'Esnaf işlerin iyi gittiğini, şehrin güvende olduğunu konuşuyordu.', e: {} };
    if (r < 0.8) return { text: 'Borcu yüzünden dükkânı kapanacak bir esnafın borcunu gizlice ödettin.', e: { hazine: -20, halk: 5 } };
    return { text: 'Bir yaşlı bey seni tanıdı; çarşı bir anda dualarla doldu.', e: { halk: 3, keyif: -2 } };
  },
  cirit: s => chance(s, 0.07) ? { text: 'Bir sipahinin ciridi omzuna isabet etti. Hekimler telaşla koştu.', e: { saglik: -14, keyif: -8 }, log: 'Padişah cirit oynarken yaralandı.' } : { text: 'Atmeydanı’nda cirit oynadın; sipahiler maharetini alkışladı.' },
  okculuk: (s, g) => chance(s, 0.08 + g.level('kilic') * 0.012) ? { text: 'Okun bütün nişan taşlarını geçti; oraya yeni bir menzil taşı dikilecek.', e: { sohret: 2 }, log: 'Padişah yeni bir menzil rekoru kırdı.' } : { text: 'Gülhane’de nişan taşlarına ok attın.' },
  av: s => chance(s, 0.05) ? { text: 'Av sırasında atından düştün.', e: { saglik: -10 } } : { text: 'Doğancılarla Halkalı’da ava çıktın; akşam büyük bir sofra kuruldu.' },
  dua: () => ({ text: 'Hırka-i Saadet dairesinde Kur’an okunurken dua ettin.' })
};
const TARGETS_INCOME = { belgrad: 40, rodos: 30, mohac: 60, viyana: 50, bagdat: 70 };
function scaleXp(xp, mult) { if (!xp) return {}; const o = {}; for (const [k, v] of Object.entries(xp)) o[k] = v * mult; return o; }
function kin(s, id, d) { const p = s.family.find(x => x.id === id && x.alive); if (p) p.sevgi = clamp((p.sevgi ?? 50) + d); }

// Issues generated by the dynasty (sending a prince to his province, a daughter's marriage).
function dynamicCard(s, p) {
  const who = s.family.find(x => x.id === p.who && x.alive);
  if (!who) return null;
  if (p.kind === 'sancak') {
    const opts = [['Manisa', { harem: 3 }, 12], ['Amasya', { asayis: 2 }, 6], ['Konya', { ulema: 2 }, 4], ['Kütahya', {}, 2]];
    return { dynamic: true, id: 'sancak_' + who.id, who: 'valide', title: `Şehzade ${who.name} sancağa çıkıyor`, text: `On altı yaşına giren Şehzade ${who.name}, devlet idaresini öğrenmek üzere bir sancağa gönderilmeli. Manisa, veliahtlığın işareti sayılır.`,
      options: opts.map(([n, e]) => ({ t: n, e, log: `Şehzade ${who.name} ${n} sancağına gönderildi.` })), run: (st, i) => { who.sancak = opts[i][0]; who.hirs = clamp((who.hirs ?? 40) + opts[i][2]); } };
  }
  if (p.kind === 'evlilik') {
    const v = s.court.filter(x => !x.gone && x.makam !== 'Has Odabaşı').sort((a, b) => b.yetenek - a.yetenek)[0];
    if (!v) return null;
    return { dynamic: true, id: 'evlilik_' + who.id, who: 'valide', title: `${who.name} Sultan’a talip`, text: `${v.name}, ${who.name} Sultan ile evlenmek için izin istiyor. Damat olan paşa saraya bağlanır.`,
      options: [{ t: 'Evlensinler', e: { divan: 6, harem: 2 }, log: `${who.name} Sultan, ${v.name} ile evlendi.` }, { t: 'Daha beklesin', e: { harem: -1 } }],
      run: (st, i) => { if (i === 0) { who.esi = v.id; v.sadakat = Math.min(10, v.sadakat + 2); v.damat = true; } } };
  }
  return null;
}
export { SEASONS, SLOTS, STATS, FACTIONS, ACTIVITIES, PROJECTS, LAWS, TITLES };
