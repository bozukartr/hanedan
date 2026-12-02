// The game: the player, his horse and caique, the living streets, the watch, the story, the clock,
// interactions, saving and the frame loop that ties them to the world and the screen.
import { Figures } from '../actors/figures.js';
import { Horses } from '../actors/horses.js';
import { Input } from './input.js';
import { FollowCamera } from './camera.js';
import { Player } from './player.js';
import { Crowd } from './crowd.js';
import { Combat } from './combat.js';
import { Law, STATIONS } from './law.js';
import { Missions } from './missions.js';
import { Effects, Boats } from './fx.js';
import { HUD, MapView, drawCityMap } from '../ui/hud.js';
import { PIERS } from '../world/map.js';
import { rng } from '../world/streets.js';

const SAVE = 'hanedan.ow.v1';
export const HORSE_TYPES = {
  doru: { name: 'Doru', coat: '#7a4a2e', cloth: '#a8262f', top: 13.5, price: 0 },
  al: { name: 'Al', coat: '#a8643a', cloth: '#2f6b4f', top: 14, price: 180 },
  yagiz: { name: 'Yağız', coat: '#2c2521', cloth: '#c9a24a', top: 14.6, price: 260 },
  ruzgar: { name: 'Rüzgâr', coat: '#d9d4ca', cloth: '#a8262f', top: 15.6, price: -1 }
};
export const OUTFIT_SHOP = [
  { id: 'tebdil', name: 'Tüccar kaftanı', price: 0 },
  { id: 'dervish', name: 'Derviş hırkası', price: 80 },
  { id: 'sipahi', name: 'Sipahi kılığı', price: 140 },
  { id: 'janissary', name: 'Yeniçeri kılığı', price: 180 },
  { id: 'sultan', name: 'Hünkâr kaftanı', price: -1 }
];
const SHOPS = [
  { id: 'terzi', name: 'Terzi', x: -577, z: -100, icon: 'mask', blip: 'T' },
  { id: 'atpazari', name: 'At Pazarı', x: -140, z: 116, icon: 'horse', blip: 'A' },
  { id: 'borekci', name: 'Börekçi', x: -352, z: 8, icon: 'bowl', blip: 'B' }
];
export function newState() {
  return { v: 1, money: 30, story: { done: [] }, unlocks: {}, x: 266, z: -50, yaw: Math.PI, hour: 23.6, day: 1, horse: 'doru', outfit: 'tebdil', outfits: ['tebdil'], horses: ['doru'], tulips: [], stats: {}, settings: {} };
}

