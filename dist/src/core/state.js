// Game state: plain JSON that can be saved, a seeded random source and the effect system
// every decision, activity and event goes through.

export const VERSION = 1;
export const SEASONS = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'];
export const SLOTS = ['Sabah', 'Öğle', 'Akşam'];
export const SLOT_HOURS = [8.5, 13, 18.3];

export const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

// Mulberry32 keeps its state inside the save, so a reloaded game continues the same sequence.
export function random(state) {
  let t = (state.rng = (state.rng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const chance = (state, p) => random(state) < p;
export const pick = (state, list) => list[Math.floor(random(state) * list.length)];
export function weighted(state, list, weight = x => x.weight ?? 1) {
  const total = list.reduce((a, x) => a + Math.max(0, weight(x)), 0);
  let r = random(state) * total;
  for (const x of list) { r -= Math.max(0, weight(x)); if (r <= 0) return x; }
  return list[list.length - 1];
}

export const STATS = ['asayis', 'sohret', 'adalet'];
export const FACTIONS = ['halk', 'yeniceri', 'ulema', 'divan', 'harem'];
export const SKILLS = ['siyaset', 'kilic', 'kalem', 'takva'];
export const skillLevel = xp => Math.min(10, Math.floor(Math.sqrt(Math.max(0, xp) / 6)));
export const xpFor = level => level * level * 6;

export const LABELS = {
  hazine: 'Hazine', asayis: 'Asayiş', sohret: 'Şöhret', adalet: 'Adalet',
  halk: 'Halk', yeniceri: 'Yeniçeri', ulema: 'Ulema', divan: 'Divan', harem: 'Harem',
  saglik: 'Sıhhat', keyif: 'Keyif', siyaset: 'Siyaset', kilic: 'Kılıç', kalem: 'Kalem', takva: 'Takva',
  ordu_yeniceri: 'Yeniçeri ortaları', ordu_sipahi: 'Sipahi', ordu_top: 'Top', ordu_moral: 'Ordu morali', ordu_egitim: 'Talim'
};

export function age(state, person) { return state.year + state.season * 0.25 + 0.75 - person.born; }
export const sultan = state => state.family.find(p => p.id === state.sultan);
export const hijri = state => Math.floor((state.year + state.season * 0.25 + 0.5 - 622) * 1.0307 + 0.5);

// Apply a bundle of effects and return what actually changed, for the report chips.
export function apply(state, effects = {}, scale = 1) {
  const changed = {};
  const s = sultan(state);
  for (const [k, raw] of Object.entries(effects)) {
    const v = Math.round(raw * scale);
    if (!v) continue;
    let before, after;
    if (k === 'hazine') { before = state.hazine; state.hazine = Math.max(0, state.hazine + v); after = state.hazine; }
    else if (STATS.includes(k)) { before = state.stats[k]; state.stats[k] = clamp(before + v); after = state.stats[k]; }
    else if (FACTIONS.includes(k)) { before = state.factions[k]; state.factions[k] = clamp(before + v); after = state.factions[k]; }
    else if (k === 'saglik' || k === 'keyif') { before = s[k]; s[k] = clamp(before + v); after = s[k]; }
    else if (SKILLS.includes(k)) { before = s.xp[k]; s.xp[k] = Math.max(0, before + v); after = s.xp[k]; }
    else if (k.startsWith('ordu_')) {
      const f = k.slice(5);
      before = state.army[f]; state.army[f] = ['moral', 'egitim'].includes(f) ? clamp(before + v) : Math.max(0, before + v); after = state.army[f];
    } else continue;
    if (after !== before) changed[k] = (changed[k] || 0) + (after - before);
  }
  return changed;
}
export function merge(a, b) { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = (o[k] || 0) + v; return o; }

export function log(state, text, kind = 'olay') {
  state.chronicle.push({ year: state.year, season: state.season, text, kind });
  if (state.chronicle.length > 400) state.chronicle.splice(0, state.chronicle.length - 400);
}

export function serialize(state) { return JSON.stringify(state); }
export function deserialize(raw, fresh) {
  try {
    const s = JSON.parse(raw);
    if (!s || s.version !== VERSION || !Array.isArray(s.family) || !s.factions || !s.stats) return null;
    // Fill fields added after the save was written.
    const base = fresh();
    for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
    s.army = { ...base.army, ...s.army };
    s.flags = { ...base.flags, ...s.flags };
    return s;
  } catch { return null; }
}
