// İstanbul in 1520 at human scale: one unit is one metre, x runs east, z runs south, y is up.
// Pure data and math, shared by the renderer, the simulation and the tests.

export const BOUNDS = { x0: -1300, x1: 1300, z0: -1200, z1: 900 };

// Coastlines. Each polygon is land; everything outside is sea (Haliç, Boğaz, Marmara).
export const LAND = {
  suric: [[-1300, -446], [-1100, -442], [-900, -436], [-700, -428], [-520, -412], [-380, -398], [-260, -388], [-140, -372], [-40, -352], [50, -322], [130, -286], [200, -236], [255, -176],
    [292, -108], [305, -40], [300, 30], [276, 96], [236, 150], [180, 196], [110, 232], [20, 262], [-90, 290], [-230, 314], [-400, 334], [-600, 350], [-850, 362], [-1100, 372], [-1300, 378]],
  galata: [[-1300, -604], [-900, -598], [-600, -588], [-400, -574], [-250, -562], [-120, -550], [0, -542], [100, -536], [190, -548], [260, -580], [320, -640], [360, -720], [390, -820], [410, -1000], [420, -1300], [-1300, -1300]],
  uskudar: [[720, -1300], [705, -800], [690, -500], [680, -250], [690, -50], [705, 120], [735, 300], [790, 460], [880, 600], [1000, 700], [1300, 760], [1300, -1300]]
};
export const ISLETS = [{ id: 'kizkulesi', x: 560, z: 110, r: 17 }];

// The seven hills of the old city, the Galata slope and the Asian shore.
export const HILLS = [
  { x: 190, z: -40, h: 22, r: 150 }, { x: -90, z: 40, h: 17, r: 170 }, { x: -380, z: -20, h: 24, r: 170 },
  { x: -660, z: -60, h: 31, r: 210 }, { x: -560, z: -230, h: 22, r: 140 }, { x: -980, z: -140, h: 33, r: 230 },
  { x: -820, z: 190, h: 14, r: 170 }, { x: -60, z: -770, h: 36, r: 230 }, { x: -330, z: -940, h: 44, r: 300 },
  { x: 230, z: -900, h: 34, r: 260 }, { x: 930, z: -120, h: 38, r: 300 }, { x: 960, z: 420, h: 28, r: 260 }
];

// Level ground: the palace courts, the Hippodrome, squares and quays. h: 'auto' keeps the natural height at the centre.
export const FLATS = [
  { id: 'saray', cx: 210, cz: 10, w: 170, d: 210, rot: 0, h: 'auto', blend: 30 },
  { id: 'alay', cx: 85, cz: 20, w: 100, d: 170, rot: 0, h: 'auto', blend: 30 },
  { id: 'ayasofya', cx: -60, cz: 0, w: 150, d: 130, rot: 0, h: 'auto', blend: 25 },
  { id: 'atmeydani', cx: -215, cz: 175, w: 84, d: 290, rot: -0.585, h: 'auto', blend: 30 },
  { id: 'beyazit', cx: -660, cz: -40, w: 120, d: 90, rot: 0, h: 'auto', blend: 25 },
  { id: 'carsi', cx: -540, cz: -95, w: 140, d: 110, rot: 0, h: 'auto', blend: 25 },
  { id: 'cemberlitas', cx: -380, cz: -10, w: 40, d: 40, rot: 0, h: 'auto', blend: 20 }
];

