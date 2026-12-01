// The interface: title screen, HUD, place markers, Divan cards, activity sheets, reports,
// panels for the realm, the army, the dynasty and the chronicle, and the campaign screens.
import * as THREE from 'three';
import { Game, newGame, ACTIVITIES, PROJECTS, LAWS, TITLES, TAX_NAMES } from '../core/game.js';
import { serialize, deserialize, LABELS, SEASONS, SLOTS, SLOT_HOURS, age, skillLevel, xpFor, hijri, sultan, SKILLS } from '../core/state.js';
import { PLACES, TARGETS, ageOf, consorts } from '../core/content.js';
import * as C from '../core/campaign.js';
import { order as battleOrder, step as battleStep, autopilot, resolve as battleResolve, breached, KINDS } from '../core/battle.js';
import { places as WORLD_PLACES } from '../world/layout.js';
import { icon } from './icons.js';
import { portrait, personPortrait } from './portraits.js';

const SAVE = 'hanedan.v2', SETTINGS = 'hanedan.settings';
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n).toLocaleString('tr-TR');
const IC = { hazine: 'hazine', asayis: 'asayis', sohret: 'sohret', adalet: 'adalet', halk: 'halk', yeniceri: 'yeniceri', ulema: 'ulema', divan: 'divan', harem: 'harem', saglik: 'saglik', keyif: 'keyif', siyaset: 'siyaset', kilic: 'kilic', kalem: 'kalem', takva: 'takva', ordu_yeniceri: 'yeniceri', ordu_sipahi: 'horse', ordu_top: 'top', ordu_moral: 'moral', ordu_egitim: 'egitim' };
const PLACE_IC = { hasoda: 'rest', divan: 'divan', arz: 'scroll', harem: 'rose', hamam: 'drop', hasbahce: 'tulip', kosk: 'pen', enderun: 'school', ayasofya: 'mosque', carsi: 'mask', atmeydani: 'horse', meydan: 'bow' };
const SEASON_IC = ['flower', 'sun', 'leaf', 'snow'];
const FACTION_NOTE = { halk: 'Adalet, makul vergi, ekmek ve imar sever.', yeniceri: 'Ulûfe, bahşiş ve sefer ister.', ulema: 'Cami, medrese ve takva bekler.', divan: 'Yetenekli bir sadrazam ve güven ister.', harem: 'Ailenin huzuru ve ilgiyle beslenir.' };

export class App {
  constructor({ engine, world, sound, war, field }) {
    Object.assign(this, { engine, world, sound, war, field });
    this.settings = this.loadSettings();
    this.busy = false;
    this.v = new THREE.Vector3();
    this.markers = new Map();
    engine.add(dt => this.frame(dt));
    this.bindStatic();
  }
  loadSettings() { try { return { sound: true, music: true, ...JSON.parse(localStorage.getItem(SETTINGS) || '{}') }; } catch { return { sound: true, music: true }; } }
  saveSettings() { try { localStorage.setItem(SETTINGS, JSON.stringify(this.settings)); } catch {} }
  save() { try { localStorage.setItem(SAVE, serialize(this.g.s)); } catch {} }
  loadSave() { try { const raw = localStorage.getItem(SAVE); return raw ? deserialize(raw, newGame) : null; } catch { return null; } }

  // ---------- Title ----------
  bindStatic() {
    $('newGame').onclick = () => this.confirmNew();
    $('continue').onclick = () => { this.sound.unlock(); const s = this.loadSave(); if (s) this.start(s, false); };
    $('titleSound').onclick = () => { this.settings.sound = !this.settings.sound; this.sound.setOn(this.settings.sound); this.saveSettings(); this.titleButtons(); };
    $('titleQuality').onclick = () => { const q = { low: 'medium', medium: 'high', high: 'low' }[this.engine.quality]; this.setQuality(q); this.titleButtons(); };
    $('skip').onclick = () => this.world.director.skip();
    $('sultanChip').onclick = () => this.openSheet('saray');
    $('gold').onclick = () => this.openSheet('devlet', 'hazine');
    $('realm').onclick = () => this.openSheet('devlet', 'zumre');
    const docks = [['saray', 'crown', 'Padişah'], ['devlet', 'palace', 'Devlet'], ['ordu', 'ordu', 'Ordu'], ['hanedan', 'family', 'Hanedan'], ['defter', 'chronicle', 'Defter']];
    $('dock').innerHTML = docks.map(([id, ic, label]) => `<button data-dock="${id}" aria-pressed="false">${icon(ic)}<span>${label}</span></button>`).join('');
    $('dock').onclick = e => { const b = e.target.closest('[data-dock]'); if (b) { this.sound.play('tap'); this.openSheet(b.dataset.dock); } };
    $('sheet').addEventListener('click', e => { if (e.target.closest('[data-close]')) this.closeSheet(); });
    this.titleButtons();
  }
  titleButtons() {
    const s = this.loadSave();
    $('continue').hidden = !s || s.phase === 'son';
    if (s) $('continue').textContent = `Devam et · ${sultan(s)?.name ?? ''} · ${SEASONS[s.season]} ${s.year}`;
    $('titleSound').innerHTML = icon(this.settings.sound ? 'sound' : 'mute') + (this.settings.sound ? 'Ses açık' : 'Ses kapalı');
    $('titleQuality').innerHTML = icon('settings') + 'Grafik: ' + { low: 'Düşük', medium: 'Orta', high: 'Yüksek' }[this.engine.quality];
  }
  setQuality(q) { this.engine.setQuality(q); this.settings.quality = q; this.saveSettings(); document.body.classList.toggle('q-low', q === 'low'); }
  ready() { $('loading').textContent = 'Saray seni bekliyor.'; }
  async confirmNew() {
    this.sound.unlock();
    if (this.loadSave() && !$('continue').hidden) {
      const a = await this.ask(`<div class="mcard paper"><h2>Yeni saltanat</h2><p class="text">Kayıtlı saltanatın silinecek. Emin misin?</p><div class="choices"><button class="btn primary wide" data-a="yes">Yeni saltanata başla</button><button class="btn paper wide" data-a="no">Vazgeç</button></div></div>`);
      if (a !== 'yes') return;
    }
    const g = newGame();
    await this.intro();
    this.start(g, true);
  }
  async intro() {
    $('title').hidden = true;
    const pages = [
      ['17 Şevval 926 · 30 Eylül 1520', 'Cülûs', 'Yavuz Sultan Selim Han Çorlu yakınlarında vefat etti. Manisa’dan dörtnala gelen oğlu Süleyman, bu sabah Topkapı’da Bâbüssaâde önünde biat aldı.'],
      ['Her mevsim', 'Saltanatın düzeni', 'Mevsim, Divan’ın arzlarıyla başlar. Sonra sabah, öğle ve akşam olmak üzere üç vakit vardır; haritadaki altın işaretlerden birine dokunarak padişahın nereye gideceğini seçersin.'],
      ['Devlet ve hanedan', 'Uzun bir hikâye', 'Hazineyi, zümreleri ve orduyu dengede tut. Cami, kanun ve fetihlerle adını yaz. Çocuklarını yetiştir; bir gün tahta onlardan biri geçecek.']
    ];
    for (let i = 0; i < pages.length; i++) {
      const [small, title, text] = pages[i];
      await this.ask(`<div class="mcard paper"><div class="ornament">${icon('sohret')}</div><small class="tag gold">${small}</small><h2>${title}</h2><p class="text">${text}</p><button class="btn ${i === pages.length - 1 ? 'primary' : 'paper'} wide" data-a="next">${i === pages.length - 1 ? 'Saltanata başla' : 'Devam'}</button></div>`);
    }
  }
  start(state, fresh) {
    this.g = new Game(state);
    if (fresh) this.g.beginSeason();
    this.sound.unlock(); this.sound.setOn(this.settings.sound); this.sound.setMusic(this.settings.music);
    $('title').hidden = true; $('hud').hidden = false;
    this.world.court.teleport('arz');
    this.syncWorld(true);
    this.overview();
    this.save();
    this.render();
    this.banner(`${SEASONS[state.season]} · ${state.year}`, `Sultan ${sultan(state).name}`);
    if (state.phase === 'veraset') this.succession();
    else if (state.phase === 'son') this.gameOver();
  }

