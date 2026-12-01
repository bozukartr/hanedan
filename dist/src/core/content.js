// Static game content: the opening court, activities, building projects, law codes,
// campaign targets and name pools. Texts are in Turkish; numbers are tuned in tests.

export const START = {
  year: 1520, season: 2, hazine: 1100, tax: 1,
  stats: { asayis: 64, sohret: 52, adalet: 55 },
  factions: { halk: 58, yeniceri: 46, ulema: 60, divan: 55, harem: 62 },
  army: { yeniceri: 8, sipahi: 5, timarli: 20, top: 30, akinci: 0, moral: 60, egitim: 55, zam: 0 }
};

export const FAMILY = [
  { id: 'suleyman', name: 'Süleyman', sex: 'm', role: 'sultan', born: 1494.85, saglik: 90, keyif: 72, xp: { siyaset: 100, kilic: 150, kalem: 220, takva: 150 }, mother: 'hafsa' },
  { id: 'hafsa', name: 'Hafsa Sultan', sex: 'f', role: 'valide', born: 1479, sevgi: 86, saglik: 70 },
  { id: 'mahidevran', name: 'Mahidevran', sex: 'f', role: 'haseki', born: 1500, sevgi: 64, saglik: 82 },
  { id: 'hurrem', name: 'Hürrem', sex: 'f', role: 'cariye', born: 1502, sevgi: 52, saglik: 88 },
  { id: 'mustafa', name: 'Mustafa', sex: 'm', role: 'sehzade', born: 1515.4, mother: 'mahidevran', sevgi: 74, saglik: 85, xp: { siyaset: 20, kilic: 30, kalem: 12, takva: 18 }, hirs: 45 }
];

export const COURT = [
  { id: 'piri', name: 'Pîrî Mehmed Paşa', yetenek: 7, sadakat: 8, tamah: 2, born: 1450, makam: 'Sadrazam' },
  { id: 'ferhad', name: 'Ferhad Paşa', yetenek: 5, sadakat: 5, tamah: 6, born: 1475, makam: 'Vezir' },
  { id: 'ahmed', name: 'Ahmed Paşa', yetenek: 6, sadakat: 3, tamah: 7, born: 1475, makam: 'Vezir' },
  { id: 'ibrahim', name: 'İbrahim', yetenek: 9, sadakat: 7, tamah: 5, born: 1495, makam: 'Has Odabaşı', musahip: true }
];
export const TALENTS = [
  { id: 'ayas', name: 'Ayas Paşa', yetenek: 6, sadakat: 7, tamah: 4 },
  { id: 'lutfi', name: 'Lütfi Paşa', yetenek: 7, sadakat: 6, tamah: 3 },
  { id: 'rustem', name: 'Rüstem', yetenek: 8, sadakat: 6, tamah: 8 },
  { id: 'sokullu', name: 'Sokollu Mehmed', yetenek: 10, sadakat: 8, tamah: 3 },
  { id: 'kara_ahmed', name: 'Kara Ahmed', yetenek: 6, sadakat: 5, tamah: 5 },
  { id: 'semiz', name: 'Semiz Ali', yetenek: 7, sadakat: 7, tamah: 4 }
];

export const NAMES = {
  m: ['Mehmed', 'Selim', 'Bayezid', 'Cihangir', 'Abdullah', 'Murad', 'Ahmed', 'Osman', 'Orhan', 'Mahmud', 'Korkut', 'Alemşah', 'Yusuf', 'İbrahim'],
  f: ['Mihrimah', 'Raziye', 'Fatma', 'Hatice', 'Şah', 'Gevherhan', 'Hümaşah', 'Ayşe', 'Esmahan', 'Beyhan', 'Hanzade', 'Şehzade']
};

// Places in the palace and the city. `node` refers to the walking graph in the world.
export const PLACES = {
  hasoda: { name: 'Has Oda', note: 'Hırka-i Saadet dairesi ve padişahın hususî odaları' },
  divan: { name: 'Kubbealtı', note: 'Divan-ı Hümayun’un toplandığı salon' },
  arz: { name: 'Arz Odası', note: 'Vezirlerin ve elçilerin huzura kabul edildiği yer' },
  harem: { name: 'Harem', note: 'Valide Sultan, hasekiler ve şehzadeler' },
  hamam: { name: 'Hünkâr Hamamı', note: 'Padişaha mahsus hamam' },
  hasbahce: { name: 'Hasbahçe', note: 'Lâle tarhları ve havuzlu bahçe' },
  kosk: { name: 'Sofa Köşkü', note: 'Boğaz’a nazır köşk' },
  enderun: { name: 'Enderun Mektebi', note: 'İçoğlanlarının yetiştiği saray okulu' },
  ayasofya: { name: 'Ayasofya', note: 'Cuma namazları ve selamlık alayı' },
  carsi: { name: 'Çarşı', note: 'Bedesten ve esnaf' },
  atmeydani: { name: 'Atmeydanı', note: 'Cirit ve şenlik meydanı' },
  meydan: { name: 'Gülhane Meydanı', note: 'Atış ve av hazırlıkları' }
};