// Main roads with their width in metres. Side streets and alleys grow from them.
export const ROADS = [
  { id: 'divanyolu', name: 'Divanyolu', w: 11, pts: [[24, 30], [-30, 44], [-110, 34], [-200, 18], [-300, 2], [-380, -10], [-470, -22], [-560, -32], [-650, -46], [-760, -58], [-880, -80], [-1000, -100], [-1100, -110]] },
  { id: 'atmeydani', name: 'Atmeydanı Yolu', w: 9, pts: [[-110, 34], [-128, 60]] },
  { id: 'bahcekapi', name: 'Bahçekapı Yokuşu', w: 7, pts: [[-150, 26], [-158, -60], [-166, -150], [-176, -240], [-186, -330], [-190, -366]] },
  { id: 'tahtakale', name: 'Tahtakale', w: 7, pts: [[-440, -16], [-430, -130], [-420, -240], [-410, -320], [-402, -378]] },
  { id: 'unkapani', name: 'Unkapanı Yolu', w: 7, pts: [[-760, -58], [-772, -180], [-786, -300], [-800, -410]] },
  { id: 'kadirga', name: 'Kadırga Yolu', w: 6, pts: [[-300, 2], [-330, 100], [-360, 200], [-380, 300]] },
  { id: 'kumkapi', name: 'Kumkapı Yolu', w: 7, pts: [[-560, -32], [-578, 90], [-596, 210], [-610, 318]] },
  { id: 'langa', name: 'Langa Yolu', w: 6, pts: [[-880, -80], [-874, 70], [-866, 210], [-858, 332]] },
  { id: 'liman', name: 'Liman Yolu', w: 8, pts: [[-1000, -414], [-800, -406], [-600, -394], [-460, -380], [-330, -368], [-220, -354], [-120, -338], [-60, -318]] },
  { id: 'sahil', name: 'Marmara Yolu', w: 6, pts: [[-1000, 340], [-800, 330], [-600, 318], [-430, 304], [-300, 290], [-180, 274], [-90, 258]] },
  { id: 'galata', name: 'Galata Rıhtımı', w: 8, pts: [[-560, -604], [-400, -592], [-250, -580], [-110, -568], [20, -560], [150, -566], [250, -604]] },
  { id: 'kule', name: 'Kule Yokuşu', w: 7, pts: [[-110, -568], [-102, -630], [-88, -690], [-70, -738]] },
  { id: 'pera', name: 'Pera Yolu', w: 7, pts: [[-70, -790], [-160, -860], [-300, -930], [-460, -980]] },
  { id: 'tophane', name: 'Tophane Yolu', w: 6, pts: [[150, -566], [200, -650], [240, -760], [260, -880]] },
  { id: 'uskudar', name: 'Üsküdar Çarşısı', w: 8, pts: [[714, 0], [800, -20], [900, -40], [1020, -60]] },
  { id: 'uskudarsahil', name: 'Üsküdar Sahili', w: 7, pts: [[694, -300], [700, -150], [712, 0], [730, 160], [760, 300]] },
  // Paved paths through the palace courts and their gates.
  { id: 'saray', name: 'Saray Yolu', kind: 'path', w: 5, pts: [[24, 30], [70, 26], [130, 20], [175, 15], [215, 10], [222, -6], [244, -16], [262, -40]] },
  { id: 'ahir', name: 'Has Ahır', kind: 'path', w: 4, pts: [[70, 26], [88, 62]] },
  // The bazaar's covered streets.
  { id: 'carsi1', name: 'Kalpakçılar', kind: 'bazaar', w: 4.6, pts: [[-470, -98], [-500, -98], [-580, -98], [-606, -98]] },
  { id: 'carsi2', name: 'Kuyumcular', kind: 'bazaar', w: 4.4, pts: [[-500, -30], [-500, -60], [-500, -98], [-500, -130], [-500, -148]] },
  { id: 'carsi3', name: 'Sahaflar', kind: 'bazaar', w: 4.4, pts: [[-580, -36], [-580, -60], [-580, -98], [-580, -130], [-580, -148]] },
  { id: 'carsi4', name: 'Aynacılar', kind: 'bazaar', w: 4, pts: [[-500, -60], [-540, -60], [-580, -60]] },
  { id: 'carsi5', name: 'Yağlıkçılar', kind: 'bazaar', w: 4, pts: [[-500, -130], [-540, -130], [-580, -130]] },
  { id: 'carsi6', name: 'Çarşıkapı', kind: 'bazaar', w: 4.4, pts: [[-470, -98], [-452, -100], [-433, -102]] }
];

// Places that keep houses and side streets away. r: circle; rect: [x0, z0, x1, z1]; poly: polygon.
export const EXCLUDE = [
  { id: 'saray', poly: [[-40, -360], [-24, -200], [0, -60], [24, 30], [40, 120], [56, 240], [400, 240], [400, -400]] },
  { id: 'ayasofya', rect: [-112, -52, -26, 22] },
  { id: 'meydan', rect: [-26, -10, 22, 70] },
  { id: 'atmeydani', obb: { cx: -215, cz: 175, w: 96, d: 300, rot: -0.585 } },
  { id: 'ibrahimpasa', obb: { cx: -280, cz: 132, w: 52, d: 64, rot: -0.585 } },
  { id: 'cemberlitas', r: 16, x: -380, z: -10 },
  { id: 'carsi', rect: [-612, -152, -470, -42] },
  { id: 'beyazit', rect: [-736, -96, -600, 30] },
  { id: 'eskisaray', rect: [-760, -250, -620, -110] },
  { id: 'galatakule', r: 30, x: -66, z: -760 },
  { id: 'tophanebina', r: 34, x: 214, z: -640 },
  { id: 'uskudarcami', r: 30, x: 770, z: 40 },
  { id: 'tersane', rect: [-700, -700, -520, -600] }
];