  // ---------- World sync ----------
  hourForPhase() {
    const s = this.g.s;
    if (s.phase === 'divan') return 8.2;
    if (s.phase === 'vakit') return SLOT_HOURS[s.slot] ?? 18.3;
    if (s.phase === 'aksam') return 19.2;
    if (s.phase === 'sefer') return 8.5;
    return 10;
  }
  syncWorld(instant = false) {
    const s = this.g.s, w = this.world;
    if (w.season !== s.season) w.setSeason(s.season);
    w.setWeather(s.weather);
    w.effects.setWeather(s.weather === 'rain' ? 'rain' : s.weather === 'snow' ? 'snow' : s.season === 2 ? 'leaves' : s.season === 0 ? 'petals' : 'none');
    w.setHour(this.hourForPhase(), instant);
    for (const [id, p] of Object.entries(PROJECTS)) {
      const b = s.buildings[id];
      if (b) w.setProject(id, b.done ? 1 : Math.max(0.05, b.progress));
      else if (!p.when || p.when(s)) w.setProject(id, 0);
      else w.clearProject(id);
    }
    w.syncSnow();
  }

  // ---------- HUD ----------
  render() {
    // The page itself never scrolls; undo any scroll a focus change may have caused.
    if (document.scrollingElement?.scrollTop) document.scrollingElement.scrollTop = 0;
    if (document.body.scrollTop) document.body.scrollTop = 0;
    const s = this.g.s, su = this.g.sultan, yrs = Math.floor(age(s, su));
    $('sultanChip').innerHTML = `${portrait({ kind: 'sultan', seed: su.id, age: yrs })}<div class="chip-text"><b>Sultan ${esc(su.name)}</b><small>${SEASONS[s.season]} ${s.year} · ${yrs} yaşında</small><div class="meters"><span class="meter">${icon('saglik')}<span class="bar ${su.saglik < 30 ? 'red' : ''}"><i style="width:${Math.round(su.saglik)}%"></i></span></span><span class="meter">${icon('keyif')}<span class="bar ${su.keyif < 30 ? 'red' : ''}"><i style="width:${Math.round(su.keyif)}%"></i></span></span></div></div>`;
    $('dateChip').innerHTML = `<b>${SEASONS[s.season]} ${s.year}</b><small>${hijri(s)} H. · ${s.phase === 'vakit' ? SLOTS[s.slot] + ' vakti' : { divan: 'Divan günü', aksam: 'Akşam', sefer: 'Sefer', veraset: 'Matem', son: '' }[s.phase] ?? ''}</small>`;
    $('gold').innerHTML = `${icon('hazine')}<span>${fmt(s.hazine)}</span>`;
    $('realm').innerHTML = ['asayis', 'sohret', 'adalet'].map(k => `<span class="stat"><span class="ring ${s.stats[k] < 25 ? 'low' : ''}" style="--v:${Math.round(s.stats[k])}">${icon(IC[k])}</span>${Math.round(s.stats[k])}</span>`).join('') + `<span class="stat">${['halk', 'yeniceri', 'ulema', 'divan', 'harem'].map(k => `<span class="ring ${s.factions[k] < 25 ? 'low' : ''}" style="--v:${Math.round(s.factions[k])};width:22px;height:22px">${icon(IC[k])}</span>`).join('')}</span>`;
    this.renderPhase();
  }
  renderPhase() {
    const s = this.g.s, el = $('phase');
    el.hidden = this.busy;
    const slots = `<span class="slots">${[0, 1, 2].map(i => `<i class="${s.phase !== 'vakit' || i < s.slot ? 'on' : ''}"></i>`).join('')}</span>`;
    if (s.phase === 'divan') {
      el.innerHTML = `<h3>${icon('divan')} Divan-ı Hümayun ${slots}</h3><p>Vezirler Kubbealtı’nda toplandı; ${s.issues.length} arz seni bekliyor.</p><button class="btn primary wide" data-act="divan">${icon('scroll')} Divana gir</button>`;
    } else if (s.phase === 'vakit') {
      const ok = Object.keys(PLACES).filter(p => this.g.activities(p).some(a => a.ok));
      this.okPlaces = new Set(ok);
      el.innerHTML = `<h3>${icon(SEASON_IC[s.season])} ${SLOTS[s.slot]} vakti ${slots}</h3><p>Haritadaki altın işaretlerden birine dokun ya da aşağıdan seç.</p><div class="quick">${ok.map(p => `<button data-place="${p}">${icon(PLACE_IC[p])}${PLACES[p].name}</button>`).join('')}</div>`;
    } else if (s.phase === 'aksam') {
      el.innerHTML = `<h3>${icon('crescent')} Gün akşama erdi ${slots}</h3><p>Panellerden imar, kanun ve ordu işlerini görebilir, sonra mevsimi kapatabilirsin.</p><button class="btn primary wide" data-act="end">${icon('check')} Mevsimi bitir</button>`;
    } else if (s.phase === 'sefer') {
      const t = TARGETS[s.campaign.id];
      el.innerHTML = `<h3>${icon('tent')} Sefer-i Hümayun</h3><p>${t.name} seferi için ordu Davutpaşa’da toplandı. ${s.campaign.lead === 'sultan' ? 'Ordunun başında sen varsın.' : 'Serdar ordunun başında.'}</p><button class="btn primary wide" data-act="sefer">${icon('march')} Sefere çık</button>`;
    } else el.innerHTML = '';
    el.onclick = e => {
      const a = e.target.closest('[data-act]')?.dataset.act, p = e.target.closest('[data-place]')?.dataset.place;
      if (this.busy) return;
      if (a === 'divan') this.runDivan(); else if (a === 'end') this.endSeason(); else if (a === 'sefer') this.runCampaign();
      else if (p) this.placeSheet(p);
    };
  }
  frame(dt) {
    this.sound.tick(dt, { night: this.world.light?.night ?? 0, season: this.world.season, scene: this.mode === 'war' ? 'war' : 'city' });
    if (this.mode !== 'war') this.world.effects?.update(dt, this.engine.rig.target, this.world.light?.night ?? 0);
    if (this.battle) this.battleFrame(dt);
    if (!this.g || this.mode === 'war') { for (const m of this.markers.values()) m.hidden = true; return; }
    this.updateMarkers();
  }
  updateMarkers() {
    const s = this.g.s, show = s.phase === 'vakit' && !this.busy && !$('sheet').classList.contains('open');
    const cam = this.engine.camera, w = innerWidth, h = innerHeight, placed = [];
    for (const id of Object.keys(PLACES)) {
      let m = this.markers.get(id);
      if (!m) {
        m = document.createElement('button'); m.className = 'marker';
        m.innerHTML = `<span class="pin">${icon(PLACE_IC[id])}</span><span>${PLACES[id].name}</span>`;
        m.onclick = () => { if (!this.busy) this.placeSheet(id); };
        $('markers').appendChild(m); this.markers.set(id, m);
      }
      if (!show) { m.hidden = true; continue; }
      const [x, z] = WORLD_PLACES[id].at;
      this.v.set(x, this.world.ground(x, z) + 9, z).project(cam);
      const sx = (this.v.x + 1) / 2 * w, sy = (1 - this.v.y) / 2 * h;
      const visible = this.v.z < 1 && sx > 20 && sx < w - 20 && sy > 175 && sy < h - 150;
      m.hidden = !visible;
      if (visible) placed.push({ m, id, x: sx, y: sy, w: Math.max(58, PLACES[id].name.length * 7.4 + 18) });
    }
    // Nearer markers keep their place; the ones behind them step up so no two labels overlap.
    placed.sort((a, b) => b.y - a.y);
    for (let i = 0; i < placed.length; i++) {
      const p = placed[i];
      for (let pass = 0; pass < 3; pass++) {
        let moved = false;
        for (let j = 0; j < i; j++) { const q = placed[j]; if (!q.m.hidden && Math.abs(p.x - q.x) < (p.w + q.w) / 2 && Math.abs(p.y - q.y) < 62) { p.y = q.y - 62; moved = true; } }
        if (!moved) break;
      }
      // A marker pushed up under the top bar is left out; the place list below still has it.
      if (p.y < 175) { p.m.hidden = true; continue; }
      p.m.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      p.m.classList.toggle('dim', !this.okPlaces?.has(p.id));
    }
  }