// Activities: one of the three daily slots. `e` are base effects, `xp` skill practice,
// `when` an availability rule and `anim` the choreography the world plays.
export const ACTIVITIES = {
  dinlen: { place: 'hasoda', name: 'İstirahat', icon: 'rest', desc: 'Hünkâr sofasında dinlen, hekimbaşının şerbetini iç.', e: { saglik: 7, keyif: 6 }, anim: { pose: 'sit' } },
  okuma: { place: 'hasoda', name: 'Siyasetname mütalaası', icon: 'book', desc: 'Tarih kitapları ve siyasetnameleri oku.', e: { keyif: 2 }, xp: { siyaset: 10 }, anim: { pose: 'read' } },
  dua: { place: 'hasoda', name: 'Hırka-i Saadet’te dua', icon: 'crescent', desc: 'Mukaddes emanetlerin huzurunda dua et.', e: { keyif: 4, ulema: 1 }, xp: { takva: 9 }, anim: { pose: 'pray' } },
  musahip: { place: 'kosk', name: 'İbrahim’le sohbet', icon: 'people', desc: 'Musahibin İbrahim’le Boğaz’a karşı sohbet et; keman çalar.', e: { keyif: 10 }, xp: { kalem: 4 }, who: 'ibrahim', anim: { pose: 'sit', extras: [['page', 'talk']] } },
  siir: { place: 'kosk', name: 'Şiir yaz', icon: 'pen', desc: 'Muhibbî mahlasıyla gazel yaz.', e: { keyif: 6 }, xp: { kalem: 12 }, anim: { pose: 'read' } },
  divan: { place: 'divan', name: 'Kafesten Divan’ı dinle', icon: 'dome', desc: 'Kafes-i Müşebbek’in ardından vezirlerin müzakeresini dinle.', e: { divan: 2, adalet: 2 }, xp: { siyaset: 10 }, anim: { pose: 'stand', extras: [['vizier', 'sit'], ['vizier', 'sit'], ['scribe', 'read'], ['scribe', 'read']] } },
  arz: { place: 'arz', name: 'Arz kabulü', icon: 'scroll', desc: 'Sadrazamın arzlarını ve halkın dilekçelerini dinle.', e: { adalet: 3, halk: 2, divan: 1 }, xp: { siyaset: 6 }, anim: { pose: 'sit', extras: [['vizier', 'bow'], ['scribe', 'stand']] } },
  valide: { place: 'harem', name: 'Valide Sultan’ı ziyaret', icon: 'rose', desc: 'Annenin elini öp, nasihatini dinle.', e: { harem: 4, keyif: 4 }, kin: { hafsa: 6 }, when: s => alive(s, 'valide'), anim: { pose: 'bow', extras: [['lady', 'sit']] } },
  haseki: { place: 'harem', name: 'Hasekiyle vakit geçir', icon: 'heart', desc: 'Gönlünü kimin yanında dinlendireceğini seç.', e: { keyif: 10, harem: 1 }, choose: 'consort', when: s => consorts(s).length > 0, anim: { pose: 'sit', extras: [['lady', 'sit']] } },
  cocuklar: { place: 'harem', name: 'Şehzadelerle ilgilen', icon: 'child', desc: 'Çocuklarınla vakit geçir, derslerini sor.', e: { keyif: 7, harem: 2 }, when: s => children(s).length > 0, anim: { pose: 'talk', extras: [['page', 'stand']] } },
  hamam: { place: 'hamam', name: 'Hamam', icon: 'drop', desc: 'Hünkâr Hamamı’nda yıkan, dinlen.', e: { saglik: 9, keyif: 6 }, anim: { pose: 'hidden' } },
  bahce: { place: 'hasbahce', name: 'Lâle bahçesinde gezin', icon: 'tulip', desc: 'Hasbahçe’de çiçeklerin arasında yürü.', e: { keyif: 11 }, seasonal: true, anim: { pose: 'stroll' } },
  enderun: { place: 'enderun', name: 'Enderun’u teftiş et', icon: 'school', desc: 'İçoğlanlarının derslerini ve talimini gör; yetenekleri keşfet.', e: { divan: 2 }, xp: { siyaset: 5 }, anim: { pose: 'stand', extras: [['page', 'bow'], ['page', 'bow'], ['page', 'bow']] } },
  egitim: { place: 'enderun', name: 'Şehzade derslerine katıl', icon: 'book', desc: 'Şehzadelerin hocalarıyla dersleri dinle.', e: { keyif: 3 }, when: s => children(s).some(c => c.sex === 'm' && ageOf(s, c) >= 6 && ageOf(s, c) < 18), anim: { pose: 'sit', extras: [['page', 'read'], ['imam', 'talk']] } },
  cuma: { place: 'ayasofya', name: 'Cuma Selamlığı', icon: 'mosque', desc: 'Atlı alayla Ayasofya’ya git, halkı selamla.', e: { halk: 5, ulema: 4, sohret: 2 }, xp: { takva: 10 }, once: true, anim: { pose: 'pray', ride: true, crowd: true } },
  tebdil: { place: 'carsi', name: 'Tebdil-i kıyafet', icon: 'mask', desc: 'Kılık değiştirip çarşıda halkın derdini dinle.', e: { halk: 2 }, xp: { siyaset: 6 }, anim: { pose: 'talk', disguise: true } },
  cirit: { place: 'atmeydani', name: 'Cirit oyna', icon: 'horse', desc: 'Atmeydanı’nda sipahilerle cirit oyna.', e: { keyif: 9, saglik: 3 }, xp: { kilic: 12 }, anim: { pose: 'stand', ride: true, gallop: true } },
  okculuk: { place: 'meydan', name: 'Ok at', icon: 'bow', desc: 'Gülhane’de nişan taşlarına ok at.', e: { keyif: 6 }, xp: { kilic: 9 }, anim: { pose: 'archer', prop: 'bow' } },
  av: { place: 'meydan', name: 'Ava çık', icon: 'falcon', desc: 'Doğancılarla birlikte Halkalı’ya ava çık.', e: { keyif: 14, saglik: 4, divan: -2 }, xp: { kilic: 6 }, anim: { pose: 'stand', ride: true } }
};