export class Game {
  constructor({ engine, world, sound, quality = 'medium' }) {
    this.engine = engine; this.world = world; this.sound = sound; this.quality = quality;
    const scene = engine.scene;
    this.time = 0; this.paused = false;
    this.figures = new Figures(scene, quality === 'low' ? 150 : 230);
    this.horses = new Horses(scene, 24);
    this.fx = new Effects(scene); this.effects = this.fx;
    this.boats = new Boats(this);
    this.cam = new FollowCamera(engine.camera, world);
    this.hud = new HUD(this);
    this.input = new Input(engine.canvas, this.hud);
    this.hud.setMap(drawCityMap(world));
    this.mapView = new MapView(this);
    this.state = this.load() || newState();
    this.clock = { hour: this.state.hour, night: 0 };
    this.setHour(this.state.hour);
    this.player = new Player(this, this.state.x, this.state.z, this.state.yaw);
    if (this.state.outfit !== 'tebdil') this.player.setOutfit(this.state.outfit);
    const ht = HORSE_TYPES[this.state.horse] || HORSE_TYPES.doru;
    this.myHorse = this.horses.add({ x: this.state.x + 2.5, z: this.state.z + 1.5, yaw: this.state.yaw, coat: ht.coat, cloth: ht.cloth });
    this.myHorse.y = world.height(this.myHorse.x, this.myHorse.z); this.myHorse.mine = true;
    this.placeHorseNear(this.myHorse, this.player.x, this.player.z);
    this.crowd = new Crowd(this, { low: 40, medium: 75, high: 120 }[quality] || 75);
    this.combat = new Combat(this);
    this.law = new Law(this);
    this.missions = new Missions(this);
    this.docks = PIERS.filter(p => !p.noLand).map(p => ({ ...p, end: [p.x + Math.sin(p.rot) * 21, p.z + Math.cos(p.rot) * 21] }));
    this.ambientBoats();
    this.tulips = this.placeTulips();
    this.saveT = 0; this.routeT = 0; this.goal = null; this.waypoint = null; this.route = null; this.focus = null;
    this.cam.snap({ x: this.player.x, y: this.player.y + 1.55, z: this.player.z }, this.player.yaw);
    this.bindUI();
  }
  // ---------- the title screen and the start ----------
  // Behind the title the city lives on around the shot: people walk, boats sail, the hour passes.
  titleUpdate(dt, focus) {
    this.time += dt; this.focus = focus;
    this.crowd.update(dt);
    this.boats.update(dt);
    this.horses.update(dt, this.engine.camera);
    this.figures.update(dt, this.engine.camera, this.quality === 'low' ? 110 : 160);
    this.world.update(dt, this.engine.camera, focus);
    this.fx.update(dt, this.time);
  }
  begin(fresh) {
    this.focus = null;
    if (fresh) {
      Game.wipe();
      this.state = newState();
      for (const t of this.tulips) this.fx.unmark('t' + t.id);
      this.tulips = this.placeTulips();
      this.player.setOutfit('tebdil');
      this.applyHorse();
    }
    const S = this.state, P = this.player;
    P.teleport(S.x, S.z, S.yaw); P.sync(0);
    this.setHour(S.hour);
    this.placeHorseNear(this.myHorse, P.x, P.z);
    this.cam.snap({ x: P.x, y: P.y + 1.55, z: P.z }, P.yaw);
    this.input.frame();
    document.getElementById('hud').hidden = false;
    this.started = true;
    if (fresh) this.missions.start('tebdil');
    else {
      const next = this.missions.next();
      this.hud.card('place', 'İstanbul', next ? `Sıradaki görev: <b>${next.title}</b>` : 'Şehir senin.', 2600);
    }
  }
  // ---------- saving ----------
  load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.v === 1 ? { ...newState(), ...s } : null; } catch { return null; } }
  save() {
    const P = this.player, S = this.state;
    if (!P || !this.started) return;
    if (!this.missions?.active && P.mode !== 'boat') { S.x = P.x; S.z = P.z; S.yaw = P.yaw; }
    S.hour = this.clock.hour;
    try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch { /* storage may be full or blocked */ }
  }
  static hasSave() { try { return !!localStorage.getItem(SAVE); } catch { return false; } }
  static wipe() { try { localStorage.removeItem(SAVE); } catch { /* ignore */ } }
  snapshot() { const P = this.player; return { x: P.x, z: P.z, yaw: P.yaw, hour: this.clock.hour, money: this.state.money, outfit: this.state.outfit, heat: 0 }; }
  async restore(s) {
    const P = this.player;
    if (P.mode === 'horse') P.dismount();
    if (P.mode === 'boat') P.land(P.x, P.z);
    P.mode = 'foot'; P.locked = false; P.health = 100;
    this.law.clear();
    P.setOutfit(this.state.outfit);
    P.teleport(s.x, s.z, s.yaw); this.setHour(s.hour);
    this.placeHorseNear(this.myHorse, s.x, s.z);
    this.cam.snap({ x: P.x, y: P.y + 1.55, z: P.z }, P.yaw);
  }
  // ---------- time ----------
  setHour(h) { this.clock.hour = ((h % 24) + 24) % 24; this.world.setTime(this.clock.hour); this.clock.night = this.world.L.night; }
  // ---------- horse ----------
  applyHorse() { const t = HORSE_TYPES[this.state.horse], h = this.myHorse; for (const k of Object.keys(h.slots)) if (k !== 'saddle') h.slots[k].pool.color(h.slots[k].i, t.coat); h.slots.saddle?.pool.color(h.slots.saddle.i, t.cloth); }
  placeHorseNear(h, x, z) {
    for (let k = 0; k < 24; k++) { const a = k * 0.9, d = 3 + k * 0.6, hx = x + Math.cos(a) * d, hz = z + Math.sin(a) * d; if (this.world.walkable(hx, hz, 0.9)) { h.x = hx; h.z = hz; h.y = this.world.height(hx, hz); return true; } }
    return false;
  }
  callHorse(instant = false) {
    const P = this.player, h = this.myHorse;
    if (P.mode === 'horse') return;
    const d = Math.hypot(h.x - P.x, h.z - P.z);
    this.sound?.play('whistle');
    if (instant || d > 90) { this.placeHorseNear(h, P.x - Math.sin(P.yaw) * 6, P.z - Math.cos(P.yaw) * 6); h.yaw = P.yaw; h.coming = false; }
    else h.coming = true;
  }
  horseStep(dt) {
    const h = this.myHorse, P = this.player, W = this.world;
    if (h.rider) return;
    if (h.coming) {
      const dx = P.x - h.x, dz = P.z - h.z, d = Math.hypot(dx, dz);
      if (d < 3) { h.coming = false; h.speed = 0; return; }
      const sp = Math.min(9, d * 0.9), goal = Math.atan2(dx, dz);
      let dy = goal - h.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      h.yaw += dy * Math.min(1, dt * 3);
      const mx = Math.sin(h.yaw) * sp * dt, mz = Math.cos(h.yaw) * sp * dt;
      if (W.walkable(h.x + mx, h.z + mz, 0.6)) { h.x += mx; h.z += mz; h.stuck = 0; } else if (W.walkable(h.x + mx, h.z, 0.6)) h.x += mx; else if (W.walkable(h.x, h.z + mz, 0.6)) h.z += mz; else h.stuck = (h.stuck || 0) + dt;
      if (h.stuck > 1.5) { this.placeHorseNear(h, P.x, P.z); h.coming = false; h.stuck = 0; }
      h.speed = sp; h.y = W.height(h.x, h.z);
    } else { h.speed = 0; h.grazing = true; }
  }
  // ---------- boats ----------
  dockBoat(pierId) {
    const p = this.docks.find(d => d.id === pierId);
    if (!this.myBoat) this.myBoat = this.boats.add('caique', p.end[0], p.end[1], p.rot + Math.PI / 2);
    const b = this.myBoat;
    b.x = p.end[0] + Math.cos(p.rot) * 3.2; b.z = p.end[1] - Math.sin(p.rot) * 3.2; b.yaw = p.rot; b.speed = 0; b.dock = p.id;
    return b;
  }
  ambientBoats() {
    const loops = [
      [[480, -900], [520, -300], [560, 300], [520, 600], [470, 200], [430, -400]],
      [[-200, 600], [300, 450], [600, 500], [200, 700], [-400, 700]],
      [[-900, -515], [-400, -490], [100, -470], [-300, -500]]
    ];
    loops.forEach((p, i) => { const b = this.boats.add('ship', p[0][0], p[0][1], 0, { path: p, i: 1, cruise: 3.2 + i * 0.6 }); void b; });
    for (let i = 0; i < 4; i++) {
      const a = [-260 + i * 120, -470 - i * 10], c = [-200 + i * 110, -520];
      const b = this.boats.add('caique', a[0], a[1], 0, { path: [a, c, [a[0] + 60, a[1] - 5], [c[0] - 70, c[1] + 10]], i: 0, cruise: 2.2 });
      const f = this.figures.add('boatman', { x: a[0], z: a[1], seed: 0.2 + i * 0.15 }); f.anim.mode = 'row'; b.rower = f;
    }
  }
  // ---------- tulips ----------
  placeTulips() {
    const R = rng(1555), S = this.world.streets, out = [];
    const alleys = S.list.filter(s => s.kind === 'alley');
    while (out.length < 12 && alleys.length) {
      const s = alleys[Math.floor(R() * alleys.length)], p = s.pts[s.pts.length - 1];
      if (out.some(q => Math.hypot(q.x - p[0], q.z - p[1]) < 150)) continue;
      out.push({ id: out.length, x: p[0], z: p[1] });
    }
    return out.filter(t => !this.state.tulips.includes(t.id));
  }
  // ---------- the waypoint and the route ----------
  setWaypoint(x, z) { this.waypoint = x == null ? null : { x, z }; this.routeT = 0; }
  updateRoute(dt) {
    this.routeT -= dt;
    const t = this.goal || this.waypoint, P = this.player;
    if (!t) { this.route = null; return; }
    if (this.routeT > 0) return;
    this.routeT = 1.2;
    this.route = P.mode === 'boat' ? [[P.x, P.z], [t.x, t.z]] : this.world.route(P.x, P.z, t.x, t.z);
  }
  // ---------- interactions ----------
  interactions() {
    const P = this.player, S = this.state, list = [], near = (x, z, r) => Math.hypot(P.x - x, P.z - z) < r;
    if (P.mode === 'cutscene' || P.locked) return null;
    if (P.mode === 'horse') return { label: 'Attan in', icon: 'horse', run: () => P.dismount() };
    if (P.mode === 'boat') {
      for (const d of this.docks) if (near(d.end[0], d.end[1], 11)) return { label: 'Karaya çık', icon: 'anchor', run: () => { P.land(d.end[0] - Math.sin(d.rot) * 1.5, d.end[1] - Math.cos(d.rot) * 1.5); this.dockBoat(d.id); } };
      return null;
    }
    const h = this.myHorse;
    if (!h.rider && near(h.x, h.z, 3)) list.push({ d: Math.hypot(P.x - h.x, P.z - h.z), label: 'Ata bin', icon: 'horse', run: () => P.mount(h) });
    const b = this.myBoat;
    if (b && !b.player && near(b.x, b.z, 4) && (S.unlocks.boats || this.missions.active)) list.push({ d: 1, label: 'Kayığa bin', icon: 'boat', run: () => P.board(b) });
    if (S.unlocks.boats && !this.missions.active) for (const d of this.docks) if (near(d.end[0], d.end[1], 4) && (!b || Math.hypot(b.x - d.end[0], b.z - d.end[1]) > 8)) list.push({ d: 2, label: 'Kayık tut', icon: 'boat', run: () => { this.dockBoat(d.id); P.board(this.myBoat); } });
    if (!this.missions.active) for (const m of this.missions.available()) if (near(m.at[0], m.at[1], 3.2)) list.push({ d: 0, label: m.title, icon: 'flag', run: () => this.missions.start(m.id) });
    if (!this.missions.active && S.unlocks.races && near(this.raceSpot[0], this.raceSpot[1], 4)) list.push({ d: 0.5, label: 'At yarışı', icon: 'horse', run: () => this.raceMenu() });
    for (const sh of SHOPS) if (near(sh.x, sh.z, 3)) list.push({ d: 1, label: sh.name, icon: sh.icon, run: () => this.shop(sh) });
    for (const [x, z] of this.world.fountains) if (near(x, z, 2.6)) { list.push({ d: 2, label: 'Su iç', icon: 'drop', run: () => { P.health = Math.min(100, P.health + 30); this.sound?.play('drink'); this.hud.toast('Serinledin'); } }); break; }
    for (const t of this.tulips) if (near(t.x, t.z, 2.2)) list.push({ d: 0, label: 'Lale soğanı', icon: 'tulip', run: () => this.takeTulip(t) });
    list.sort((a, b) => a.d - b.d);
    return list[0] || null;
  }
  get raceSpot() { return this.missions.list.find(m => m.id === 'kosu').at; }
  takeTulip(t) {
    this.state.tulips.push(t.id); this.tulips.splice(this.tulips.indexOf(t), 1);
    this.fx.unmark('t' + t.id); this.state.money += 15; this.sound?.play('coin'); this.fx.coins(t.x, this.world.height(t.x, t.z) + 1, t.z);
    const n = this.state.tulips.length;
    this.hud.toast(`Lale soğanı <b>${n}/12</b> · +15 akçe`);
    if (n === 12) { this.state.money += 300; this.hud.card('pass', 'Lale Bahçesi', 'Bütün soğanları buldun. Hasbahçe\'nin bahçıvanbaşı sana 300 akçe gönderdi.', 4200); }
    this.save();
  }
  async shop(sh) {
    const S = this.state, P = this.player;
    if (sh.id === 'borekci') {
      const a = await this.hud.choose('Börekçi', 'Sıcak börek, ayran, simit.', [{ label: 'Börek ve ayran', note: '5 akçe · can dolar', icon: 'bowl', primary: true, disabled: S.money < 5 }, { label: 'Vazgeç', icon: 'close' }]);
      if (a === 0) { S.money -= 5; P.health = 100; this.sound?.play('coin'); this.hud.toast('Karnın doydu'); }
    } else if (sh.id === 'terzi') {
      const opts = OUTFIT_SHOP.filter(o => o.price >= 0 || (o.id === 'sultan' && S.unlocks.royal)).map(o => { const own = S.outfits.includes(o.id) || o.price === 0 || (o.id === 'sultan' && S.unlocks.royal); return { label: o.name, note: S.outfit === o.id ? 'Üzerinde' : own ? 'Giy' : `${o.price} akçe`, icon: 'mask', disabled: !own && S.money < o.price, id: o.id, own, price: o.price }; });
      const a = await this.hud.choose('Terzi', 'Kılık değiştir, kim olduğunu kimse bilmesin.', [...opts, { label: 'Vazgeç', icon: 'close' }]);
      const o = opts[a]; if (!o) return;
      if (!o.own) { S.money -= o.price; S.outfits.push(o.id); this.sound?.play('coin'); }
      S.outfit = o.id; P.setOutfit(o.id); this.hud.toast(`${OUTFIT_SHOP.find(x => x.id === o.id).name} giydin`);
    } else if (sh.id === 'atpazari') {
      const keys = Object.keys(HORSE_TYPES).filter(k => HORSE_TYPES[k].price >= 0 || S.horses.includes(k));
      const opts = keys.map(k => { const t = HORSE_TYPES[k], own = S.horses.includes(k); return { label: `${t.name} (${Math.round(t.top * 3.6)} km/s)`, note: S.horse === k ? 'Senin atın' : own ? 'Seç' : `${t.price} akçe`, icon: 'horse', disabled: !own && S.money < t.price, k, own }; });
      const a = await this.hud.choose('At Pazarı', 'Arap, Kırım ve Anadolu atları.', [...opts, { label: 'Vazgeç', icon: 'close' }]);
      const o = opts[a]; if (!o) return;
      if (!o.own) { S.money -= HORSE_TYPES[o.k].price; S.horses.push(o.k); this.sound?.play('coin'); }
      S.horse = o.k; this.applyHorse(); this.callHorse(true); this.hud.toast(`${HORSE_TYPES[o.k].name} hazır`);
    }
    this.save();
  }
  async raceMenu() {
    const S = this.state;
    const a = await this.hud.choose('At Yarışı', 'İki tur, dört sipahi. Kazanırsan bahsin iki katı.', [25, 50, 100].map(v => ({ label: `${v} akçe bahis`, icon: 'hazine', disabled: S.money < v })).concat([{ label: 'Vazgeç', icon: 'close' }]));
    if (a > 2) return;
    this.raceBet = [25, 50, 100][a];
    S.money -= this.raceBet;
    this.missions.start('yaris');
  }
  // ---------- death ----------
  async playerDown() {
    if (this.downing) return;
    this.downing = true;
    const P = this.player;
    P.fig.anim.mode = 'fallen'; P.fig.anim.fallT = 0; P.locked = true;
    this.sound?.play('fall');
    this.missions.fail('Yaralandın, bayıldın.');
    await this.hud.card('fail', 'Bayıldın', 'Seni darüşşifaya taşıdılar. Hekimler 20 akçe aldı.', 2600);
    this.state.money = Math.max(0, this.state.money - 20);
    let best = STATIONS[0], bd = Infinity;
    for (const s of STATIONS) { const d = Math.hypot(s[0] - P.x, s[1] - P.z); if (d < bd) { bd = d; best = s; } }
    this.combat.clear(true); this.law.clear();
    P.fig.anim.mode = 'move'; P.health = 70; P.locked = false;
    P.teleport(best[0], best[1]);
    this.placeHorseNear(this.myHorse, P.x, P.z);
    this.cam.snap({ x: P.x, y: P.y + 1.55, z: P.z }, P.yaw);
    this.downing = false;
  }
  say(text, f) { if (f && Math.hypot(f.x - this.player.x, f.z - this.player.z) < 12) this.hud.toast(`<i>“${text}”</i>`, 1500); }
  afterMission() {
    const next = this.missions.next();
    if (next?.at) this.hud.toast(`Yeni görev: <b>${next.title}</b> · haritada <b>${next.label}</b>`, 4200);
  }
  bindUI() {
    document.getElementById('menuBtn').onclick = () => this.menu();
    document.getElementById('mapBtn').onclick = () => this.mapView.open();
    document.getElementById('skipBtn').onclick = () => this.onSkip?.();
  }
  async menu() {
    if (this.paused) return;
    this.paused = true; this.input.releaseLock();
    const S = this.state, done = S.story.done.length;
    const a = await this.hud.choose('Duraklatıldı', `Hikâye: ${done}/6 görev · ${S.money} akçe · lale soğanı ${S.tulips.length}/12`, [
      { label: 'Devam', icon: 'play', primary: true }, { label: 'Harita', icon: 'map' }, { label: this.sound?.on ? 'Sesi kapat' : 'Sesi aç', icon: this.sound?.on ? 'sound' : 'mute' },
      { label: 'Kontroller', icon: 'gamepad' }, { label: 'Kaydet ve ana menü', icon: 'close' }
    ]);
    this.paused = false;
    if (a === 1) this.mapView.open();
    if (a === 2) { this.sound?.setOn(!this.sound.on); S.settings.sound = this.sound.on; this.save(); }
    if (a === 3) await this.hud.choose('Kontroller', 'Telefonda: sol yarıda başparmağınla yürü, sağ yarıda sürükleyerek bak. Düğmeler: Koş, Kılıç, Zıpla, Yuvarlan, Eylem ve at çağırma. Bilgisayarda: WASD ile yürü, fareyle bak (tıklayınca kilitlenir), Shift koş, Boşluk zıpla, E eylem, Q ya da tık kılıç, C yuvarlan, H at çağır, M harita, Esc menü.', [{ label: 'Tamam', icon: 'check', primary: true }]);
    if (a === 4) { this.save(); location.reload(); }
  }

  // ---------- the frame ----------
  update(dt) {
    if (this.paused) { this.hud.update(0); return; }
    this.time += dt;
    const I = this.input.frame(), P = this.player;
    // The clock: one hour of the day for every minute of play.
    if (!this.missions.active?.def?.stopClock) this.clock.hour = (this.clock.hour + dt / 60) % 24;
    this.lightT = (this.lightT || 0) - dt;
    if (this.lightT <= 0) { this.lightT = 0.4; this.world.setTime(this.clock.hour); this.clock.night = this.world.L.night; }
    if (I.pressed.has('map')) this.mapView.open();
    if (I.pressed.has('menu')) this.menu();
    if (I.pressed.has('horse')) this.callHorse();
    const act = this.interactions();
    this.hud.setAction(act);
    if (I.pressed.has('act') && act) act.run();
    if (I.tap && !this.input.locked && matchMedia('(pointer: fine)').matches && !this.missions.active?.skipping) this.input.requestLock();
    P.update(dt, I);
    this.horseStep(dt);
    this.crowd.update(dt);
    this.combat.update(dt);
    this.law.update(dt);
    this.missions.update(dt);
    this.boats.update(dt);
    this.horses.update(dt, this.engine.camera);
    this.figures.update(dt, this.engine.camera, this.quality === 'low' ? 110 : 160);
    this.cam.update(dt, P, I);
    this.world.update(dt, this.engine.camera, P);
    this.fx.update(dt, this.time);
    for (const t of this.tulips) { const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < 45) this.fx.marker('t' + t.id, t.x, t.z, this.world.height(t.x, t.z), '#ff6a8a', 0.5, 2.4); else this.fx.unmark('t' + t.id); }
    this.updateRoute(dt);
    this.blips();
    this.hud.mode(P.mode);
    this.hud.update(dt);
    this.coastT = (this.coastT || 0) - dt;
    if (this.coastT <= 0) { this.coastT = 0.5; this.coast = this.world.T.coastDist(P.x, P.z); }
    const danger = this.law.heat > 0 || this.combat.foes.some(f => !f.dead);
    this.sound?.tick(dt, { night: this.clock.night, speed: P.speed, mode: P.mode, near: this.crowd.walkers.length, coast: this.coast, danger });
    this.saveT += dt;
    if (this.saveT > 20 && !this.missions.active) { this.saveT = 0; this.save(); }
  }
  blips() {
    const L = [], P = this.player;
    if (!this.missions.active) for (const m of this.missions.available()) L.push({ x: m.at[0], z: m.at[1], kind: 'mission', label: m.label, color: m.color, edge: true });
    if (this.goal) L.push({ x: this.goal.x, z: this.goal.z, kind: 'goal', edge: true });
    else if (this.waypoint) L.push({ x: this.waypoint.x, z: this.waypoint.z, kind: 'goal', edge: true });
    if (!this.myHorse.rider && Math.hypot(this.myHorse.x - P.x, this.myHorse.z - P.z) > 8) L.push({ x: this.myHorse.x, z: this.myHorse.z, kind: 'horse', color: '#c9a24a', label: 'A' });
    for (const s of SHOPS) L.push({ x: s.x, z: s.z, kind: 'shop', color: '#e8dcc0', label: s.blip });
    if (this.state.unlocks.races && !this.missions.active) L.push({ x: this.raceSpot[0], z: this.raceSpot[1], kind: 'shop', color: '#f0a040', label: 'Y' });
    for (const f of this.combat.foes) if (!f.dead) L.push({ x: f.f.x, z: f.f.z, kind: 'enemy' });
    if (this.law.heat > 0) for (const c of this.law.chasers) if (c.f) L.push({ x: c.f.x, z: c.f.z, kind: 'guard' });
    this.hud.setBlips(L);
  }
}
