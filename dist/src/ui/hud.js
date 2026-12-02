// The heads-up display: a rotating minimap ringed by health and breath, the objective,
// the purse, the clock and the watchmen's lanterns, subtitles, title cards, the touch controls.
import { icon } from './icons.js';
import { BOUNDS, PLACES, DISTRICTS } from '../world/map.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MAP_SCALE = 0.62; // pixels per metre on the pre-drawn city map

// Draw the whole city once: water, ground, gardens, buildings, walls and streets.
export function drawCityMap(world) {
  const W = Math.round((BOUNDS.x1 - BOUNDS.x0) * MAP_SCALE), H = Math.round((BOUNDS.z1 - BOUNDS.z0) * MAP_SCALE);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, G = world.grid, T = world.T;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = BOUNDS.x0 + px / MAP_SCALE, z = BOUNDS.z0 + py / MAP_SCALE, k = (py * W + px) * 4;
    const h = T.height(x, z), v = G.get(x, z);
    let r, gg, b;
    if (h < -0.4) { const t = Math.min(1, -h / 10); r = 34 - t * 12; gg = 70 - t * 22; b = 84 - t * 18; }
    else if (v === 1) { r = 86; gg = 70; b = 56; }
    else if (v === 2) { r = 150; gg = 136; b = 110; }
    else if (v === 3) { r = 52; gg = 78; b = 44; }
    else { const shade = 54 + Math.min(18, Math.max(0, h) * 0.5); r = shade + 6; gg = shade + 2; b = shade - 8; }
    d[k] = r; d[k + 1] = gg; d[k + 2] = b; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of world.streets.list) {
    g.strokeStyle = s.kind === 'main' ? '#d9c79f' : s.kind === 'path' ? '#e6d8b4' : s.kind === 'bazaar' ? '#d2b37a' : s.kind === 'street' ? '#b6a684' : '#958870';
    g.lineWidth = Math.max(1.2, s.w * MAP_SCALE * (s.kind === 'alley' ? 0.9 : 1));
    g.beginPath(); s.pts.forEach(([x, z], i) => { const px = (x - BOUNDS.x0) * MAP_SCALE, py = (z - BOUNDS.z0) * MAP_SCALE; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
  }
  return { canvas: c, scale: MAP_SCALE };
}
export const toMap = (x, z) => [(x - BOUNDS.x0) * MAP_SCALE, (z - BOUNDS.z0) * MAP_SCALE];

export class HUD {
  constructor(game) {
    this.g = game;
    this.root = $('hud');
    this.mini = $('minimap'); this.mctx = this.mini.getContext('2d');
    this.blips = [];
    this.objText = '';
    this.actionKey = null;
    this.letter = false;
    this.toasts = [];
    this.bindButtons();
  }
  setMap(map) { this.map = map; }
  bindButtons() {
    const I = () => this.g.input;
    for (const b of document.querySelectorAll('[data-btn]')) {
      const a = b.dataset.btn;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture?.(e.pointerId); b.classList.add('down'); I().press(a); this.g.sound?.play('tick'); });
      const up = () => { b.classList.remove('down'); I().release(a); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    }
  }
  // The stick appears under the thumb; when let go it fades back to its resting place.
  stick(on, x, y, kx = 0, ky = 0) {
    const s = $('stick');
    s.classList.toggle('on', on);
    if (on) { s.style.transform = `translate(${x}px, ${y}px)`; $('knob').style.transform = `translate(${kx}px, ${ky}px)`; }
    else { s.style.transform = ''; $('knob').style.transform = ''; }
  }
  // The big contextual button: talk, mount, board, take...
  setAction(a) {
    const key = a ? a.label + a.icon : null;
    if (key === this.actionKey) return;
    this.actionKey = key;
    const b = $('actBtn');
    b.classList.toggle('hot', !!a);
    b.innerHTML = a ? `${icon(a.icon || 'hand')}<span>${esc(a.label)}</span>` : `${icon('hand')}<span>Eylem</span>`;
  }
  mode(m) { document.body.dataset.mode = m; }
  objective(text, sub = '') {
    const el = $('objective');
    if (text === this.objText && sub === this.objSub) return;
    this.objText = text; this.objSub = sub;
    el.innerHTML = text ? `<b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}` : '';
    el.classList.toggle('on', !!text);
    if (text) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
  }
  say(who, text, color = '#e6c983') {
    const el = $('subs');
    if (!text) { el.classList.remove('on'); return; }
    el.innerHTML = `${who ? `<b style="color:${color}">${esc(who)}</b>` : ''}<span>${esc(text)}</span>`;
    el.classList.add('on');
  }
  toast(html, ms = 2400) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html;
    $('toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 500);
  }
  letterbox(on) { this.letter = on; document.body.classList.toggle('cinema', on); }
  // A small progress bar under the objective (chase distance, listening, race place).
  meter(m) {
    const el = $('meter');
    if (!m) { el.classList.remove('on'); this.meterKey = null; return; }
    el.classList.add('on'); el.classList.toggle('warn', !!m.warn);
    if (this.meterKey !== m.label) { this.meterKey = m.label; el.querySelector('span').textContent = m.label; }
    el.querySelector('i').style.transform = `scaleX(${Math.max(0, Math.min(1, m.value))})`;
  }
  // Title cards for missions: kind 'start' | 'pass' | 'fail' | 'place'.
  card(kind, title, sub = '', ms = 3200) {
    const el = $('card');
    const small = { start: 'GÖREV', pass: 'GÖREV TAMAMLANDI', fail: 'GÖREV BAŞARISIZ', place: '', chapter: '' }[kind] ?? '';
    el.className = 'card ' + kind;
    el.innerHTML = `<div class="orn"></div>${small ? `<small>${small}</small>` : ''}<h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ''}<div class="orn"></div>`;
    void el.offsetWidth; el.classList.add('on');
    clearTimeout(this.cardT); this.cardT = setTimeout(() => el.classList.remove('on'), ms);
    return new Promise(r => setTimeout(r, ms));
  }
  // A choice box over the game (fail retry, shops, dialogue choices).
  choose(title, text, options) {
    return new Promise(res => {
      const el = $('dialog');
      el.innerHTML = `<div class="box"><h2>${esc(title)}</h2>${text ? `<p>${text}</p>` : ''}<div class="opts">${options.map((o, i) => `<button class="opt ${o.primary ? 'primary' : ''}" data-i="${i}" ${o.disabled ? 'disabled' : ''}>${o.icon ? icon(o.icon) : ''}<span>${esc(o.label)}</span>${o.note ? `<small>${esc(o.note)}</small>` : ''}</button>`).join('')}</div></div>`;
      el.hidden = false; this.g.input.enabled = false;
      el.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; el.hidden = true; el.innerHTML = ''; this.g.input.enabled = true; this.g.sound?.play('tick'); res(+b.dataset.i); };
    });
  }
  // Blips: [{x, z, kind, label, color}]
  setBlips(list) { this.blips = list; }
  update(dt) {
    const G = this.g, P = G.player;
    if (!P || !this.map) return;
    // Purse, clock, lanterns.
    const money = Math.round(G.state.money);
    if (money !== this.money) { this.money = money; $('money').innerHTML = `${icon('hazine')}<span>${money.toLocaleString('tr-TR')}</span>`; }
    const h = G.clock.hour, hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    const clock = `${String(hh).padStart(2, '0')}:${String(Math.floor(mm / 10) * 10).padStart(2, '0')}`;
    if (clock !== this.clock) { this.clock = clock; $('clock').innerHTML = `${icon(h > 6 && h < 19.5 ? 'sun' : 'crescent')}<span>${clock}</span>`; }
    const heat = G.law ? Math.ceil(G.law.heat) : 0, seen = G.law?.seen;
    const lk = heat + ':' + seen;
    if (lk !== this.lk) { this.lk = lk; $('wanted').innerHTML = heat ? [1, 2, 3].map(i => `<i class="${i <= heat ? 'on' : ''} ${seen ? 'blink' : ''}">${icon('lantern')}</i>`).join('') : ''; }
    // Arcs round the radar: health on the left, breath (or the horse's) on the right.
    const hp = Math.max(0, P.health / 100), st = P.mode === 'horse' ? P.horseStamina : P.stamina;
    const hk = Math.round(hp * 100), sk = Math.round(st * 100);
    if (hk !== this.hk) { this.hk = hk; $('ringHp').style.strokeDasharray = `${(147.6 * hp).toFixed(1)} 400`; }
    if (sk !== this.sk) { this.sk = sk; $('ringSt').style.strokeDasharray = `${(147.6 * st).toFixed(1)} 400`; }
    document.body.classList.toggle('hurt', hp < 0.3);
    this.drawMini();
  }
  drawMini() {
    const c = this.mini, g = this.mctx, P = this.g.player, cam = this.g.cam, m = this.map;
    // Match the canvas to its size on screen (sharp on dense phone screens, cheap on others).
    const px = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1));
    if (px > 0 && px !== c.width) { c.width = c.height = px; }
    const R = c.width / 2, k = c.width / 220;
    const zoom = (P.mode === 'horse' ? 0.9 : P.mode === 'boat' ? 0.55 : 1.3) * k;
    g.save();
    g.clearRect(0, 0, c.width, c.height);
    g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#1e3a46'; g.fillRect(0, 0, c.width, c.height);
    g.translate(R, R); g.rotate(cam.yaw + Math.PI); g.scale(zoom, zoom);
    const [mx, my] = toMap(P.x, P.z);
    g.drawImage(m.canvas, -mx, -my);
    // Route to the objective.
    const route = this.g.route;
    if (route && route.length > 1) {
      g.strokeStyle = 'rgba(244,206,108,0.95)'; g.lineWidth = 3.2 / zoom; g.setLineDash([5 / zoom, 3 / zoom]);
      g.beginPath(); route.forEach(([x, z], i) => { const [px, py] = toMap(x, z); i ? g.lineTo(px - mx, py - my) : g.moveTo(px - mx, py - my); }); g.stroke();
      g.setLineDash([]);
    }
    g.restore();
    // Blips on top, clamped to the rim.
    const s = Math.sin(cam.yaw + Math.PI), co = Math.cos(cam.yaw + Math.PI);
    for (const b of this.blips) {
      const [bx, by] = toMap(b.x, b.z);
      let dx = (bx - mx) * zoom, dy = (by - my) * zoom;
      const rx = dx * co - dy * s, ry = dx * s + dy * co;
      let x = rx, y = ry; const d = Math.hypot(x, y), lim = R - 9 * k;
      if (d > lim) { if (!b.edge) continue; x = x / d * lim; y = y / d * lim; }
      g.save(); g.translate(R + x, R + y); g.scale(k, k);
      if (b.kind === 'goal') { g.fillStyle = '#f4ce6c'; g.strokeStyle = '#3a2a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 0); g.lineTo(0, 7); g.lineTo(-6, 0); g.closePath(); g.fill(); g.stroke(); }
      else if (b.kind === 'enemy' || b.kind === 'guard') { g.fillStyle = b.kind === 'guard' ? '#5aa0ff' : '#e04848'; g.beginPath(); g.arc(0, 0, 3.6, 0, Math.PI * 2); g.fill(); }
      else if (b.kind === 'mission') { g.fillStyle = b.color || '#f4ce6c'; g.strokeStyle = '#1a140c'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#1a140c'; g.font = '700 10px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.label, 0, 0.5); }
      else { g.fillStyle = b.color || '#e8dcc0'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill(); if (b.label) { g.fillStyle = '#1a140c'; g.font = '700 7px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.label, 0, 0.5); } }
      g.restore();
      void dx; void dy;
    }
    // The player's arrow and north.
    g.save(); g.translate(R, R); g.rotate(-(P.yaw - cam.yaw)); g.scale(k, k);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1a140c'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, -8); g.lineTo(5.5, 6); g.lineTo(0, 3); g.lineTo(-5.5, 6); g.closePath(); g.fill(); g.stroke();
    g.restore();
    const na = cam.yaw + Math.PI;
    g.save(); g.translate(R + Math.sin(-na) * (R - 9 * k) * -1, R - Math.cos(-na) * (R - 9 * k)); g.scale(k, k); g.fillStyle = '#e6c983'; g.font = '700 12px Cormorant, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', 0, 0); g.restore();
  }
}

// The full map: the whole city to pan and zoom, with places, the route and a waypoint.
export class MapView {
  constructor(game) { this.g = game; this.el = $('mapview'); this.canvas = $('mapCanvas'); this.ctx = this.canvas.getContext('2d'); this.zoom = 1.6; this.cx = 0; this.cz = 0; this.bind(); }
  open() {
    const P = this.g.player; this.cx = P.x; this.cz = P.z;
    this.el.hidden = false; this.resize(); this.draw();
    this.g.paused = true;
  }
  close() { this.el.hidden = true; this.g.paused = false; }
  resize() { const r = this.canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); this.canvas.width = r.width * dpr; this.canvas.height = r.height * dpr; this.dpr = dpr; }
  bind() {
    const pts = new Map(); let pinch = 0, moved = false;
    this.canvas.addEventListener('pointerdown', e => { this.canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); moved = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
    this.canvas.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 2) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) this.zoom = Math.max(0.5, Math.min(6, this.zoom * d / pinch)); pinch = d; moved = true; this.draw(); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (Math.hypot(p.x - p.sx, p.y - p.sy) > 6) moved = true;
      const k = MAP_SCALE * this.zoom; this.cx -= dx / k; this.cz -= dy / k; this.draw();
    });
    const up = e => {
      const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
      if (p && !moved) { const r = this.canvas.getBoundingClientRect(), k = MAP_SCALE * this.zoom; const x = this.cx + (e.clientX - r.left - r.width / 2) / k, z = this.cz + (e.clientY - r.top - r.height / 2) / k; this.g.setWaypoint(x, z); this.draw(); }
    };
    this.canvas.addEventListener('pointerup', up); this.canvas.addEventListener('pointercancel', up);
    this.canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoom = Math.max(0.5, Math.min(6, this.zoom * Math.exp(-e.deltaY * 0.0015))); this.draw(); }, { passive: false });
    $('mapClose').onclick = () => this.close();
    $('mapClear').onclick = () => { this.g.setWaypoint(null); this.draw(); };
  }
  draw() {
    const g = this.ctx, W = this.canvas.width, H = this.canvas.height, k = MAP_SCALE * this.zoom * this.dpr, m = this.g.hud.map;
    g.fillStyle = '#1e3a46'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.scale(this.zoom * this.dpr, this.zoom * this.dpr);
    const [mx, my] = toMap(this.cx, this.cz);
    g.imageSmoothingEnabled = this.zoom < 2.5;
    g.drawImage(m.canvas, -mx, -my);
    g.restore();
    const P = (x, z) => [W / 2 + (x - this.cx) * k, H / 2 + (z - this.cz) * k];
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const d of DISTRICTS) { const [x, y] = P(d.x, d.z); g.font = `${d.sea ? 'italic ' : ''}600 ${13 * this.dpr}px Cormorant, serif`; g.fillStyle = d.sea ? 'rgba(170,210,220,0.8)' : 'rgba(240,226,190,0.75)'; g.fillText(d.name, x, y); }
    if (this.zoom > 1.2) for (const p of Object.values(PLACES)) { const [x, y] = P(p.x, p.z); g.font = `600 ${11 * this.dpr}px Inter, sans-serif`; g.fillStyle = '#fff4d6'; g.strokeStyle = 'rgba(20,14,8,0.7)'; g.lineWidth = 3 * this.dpr; g.strokeText(p.name, x, y - 12 * this.dpr); g.fillText(p.name, x, y - 12 * this.dpr); g.fillStyle = '#e6c983'; g.beginPath(); g.arc(x, y, 3 * this.dpr, 0, 7); g.fill(); }
    const route = this.g.route;
    if (route) { g.strokeStyle = 'rgba(244,206,108,0.95)'; g.lineWidth = 3 * this.dpr; g.setLineDash([6 * this.dpr, 4 * this.dpr]); g.beginPath(); route.forEach(([x, z], i) => { const [a, b] = P(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); g.setLineDash([]); }
    for (const b of this.g.hud.blips) { if (b.kind === 'enemy' || b.kind === 'guard') continue; const [x, y] = P(b.x, b.z); g.fillStyle = b.kind === 'goal' ? '#f4ce6c' : b.color || '#e8dcc0'; g.beginPath(); g.arc(x, y, (b.kind === 'mission' ? 9 : 6) * this.dpr, 0, 7); g.fill(); g.fillStyle = '#1a140c'; g.font = `700 ${9 * this.dpr}px Inter, sans-serif`; if (b.label) g.fillText(b.label, x, y + 0.5); }
    const Pl = this.g.player, [px, py] = P(Pl.x, Pl.z);
    g.save(); g.translate(px, py); g.rotate(Math.PI - Pl.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#1a140c'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11 * this.dpr); g.lineTo(7 * this.dpr, 8 * this.dpr); g.lineTo(0, 4 * this.dpr); g.lineTo(-7 * this.dpr, 8 * this.dpr); g.closePath(); g.fill(); g.stroke(); g.restore();
    if (this.g.waypoint) { const [x, y] = P(this.g.waypoint.x, this.g.waypoint.z); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(x, y, 7 * this.dpr, 0, 7); g.fill(); }
  }
}
