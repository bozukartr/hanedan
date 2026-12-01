// The map of the diorama. x runs east, z runs south, y is up. One unit is roughly two metres,
// with people drawn larger than life so they read on a phone screen.

export const PLATEAU = 12;

// Coastlines, counter-clockwise does not matter: the signed distance uses an inside test.
export const land = {
  oldCity: [[-1100, -175], [-700, -185], [-520, -195], [-380, -190], [-260, -178], [-150, -168], [-60, -160], [20, -150], [80, -140], [130, -120], [170, -95], [198, -60], [210, -20],
    [205, 25], [188, 70], [160, 110], [120, 140], [60, 165], [-20, 190], [-120, 210], [-260, 225], [-420, 235], [-600, 245], [-1100, 250]],
  galata: [[-1100, -300], [-650, -310], [-450, -318], [-280, -312], [-140, -300], [-20, -292], [80, -300], [160, -330], [220, -380], [250, -460], [270, -560], [285, -700], [300, -1100], [-1100, -1100]],
  asia: [[470, -1100], [455, -600], [445, -380], [452, -200], [470, -40], [490, 100], [520, 230], [580, 360], [650, 480], [760, 620], [1100, 700], [1100, -1100]]
};
export const islets = [{ x: 398, z: 34, r: 11 }];

// Gentle hills of the city, the Galata slope and the Asian shore.
export const hills = [
  { x: -450, z: -40, h: 18, r: 170 }, { x: -650, z: -20, h: 20, r: 150 }, { x: -760, z: -130, h: 14, r: 110 },
  { x: -320, z: 40, h: 7, r: 110 }, { x: -40, z: -440, h: 24, r: 170 }, { x: 160, z: -520, h: 18, r: 150 },
  { x: 720, z: -120, h: 30, r: 260 }, { x: 650, z: 260, h: 20, r: 180 }, { x: 800, z: -520, h: 34, r: 260 }
];

// The palace sits on a levelled plateau at the tip of the peninsula.
export const plateau = [[-62, -96], [100, -104], [150, -98], [186, -62], [198, -12], [186, 58], [160, 86], [100, 102], [20, 112], [-40, 98], [-62, 60]];

// Walled courts. Each rectangle is [minX, minZ, maxX, maxZ].
export const courts = {
  first: [-56, -44, 18, 66],
  second: [26, -38, 92, 52],
  third: [100, -34, 156, 50],
  fourth: [162, -48, 190, 52],
  harem: [52, -92, 100, -52],
  hasbahce: [104, -96, 168, -52],
  gulhane: [-50, -140, 60, -100]
};

// Places the sultan can go to. `at` is where he stands, `look` where the camera looks.
export const places = {
  hasoda: { name: 'Has Oda', at: [146, -26], look: [148, -36], dist: 46 },
  arz: { name: 'Arz Odası', at: [114, 28], look: [114, 14], dist: 50 },
  divan: { name: 'Kubbealtı', at: [40, -30], look: [42, -44], dist: 58 },
  harem: { name: 'Harem', at: [74, -70], look: [72, -74], dist: 56 },
  hamam: { name: 'Hünkâr Hamamı', at: [91, -61], look: [91, -68], dist: 44 },
  hasbahce: { name: 'Hasbahçe', at: [134, -72], look: [134, -78], dist: 54 },
  enderun: { name: 'Enderun Mektebi', at: [118, -28], look: [112, -40], dist: 52 },
  kosk: { name: 'Sofa Köşkü', at: [176, 6], look: [178, 0], dist: 50 },
  ayasofya: { name: 'Ayasofya', at: [-150, 40], look: [-150, 6], dist: 115 },
  atmeydani: { name: 'Atmeydanı', at: [-200, 88], look: [-222, 95], dist: 100 },
  carsi: { name: 'Çarşı', at: [-430, 70], look: [-470, 48], dist: 120 },
  meydan: { name: 'Gülhane Meydanı', at: [-4, -112], look: [-10, -118], dist: 72 }
};

