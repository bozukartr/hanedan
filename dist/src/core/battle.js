// Regiment-level battle simulation shared by the 3D battlefield and auto-resolve.
// x runs from our camp (0) to the enemy camp (100); lanes are -1 (left), 0 (centre), 1 (right).

export const KINDS = {
  yeniceri: { name: 'Yeniçeri', melee: 1.25, fire: 0.55, range: 14, def: 1.15, speed: 3.2, morale: 78 },
  sipahi: { name: 'Kapıkulu Sipahisi', melee: 1.45, charge: 2.0, def: 1.0, speed: 8.5, morale: 74, cav: true },
  timarli: { name: 'Tımarlı Sipahi', melee: 1.1, charge: 1.6, def: 0.9, speed: 8, morale: 64, cav: true },
  akinci: { name: 'Akıncı', melee: 0.85, charge: 1.3, def: 0.65, speed: 11, morale: 60, cav: true },
  topcu: { name: 'Topçu', melee: 0.3, fire: 2.4, range: 48, def: 0.5, speed: 0, morale: 70, guns: true },
  sovalye: { name: 'Zırhlı Şövalye', melee: 1.95, charge: 2.6, def: 1.75, speed: 7.5, morale: 86, cav: true },
  kizilbas: { name: 'Kızılbaş Süvarisi', melee: 1.5, charge: 2.0, def: 1.15, speed: 9.5, morale: 82, cav: true },
  piyade: { name: 'Paralı Piyade', melee: 1.05, fire: 0.3, range: 10, def: 1.5, antiCav: 1.6, speed: 3, morale: 76 },
  dusmanTop: { name: 'Düşman Topçusu', fire: 1.8, range: 42, def: 0.4, speed: 0, morale: 65, guns: true },
  garnizon: { name: 'Kale Muhafızı', melee: 1.2, fire: 0.7, range: 22, def: 2.0, speed: 0, morale: 85, wall: true }
};
const CONTACT = 3, FIELD = { field: 150, siege: 220 }, CREW = 30;
export const guns = r => Math.round(r.men / CREW);