// Gates in the sea walls (the walls run a few metres inside the shore).
export const GATES = [
  { id: 'bahcekapi', x: -190, z: -362, name: 'Bahçekapı' }, { id: 'balikpazari', x: -403, z: -385, name: 'Balıkpazarı Kapısı' },
  { id: 'unkapani', x: -800, z: -408, name: 'Unkapanı Kapısı' }, { id: 'zindankapi', x: -300, z: -374, name: 'Zindankapı' },
  { id: 'kumkapi', x: -608, z: 330, name: 'Kumkapı' }, { id: 'kadirgakapi', x: -380, z: 316, name: 'Kadırga Kapısı' },
  { id: 'langakapi', x: -857, z: 344, name: 'Langa Kapısı' }, { id: 'ahirkapi', x: -92, z: 272, name: 'Ahırkapı' }
];

// Piers where caiques wait.
export const PIERS = [
  { id: 'eminonu', x: -300, z: -390, rot: Math.PI, name: 'Eminönü İskelesi' },
  { id: 'karakoy', x: -110, z: -550, rot: 0, name: 'Galata İskelesi' },
  { id: 'uskudar', x: 694, z: 0, rot: -Math.PI / 2, name: 'Üsküdar İskelesi' },
  { id: 'kumkapi', x: -610, z: 350, rot: 0, name: 'Kumkapı İskelesi' },
  { id: 'sarayburnu', x: 300, z: -70, rot: Math.PI / 2, name: 'Sarayburnu', noLand: true },
  { id: 'kizkulesi', x: 543, z: 110, rot: -Math.PI / 2, name: 'Kız Kulesi' }
];

// Named places for the map, the minimap and the missions.
export const PLACES = {
  hasoda: { name: 'Has Oda', x: 268, z: -52 },
  bab: { name: 'Bâb-ı Hümâyun', x: 24, z: 30 },
  ahir: { name: 'Has Ahır', x: 160, z: 86 },
  ayasofya: { name: 'Ayasofya', x: -66, z: -14 },
  meydan: { name: 'Ayasofya Meydanı', x: -4, z: 40 },
  atmeydani: { name: 'Atmeydanı', x: -215, z: 175 },
  cemberlitas: { name: 'Çemberlitaş', x: -380, z: -10 },
  carsi: { name: 'Kapalıçarşı', x: -540, z: -95 },
  beyazit: { name: 'Beyazıt Meydanı', x: -660, z: -40 },
  eminonu: { name: 'Eminönü', x: -300, z: -396 },
  galata: { name: 'Galata', x: -90, z: -650 },
  kule: { name: 'Galata Kulesi', x: -66, z: -760 },
  tophane: { name: 'Tophane', x: 214, z: -640 },
  uskudar: { name: 'Üsküdar', x: 760, z: 0 },
  kizkulesi: { name: 'Kız Kulesi', x: 560, z: 110 },
  kumkapi: { name: 'Kumkapı', x: -608, z: 300 }
};

// District labels for the map.
export const DISTRICTS = [
  { name: 'TOPKAPI SARAYI', x: 200, z: -10 }, { name: 'SULTANAHMET', x: -150, z: 120 }, { name: 'EMİNÖNÜ', x: -320, z: -330 },
  { name: 'ÇARŞI', x: -540, z: -180 }, { name: 'BEYAZIT', x: -700, z: 60 }, { name: 'KUMKAPI', x: -560, z: 240 },
  { name: 'FATİH', x: -980, z: -140 }, { name: 'GALATA', x: -40, z: -700 }, { name: 'ÜSKÜDAR', x: 880, z: 60 },
  { name: 'HALİÇ', x: -500, z: -505, sea: true }, { name: 'BOĞAZİÇİ', x: 520, z: -500, sea: true }, { name: 'MARMARA', x: -300, z: 560, sea: true }
];

// ---------- Geometry helpers ----------
export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}
export function polyEdgeDist(x, z, poly) {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) d = Math.min(d, segDist(x, z, poly[j][0], poly[j][1], poly[i][0], poly[i][1]));
  return d;
}
// Signed distance to the sea: positive on land.
export function coastDistExact(x, z) {
  let best = -Infinity;
  for (const poly of Object.values(LAND)) {
    const d = polyEdgeDist(x, z, poly);
    best = Math.max(best, pointInPoly(x, z, poly) ? d : -d);
  }
  for (const i of ISLETS) best = Math.max(best, i.r - Math.hypot(x - i.x, z - i.z));
  return best;
}
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function obbLocal(x, z, o) { const c = Math.cos(o.rot), s = Math.sin(o.rot), dx = x - o.cx, dz = z - o.cz; return [dx * c - dz * s, dx * s + dz * c]; }
// Distance outside a rotated rectangle (negative inside).
export function obbDist(x, z, o) {
  const [lx, lz] = obbLocal(x, z, o), qx = Math.abs(lx) - o.w / 2, qz = Math.abs(lz) - o.d / 2;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
}
// North of the Golden Horn only walled Galata, the Tophane shore and the shipyard strip are built up.
export const NORTH_TOWNS = [
  [[-330, -586], [-300, -660], [-240, -716], [-150, -768], [-66, -768], [10, -760], [80, -720], [130, -660], [168, -600], [180, -548], [-330, -568]],
  [[176, -560], [266, -584], [318, -640], [348, -700], [292, -712], [236, -660], [180, -620]],
  [[-700, -600], [-330, -572], [-336, -616], [-700, -640]]
];
export function excluded(x, z, margin = 0) {
  if (z < -470 && x < 600 && !NORTH_TOWNS.some(p => pointInPoly(x, z, p) && (!margin || polyEdgeDist(x, z, p) > margin * 0.5))) return 'pera';
  for (const e of EXCLUDE) {
    if (e.poly) { if (pointInPoly(x, z, e.poly) || (margin && polyEdgeDist(x, z, e.poly) < margin)) return e.id; }
    else if (e.rect) { const [a, b, c, d] = e.rect; if (x > a - margin && x < c + margin && z > b - margin && z < d + margin) return e.id; }
    else if (e.obb) { if (obbDist(x, z, e.obb) < margin) return e.id; }
    else if (Math.hypot(x - e.x, z - e.z) < e.r + margin) return e.id;
  }
  return null;
}