export const PROJECTS = {
  selimiye: { name: 'Yavuz Sultan Selim Camii', desc: 'Babanın adına başlanan caminin tamamlanması.', cost: 320, seasons: 3, e: { ulema: 6, sohret: 4, halk: 2 } },
  bedesten: { name: 'Sandal Bedesteni', desc: 'Kumaş ticaretine yeni bir kapalı çarşı.', cost: 300, seasons: 3, e: { halk: 3 }, income: 25 },
  tophane: { name: 'Tophane-i Âmire', desc: 'Galata’da büyük top dökümhanesi.', cost: 380, seasons: 3, e: { ordu_top: 20 }, battle: 'top' },
  haseki: { name: 'Haseki Külliyesi', desc: 'Avratpazarı’nda cami, medrese ve imaret.', cost: 420, seasons: 4, e: { halk: 8, harem: 5, sohret: 2 }, when: s => s.family.some(p => p.alive && p.role === 'haseki') },
  suyolu: { name: 'Kırkçeşme Su Yolları', desc: 'Şehre yeni su yolları ve çeşmeler.', cost: 520, seasons: 5, e: { halk: 10, asayis: 4 }, plague: 0.5 },
  tersane: { name: 'Tersane-i Âmire', desc: 'Haliç’te yeni kadırga gözleri.', cost: 600, seasons: 4, e: { sohret: 3 }, naval: true },
  mihrimah: { name: 'Mihrimah Sultan Camii', desc: 'Üsküdar iskelesinde kızın adına bir cami.', cost: 450, seasons: 4, e: { ulema: 5, harem: 4, sohret: 3 }, when: s => s.family.some(p => p.alive && p.sex === 'f' && p.role === 'sultan' && ageOf(s, p) >= 10) },
  suleymaniye: { name: 'Süleymaniye Külliyesi', desc: 'Medreseleri, imareti ve şifahanesiyle saltanatın tacı.', cost: 1600, seasons: 10, e: { ulema: 12, sohret: 15, halk: 8 }, income: 20, when: s => s.year >= 1526 }
};

