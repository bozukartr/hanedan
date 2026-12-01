// Miniature-style portrait medallions drawn as SVG from a few traits.
const SKINS = ['#e9c09c', '#ddb08a', '#d2a07a', '#c58f68', '#e6b998'];
const ROBES = { sultan: '#9e1f2b', vizier: '#2f6b4f', scribe: '#3f6688', imam: '#2b3a3a', janissary: '#2f4f86', lady: '#2f6f8a', page: '#c9862f', merchant: '#6b3d5a', townsman: '#7a5a3a', child: '#b0563a', aga: '#e8dcc0' };
function hash(s) { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

export function portrait({ kind = 'vizier', seed = kind, age = 40, robe, accent = '#d6b25a', mood = 0 } = {}) {
  const r = hash(seed), skin = SKINS[r % SKINS.length], col = robe || ROBES[kind] || '#6b4a31';
  const lady = kind === 'lady', child = kind === 'child' || age < 14;
  const beard = !lady && !child && age >= 22, grey = age >= 52 ? '#e8e4dc' : age >= 42 ? '#8a8078' : ['#3a2a20', '#2a201a', '#5a3a26'][r % 3];
  const id = 'p' + (r % 100000);
  let s = `<svg viewBox="0 0 100 100" class="portrait" aria-hidden="true"><defs>
    <radialGradient id="${id}b" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#fbf3df"/><stop offset="1" stop-color="#e2cfa0"/></radialGradient>
    <clipPath id="${id}c"><circle cx="50" cy="50" r="46"/></clipPath></defs>
    <circle cx="50" cy="50" r="49" fill="${accent}"/><circle cx="50" cy="50" r="46" fill="url(#${id}b)"/>
    <g clip-path="url(#${id}c)">`;
  // Arabesque ground behind the sitter.
  s += `<g opacity=".18" stroke="#9a7a3a" fill="none" stroke-width="1.2"><path d="M8 30q10-12 20 0t20 0 20 0 20 0 20 0"/><path d="M8 18q10-12 20 0t20 0 20 0 20 0 20 0"/></g>`;
  // Kaftan and collar.
  s += `<path d="M14 100q2-26 22-30h28q20 4 22 30z" fill="${col}"/>`;
  if (kind === 'sultan' || kind === 'vizier') s += `<path d="M36 70q14 10 28 0l3 4q-17 14-34 0z" fill="#f1e8d6"/><path d="M50 74v26" stroke="${accent}" stroke-width="2"/>`;
  else if (lady) s += `<path d="M36 70q14 8 28 0" stroke="${accent}" stroke-width="3" fill="none"/><circle cx="50" cy="80" r="2.4" fill="#c33"/>`;
  else s += `<path d="M40 71l10 8 10-8" stroke="${accent}" stroke-width="2" fill="none"/>`;
  // Neck and face.
  s += `<rect x="44" y="58" width="12" height="12" fill="${skin}"/><ellipse cx="50" cy="49" rx="${child ? 12 : 13.5}" ry="${child ? 14 : 16}" fill="${skin}"/>`;
  s += `<path d="M42 45q3-2 6 0 M52 45q3-2 6 0" stroke="#3a2a20" stroke-width="1.4" fill="none"/><ellipse cx="45" cy="48.5" rx="1.6" ry="1.2" fill="#2a201a"/><ellipse cx="55" cy="48.5" rx="1.6" ry="1.2" fill="#2a201a"/>`;
  s += `<path d="M50 50l-1.6 6h3" stroke="#9a6a4a" stroke-width="1" fill="none"/>`;
  s += mood < 0 ? `<path d="M46 59.5q4-2 8 0" stroke="#7a3a2a" stroke-width="1.2" fill="none"/>` : `<path d="M46 59q4 2 8 0" stroke="#7a3a2a" stroke-width="1.2" fill="none"/>`;
  if (lady) s += `<circle cx="37" cy="52" r="1.6" fill="#e6c35a"/><circle cx="63" cy="52" r="1.6" fill="#e6c35a"/>`;
  if (beard) s += age >= 30 || kind === 'vizier' || kind === 'imam' ? `<path d="M37 52q1 16 13 18 12-2 13-18-3 6-6 6-4-3-7-3t-7 3q-3 0-6-6z" fill="${grey}"/>` : `<path d="M42 57q8-4 16 0-8 2-16 0z" fill="${grey}"/>`;
  // Headgear by rank.
  if (kind === 'sultan') {
    s += `<ellipse cx="50" cy="31" rx="22" ry="15" fill="#f8f3e8"/><path d="M30 33q20 9 40-2 M31 27q19 8 38-3 M34 22q16 6 32-2" stroke="#d9d0bd" stroke-width="1.4" fill="none"/>`;
    s += `<ellipse cx="50" cy="17" rx="6" ry="4" fill="#a8262f"/><path d="M60 26q2-14 8-20 2 10-4 21z" fill="#f4ecd8" stroke="#cdbf9f"/><path d="M63 25q4-12 12-14-3 8-9 15z" fill="#2f2b2a"/><ellipse cx="60" cy="27" rx="3.4" ry="4" fill="${accent}"/><circle cx="60" cy="27" r="1.8" fill="#c0303a"/>`;
  } else if (kind === 'vizier' || kind === 'aga') {
    s += `<rect x="36" y="12" width="28" height="24" rx="5" fill="#f6f1e6"/><ellipse cx="50" cy="35" rx="17" ry="5" fill="#f1ebdd"/><path d="M37 30l26-14" stroke="${accent}" stroke-width="2.2"/><rect x="45" y="8" width="10" height="6" rx="2" fill="#8f1f27"/>`;
  } else if (kind === 'imam' || kind === 'scribe') {
    s += `<ellipse cx="50" cy="31" rx="18" ry="12" fill="${kind === 'imam' ? '#f3efe4' : '#efe7d4'}"/><path d="M33 33q17 7 34-2 M35 27q15 6 30-2" stroke="#d6ccb8" stroke-width="1.3" fill="none"/>${kind === 'imam' ? '<path d="M38 35q12 4 24 0" stroke="#2f6b4f" stroke-width="3" fill="none"/>' : ''}`;
  } else if (kind === 'janissary') {
    s += `<path d="M37 36q-1-16 6-28h14q7 12 6 28z" fill="#f4efe2"/><path d="M58 12q14 6 14 28l-8 4q2-18-6-24z" fill="#ebe4d2"/><rect x="36" y="31" width="28" height="6" rx="2" fill="${accent}"/><path d="M50 31v-8" stroke="${accent}" stroke-width="2.5"/>`;
  } else if (lady) {
    s += `<path d="M24 60q-4-34 26-40 30 6 26 40" fill="#f6efe2" opacity=".85"/><path d="M38 34q-2-20 12-26 14 6 12 26z" fill="#a8262f"/><ellipse cx="50" cy="34" rx="15" ry="4" fill="#d6b25a"/><circle cx="50" cy="22" r="3" fill="#2a8f8a"/>`;
  } else if (kind === 'page' || child) {
    s += `<ellipse cx="50" cy="${child ? 34 : 32}" rx="${child ? 14 : 15}" ry="9" fill="${child ? '#f4efe4' : '#f1e9d8'}"/><ellipse cx="50" cy="${child ? 27 : 25}" rx="5" ry="4" fill="#b3262f"/>`;
  } else {
    s += `<ellipse cx="50" cy="32" rx="16" ry="10" fill="${['#e9dcc0', '#b9a06a', '#d0c3a2', '#c96a3a'][r % 4]}"/>`;
  }
  s += `</g><circle cx="50" cy="50" r="46.5" fill="none" stroke="#8a6a2a" stroke-width="1.2"/><circle cx="50" cy="50" r="48" fill="none" stroke="${accent}" stroke-width="1" stroke-dasharray="1.5 2.5"/></svg>`;
  return s;
}
// The look of a family member or court official.
export function personPortrait(p, ageYears) {
  if (p.role === 'padisah') return portrait({ kind: 'sultan', seed: p.id, age: ageYears });
  if (p.sex === 'f') return portrait({ kind: ageYears < 14 ? 'child' : 'lady', seed: p.id, age: ageYears, robe: ['#2f6f8a', '#8a2f5e', '#6b8f4a', '#7b4fa0', '#c9862f'][hash(p.id) % 5] });
  if (ageYears < 14) return portrait({ kind: 'child', seed: p.id, age: ageYears });
  return portrait({ kind: p.role === 'sehzade' || p.role === 'kardes' ? 'page' : 'vizier', seed: p.id, age: ageYears, robe: ['#2f6b4f', '#8a3a2a', '#2f4f86', '#6b3d5a'][hash(p.id) % 4] });
}