// ---------- Terrain ----------
// A grid of coast distances makes height lookups cheap; heights add hills and level the flat places.
export class Terrain {
  constructor(step = 4) {
    const B = BOUNDS;
    this.step = step;
    this.nx = Math.ceil((B.x1 - B.x0) / step) + 1; this.nz = Math.ceil((B.z1 - B.z0) / step) + 1;
    // Coast distance on a coarse grid (exact distances are costly), refined near the shore.
    const cs = 16, cnx = Math.ceil((B.x1 - B.x0) / cs) + 1, cnz = Math.ceil((B.z1 - B.z0) / cs) + 1, coarse = new Float32Array(cnx * cnz);
    for (let j = 0; j < cnz; j++) for (let i = 0; i < cnx; i++) coarse[j * cnx + i] = coastDistExact(B.x0 + i * cs, B.z0 + j * cs);
    const cd = this.coast = new Float32Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = B.x0 + i * step, z = B.z0 + j * step, fx = (x - B.x0) / cs, fz = (z - B.z0) / cs;
      const i0 = Math.min(cnx - 2, Math.floor(fx)), j0 = Math.min(cnz - 2, Math.floor(fz)), tx = fx - i0, tz = fz - j0;
      const v = (coarse[j0 * cnx + i0] * (1 - tx) + coarse[j0 * cnx + i0 + 1] * tx) * (1 - tz) + (coarse[(j0 + 1) * cnx + i0] * (1 - tx) + coarse[(j0 + 1) * cnx + i0 + 1] * tx) * tz;
      cd[j * this.nx + i] = Math.abs(v) < 34 ? coastDistExact(x, z) : v;
    }
    // Natural heights, then flats levelled to their centre height.
    const h = this.h = new Float32Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) h[j * this.nx + i] = this.natural(B.x0 + i * step, B.z0 + j * step, cd[j * this.nx + i]);
    this.flats = FLATS.map(f => ({ ...f, h: f.h === 'auto' ? this.sampleRaw(this.h, f.cx, f.cz) : f.h }));
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = B.x0 + i * step, z = B.z0 + j * step, k = j * this.nx + i;
      if (cd[k] < 0) continue;
      let v = h[k];
      for (const f of this.flats) { const d = obbDist(x, z, f); if (d < f.blend) v += (f.h - v) * (1 - smooth(0, f.blend, d)); }
      h[k] = v;
    }
  }
  natural(x, z, d) {
    if (d < 0) return Math.max(-16, -1.4 + d * 0.22);
    let h = 1.5 + Math.min(1, d / 40) * 2.5 + Math.min(1, d / 220) * 3;
    let hills = 0;
    for (const k of HILLS) { const q = ((x - k.x) ** 2 + (z - k.z) ** 2) / (k.r * k.r); if (q < 6) hills += k.h * Math.exp(-q * 1.3); }
    return h + hills * smooth(0, 70, d);
  }
  sampleRaw(arr, x, z) {
    const B = BOUNDS, fx = Math.max(0, Math.min(this.nx - 1.001, (x - B.x0) / this.step)), fz = Math.max(0, Math.min(this.nz - 1.001, (z - B.z0) / this.step));
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, n = this.nx, k = j * n + i;
    return (arr[k] * (1 - tx) + arr[k + 1] * tx) * (1 - tz) + (arr[k + n] * (1 - tx) + arr[k + n + 1] * tx) * tz;
  }
  height(x, z) { return this.sampleRaw(this.h, x, z); }
  coastDist(x, z) { return this.sampleRaw(this.coast, x, z); }
  // Water depth under a point (0 on land).
  depth(x, z) { return Math.max(0, -this.height(x, z)); }
}