// Walking graph through the gates. Edges connect node ids.
export const nodes = {
  hasoda: [146, -26], enderunN: [126, -26], enderun: [118, -28], court3W: [102, -14], saadetIn: [104, 10], arzW: [103, 28], arz: [114, 28],
  court3E: [150, 10], kosk: [176, 6], bahceGate: [128, -44], hasbahce: [134, -72],
  saadetOut: [88, 10], court2: [58, 10], divan: [40, -30], haremGate: [58, -40], haremIn: [58, -54], harem: [74, -70], hamam: [91, -61],
  selamIn: [30, 10], selamOut: [14, 10], court1: [-20, 10], court1N: [6, -46], meydan: [-4, -112],
  humayunIn: [-52, 11], humayunOut: [-76, 12], ayasofyaE: [-112, 42], ayasofya: [-150, 40], divanyolu: [-150, 60],
  atmeydani: [-200, 88], yol2: [-300, 62], carsi: [-430, 70]
};
export const edges = [
  ['hasoda', 'enderunN'], ['enderunN', 'enderun'], ['enderun', 'court3W'], ['enderunN', 'bahceGate'], ['bahceGate', 'hasbahce'],
  ['court3W', 'saadetIn'], ['saadetIn', 'arzW'], ['arzW', 'arz'], ['arz', 'court3E'], ['court3E', 'hasoda'], ['court3E', 'kosk'],
  ['saadetIn', 'saadetOut'], ['saadetOut', 'court2'], ['court2', 'divan'], ['court2', 'haremGate'], ['haremGate', 'haremIn'],
  ['haremIn', 'harem'], ['harem', 'hamam'], ['court2', 'selamIn'], ['selamIn', 'selamOut'], ['selamOut', 'court1'],
  ['court1', 'court1N'], ['court1N', 'meydan'], ['court1', 'humayunIn'], ['humayunIn', 'humayunOut'], ['humayunOut', 'ayasofyaE'],
  ['ayasofyaE', 'ayasofya'], ['ayasofya', 'divanyolu'], ['divanyolu', 'atmeydani'], ['divanyolu', 'yol2'], ['yol2', 'carsi']
];
export const placeNode = { hasoda: 'hasoda', arz: 'arz', divan: 'divan', harem: 'harem', hamam: 'hamam', hasbahce: 'hasbahce', enderun: 'enderun', kosk: 'kosk', ayasofya: 'ayasofya', atmeydani: 'atmeydani', carsi: 'carsi', meydan: 'meydan' };

// Main streets of the city; houses keep clear of them.
export const roads = [
  [[-74, 12], [-150, 50], [-300, 62], [-430, 64], [-560, 30], [-660, 10], [-820, 0]],
  [[-150, 50], [-200, 92], [-260, 150], [-380, 190]],
  [[-430, 64], [-470, -40], [-470, -150]],
  [[-560, 30], [-600, -90], [-700, -150]],
  [[-300, 62], [-300, -100], [-260, -165]],
  [[-150, 50], [-120, -60], [-110, -160]],
  [[-140, -300], [-60, -380], [40, -420], [140, -440], [200, -420]],
  [[480, -260], [500, -60], [520, 120], [560, 260]]
];

// Landmarks with clearance radii, used for placing houses and trees.
export const landmarks = {
  ayasofya: { x: -150, z: 2, r: 52 },
  atmeydani: { x: -230, z: 95, r: 0, rect: [-320, 68, -150, 124] },
  ibrahim: { x: -235, z: 152, r: 34 },
  bayezid: { x: -400, z: 20, r: 40 },
  carsi: { x: -478, z: 48, r: 34 },
  fatih: { x: -650, z: -16, r: 52 },
  aqueduct: { x: -585, z: 70, r: 0, rect: [-680, 64, -500, 78] },
  galataKulesi: { x: -40, z: -400, r: 24 }
};

// Building projects. Each plot shows a fence, then scaffolding, then the finished work.
export const plots = {
  selimiye: { x: -720, z: -110, r: 42 },
  suleymaniye: { x: -470, z: -100, r: 72 },
  haseki: { x: -560, z: 168, r: 40 },
  suyolu: { x: -870, z: 40, r: 0, rect: [-1000, 30, -760, 50] },
  tersane: { x: -470, z: -330, r: 70 },
  tophane: { x: 205, z: -420, r: 30 },
  bedesten: { x: -540, z: 92, r: 36 },
  mihrimah: { x: 492, z: -64, r: 34 }
};

export const sultanStart = [86, 16];

// Open squares kept free of houses so crowds can gather.
export const plazas = [[-140, 28, -92, 74], [-196, 40, -124, 66], [-462, 54, -400, 92], [474, -96, 506, -24]];