let seq = 0;
function reg(side, kind, lane, x, men, k = {}) {
  const d = KINDS[kind];
  return { id: 'r' + (++seq), side, kind, lane, x, home: x, men, max: men, morale: Math.min(100, d.morale * (k.morale ?? 1)), state: 'hold', mult: k.mult ?? 1, t: 0, chase: 0, contact: null };
}
// Build the field from the realm's army and the target's defenders.
export function setupBattle({ army, target, leader = 'sultan', kilic = 4, serdar = 6, supplies = 60, akinci = 0, tophane = false, weakWall = false, cold = false, seed = 1 }) {
  seq = 0;
  const own = { mult: (0.85 + army.egitim / 300) * (leader === 'sultan' ? 1 + kilic * 0.015 : 0.9 + serdar * 0.02), morale: (0.72 + army.moral / 220) * (supplies < 25 ? 0.85 : 1) * (cold ? 0.9 : 1) + (leader === 'sultan' ? kilic * 0.012 : 0) };
  const regs = [];
  const split = (kind, lane, x, men, size) => { const n = Math.max(1, Math.ceil(men / size)); for (let i = 0; i < n; i++) regs.push(reg(0, kind, lane, x - i * 3, men / n, own)); };
  if (army.yeniceri > 0) split('yeniceri', 0, 21, army.yeniceri * 1000, 5000);
  if (army.top > 0) regs.push(reg(0, 'topcu', 0, 11, army.top * CREW, { ...own, mult: own.mult * (tophane ? 1.25 : 1) }));
  if (army.sipahi > 0) regs.push(reg(0, 'sipahi', 0, 8, army.sipahi * 1000, own));
  if (army.timarli > 0) { regs.push(reg(0, 'timarli', -1, 18, army.timarli * 500, own)); regs.push(reg(0, 'timarli', 1, 18, army.timarli * 500, own)); }
  if (akinci > 0) regs.push(reg(0, 'akinci', 1, 24, akinci * 1000, own));
  const f = target.foe, field = target.kind === 'field';
  if (field) {
    const cav = target.name === 'Bağdat' ? 'kizilbas' : 'sovalye';
    split2(regs, 1, 'piyade', 0, 84, f.piyade * 1000, 6000);
    if (f.suvari > 0) { regs.push(reg(1, cav, -1, 80, f.suvari * 350)); regs.push(reg(1, cav, 1, 80, f.suvari * 350)); regs.push(reg(1, cav, 0, 78, f.suvari * 300)); }
    if (f.top > 0) regs.push(reg(1, 'dusmanTop', 0, 91, f.top * CREW));
  } else {
    for (const lane of [-1, 0, 1]) regs.push(reg(1, 'garnizon', lane, 89, f.piyade * 1000 / 3));
    if (f.top > 0) regs.push(reg(1, 'dusmanTop', 0, 93, f.top * CREW));
    if (f.suvari > 0) regs.push(reg(1, 'sovalye', 0, 95, f.suvari * 1000));
  }
  const walls = field ? 0 : target.walls * (weakWall ? 0.85 : 1);
  let r0 = seed >>> 0 || 1;
  for (const r of regs) { r0 = (Math.imul(r0, 1664525) + 1013904223) >>> 0; r.morale = Math.min(100, r.morale + (r0 / 4294967296 - 0.5) * 16); }
  return {
    kind: field ? 'field' : 'siege', t: 0, limit: FIELD[field ? 'field' : 'siege'], regs, walls, wallsMax: target.walls,
    cd: { top: 0, mehter: 0, hucum: 0, ricat: 0, lagim: 0 }, mine: null, used: {}, advance: false, sultan: { line: false, wounds: 0, present: leader === 'sultan' },
    ricat: 0, feed: [], over: false, winner: null, rng: seed >>> 0 || 1, start: regs.map(r => ({ id: r.id, side: r.side, kind: r.kind, men: r.men }))
  };
}
function split2(regs, side, kind, lane, x, men, size) { const n = Math.max(1, Math.ceil(men / size)); for (let i = 0; i < n; i++) regs.push(reg(side, kind, n > 1 ? [0, -1, 1][i % 3] : lane, x + i * 2, men / n)); }
function rnd(b) { let t = (b.rng = (b.rng + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const alive = r => r.state !== 'gone' && r.state !== 'rout' && r.men > 1;
const fx = (b, type, r, extra) => { b.feed.push({ type, id: r?.id, t: b.t, ...extra }); if (b.feed.length > 40) b.feed.shift(); };
export const breached = b => b.kind === 'siege' && b.walls <= b.wallsMax * 0.3;

// Player orders. Each returns an empty string when accepted or a reason when not.
export function order(b, cmd) {
  if (b.over) return 'Savaş bitti';
  const ours = b.regs.filter(r => r.side === 0 && alive(r));
  if (cmd === 'top') {
    if (b.cd.top > 0) return 'Toplar dolduruluyor';
    const gun = ours.find(r => r.kind === 'topcu'); if (!gun) return 'Top yok';
    b.cd.top = 14;
    if (b.kind === 'siege' && b.walls > 0) { const d = guns(gun) * 0.26 * gun.mult; b.walls = Math.max(0, b.walls - d); fx(b, 'volley', gun, { wall: true }); hitGarrison(b, guns(gun) * 1.5); if (breached(b) && !b.used.breach) { b.used.breach = true; fx(b, 'breach'); } return ''; }
    const target = nearest(b, gun, 1, KINDS.topcu.range + 6);
    if (!target) return 'Menzilde düşman yok';
    harm(b, target, guns(gun) * KINDS.topcu.fire * 3 * gun.mult, 10);
    fx(b, 'volley', gun, { target: target.id });
    return '';
  }
  if (cmd === 'ileri') { b.advance = !b.advance; for (const r of ours) if (r.kind === 'yeniceri') r.state = b.advance ? 'advance' : 'hold'; fx(b, b.advance ? 'advance' : 'hold'); return ''; }
  if (cmd === 'hucum') {
    if (b.cd.hucum > 0) return 'Süvari toparlanıyor';
    const cav = ours.filter(r => KINDS[r.kind].cav); if (!cav.length) return 'Süvari yok';
    b.cd.hucum = 18; for (const r of cav) { r.state = 'charge'; r.charged = false; } fx(b, 'charge'); return '';
  }
  if (cmd === 'mehter') {
    if (b.cd.mehter > 0) return 'Mehter dinleniyor';
    b.cd.mehter = 25; for (const r of ours) r.morale = Math.min(100, r.morale + 14); fx(b, 'mehter'); return '';
  }
  if (cmd === 'ricat') {
    if (b.kind !== 'field') return 'Kuşatmada olmaz';
    if (b.cd.ricat > 0) return 'Hazır değil';
    b.cd.ricat = 40; b.ricat = 6; fx(b, 'ricat');
    for (const r of b.regs.filter(r => r.side === 1 && alive(r) && KINDS[r.kind].cav)) { r.chase = 9; r.state = 'charge'; }
    return '';
  }
  if (cmd === 'lagim') {
    if (b.kind !== 'siege') return 'Kale yok';
    if (b.used.lagim) return 'Lağım ateşlendi';
    b.used.lagim = true; b.mine = 12; fx(b, 'mine-start'); return '';
  }
  if (cmd === 'padisah') {
    if (!b.sultan.present) return 'Padişah orduda değil';
    if (b.sultan.line) return 'Padişah saflarda';
    b.sultan.line = true; for (const r of ours) r.morale = Math.min(100, r.morale + 20); fx(b, 'sultan'); return '';
  }
  return 'Bilinmeyen emir';
}
function nearest(b, r, side, range = 999, lanePref = true) {
  let best = null, bd = Infinity;
  for (const o of b.regs) {
    if (o.side !== side || !alive(o)) continue;
    const laneCost = lanePref ? Math.abs(o.lane - r.lane) * 14 : 0, d = Math.abs(o.x - r.x) + laneCost;
    if (Math.abs(o.x - r.x) <= range && d < bd) { bd = d; best = o; }
  }
  return best;
}
function harm(b, r, dmg, shock = 0) {
  const lost = Math.min(r.men, dmg * (0.8 + rnd(b) * 0.4));
  r.men -= lost;
  r.morale -= lost / r.max * 115 + shock;
  if (r.morale <= 15 || r.men <= r.max * 0.08) rout(b, r);
}
function rout(b, r) {
  if (r.state === 'rout' || r.state === 'gone') return;
  r.state = 'rout'; fx(b, 'rout', r);
  for (const o of b.regs) if (o.side === r.side && alive(o) && Math.abs(o.lane - r.lane) <= 1) o.morale -= 6;
}
function hitGarrison(b, dmg) { for (const g of b.regs.filter(r => r.kind === 'garnizon' && alive(r))) harm(b, g, dmg / 3, 0); }

export function step(b, dt = 0.1) {
  if (b.over) return;
  b.t += dt;
  for (const k of Object.keys(b.cd)) b.cd[k] = Math.max(0, b.cd[k] - dt);
  if (b.ricat > 0) b.ricat -= dt;
  if (b.mine != null) { b.mine -= dt; if (b.mine <= 0) { b.mine = null; b.walls = Math.max(0, b.walls - b.wallsMax * 0.4); hitGarrison(b, 900); fx(b, 'mine'); if (breached(b) && !b.used.breach) { b.used.breach = true; fx(b, 'breach'); } } }
  const siege = b.kind === 'siege', open = !siege || breached(b);
  for (const r of b.regs) {
    if (r.state === 'gone') continue;
    const k = KINDS[r.kind], dir = r.side === 0 ? 1 : -1;
    if (r.state === 'rout') { r.x -= dir * (k.speed || 4) * 1.3 * dt; if (r.x < -8 || r.x > 108) r.state = 'gone'; continue; }
    if (r.men <= 1) { r.state = 'gone'; continue; }
    r.chase = Math.max(0, r.chase - dt);
    // Enemy intentions.
    if (r.side === 1) {
      if (k.cav && r.state === 'hold' && (b.t > 12 + (r.lane + 1) * 4 || nearest(b, r, 0, 30))) r.state = 'charge';
      if (r.kind === 'piyade' && r.state === 'hold' && b.t > 12) r.state = 'advance';
    }
    let target = nearest(b, r, 1 - r.side);
    // Horsemen cannot storm walls: in a siege they only meet the garrison's sorties.
    if (siege && r.side === 0 && k.cav) target = b.regs.find(o => o.side === 1 && alive(o) && KINDS[o.kind].cav) || null;
    if (!target) { if (siege && r.side === 0 && k.cav && r.state === 'charge') { r.state = 'hold'; } continue; }
    const dx = target.x - r.x, dist = Math.abs(dx);
    // Ranged fire.
    if (k.fire && dist <= k.range && dist > CONTACT) {
      const sultanCover = r.side === 0 && b.ricat > 0 ? 2 : 1;
      const power = k.guns ? guns(r) * 1 : r.men * 0.012;
      if (siege && r.side === 0 && r.kind === 'topcu' && b.walls > 0) { b.walls = Math.max(0, b.walls - guns(r) * 0.0055 * r.mult * dt); if (breached(b) && !b.used.breach) { b.used.breach = true; fx(b, 'breach'); } }
      else harm(b, target, power * k.fire * (k.guns ? 0.12 : 0.6) * r.mult * dt * (target.chase > 0 ? 1.8 : 1) * sultanCover / (KINDS[target.kind].def * (target.kind === 'garnizon' && !open ? 2.5 : 1)));
    }
    // Movement.
    const wantsMove = r.state === 'advance' || r.state === 'charge' || (r.side === 0 && r.kind !== 'topcu' && dist <= CONTACT + 0.5);
    const backing = r.side === 0 && b.ricat > 0 && (r.kind === 'yeniceri' || KINDS[r.kind].cav);
    if (backing) { r.x = Math.max(4, r.x - (k.speed || 3) * 0.8 * dt); continue; }
    if (k.speed && wantsMove && dist > CONTACT) {
      let stop = target.x - dir * CONTACT;
      if (siege && r.side === 0 && !open) stop = Math.min(stop, 86);
      const sp = k.speed * (r.state === 'charge' ? 1.25 : 1) * (r.chase > 0 ? 1.2 : 1);
      r.x += Math.sign(stop - r.x) * Math.min(Math.abs(stop - r.x), sp * dt);
    }
    // Melee.
    if (dist <= CONTACT + 0.5) {
      const tk = KINDS[target.kind];
      let atk = r.men * (k.melee || 0.3) * 0.013 * r.mult;
      if (r.state === 'charge' && k.charge && !r.charged) { r.charged = true; harm(b, target, r.men * 0.035 * k.charge * (tk.antiCav ? 0.5 : 1), 7 * k.charge); fx(b, 'impact', r); }
      if (tk.antiCav && k.cav) atk *= 0.6;
      if (k.antiCav && tk.cav) atk *= k.antiCav;
      if (target.kind === 'garnizon' && !open) atk *= 0.35;
      if (r.side === 0 && r.lane === 0 && b.sultan.line) atk *= 1.25;
      if (target.chase > 0) atk *= 1.5;
      harm(b, target, atk * dt / (tk.def * (target.chase > 0 ? 0.6 : 1)));
      if (r.side === 1 && target.side === 0 && target.lane === 0 && b.sultan.line && rnd(b) < 0.008 * dt * 10) { b.sultan.wounds++; fx(b, 'wound'); for (const o of b.regs) if (o.side === 0 && alive(o)) o.morale -= 8; if (b.sultan.wounds >= 1) b.sultan.line = false; }
      if (siege && r.side === 0 && !open) harm(b, r, r.men * 0.006 * dt, 0.3 * dt * 10);
    }
  }
  const ours = b.regs.filter(r => r.side === 0 && alive(r)), theirs = b.regs.filter(r => r.side === 1 && alive(r));
  if (!theirs.length || (siege && open && !theirs.some(r => r.kind === 'garnizon'))) end(b, 0);
  else if (!ours.filter(r => r.kind !== 'topcu').length) end(b, 1);
  else if (b.t >= b.limit) {
    if (siege) end(b, 1, 'Kale düşmedi');
    else { const pow = s => b.regs.filter(r => r.side === s && alive(r)).reduce((t, r) => t + r.men * r.morale, 0); end(b, pow(0) > pow(1) * 1.15 ? 0 : 1, 'Gün battı'); }
  }
}
function end(b, winner, why = '') { b.over = true; b.winner = winner; b.why = why; fx(b, winner === 0 ? 'victory' : 'defeat'); }

// A commander plays the orders; a skilled one does it at the right moments.
export function autopilot(b, skill = 6, rng = Math.random) {
  if (b.over) return;
  const ours = b.regs.filter(r => r.side === 0 && alive(r));
  const enemyCav = b.regs.some(r => r.side === 1 && alive(r) && KINDS[r.kind].cav);
  const sharp = rng() < 0.4 + skill * 0.06;
  if (!sharp) return;
  if (b.cd.top <= 0) order(b, 'top');
  if (b.kind === 'siege' && !b.used.lagim && b.t > 4) order(b, 'lagim');
  if (b.kind === 'field' && enemyCav && b.cd.ricat <= 0 && b.t > 6 && b.t < 30 && rng() < skill * 0.07) order(b, 'ricat');
  const avg = ours.reduce((t, r) => t + r.morale, 0) / Math.max(1, ours.length);
  if (avg < 60 && b.cd.mehter <= 0) order(b, 'mehter');
  if (b.cd.hucum <= 0 && (b.kind === 'field' ? b.t > 16 : breached(b))) order(b, 'hucum');
  if (!b.advance && (b.kind === 'field' ? b.t > 22 : breached(b))) order(b, 'ileri');
}
export function resolve(b, skill = 6, rng = Math.random) {
  let guard = 0;
  while (!b.over && guard++ < 5000) { if (guard % 5 === 0) autopilot(b, skill, rng); step(b, 0.1); }
  return summary(b);
}
export function summary(b) {
  const lost = { 0: {}, 1: {} };
  for (const s of b.start) {
    const r = b.regs.find(x => x.id === s.id);
    const men = r.state === 'gone' ? Math.min(s.men, r.men + s.men * 0.35) : r.men; // some routed men find their way back
    lost[s.side][s.kind] = (lost[s.side][s.kind] || 0) + Math.max(0, s.men - men);
  }
  return { winner: b.winner, why: b.why, lost, wounds: b.sultan.wounds, time: Math.round(b.t), walls: b.walls };
}