export const LAWS = {
  narh: { name: 'Narh Nizamnamesi', desc: 'Ekmek ve et fiyatlarına adil sınır.', cost: 80, level: 3, e: { halk: 6, adalet: 3 } },
  ceza: { name: 'Ceza Kanunnamesi', desc: 'Suç ve cezaların her kadılıkta aynı olması.', cost: 120, level: 4, e: { adalet: 8, ulema: 2, asayis: 3 } },
  timar: { name: 'Tımar Kanunnamesi', desc: 'Dirliklerin hakça dağıtımı ve sipahinin hakkı.', cost: 150, level: 4, e: { divan: 3, ordu_moral: 4 }, timarli: 4 },
  reaya: { name: 'Reâyâ Kanunnamesi', desc: 'Köylüyü keyfî vergiden koruyan hükümler.', cost: 100, level: 5, e: { halk: 8, adalet: 4 }, income: -0.04 },
  esnaf: { name: 'Esnaf ve Lonca Nizamı', desc: 'Loncaların, ölçü ve tartının düzeni.', cost: 120, level: 5, e: { halk: 3 }, income: 0.08 },
  teskilat: { name: 'Divan Teşkilâtı Kanunnamesi', desc: 'Vezirlerin, defterdar ve nişancının yetkileri.', cost: 140, level: 6, e: { divan: 8 } },
  kul: { name: 'Kul Kanunu', desc: 'Devşirme ve Acemi Ocağı’nın usulleri.', cost: 160, level: 6, e: { yeniceri: 5, ordu_egitim: 10 } },
  arazi: { name: 'Mîrî Arazi Kanunnamesi', desc: 'Toprağın mülkiyeti ve öşrün tahsili.', cost: 200, level: 7, e: { ulema: 3 }, income: 0.1 }
};

// Campaign targets open one after another, roughly following history.
export const TARGETS = {
  belgrad: { name: 'Belgrad', enemy: 'Macar Krallığı', year: 1521, kind: 'siege', stages: ['Edirne', 'Filibe', 'Sofya', 'Niş'], walls: 100, foe: { piyade: 5, suvari: 1.5, top: 24 }, reward: { sohret: 12, hazine: 420, yeniceri: 8 }, income: 40, color: '#c8343a', flag: 'stripes' },
  rodos: { name: 'Rodos', enemy: 'Saint-Jean Şövalyeleri', year: 1522, kind: 'siege', naval: true, stages: ['Gelibolu', 'Sakız', 'Marmaris'], walls: 150, foe: { piyade: 7, suvari: 0.6, top: 40 }, reward: { sohret: 15, hazine: 320, ulema: 4 }, income: 30, color: '#b8282e', flag: 'cross' },
  mohac: { name: 'Mohaç', enemy: 'Macar Krallığı', year: 1526, kind: 'field', after: 'belgrad', stages: ['Edirne', 'Sofya', 'Belgrad', 'Petervaradin'], foe: { piyade: 14, suvari: 14, top: 50 }, reward: { sohret: 20, hazine: 650, yeniceri: 6 }, income: 60, color: '#c8343a', flag: 'stripes' },
  viyana: { name: 'Viyana', enemy: 'Habsburg Arşidüklüğü', year: 1529, kind: 'siege', after: 'mohac', stages: ['Edirne', 'Belgrad', 'Mohaç', 'Budin', 'Györ'], walls: 190, foe: { piyade: 17, suvari: 2, top: 70 }, reward: { sohret: 25, hazine: 800, yeniceri: 10 }, income: 50, color: '#e0b43a', flag: 'eagle', winter: true },
  bagdat: { name: 'Bağdat', enemy: 'Safevî Devleti', year: 1533, kind: 'field', stages: ['Konya', 'Sivas', 'Erzurum', 'Tebriz'], foe: { piyade: 6, suvari: 20, top: 14 }, reward: { sohret: 18, hazine: 500, ulema: 8 }, income: 70, color: '#3c8a4a', flag: 'sun' }
};

export const TITLES = {
  kanuni: { name: 'Kanuni', desc: 'Beş kanunname çıkardın.' },
  gazi: { name: 'Gazi', desc: 'Üç seferden zaferle döndün.' },
  bani: { name: 'Bânî', desc: 'Üç büyük eser yaptırdın.' },
  muhtesem: { name: 'Muhteşem', desc: 'Şöhretin doruğa çıktı.' },
  sair: { name: 'Şair', desc: 'Kalemin ustalık mertebesine ulaştı.' },
  adil: { name: 'Adil', desc: 'Adaletin dillere destan oldu.' }
};

// Helpers shared with rules.
export function ageOf(s, p) { return s.year + s.season * 0.25 + 0.75 - p.born; }
export function alive(s, role) { return s.family.some(p => p.alive && p.role === role); }
export function consorts(s) { return s.family.filter(p => p.alive && (p.role === 'haseki' || p.role === 'cariye')); }
export function children(s) { return s.family.filter(p => p.alive && (p.role === 'sehzade' || p.role === 'sultan') && p.id !== s.sultan); }