  // A tap on the sultan sends the camera after him.
  tap(x, y) {
    if (!this.g || this.busy || this.mode === 'war' || !$('title').hidden) return;
    const su = this.world.court.sultan;
    this.v.set(su.x, this.world.ground(su.x, su.z) + 2, su.z).project(this.engine.camera);
    const sx = (this.v.x + 1) / 2 * innerWidth, sy = (1 - this.v.y) / 2 * innerHeight;
    if (Math.hypot(sx - x, sy - y) < 56) { this.world.director.followSultan(48); this.toast(`${icon('crown')} Sultan ${esc(this.g.sultan.name)} · kamera onu izliyor`); }
  }

  // ---------- Small UI helpers ----------
  toast(text, ms = 2600) { const t = $('toast'); t.innerHTML = text; t.classList.add('show'); clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove('show'), ms); }
  banner(small, big) { const b = $('banner'); b.querySelector('small').textContent = small; b.querySelector('b').textContent = big; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
  ask(html) {
    return new Promise(res => {
      const m = $('modal'); m.innerHTML = html; m.hidden = false; this.sound.play('paper');
      m.onclick = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { this.sound.play('tap'); m.hidden = true; m.innerHTML = ''; res(b.dataset.a); } };
    });
  }
  chips(changes) {
    return `<div class="chips">${Object.entries(changes || {}).filter(([, v]) => v).map(([k, v]) => `<span class="fx ${v > 0 ? 'up' : 'down'}">${icon(IC[k] || 'sohret')}${LABELS[k] ?? k} ${v > 0 ? '+' : ''}${fmt(v)}</span>`).join('')}</div>`;
  }
  hints(e) {
    return `<div class="hint">${Object.entries(e || {}).filter(([, v]) => v).map(([k, v]) => k === 'hazine' ? `<span class="${v > 0 ? 'u' : 'd'}">${icon('hazine')}${v > 0 ? '+' : ''}${v}</span>` : `<span class="${v > 0 ? 'u' : 'd'}">${icon(IC[k] || 'sohret')}${v > 0 ? '▲' : '▼'}${Math.abs(v) >= 10 ? (v > 0 ? '▲' : '▼') : ''}</span>`).join('')}</div>`;
  }
  setBusy(b) { this.busy = b; $('phase').hidden = b; $('dock').style.visibility = b ? 'hidden' : ''; if (!b) $('skip').hidden = true; }

  // ---------- Divan ----------
  async runDivan() {
    this.setBusy(true);
    this.world.director.cleanup();
    this.world.director.focus('divan');
    this.world.court.teleport('divan');
    await wait(700);
    while (this.g.s.phase === 'divan') {
      const card = this.g.issue(), who = this.g.presenter(card);
      const opts = this.g.options(card);
      const a = await this.ask(`<div class="mcard paper"><div class="who">${portrait({ kind: who.look, seed: who.name, age: 55 })}<div><small>${esc(who.title)}</small><b>${esc(who.name)}</b></div></div><h2>${esc(card.title)}</h2><p class="text">${esc(card.text)}</p><div class="choices">${opts.map(o => `<button class="choice" data-a="${o.i}" ${o.ok ? '' : 'disabled'}><b>${esc(o.t)}</b>${this.hints(o.e)}</button>`).join('')}</div></div>`);
      const r = this.g.decide(+a);
      if (r) { this.toast(`${esc(r.text || 'Ferman yazıldı.')}${this.chips(r.changes)}`, 3400); this.sound.play(Object.values(r.changes).reduce((t, v) => t + v, 0) >= 0 ? 'coin' : 'bad'); }
      this.save(); this.render();
      await wait(350);
    }
    this.setBusy(false);
    if (this.g.s.phase === 'veraset') return this.succession();
    this.syncWorld();
    this.render();
    if (this.g.s.phase === 'vakit') this.banner('Divan dağıldı', SLOTS[this.g.s.slot] + ' vakti');
    this.overview();
  }
  // Pull back over the palace so the places to go are in view.
  overview() {
    const r = this.engine.rig, portrait = innerHeight > innerWidth;
    r.follow = null;
    r.set(new THREE.Vector3(98, 12, -16), portrait ? 250 : 185, -0.55, 0.8);
  }

  // ---------- Activities ----------
  placeSheet(placeId) {
    const list = this.g.activities(placeId);
    this.sound.play('open');
    this.sheet(`<div class="sheet-head"><div><small>${esc(PLACES[placeId].note)}</small><h2>${esc(PLACES[placeId].name)}</h2></div><button class="close" data-close>${icon('close')}</button></div>
      <div class="sheet-body">${list.map(a => `<button class="card tap" data-act="${a.id}" ${a.ok ? '' : 'disabled'}><span class="badge-ic ${a.id === 'cuma' || a.id === 'haseki' ? 'red' : ''}">${icon(a.icon)}</span><span><h4>${esc(a.name)}</h4><p>${esc(a.desc)}</p>${this.chips({ ...a.e, ...(a.xp || {}) })}${a.ok ? '' : `<p class="why">${esc(a.why)}</p>`}</span><span>${icon('play')}</span></button>`).join('')}</div>`);
    $('sheet').onclick = e => {
      if (e.target.closest('[data-close]')) return this.closeSheet();
      const b = e.target.closest('[data-act]'); if (b && !b.disabled && !this.busy) this.activity(b.dataset.act);
    };
  }
  async activity(id) {
    if (this.busy) return;
    const a = ACTIVITIES[id];
    let choice;
    this.closeSheet();
    this.setBusy(true);
    if (a.choose === 'consort') {
      const list = consorts(this.g.s);
      const pick = await this.ask(`<div class="mcard paper"><h2>Kimin yanına?</h2><div class="choices">${list.map(p => `<button class="choice" data-a="${p.id}"><span class="person">${personPortrait(p, ageOf(this.g.s, p))}<span><b>${esc(p.name)}</b><span class="pbar"><i style="width:${p.sevgi}%"></i></span><small>${p.pregnant ? 'Hamile · ' : ''}${Math.floor(ageOf(this.g.s, p))} yaşında</small></span></span></button>`).join('')}<button class="btn paper wide" data-a="">Vazgeç</button></div></div>`);
      if (!pick) { this.setBusy(false); return this.render(); }
      choice = pick;
    }
    $('skip').hidden = false;
    this.sound.play('tap');
    await this.world.director.perform(a.place, a.anim);
    $('skip').hidden = true;
    const r = this.g.doActivity(id, choice);
    this.save();
    if (r) {
      const good = Object.values(r.changes).reduce((t, v) => t + v, 0) >= 0;
      this.sound.play(good ? 'good' : 'bad');
      if (r.event === 'hamile') this.world.effects.sparkle(this.world.court.sultan.x, this.world.ground(this.world.court.sultan.x, this.world.court.sultan.z) + 4, this.world.court.sultan.z, '#ffb6d0', 80);
      await this.ask(`<div class="mcard paper"><small class="tag gold">${esc(PLACES[a.place].name)} · ${SLOTS[this.g.s.slot - 1] ?? 'Akşam'}</small><h2>${esc(r.title)}</h2><p class="text">${esc(r.text)}</p>${this.chips(r.changes)}<div class="ornament">${icon('sohret')}</div><button class="btn primary wide" data-a="ok">Devam</button></div>`);
    }
    this.world.director.cleanup();
    this.setBusy(false);
    this.world.setHour(this.hourForPhase());
    this.render();
    if (this.g.s.phase === 'aksam') this.banner('Akşam ezanı okunuyor', 'Gün bitti');
    this.overview();
  }

  // ---------- Season end ----------
  async endSeason() {
    this.setBusy(true);
    this.world.setHour(21.5);
    this.engine.rig.follow = null;
    this.engine.rig.set(new THREE.Vector3(80, 12, 0), 260, this.engine.rig.goal.yaw, 0.7);
    await wait(1600);
    const before = this.g.s.season;
    const rep = this.g.endSeason();
    this.save();
    if (this.g.s.flags.senlik) { this.world.effects.fireworks(9); this.g.s.flags.senlik = false; }
    const b = rep.budget, s = this.g.s;
    const lines = [['Vergi ve gelirler', '+' + fmt(b.income)], ['Ulûfe (ordu)', '−' + fmt(b.ulufe)], ['Saray masrafı', '−' + fmt(b.saray)]];
    if (b.leak) lines.push(['Sadrazamın eli uzun', '−' + fmt(b.leak)]);
    const people = id => s.family.find(p => p.id === id);
    const news = [
      ...rep.births.map(id => `${icon('child')} ${esc(people(id).sex === 'm' ? 'Şehzade ' + people(id).name : people(id).name + ' Sultan')} dünyaya geldi.`),
      ...rep.deaths.map(id => `${icon('crescent')} ${esc(people(id).name)} vefat etti.`),
      ...rep.done.map(id => `${icon('build')} ${esc(PROJECTS[id].name)} tamamlandı.`),
      ...rep.events.map(e => `${icon('sohret')} <b>${esc(e.title)}:</b> ${esc(e.text)}`),
      ...rep.lines.map(l => `${icon('asayis')} ${esc(l)}`)
    ];
    if (rep.births.length) this.world.effects.fireworks(6);
    await this.ask(`<div class="mcard paper"><small class="tag gold">${SEASONS[before]} ${rep.year} sona erdi</small><h2>Mevsimin hesabı</h2>${lines.map(([k, v]) => `<div class="report-line"><span>${k}</span><b>${v}</b></div>`).join('')}<div class="report-line"><span>Hazine</span><b>${fmt(s.hazine)} kese</b></div>${news.length ? `<div class="section-title">Haberler</div>${news.map(n => `<p class="text" style="font-size:16px;margin:4px 0">${n}</p>`).join('')}` : ''}${this.chips(rep.changes)}<button class="btn primary wide" data-a="ok" style="margin-top:12px">Devam</button></div>`);
    this.setBusy(false);
    if (s.phase === 'veraset') return this.succession(rep.death);
    this.world.setHour(6.4, true);
    this.syncWorld();
    this.sound.play('season');
    this.banner(`${hijri(s)} Hicrî`, `${SEASONS[s.season]} ${s.year}`);
    this.overview();
    this.render();
  }

  // ---------- Succession and the end ----------
  async succession() {
    const g = this.g, s = g.s, old = sultan(s), heirs = g.heirs();
    this.setBusy(true);
    if (!heirs.length) { g.endDynasty(); this.save(); return this.gameOver(); }
    const head = old.alive ? `Sultan ${esc(old.name)} tahttan feragat etti.` : `Sultan ${esc(old.name)} ${Math.floor(age(s, old))} yaşında vefat etti. Saray matem içinde.`;
    const id = await this.ask(`<div class="mcard paper"><div class="ornament">${icon('crescent')}</div><h2>Veraset</h2><p class="text">${head} Tahta kim geçecek?</p><div class="choices">${heirs.map(h => `<button class="choice" data-a="${h.id}"><span class="person">${personPortrait(h, ageOf(s, h))}<span><b>${esc(h.name)}</b><small>${Math.floor(ageOf(s, h))} yaşında${h.sancak ? ' · ' + esc(h.sancak) + ' sancakbeyi' : ''}</small><span class="chips">${SKILLS.map(k => `<span class="fx">${icon(IC[k])}${skillLevel(h.xp?.[k] || 0)}</span>`).join('')}</span></span></span></button>`).join('')}</div></div>`);
    g.succeed(id);
    this.save();
    this.setBusy(false);
    this.syncWorld();
    this.world.effects.fireworks(6);
    this.sound.play('drum');
    this.banner('Cülûs-ı Hümayun', `Sultan ${sultan(s).name}`);
    this.render();
  }
  gameOver() {
    const s = this.g.s;
    $('hud').hidden = true;
    const reigns = s.reigns.map(r => `<div class="card"><h4>Sultan ${esc(r.name)}</h4><p>${r.from}–${r.to}${r.titles.length ? ' · ' + r.titles.map(t => TITLES[t]?.name).join(', ') : ''}</p></div>`).join('');
    this.ask(`<div class="mcard paper"><div class="ornament">${icon('crescent')}</div><h2>Hanedanın sonu</h2><p class="text">${esc(s.over?.reason ?? '')} ${s.year} yılında saltanat sona erdi. Şehir, yaptırdığın eserlerle seni hatırlayacak.</p>${reigns}<p class="text">Fetihler: ${s.conquests.map(c => TARGETS[c].name).join(', ') || 'yok'} · Eserler: ${Object.entries(s.buildings).filter(([, b]) => b.done).map(([id]) => PROJECTS[id].name).join(', ') || 'yok'}</p><button class="btn primary wide" data-a="new">Yeni saltanat</button></div>`).then(() => { try { localStorage.removeItem(SAVE); } catch {} location.reload(); });
  }

  // ---------- Panels ----------
  sheet(html) { const el = $('sheet'); el.innerHTML = html; el.classList.add('open'); for (const b of $('dock').children) b.setAttribute('aria-pressed', 'false'); }
  closeSheet() { $('sheet').classList.remove('open'); for (const b of $('dock').children) b.setAttribute('aria-pressed', 'false'); this.render(); }
  openSheet(kind, tab) {
    if (this.busy || !this.g) return;
    const fn = { saray: () => this.sheetSultan(), devlet: () => this.sheetState(tab), ordu: () => this.sheetArmy(), hanedan: () => this.sheetFamily(), defter: () => this.sheetChronicle() }[kind];
    fn?.();
    const d = $('dock').querySelector(`[data-dock="${kind}"]`); if (d) d.setAttribute('aria-pressed', 'true');
  }
  head(small, title) { return `<div class="sheet-head"><div><small>${small}</small><h2>${title}</h2></div><button class="close" data-close aria-label="Kapat">${icon('close')}</button></div>`; }
  sheetSultan() {
    const s = this.g.s, su = this.g.sultan, yrs = Math.floor(age(s, su));
    const skills = SKILLS.map(k => { const lv = skillLevel(su.xp[k]), next = xpFor(lv + 1), cur = xpFor(lv); return `<div class="card"><div class="row"><span class="badge-ic gold">${icon(IC[k])}</span><div class="grow"><h4>${LABELS[k]} · ${lv}</h4><div class="pbar"><i style="width:${lv >= 10 ? 100 : (su.xp[k] - cur) / (next - cur) * 100}%"></i></div></div></div></div>`; }).join('');
    this.sheet(`${this.head('Padişah', 'Sultan ' + esc(su.name))}<div class="sheet-body">
      <div class="card"><div class="person">${portrait({ kind: 'sultan', seed: su.id, age: yrs })}<div><h4>${yrs} yaşında</h4><p>${s.year - (su.reignFrom ?? 1520) + 1}. saltanat yılı · ${su.zafer || 0} zafer</p><div>${(su.titles || []).map(t => `<span class="tag gold">${TITLES[t].name}</span>`).join('') || '<span class="tag">Henüz unvan yok</span>'}</div></div></div></div>
      <div class="section-title">Hâl</div>
      <div class="card"><div class="kv"><span>${icon('saglik')} Sıhhat</span><b>${Math.round(su.saglik)}</b></div><div class="pbar ${su.saglik < 30 ? 'red' : 'green'}"><i style="width:${Math.round(su.saglik)}%"></i></div><div class="kv" style="margin-top:8px"><span>${icon('keyif')} Keyif</span><b>${Math.round(su.keyif)}</b></div><div class="pbar ${su.keyif < 30 ? 'red' : ''}"><i style="width:${Math.round(su.keyif)}%"></i></div><p>Hamam ve istirahat sıhhati; bahçe, şiir ve hanedan keyfi artırır. Yaş ilerledikçe sıhhat azalır.</p></div>
      <div class="section-title">Hünerler</div>${skills}
      <div class="section-title">Unvanlar</div>${Object.entries(TITLES).map(([id, t]) => `<div class="card"><h4>${(su.titles || []).includes(id) ? '★ ' : ''}${t.name}</h4><p>${t.desc}</p></div>`).join('')}
    </div>`);
  }
  sheetState(tab = 'hazine') {
    const s = this.g.s, b = this.g.budget();
    const tabs = [['hazine', 'Hazine'], ['zumre', 'Zümreler'], ['imar', 'İmar'], ['kanun', 'Kanunname'], ['vezir', 'Vezirler']];
    let body = '';
    if (tab === 'hazine') {
      body = `<div class="card"><div class="kv"><span>Hazine</span><b>${fmt(s.hazine)} kese</b><span>Mevsimlik gelir</span><b>+${fmt(b.income)}</b><span>Ulûfe</span><b>−${fmt(b.ulufe)}</b><span>Saray masrafı</span><b>−${fmt(b.saray)}</b>${b.leak ? `<span>Sadrazamın eli uzun</span><b>−${fmt(b.leak)}</b>` : ''}<span>Mevsim sonu</span><b style="color:${b.net >= 0 ? 'var(--up)' : 'var(--downc)'}">${b.net >= 0 ? '+' : ''}${fmt(b.net)}</b></div></div>
        <div class="section-title">Vergi</div><div class="seg" data-tax>${TAX_NAMES.map((n, i) => `<button data-tax="${i}" aria-pressed="${s.tax === i}">${n}</button>`).join('')}</div>
        <p class="card" style="margin-top:10px">Ağır vergi hazineyi doldurur ama halkı her mevsim küstürür. Hafif vergi halkı sevindirir. Fetihler ve tamamlanan çarşılar kalıcı gelir getirir.</p>`;
    } else if (tab === 'zumre') {
      body = Object.entries(s.factions).map(([k, v]) => (v = Math.round(v), `<div class="card"><div class="row"><span class="badge-ic ${v < 25 ? 'red' : 'gold'}">${icon(IC[k])}</span><div class="grow"><h4>${LABELS[k]} · ${v}</h4><div class="pbar ${v < 25 ? 'red' : ''}"><i style="width:${v}%"></i></div><p>${FACTION_NOTE[k]}${v < 20 ? ' <b style="color:var(--downc)">Öfkeli: yakında bir kriz çıkabilir.</b>' : ''}</p></div></div></div>`)).join('') +
        `<div class="section-title">Devlet</div>` + ['asayis', 'sohret', 'adalet'].map(k => `<div class="card"><div class="row"><span class="badge-ic">${icon(IC[k])}</span><div class="grow"><h4>${LABELS[k]} · ${Math.round(s.stats[k])}</h4><div class="pbar"><i style="width:${s.stats[k]}%"></i></div></div></div></div>`).join('');
    } else if (tab === 'imar') {
      body = Object.entries(PROJECTS).map(([id, p]) => {
        const w = s.buildings[id], why = this.g.canBuild(id);
        return `<div class="card"><div class="row"><span class="badge-ic ${w?.done ? 'green' : 'gold'}">${icon(id === 'tersane' ? 'ordu' : id === 'tophane' ? 'top' : id === 'suyolu' ? 'drop' : id === 'bedesten' ? 'hazine' : 'mosque')}</span><div class="grow"><h4>${p.name}</h4><p>${p.desc}</p>${this.chips(p.e)}${p.income ? `<span class="tag gold">+${p.income} gelir</span>` : ''}</div></div>${w ? `<div class="pbar ${w.done ? 'green' : ''}"><i style="width:${w.progress * 100}%"></i></div><p>${w.done ? 'Tamamlandı' : `İnşa ediliyor · ${Math.ceil((1 - w.progress) * p.seasons)} mevsim kaldı`}</p>` : `<button class="btn ${why ? 'paper' : 'primary'} wide" data-build="${id}" ${why ? 'disabled' : ''} style="margin-top:8px">${why || `Temel at · ${p.cost} kese · ${p.seasons} mevsim`}</button>`}</div>`;
      }).join('');
    } else if (tab === 'kanun') {
      body = `<p class="card">${s.flags.kanunname ? 'Kanunlar derlendi. Siyaset hünerin arttıkça yeni kanunnameler çıkarabilirsin.' : 'Kanunları çıkarmak için önce Nişancı’nın derleme teklifini kabul etmeli ya da Siyaset 5’e ulaşmalısın.'} Beş kanunname “Kanuni” unvanını getirir.</p>` + Object.entries(LAWS).map(([id, l]) => {
        const on = s.laws.includes(id), why = this.g.canEnact(id);
        return `<div class="card"><div class="row"><span class="badge-ic ${on ? 'green' : ''}">${icon('law')}</span><div class="grow"><h4>${l.name}</h4><p>${l.desc}</p>${this.chips(l.e)}${l.income ? `<span class="tag ${l.income > 0 ? 'gold' : 'red'}">Gelir ${l.income > 0 ? '+' : ''}${Math.round(l.income * 100)}%</span>` : ''}</div></div>${on ? '<p><b>Yürürlükte</b></p>' : `<button class="btn ${why ? 'paper' : 'primary'} wide" data-law="${id}" ${why ? 'disabled' : ''} style="margin-top:8px">${why || `Yürürlüğe koy · ${l.cost} kese`}</button>`}</div>`;
      }).join('');
    } else {
      body = s.court.filter(v => !v.gone).sort((a, b) => (b.id === s.sadrazam) - (a.id === s.sadrazam)).map(v => `<div class="card"><div class="person">${portrait({ kind: v.makam === 'Enderun' || v.makam === 'Has Odabaşı' ? 'page' : 'vizier', seed: v.id, age: v.born ? s.year - v.born : 30 })}<div><h4>${esc(v.name)}</h4><p>${esc(v.makam)}${v.damat ? ' · Damat' : ''}</p><div class="chips"><span class="fx">Yetenek ${v.yetenek}</span><span class="fx">Sadakat ${v.sadakat}</span><span class="fx">Tamah ${v.tamah}</span></div></div></div>${v.id === s.sadrazam ? '<p><b>Sadrazam</b> · Divan’ın gidişatı ve hazinenin sızıntısı ona bağlı.</p>' : `<button class="btn paper wide" data-vizier="${v.id}" style="margin-top:8px">Sadrazam yap</button>`}</div>`).join('');
    }
    this.sheet(`${this.head('Devlet-i Aliyye', 'Devlet')}<div class="tabs">${tabs.map(([id, n]) => `<button data-tab="${id}" aria-pressed="${id === tab}">${n}</button>`).join('')}</div><div class="sheet-body">${body}</div>`);
    $('sheet').onclick = e => {
      if (e.target.closest('[data-close]')) return this.closeSheet();
      const t = e.target.closest('[data-tab]'); if (t) { this.sound.play('tap'); return this.sheetState(t.dataset.tab); }
      const x = e.target.closest('[data-tax]'); if (x && x.dataset.tax !== '') { this.g.setTax(+x.dataset.tax); this.save(); this.sound.play('coin'); return this.sheetState('hazine'); }
      const bd = e.target.closest('[data-build]'); if (bd) { const why = this.g.build(bd.dataset.build); if (!why) { this.sound.play('coin'); this.toast(`${PROJECTS[bd.dataset.build].name} için temel atıldı.`); this.save(); this.syncWorld(); } return this.sheetState('imar'); }
      const lw = e.target.closest('[data-law]'); if (lw) { const why = this.g.enact(lw.dataset.law); if (!why) { this.sound.play('good'); this.toast(`${LAWS[lw.dataset.law].name} yürürlüğe girdi.`); this.save(); } return this.sheetState('kanun'); }
      const vz = e.target.closest('[data-vizier]'); if (vz) { this.g.appointVizier(vz.dataset.vizier); this.save(); this.sound.play('paper'); return this.sheetState('vezir'); }
    };
  }
  sheetArmy() {
    const s = this.g.s, a = s.army, b = this.g.budget(), why = C.canCampaign(s);
    const units = [['yeniceri', 'Yeniçeri ortaları', fmt(a.yeniceri * 1000)], ['horse', 'Kapıkulu sipahileri', fmt(a.sipahi * 1000)], ['ordu', 'Tımarlı sipahiler', fmt(a.timarli * 1000)], ['top', 'Toplar', fmt(a.top)]];
    const tlist = C.targets(s);
    this.sheet(`${this.head('Ordu-yı Hümayun', 'Ordu')}<div class="sheet-body">
      <div class="card">${units.map(([ic, n, v]) => `<div class="kv"><span>${icon(ic)} ${n}</span><b>${v}</b></div>`).join('')}<div class="kv" style="margin-top:6px"><span>${icon('moral')} Moral</span><b>${Math.round(a.moral)}</b></div><div class="pbar"><i style="width:${Math.round(a.moral)}%"></i></div><div class="kv" style="margin-top:6px"><span>${icon('egitim')} Talim</span><b>${Math.round(a.egitim)}</b></div><div class="pbar"><i style="width:${Math.round(a.egitim)}%"></i></div><p>Mevsimlik ulûfe ${fmt(b.ulufe)} kese.</p></div>
      <div class="section-title">Emirler</div>
      <div class="card"><div class="choices"><button class="btn paper wide" data-r="yeniceri">${icon('yeniceri')} Acemi Ocağı’ndan 2 bin yeniçeri · 140</button><button class="btn paper wide" data-r="sipahi">${icon('horse')} 2 bin kapıkulu sipahisi · 120</button><button class="btn paper wide" data-r="top">${icon('top')} Tophane’de 12 top · 90</button><button class="btn paper wide" data-r="talim">${icon('egitim')} Talim emret · 60</button></div></div>
      <div class="section-title">Sefer-i Hümayun</div>
      ${s.campaign ? `<div class="card"><h4>${TARGETS[s.campaign.id].name} seferi hazırlanıyor</h4><p>Divan dağılınca ordu yola çıkacak.</p><button class="btn paper wide" data-cancel>Seferi iptal et</button></div>` : `<p class="card">${why || 'Sefere ilkbahar ya da yazın, mevsimin başında çıkılır; o mevsim sarayda geçmez.'}</p>`}
      ${tlist.map(t => `<button class="card tap" data-target="${t.id}" ${t.ok && !why && !s.campaign ? '' : 'disabled'}><span class="badge-ic ${t.ok ? 'red' : ''}">${icon(t.kind === 'siege' ? 'tent' : 'flag')}</span><span><h4>${t.name} · ${t.year}</h4><p>${t.enemy} · ${t.kind === 'siege' ? 'Kuşatma' : 'Meydan savaşı'}</p>${t.ok ? `<span class="tag gold">Ganimet ve yılda +${t.income * 4} gelir</span>` : `<p class="why">${t.why}</p>`}</span><span>${icon('play')}</span></button>`).join('')}
    </div>`);
    $('sheet').onclick = e => {
      if (e.target.closest('[data-close]')) return this.closeSheet();
      const r = e.target.closest('[data-r]'); if (r) { const why2 = r.dataset.r === 'talim' ? this.g.drill() : this.g.recruit(r.dataset.r); this.toast(why2 || 'Emir verildi.'); if (!why2) { this.sound.play('drum'); this.save(); } return this.sheetArmy(); }
      if (e.target.closest('[data-cancel]')) { C.cancel(s); this.save(); return this.sheetArmy(); }
      const t = e.target.closest('[data-target]'); if (t && !t.disabled) this.planCampaign(t.dataset.target);
    };
  }
  async planCampaign(id) {
    const t = TARGETS[id];
    this.closeSheet();
    let lead = 'sultan', erzak = 1, akinci = false;
    for (;;) {
      const cost = 150 + C.ERZAK[erzak].cost + (akinci ? 40 : 0);
      const a = await this.ask(`<div class="mcard paper"><small class="tag red">${t.enemy}</small><h2>${t.name} seferi</h2><p class="text">${t.kind === 'siege' ? 'Kale surları toplarla dövülecek, gedik açılınca yeniçeriler hücum edecek.' : 'Düşman ordusu meydanda bekliyor; zırhlı süvarisi ünlüdür.'}</p>
        <div class="section-title">Komuta</div><div class="seg" style="grid-template-columns:1fr 1fr"><button data-a="lead:sultan" aria-pressed="${lead === 'sultan'}">Padişah</button><button data-a="lead:serdar" aria-pressed="${lead === 'serdar'}">Serdar</button></div>
        <p style="font-size:13px;color:var(--ink2)">${lead === 'sultan' ? 'Savaşı sen yönetirsin; zafer şöhretini artırır ama yaralanabilirsin.' : 'Sadrazam yönetir; sen sarayda kalmazsın ama şan onun olur.'}</p>
        <div class="section-title">Erzak</div><div class="seg">${C.ERZAK.map((x, i) => `<button data-a="erzak:${i}" aria-pressed="${erzak === i}">${x.name.split(' ')[0]}</button>`).join('')}</div>
        <div class="section-title">Akıncılar</div><div class="seg" style="grid-template-columns:1fr 1fr"><button data-a="akinci:1" aria-pressed="${akinci}">Çağır</button><button data-a="akinci:0" aria-pressed="${!akinci}">Çağırma</button></div>
        <div class="choices" style="margin-top:12px"><button class="btn primary wide" data-a="go">${icon('flag')} Tuğları dik · ${cost} kese</button><button class="btn paper wide" data-a="no">Vazgeç</button></div></div>`);
      if (a === 'no') return;
      if (a === 'go') { const why = C.plan(this.g.s, id, { lead, erzak, akinci }); if (why) { this.toast(why); continue; } break; }
      const [k, v] = a.split(':');
      if (k === 'lead') lead = v; if (k === 'erzak') erzak = +v; if (k === 'akinci') akinci = v === '1';
    }
    this.sound.play('drum');
    this.save(); this.render();
    this.banner('Sefer-i Hümayun', `${t.name} seferi`);
  }
  sheetFamily() {
    const s = this.g.s, living = s.family.filter(p => p.alive);
    const group = (title, list) => list.length ? `<div class="section-title">${title}</div>` + list.map(p => {
      const a = Math.floor(ageOf(s, p));
      const mother = p.mother && s.family.find(x => x.id === p.mother);
      return `<div class="card"><div class="person">${personPortrait(p, a)}<div><h4>${esc(p.role === 'sultan' ? p.name + ' Sultan' : p.role === 'sehzade' ? 'Şehzade ' + p.name : p.name)}</h4><p>${a} yaşında${mother ? ' · Annesi ' + esc(mother.name) : ''}${p.sancak ? ' · ' + esc(p.sancak) + ' sancakbeyi' : ''}${p.esi ? ' · Evli' : ''}</p>${p.pregnant ? '<span class="tag gold">Hamile</span>' : ''}${p.sevgi !== undefined ? `<div class="pbar"><i style="width:${p.sevgi}%"></i></div>` : ''}${p.sex === 'm' && p.xp && p.role !== 'padisah' ? `<div class="chips">${SKILLS.map(k => `<span class="fx">${icon(IC[k])}${skillLevel(p.xp[k])}</span>`).join('')}</div>` : ''}</div></div></div>`;
    }).join('') : '';
    this.sheet(`${this.head('Âl-i Osman', 'Hanedan')}<div class="sheet-body">
      ${group('Padişah', living.filter(p => p.role === 'padisah'))}
      ${group('Valide', living.filter(p => p.role === 'valide'))}
      ${group('Haremde', living.filter(p => ['haseki', 'cariye'].includes(p.role)))}
      ${group('Şehzadeler', living.filter(p => p.role === 'sehzade'))}
      ${group('Sultanlar', living.filter(p => p.role === 'sultan'))}
      ${group('Kardeşler ve Eski Saray', living.filter(p => ['kardes', 'eski'].includes(p.role)))}
      ${s.reigns.length ? `<div class="section-title">Önceki padişahlar</div>${s.reigns.map(r => `<div class="card"><h4>Sultan ${esc(r.name)}</h4><p>${r.from}–${r.to}${r.titles.length ? ' · ' + r.titles.map(t => TITLES[t]?.name).join(', ') : ''}</p></div>`).join('')}` : ''}
      <p class="card">Harem’de vakit geçirmek hasekilerin gönlünü kazanır; çocuklar doğar. Şehzadeler on altı yaşında sancağa çıkar. Padişah ölünce tahta en uygun şehzadeyi sen seçersin.</p>
    </div>`);
  }
  sheetChronicle() {
    const s = this.g.s;
    const entries = s.chronicle.slice().reverse().slice(0, 160);
    let lastYear = null;
    const list = entries.map(e => { const h = e.year !== lastYear ? `<div class="section-title">${e.year}</div>` : ''; lastYear = e.year; return h + `<div class="report-line" style="color:var(--ink)"><span>${esc(e.text)}</span><small style="white-space:nowrap;margin-left:8px;color:var(--gold3)">${SEASONS[e.season]}</small></div>`; }).join('');
    this.sheet(`${this.head('Vekayinâme', 'Defter')}<div class="sheet-body">
      <div class="card"><div class="choices"><button class="btn paper wide" data-set="sound">${icon(this.settings.sound ? 'sound' : 'mute')} Ses: ${this.settings.sound ? 'Açık' : 'Kapalı'}</button><button class="btn paper wide" data-set="music">${icon('drum')} Müzik: ${this.settings.music ? 'Açık' : 'Kapalı'}</button><button class="btn paper wide" data-set="quality">${icon('settings')} Grafik: ${{ low: 'Düşük', medium: 'Orta', high: 'Yüksek' }[this.engine.quality]}</button><button class="btn paper wide" data-set="new">${icon('close')} Yeni saltanat</button></div></div>
      ${list || '<p class="card">Henüz bir kayıt yok.</p>'}</div>`);
    $('sheet').onclick = async e => {
      if (e.target.closest('[data-close]')) return this.closeSheet();
      const b = e.target.closest('[data-set]'); if (!b) return;
      const k = b.dataset.set;
      if (k === 'sound') { this.settings.sound = !this.settings.sound; this.sound.setOn(this.settings.sound); }
      if (k === 'music') { this.settings.music = !this.settings.music; this.sound.setMusic(this.settings.music); }
      if (k === 'quality') this.setQuality({ low: 'medium', medium: 'high', high: 'low' }[this.engine.quality]);
      if (k === 'new') { const a = await this.ask(`<div class="mcard paper"><h2>Yeni saltanat</h2><p class="text">Bu saltanat silinecek.</p><div class="choices"><button class="btn primary wide" data-a="yes">Sil ve baştan başla</button><button class="btn paper wide" data-a="no">Vazgeç</button></div></div>`); if (a === 'yes') { try { localStorage.removeItem(SAVE); } catch {} location.reload(); } return; }
      this.saveSettings(); this.sheetChronicle();
    };
  }

  // ---------- Campaign ----------
  async runCampaign() {
    const s = this.g.s, k = s.campaign, t = TARGETS[k.id];
    this.setBusy(true); this.mode = 'war';
    $('hud').hidden = true;
    this.sound.play('drum'); this.sound.play('zurna');
    await this.war.show(k.id, { step: k.stage === 'plan' ? 0 : k.step, conquests: s.conquests });
    this.banner(`${t.enemy}`, `${t.name} seferi`);
    await wait(1300);
    for (;;) {
      let ev = null;
      // A march incident left open in a saved game is shown again.
      if (k.current) { const m = C.MARCH.find(x => x.id === k.current); if (m) ev = { ...m, place: t.stages[k.step] }; }
      if (!ev) ev = C.nextIncident(s);
      if (!ev) break;
      this.save();
      await this.war.moveTo(k.step + 1);
      const a = await this.ask(`<div class="mcard paper"><small class="tag red">${esc(ev.place)} menzili · erzak ${Math.round(k.supplies)} · moral ${Math.round(k.moral)}</small><h2>${esc(ev.title)}</h2><p class="text">${esc(ev.text)}</p><div class="choices">${ev.options.map((o, i) => `<button class="choice" data-a="${i}"><b>${esc(o.t)}</b>${this.hints({ ...(o.e || {}), ...(o.c?.moral ? { ordu_moral: o.c.moral } : {}) })}</button>`).join('')}</div></div>`);
      C.chooseIncident(s, +a);
      this.save();
    }
    await this.war.moveTo(t.stages.length + 1);
    await wait(500);
    this.war.hide();
    if (k.flags.surrender) return this.finishCampaign(C.surrender(s));
    if (k.lead !== 'sultan') {
      const vz = s.court.find(v => v.id === s.sadrazam);
      const a = await this.ask(`<div class="mcard paper"><small class="tag red">${t.enemy}</small><h2>${t.name} önlerinde</h2><p class="text">Ordu ${esc(vz?.name ?? 'serdar')} komutasında savaşa giriyor. Savaşı ordugâhtan izleyebilir ya da serdarın raporunu bekleyebilirsin.</p><div class="choices"><button class="btn primary wide" data-a="watch">${icon('sword')} Savaşı izle</button><button class="btn paper wide" data-a="skip">${icon('scroll')} Raporu bekle</button></div></div>`);
      if (a === 'skip') {
        let out;
        do { const { b } = C.autoBattle(s); out = C.afterBattle(s, b); } while (out.outcome === 'devam');
        return this.finishCampaign(out);
      }
      return this.startBattle();
    }
    await this.ask(`<div class="mcard paper"><small class="tag red">${t.enemy}</small><h2>${t.kind === 'siege' ? t.name + ' kuşatması' : t.name + ' meydan savaşı'}</h2><p class="text">${t.kind === 'siege' ? 'Toplarla surları döv, lağım kazdır, gedik açılınca yeniçerileri hücuma kaldır.' : 'Toplar düşmanı karşılasın. Zırhlı süvari saldırdığında sahte ricatla onları topların önüne çek.'}</p><p style="font-size:13px;color:var(--ink2)">Aşağıdaki emir düğmelerini kullan; mehter morali yükseltir, padişahın saflara katılması askeri coşturur ama tehlikelidir.</p><button class="btn primary wide" data-a="ok">${icon('sword')} Savaşı başlat</button></div>`);
    this.startBattle();
  }
  startBattle() {
    const s = this.g.s, b = C.battle(s), k = s.campaign;
    this.battle = b; this.battleTarget = TARGETS[k.id];
    this.auto = k.lead !== 'sultan';
    this.autoSkill = this.auto ? s.court.find(v => v.id === s.sadrazam)?.yetenek ?? 5 : 0;
    this.autoT = 0;
    this.mode = 'war'; $('hud').hidden = true;
    this.field.show(b, this.battleTarget, { id: k.id, season: s.season });
    $('war').hidden = false;
    $('warFeed').innerHTML = '';
    $('warTop').onclick = e => { if (e.target.closest('[data-speed]')) { this.speed = this.speed > 1 ? 1 : 2; this.sound.play('tap'); } };
    const cmds = this.auto ? [] : [['top', 'top', 'Top ateşi'], ['ileri', 'march', 'İleri / Dur'], ['hucum', 'charge', 'Süvari hücum'], [b.kind === 'siege' ? 'lagim' : 'ricat', b.kind === 'siege' ? 'mine' : 'retreat', b.kind === 'siege' ? 'Lağım' : 'Sahte ricat'], ['mehter', 'drum', 'Mehter'], ['padisah', 'crown', 'Saflara gir']];
    $('orders').classList.toggle('auto', this.auto);
    $('orders').innerHTML = this.auto ? `<button data-skip class="wide">${icon('scroll')}<span>Serdar komutada · sonucu gör</span></button>` : cmds.map(([id, ic, n]) => `<button data-o="${id}">${icon(ic)}<span>${n}</span><i class="cd" style="transform:scaleY(0)"></i></button>`).join('');
    $('orders').onclick = e => {
      if (!this.battle) return;
      if (e.target.closest('[data-skip]')) { if (!this.battle.over) battleResolve(this.battle, this.autoSkill, Math.random); return; }
      const o = e.target.closest('[data-o]'); if (!o) return;
      const why = battleOrder(this.battle, o.dataset.o);
      if (why) this.feed(why); else { this.sound.play(o.dataset.o === 'top' ? 'cannon' : o.dataset.o === 'mehter' ? 'drum' : 'tap'); if (o.dataset.o === 'mehter') this.sound.play('zurna'); }
    };
    this.sound.play('drum');
  }
  feed(text) { const d = document.createElement('div'); d.textContent = text; $('warFeed').prepend(d); setTimeout(() => d.remove(), 3000); while ($('warFeed').children.length > 3) $('warFeed').lastChild.remove(); }
  battleFrame(dt) {
    const b = this.battle;
    if (this.auto && !b.over && (this.autoT -= dt) <= 0) { this.autoT = 0.5; autopilot(b, this.autoSkill, Math.random); }
    if (!b.over) for (let i = 0; i < 2 * (this.speed || 1); i++) battleStep(b, Math.min(0.1, dt / 2 * 1.2));
    this.field.update(dt, b);
    // Messages from the battlefield.
    const names = { volley: 'Toplar ateş etti!', breach: 'Surda gedik açıldı!', mine: 'Lağım ateşlendi!', charge: 'Sipahiler hücuma kalktı!', ricat: 'Sahte ricat! Düşman peşimizde…', mehter: 'Mehter çalıyor!', sultan: 'Padişah saflarda!', wound: 'Padişah yaralandı!', advance: 'Yeniçeriler ilerliyor', hold: 'Yeniçeriler mevzide', 'mine-start': 'Lağımcılar kazıyor…' };
    for (const f of b.feed) {
      if (f.ui) continue;
      f.ui = true;
      if (f.type === 'rout') { const r = b.regs.find(x => x.id === f.id); if (r) this.feed(r.side === 1 ? `${KINDS[r.kind].name} bozuldu!` : `${KINDS[r.kind].name} dağıldı!`); }
      else if (names[f.type]) this.feed(names[f.type]);
      if (f.type === 'volley' || f.type === 'mine') this.sound.play('cannon');
      if (f.type === 'charge' || f.type === 'breach') this.sound.play('drum');
    }
    const power = side => b.regs.filter(r => r.side === side && r.state !== 'gone').reduce((t, r) => t + (r.state === 'rout' ? 0 : r.men), 0);
    const maxP = side => b.start.filter(r => r.side === side).reduce((t, r) => t + r.men, 0);
    const morale = side => { const l = b.regs.filter(r => r.side === side && r.state !== 'gone' && r.state !== 'rout'); return l.length ? l.reduce((t, r) => t + r.morale, 0) / l.length : 0; };
    const t = this.battleTarget;
    $('warTop').innerHTML = `<h3>${t.name} <span><small>${Math.max(0, Math.ceil(b.limit - b.t))} sn</small><button class="speed" data-speed>${this.speed > 1 ? '2×' : '1×'}</button></span></h3><div class="forces"><div class="side"><span>Ordu-yı Hümayun · ${fmt(power(0))}</span><div class="fbar"><i style="width:${power(0) / maxP(0) * 100}%"></i></div><div class="fbar m"><i style="width:${morale(0)}%"></i></div></div>${b.kind === 'siege' ? `<span class="walls">Sur %${Math.round(b.walls / b.wallsMax * 100)}${breached(b) ? ' · Gedik' : ''}</span>` : '<span>⚔</span>'}<div class="side"><span>${t.enemy} · ${fmt(power(1))}</span><div class="fbar"><i style="width:${power(1) / maxP(1) * 100}%"></i></div><div class="fbar m"><i style="width:${morale(1)}%"></i></div></div></div>`;
    for (const btn of $('orders').children) {
      const id = btn.dataset.o, cd = b.cd[id] ?? 0, max = { top: 14, hucum: 18, mehter: 25, ricat: 40 }[id];
      btn.querySelector('.cd').style.transform = `scaleY(${max ? cd / max : 0})`;
      btn.classList.toggle('on', id === 'ileri' ? b.advance : id === 'padisah' ? b.sultan.line : false);
      btn.disabled = b.over || (id === 'lagim' && b.used.lagim) || (id === 'padisah' && (!b.sultan.present || b.sultan.line));
    }
    if (b.over && !this.ending) { this.ending = true; setTimeout(() => this.endBattle(), 1800); }
  }
  async endBattle() {
    const s = this.g.s, b = this.battle;
    const out = C.afterBattle(s, b);
    this.ending = false;
    if (out.outcome === 'devam') {
      this.battle = null;
      if (this.auto) { this.field.hide(); this.toast(`${icon('tent')} Kale düşmedi; serdar kuşatmayı sürdürüyor.`, 3000); await wait(600); return this.startBattle(); }
      const a = await this.ask(`<div class="mcard paper"><small class="tag red">Kuşatma sürüyor</small><h2>Kale henüz düşmedi</h2><p class="text">Sur %${Math.round(s.campaign.walls / this.battleTarget.walls * 100)} ayakta, muhafızlar ${fmt(s.campaign.garrison)} kişi. Erzak ${Math.round(s.campaign.supplies)}, moral ${Math.round(s.campaign.moral)}.</p><div class="choices"><button class="btn primary wide" data-a="go">${icon('sword')} Kuşatmayı sürdür</button><button class="btn paper wide" data-a="back">${icon('retreat')} Geri çekil</button></div></div>`);
      if (a === 'go') { this.field.hide(); return this.startBattle(); }
      return this.finishCampaign(C.retreat(s));
    }
    this.finishCampaign(out);
  }
  async finishCampaign(out) {
    const s = this.g.s;
    this.battle = null; $('war').hidden = true; this.field.hide(); this.war.hide();
    this.mode = null;
    const t = TARGETS[out.target];
    const won = out.outcome === 'zafer';
    this.sound.play(won ? 'good' : 'bad');
    if (won) this.world.effects.fireworks(10);
    this.save();
    await this.ask(`<div class="mcard paper"><div class="ornament">${icon(won ? 'sohret' : 'crescent')}</div><small class="tag ${won ? 'gold' : 'red'}">${t.name}</small><h2>${won ? 'Fetih!' : out.outcome === 'ricat' ? 'Ricat' : 'Hezimet'}</h2><p class="text">${won ? `${t.name} artık Memâlik-i Mahrûse’nin bir parçası. Ordu-yı Hümayun ganimetle İstanbul’a dönüyor.` : out.outcome === 'ricat' ? 'Ordu düzenli bir şekilde geri çekildi. Bir dahaki sefere daha güçlü gelmeli.' : 'Ordu büyük kayıplarla İstanbul’a döndü.'}</p>${this.chips(out.changes)}<button class="btn primary wide" data-a="ok">İstanbul’a dön</button></div>`);
    $('hud').hidden = false;
    this.setBusy(false);
    this.syncWorld();
    this.render();
    if (won) this.banner('Zafer', `${t.name} fethedildi`);
  }
}
