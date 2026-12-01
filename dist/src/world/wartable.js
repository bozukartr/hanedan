// The war table: a hand-drawn parchment map of the theatre lying on a campaign table. The army's
// token marches from İstanbul through the stages (menzil) towards the target.
import * as THREE from 'three';
import { Builder, lit, rand, shapes } from './geometry.js';
import { TARGETS } from '../core/content.js';

const LON0 = 15, LON1 = 47, LAT0 = 32, LAT1 = 49, K = 10, COSL = Math.cos(40.5 * Math.PI / 180);
const MW = (LON1 - LON0) * COSL * K, MH = (LAT1 - LAT0) * K;
const mx = lon => (lon - (LON0 + LON1) / 2) * COSL * K;
const mz = lat => -(lat - (LAT0 + LAT1) / 2) * K;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const paperY = (x, z) => 0.35 + 1.8 * (smooth(MW / 2 - 12, MW / 2, Math.abs(x)) ** 2 + smooth(MH / 2 - 12, MH / 2, Math.abs(z)) ** 2);

// ---------- Geography (longitude, latitude) ----------
const MED = [[15, 32], [15, 44.4], [15.23, 44.12], [15.6, 43.9], [15.9, 43.7], [16.44, 43.51], [17, 43.3], [17.45, 43.05], [18.09, 42.65], [18.55, 42.45], [19.1, 42.1], [19.4, 41.85], [19.55, 41.6], [19.45, 41.32], [19.48, 40.9], [19.35, 40.45], [19.55, 40.25], [19.95, 39.95], [20.05, 39.65], [20.25, 39.45], [20.75, 38.95], [20.85, 38.7],
  [21.1, 38.4], [21.75, 38.33], [22.4, 38.38], [22.9, 38.12], [22.93, 37.94], [22.5, 38.05], [22.1, 38.22], [21.75, 38.25], [21.4, 38.12], [21.12, 37.85], [21.44, 37.67], [21.67, 37.25], [21.7, 36.85], [21.96, 36.8], [22.11, 37.03], [22.3, 36.75], [22.48, 36.38], [22.56, 36.75], [22.8, 36.6], [23.2, 36.44], [23.06, 36.69], [22.75, 37.1], [22.8, 37.57], [23.15, 37.3], [23.45, 37.4], [23.15, 37.63], [23, 37.93], [23.35, 37.99], [23.63, 37.94], [23.9, 37.75], [24.03, 37.65], [24.06, 37.95],
  [23.6, 38.4], [23.2, 38.62], [22.6, 38.85], [22.95, 39], [22.95, 39.36], [23.25, 39.15], [23.4, 39.2], [23.1, 39.6], [22.85, 39.9], [22.6, 40.25], [22.65, 40.5], [22.94, 40.62], [23.3, 40.3], [23.45, 39.97], [23.65, 40.25], [23.8, 39.95], [24, 40.25], [24.4, 40.12], [24.15, 40.35], [23.85, 40.75], [24.41, 40.94], [25, 40.95], [25.5, 40.85], [25.87, 40.85], [26.05, 40.75], [26.55, 40.62], [26.8, 40.62], [26.5, 40.4], [26.2, 40.05],
  [26.2, 40], [26.15, 39.8], [26.07, 39.48], [26.6, 39.55], [27, 39.58], [26.7, 39.31], [26.88, 39.07], [26.97, 38.8], [26.75, 38.67], [27.1, 38.46], [27.14, 38.42], [26.77, 38.36], [26.6, 38.55], [26.37, 38.65], [26.3, 38.32], [26.78, 38.2], [27, 38], [27.26, 37.86], [27.25, 37.55], [27.27, 37.37], [27.6, 37.25], [27.26, 37], [27.43, 37.03], [28.3, 37.05], [27.85, 36.8], [27.37, 36.69], [27.69, 36.73], [28.05, 36.68], [28.27, 36.85], [28.8, 36.7], [29.12, 36.62], [29.4, 36.26], [29.64, 36.2], [30.15, 36.3], [30.4, 36.2], [30.57, 36.6], [30.7, 36.88], [31.43, 36.78], [32, 36.54], [32.3, 36.27], [32.83, 36.02], [33.32, 36.14], [33.88, 36.32], [34.3, 36.6], [34.64, 36.8], [35, 36.75], [35.38, 36.56], [35.79, 36.77], [36.2, 36.85], [36.17, 36.59], [35.95, 36.1], [35.85, 35.85], [35.78, 35.52], [35.9, 35], [35.84, 34.44], [35.65, 34.3], [35.5, 33.9], [35.2, 33.27], [35.1, 33.1], [34.95, 32.82], [34.75, 32],
  [24.2, 32], [24, 32.1], [23.2, 32.5], [22.6, 32.78], [21.5, 32.85], [20.6, 32.6], [20.05, 32.3], [19.95, 32]];
const BLACK = [[29.1, 41.22], [28.1, 41.63], [27.98, 41.88], [27.73, 42.2], [27.47, 42.45], [27.73, 42.66], [27.9, 42.7], [27.92, 43.2], [28.47, 43.36], [28.58, 43.82], [28.65, 44.17], [28.8, 44.5], [29.1, 44.75], [29.65, 45.16], [29.73, 45.42], [30.2, 45.85], [30.73, 46.48], [31.2, 46.62], [31.5, 46.6], [32, 46.48], [32.5, 46.08], [33.1, 46.12], [33.6, 46.15], [33.6, 45.9], [33.37, 45.19], [32.5, 45.35], [33.2, 44.9], [33.52, 44.62], [34.17, 44.5], [34.4, 44.67], [34.97, 44.85], [35.38, 45.03], [35.9, 45], [36.45, 45.08], [36.6, 45.4],
  [36, 45.45], [35.5, 45.45], [35, 45.8], [34.8, 46.17], [35.3, 46.4], [36, 46.65], [36.8, 46.75], [37.55, 47.1], [38.2, 47.1], [38.9, 47.2], [39.3, 47.1], [38.6, 46.85], [38.27, 46.7], [38, 46.3], [38.17, 46.05], [37.75, 45.75], [37.38, 45.28], [36.8, 45.25],
  [36.7, 45.15], [37.32, 44.89], [37.77, 44.72], [38.4, 44.4], [39.07, 44.1], [39.72, 43.58], [40.3, 43.2], [41, 43], [41.6, 42.6], [41.67, 42.15], [41.64, 41.64], [41.43, 41.39], [40.52, 41.03], [39.72, 41], [38.39, 40.92], [37.88, 40.98], [37.2, 41.15], [36.6, 41.3], [36.33, 41.29], [35.95, 41.73], [35.15, 42.03], [34.4, 41.95], [33.76, 41.98], [33, 41.9], [32.39, 41.75], [31.79, 41.45], [31.42, 41.28], [30.6, 41.15], [30.1, 41.15], [29.6, 41.17]];
const MARMARA = [[29, 41], [28.58, 41.02], [28.25, 41.07], [27.5, 40.97], [27.1, 40.6], [26.95, 40.55], [26.67, 40.41], [26.68, 40.34], [27.2, 40.4], [27.8, 40.5], [28, 40.38], [28.88, 40.38], [29.1, 40.43], [29.4, 40.7], [29.95, 40.75], [29.4, 40.78], [29.3, 40.82], [29.03, 40.99]];
const LAKES = [
  [[42.3, 38.75], [42.8, 38.95], [43.2, 38.98], [43.6, 38.85], [43.65, 38.45], [43.3, 38.3], [42.8, 38.45], [42.5, 38.45]],
  [[45.1, 37.2], [45.2, 37.9], [45.5, 38.25], [45.85, 38], [45.95, 37.6], [45.7, 37.2], [45.4, 37.1]],
  [[33.2, 38.5], [33.25, 39], [33.55, 39.05], [33.6, 38.7], [33.45, 38.45]],
  [[17.25, 46.72], [17.5, 46.75], [17.9, 46.95], [18.15, 47.03], [18.1, 47.08], [17.85, 47], [17.5, 46.82]],
  [[45, 40.3], [45.25, 40.6], [45.5, 40.45], [45.3, 40.2]]
];
const LANDS = [
  // Italy's heel and toe, eastern Sicily
  [[15, 42], [15.9, 41.94], [16.19, 41.9], [16.05, 41.7], [15.92, 41.62], [16.28, 41.32], [16.87, 41.13], [17.94, 40.64], [18.49, 40.15], [18.36, 39.8], [17.99, 40.05], [17.6, 40.3], [17.24, 40.47], [16.9, 40.4], [16.6, 40.05], [16.5, 39.73], [17, 39.45], [17.13, 39.08], [16.55, 38.69], [16.25, 38.3], [16.06, 37.92], [15.65, 38.11], [15.71, 38.25], [15.85, 38.36], [15.85, 38.68], [16.16, 38.73], [16.08, 39.13], [16.03, 39.36], [15.79, 39.81], [15.63, 40.07], [15.27, 40.0], [15, 40.1]],
  [[15, 38.2], [15.65, 38.27], [15.5, 38], [15.2, 37.6], [15.1, 37.4], [15.3, 37.05], [15.1, 36.65], [15, 36.65]],
  [[23.52, 35.3], [23.6, 35.6], [24.1, 35.55], [24.4, 35.4], [25, 35.42], [25.5, 35.3], [25.8, 35.2], [26.3, 35.25], [26.2, 35], [25.6, 35], [25, 34.95], [24.4, 35.15], [23.9, 35.25]],
  [[32.27, 35.1], [32.6, 35.2], [33, 35.35], [33.6, 35.4], [34, 35.5], [34.6, 35.7], [34.3, 35.45], [34, 35.1], [33.9, 34.95], [33.6, 34.85], [33, 34.65], [32.75, 34.65], [32.4, 34.75]],
  [[27.7, 35.9], [27.85, 36.1], [28.05, 36.3], [28.24, 36.45], [28.2, 36.3], [28.1, 36.1], [27.85, 35.9]],
  [[22.85, 38.85], [23.2, 38.95], [23.6, 38.7], [24.1, 38.4], [24.6, 38.15], [24.55, 37.95], [24.2, 38.15], [23.7, 38.4], [23.3, 38.6], [22.95, 38.75]],
  [[25.85, 39.25], [26.2, 39.38], [26.6, 39.3], [26.55, 39], [26.2, 38.98], [25.9, 39.1]],
  [[25.85, 38.55], [26.1, 38.6], [26.15, 38.35], [26, 38.2], [25.85, 38.35]],
  [[26.6, 37.75], [27.05, 37.78], [26.95, 37.65], [26.6, 37.68]],
  [[19.65, 39.75], [19.95, 39.8], [20.1, 39.6], [19.9, 39.45], [19.75, 39.55]],
  [[20.35, 38.2], [20.5, 38.5], [20.75, 38.3], [20.8, 38.1], [20.5, 38.1]],
  [[20.65, 37.85], [20.85, 37.95], [20.95, 37.75], [20.75, 37.65]]
];
const ISLETS = [[24.85, 37.85, 0.18], [25.15, 37.6, 0.12], [25.35, 37.45, 0.1], [25.5, 37.05, 0.17], [25.15, 37.05, 0.13], [25.43, 36.4, 0.1], [24.42, 36.7, 0.13], [24.92, 37.43, 0.08], [24.33, 37.62, 0.09], [24.7, 36.97, 0.08], [25.33, 36.73, 0.08], [25.95, 36.85, 0.12], [26.35, 36.57, 0.1], [27.15, 36.83, 0.18], [26.97, 36.97, 0.08], [27.15, 35.6, 0.13], [26.15, 37.6, 0.16], [25.25, 39.9, 0.2], [24.65, 40.68, 0.16], [25.57, 40.47, 0.1], [25.85, 40.17, 0.14], [26.05, 39.83, 0.06], [24.55, 38.85, 0.15], [23.45, 39.17, 0.06], [23.7, 39.12, 0.07], [23.5, 37.75, 0.06], [22.97, 36.25, 0.1], [27.6, 40.62, 0.08], [29.1, 40.87, 0.03]];
const RIVERS = [
  [[15, 48.2], [15.6, 48.41], [16.37, 48.21], [17.11, 48.14], [17.63, 47.73], [18.12, 47.75], [18.74, 47.79], [19.13, 47.78], [19.04, 47.5], [18.93, 46.96], [18.86, 46.62], [18.95, 46.18], [18.68, 45.99], [19, 45.35], [19.86, 45.25], [20.46, 44.82], [20.93, 44.66], [21.6, 44.65], [22, 44.6], [22.4, 44.72], [22.66, 44.63], [22.88, 43.99], [23.24, 43.82], [24, 43.72], [24.9, 43.7], [25.35, 43.62], [25.95, 43.85], [27.27, 44.12], [27.95, 44.69], [27.97, 45.27], [28.03, 45.43], [28.8, 45.18], [29.65, 45.16]],
  [[15, 45.9], [15.98, 45.8], [16.37, 45.48], [17, 45.25], [18, 45.15], [18.7, 44.95], [19.4, 44.85], [20.46, 44.82]],
  [[15, 46.55], [15.65, 46.55], [16.34, 46.31], [17, 46.1], [17.6, 45.95], [18.7, 45.56], [18.95, 45.55]],
  [[22.2, 48.4], [21.4, 48.12], [20.9, 47.6], [20.2, 47.17], [20.15, 46.7], [20.15, 46.25], [20.3, 45.2], [20.35, 45.17]],
  [[22, 42.6], [21.9, 43.32], [21.4, 43.7], [21.2, 44.3], [21, 44.7]],
  [[23.6, 42.25], [24.3, 42.2], [24.75, 42.15], [25.3, 42.05], [26.2, 41.75], [26.56, 41.68], [26.35, 41.2], [26.05, 40.75]],
  [[41.3, 39.9], [39.8, 39.75], [39, 39.6], [38.6, 39], [38.3, 38.55], [38, 37.4], [37.95, 37.02], [38, 36.82], [38.4, 36], [39, 35.95], [40.14, 35.33], [40.92, 34.45], [41.95, 34.37], [42.83, 33.63], [43.3, 33.42], [43.78, 33.35], [44.3, 32.6], [44.4, 32.03]],
  [[39.8, 38.4], [40.23, 37.91], [41, 37.6], [41.41, 37.71], [42.19, 37.33], [43.13, 36.34], [43.3, 35.5], [43.68, 34.6], [43.87, 34.2], [44.36, 33.31], [45.2, 32.9], [45.83, 32.5], [46.3, 32]],
  [[38.2, 39.8], [37.02, 39.75], [35.9, 39.1], [34.7, 38.95], [33.9, 39.4], [33.5, 40.2], [34, 41], [35, 41.3], [35.95, 41.73]],
  [[31, 39.5], [30.4, 40], [30.4, 40.7], [30.4, 41.12]],
  [[32, 49], [33.5, 48.6], [35, 48.45], [35.15, 47.85], [34.4, 47.57], [33.3, 46.9], [32.6, 46.63], [32, 46.55]],
  [[27.3, 49], [28.5, 48.3], [29.5, 47.3], [30, 46.8], [30.3, 46.25]],
  [[43.5, 48.7], [42.1, 47.65], [40.8, 47.4], [39.72, 47.23], [39.3, 47.12]],
  [[44.3, 49], [44.5, 48.7], [45.5, 48], [46.5, 47], [47, 46.6]],
  [[25.3, 47.8], [26.2, 47.3], [27, 46.6], [27.8, 45.9], [28.1, 45.5]]
];
const MOUNTAINS = [
  [[19, 49.1], [21, 49.2], [23.5, 48.3], [25, 47.6], [25.5, 46.5], [26, 45.6], [25, 45.35], [23.5, 45.35], [22.5, 45]],
  [[22.5, 43.5], [23.5, 42.95], [25, 42.75], [26.5, 42.75], [27.6, 42.8]],
  [[23.6, 41.65], [24.6, 41.5], [25.5, 41.4]],
  [[16, 44.8], [17, 44.2], [18, 43.6], [19, 42.9], [20, 42.3]],
  [[20.8, 40.6], [21.2, 39.8], [21.6, 38.9]],
  [[29.5, 37.2], [31, 37.4], [32.5, 37], [34, 37.3], [35.5, 37.6], [37, 38], [38.5, 38.3], [40, 38.6], [41.5, 38.7]],
  [[32, 41.15], [35, 40.85], [37.5, 40.6], [40, 40.55], [41.6, 40.85]],
  [[37.5, 44.4], [40, 43.6], [42.5, 42.9], [44.5, 42.6], [46.5, 41.9]],
  [[44.6, 37.4], [45.6, 36], [46.5, 34.6], [46.9, 33.3]],
  [[15, 47.1], [16, 47.35]],
  [[15.6, 41.2], [16.2, 39.8]],
  [[35.9, 35.4], [36.1, 34.3], [35.9, 33.4]]
];
export const CITY = {
  'İstanbul': [28.97, 41.01], 'Edirne': [26.56, 41.68], 'Filibe': [24.75, 42.15], 'Sofya': [23.32, 42.7], 'Niş': [21.9, 43.32], 'Belgrad': [20.46, 44.82], 'Petervaradin': [19.86, 45.25], 'Mohaç': [18.68, 45.99], 'Budin': [19.04, 47.5], 'Györ': [17.63, 47.68], 'Viyana': [16.37, 48.21],
  'Gelibolu': [26.67, 40.41], 'Sakız': [26.13, 38.37], 'Marmaris': [28.27, 36.85], 'Rodos': [28.22, 36.43], 'Konya': [32.48, 37.87], 'Sivas': [37.02, 39.75], 'Erzurum': [41.27, 39.9], 'Tebriz': [46.29, 38.08], 'Bağdat': [44.36, 33.31]
};
const EXTRA = { 'Bursa': [29.06, 40.18], 'İzmir': [27.14, 38.42], 'Ankara': [32.86, 39.93], 'Trabzon': [39.72, 41.0], 'Kayseri': [35.49, 38.73], 'Halep': [37.16, 36.2], 'Şam': [36.29, 33.51], 'Selanik': [22.94, 40.64], 'Atina': [23.73, 37.98], 'Kefe': [35.38, 45.03], 'Akkerman': [30.35, 46.2], 'Bükreş': [26.1, 44.43], 'Saraybosna': [18.41, 43.86], 'Ragusa': [18.09, 42.65], 'Diyarbekir': [40.23, 37.91], 'Musul': [43.13, 36.34], 'Antalya': [30.7, 36.88], 'Sinop': [35.15, 42.03] };
const LABEL_SIDE = { 'Petervaradin': 'l', 'Sakız': 'l', 'Rodos': 'b', 'Marmaris': 't', 'Gelibolu': 'l', 'Györ': 't', 'Viyana': 't', 'Budin': 'r', 'Mohaç': 'l', 'Filibe': 'b', 'Niş': 'r', 'Bursa': 'b', 'Selanik': 'b', 'Ragusa': 'l', 'Kefe': 'b', 'İstanbul': 't', 'Edirne': 't', 'Bükreş': 't', 'Halep': 'r', 'Şam': 'r' };
const REGIONS = [['RUMELİ', 23.4, 41.75, 0], ['ANADOLU', 31.8, 39.3, 0], ['MACARİSTAN', 20.6, 46.9, 0], ['BOSNA', 17.9, 44.3, 0], ['SIRP', 21, 43.95, 0], ['EFLAK', 25.4, 44.45, 0], ['BOĞDAN', 27.2, 47.1, 0], ['ERDEL', 23.8, 46.4, 0], ['KIRIM', 34.4, 45.32, 0], ['ŞAM', 37.4, 34.6, 0], ['IRAK-I ARAP', 42.6, 34.3, -0.3], ['ACEM', 45.8, 35.6, 0], ['GÜRCİSTAN', 43.3, 42.1, 0], ['KARAMAN', 33.8, 37.55, 0], ['MORA', 22.25, 37.45, 0], ['NEMÇE', 16.2, 48.55, 0]];
const SEAS = [['Bahr-i Sefîd', 20.5, 34.6, 0], ['Adalar Denizi', 25.15, 38.95, -1.15], ['Karadeniz', 34, 43.4, 0], ['Venedik Körfezi', 17.4, 42.35, -0.62]];

// Routes: city names are stages, plain points are the road between them.
const ROUTES = {
  belgrad: ['İstanbul', [28.2, 41.25], 'Edirne', 'Filibe', 'Sofya', [22.6, 42.95], 'Niş', [21.3, 43.9], [21, 44.4], 'Belgrad'],
  rodos: ['İstanbul', [28.3, 40.85], [27.4, 40.7], 'Gelibolu', [26.4, 40.15], [26.05, 39.9], [25.75, 39.45], [25.95, 38.8], 'Sakız', [26.3, 38.05], [26.45, 37.6], [26.85, 37.1], [27.4, 36.55], [27.9, 36.55], 'Marmaris', [28.4, 36.62], 'Rodos'],
  mohac: ['İstanbul', [28.2, 41.25], 'Edirne', [24.75, 42.15], 'Sofya', [21.9, 43.32], [21.2, 44.2], 'Belgrad', 'Petervaradin', [19.1, 45.7], 'Mohaç'],
  viyana: ['İstanbul', [28.2, 41.25], 'Edirne', [24.75, 42.15], [23.32, 42.7], [21.9, 43.32], [21.2, 44.2], 'Belgrad', [19.86, 45.25], 'Mohaç', [18.9, 46.6], 'Budin', [18.4, 47.75], 'Györ', [17.1, 48.05], 'Viyana'],
  bagdat: ['İstanbul', [29.9, 40.75], [30.5, 39.8], [31.4, 38.6], 'Konya', [35.49, 38.73], 'Sivas', [39.5, 39.75], 'Erzurum', [43, 39.3], [44.8, 38.4], 'Tebriz', [46.2, 36.6], [45.6, 35.2], [45, 34.2], 'Bağdat']
};

// ---------- The parchment ----------
function drawMap(size) {
  const CW = size, CH = Math.round(size * MH / MW);
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const g = c.getContext('2d'), r = rand(1520), u = CW / 2048;
  const px = lon => (lon - LON0) / (LON1 - LON0) * CW, py = lat => (LAT1 - lat) / (LAT1 - LAT0) * CH;
  const path = (pts, close = true) => { g.beginPath(); pts.forEach(([lo, la], i) => (i ? g.lineTo(px(lo), py(la)) : g.moveTo(px(lo), py(la)))); if (close) g.closePath(); };
  // Paper and its stains.
  g.fillStyle = '#e8d6ae'; g.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 60; i++) { const x = r() * CW, y = r() * CH, s = (40 + r() * 220) * u, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${150 + r() * 40},${110 + r() * 30},${60},${0.05 + r() * 0.06})`); gr.addColorStop(1, 'rgba(150,110,60,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); }
  g.strokeStyle = 'rgba(120,90,50,0.07)'; g.lineWidth = 1 * u;
  for (let i = 0; i < 2600; i++) { const x = r() * CW, y = r() * CH, a = r() * 6.28, l = (3 + r() * 9) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  // Seas with engraved ripples along the coasts.
  const seas = [MED, BLACK, MARMARA, ...LAKES];
  g.save();
  g.beginPath();
  for (const s of seas) { s.forEach(([lo, la], i) => (i ? g.lineTo(px(lo), py(la)) : g.moveTo(px(lo), py(la)))); g.closePath(); }
  g.fillStyle = '#c3cdb9'; g.fill();
  g.clip();
  const landPath = () => { g.beginPath(); for (const L of LANDS) { L.forEach(([lo, la], i) => (i ? g.lineTo(px(lo), py(la)) : g.moveTo(px(lo), py(la)))); g.closePath(); } };
  for (const [w, a] of [[34, 0.07], [22, 0.1], [12, 0.14]]) {
    g.lineWidth = w * u; g.strokeStyle = `rgba(70,100,110,${a})`; g.lineJoin = 'round';
    for (const s of seas) { path(s); g.stroke(); }
    landPath(); g.stroke();
  }
  g.restore();
  // Islands and Italy on top of the sea.
  landPath(); g.fillStyle = '#e6d4aa'; g.fill();
  for (const [lo, la, rr] of ISLETS) { g.beginPath(); g.ellipse(px(lo), py(la), rr * CW / 32 * COSL, rr * CH / 17 * 0.8, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#6b5233'; g.lineWidth = 1.2 * u; g.stroke(); }
  // Coastlines.
  g.strokeStyle = '#5e4628'; g.lineWidth = 2.2 * u; g.lineJoin = 'round';
  for (const s of seas) { path(s); g.stroke(); }
  landPath(); g.stroke();
  // The straits.
  g.strokeStyle = '#8fa6a6'; g.lineCap = 'round';
  for (const [pts, w] of [[[[29, 41], [29.05, 41.08], [29.06, 41.15], [29.1, 41.22]], 5], [[[26.67, 40.41], [26.55, 40.3], [26.4, 40.15], [26.2, 40.03]], 6]]) { path(pts, false); g.lineWidth = w * u; g.stroke(); }
  // Rivers.
  g.strokeStyle = 'rgba(80,115,130,0.85)'; g.lineWidth = 2.6 * u;
  for (const rv of RIVERS) { path(rv, false); g.stroke(); }
  // Mountains: little shaded peaks along the ranges.
  for (const range of MOUNTAINS) {
    for (let i = 0; i < range.length - 1; i++) {
      const [a0, b0] = range[i], [a1, b1] = range[i + 1];
      const x0 = px(a0), y0 = py(b0), x1 = px(a1), y1 = py(b1), d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / (26 * u)));
      for (let k = 0; k < n; k++) {
        const t = (k + r() * 0.6) / n, x = x0 + (x1 - x0) * t + (r() - 0.5) * 10 * u, y = y0 + (y1 - y0) * t + (r() - 0.5) * 10 * u, h = (13 + r() * 9) * u, w = h * 0.95;
        g.beginPath(); g.moveTo(x - w, y); g.lineTo(x, y - h); g.lineTo(x + w, y); g.closePath(); g.fillStyle = '#e2cc9c'; g.fill();
        g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x + w * 0.2, y); g.closePath(); g.fillStyle = 'rgba(110,80,45,0.45)'; g.fill();
        g.beginPath(); g.moveTo(x - w, y); g.lineTo(x, y - h); g.lineTo(x + w, y); g.strokeStyle = '#6b5233'; g.lineWidth = 1.3 * u; g.stroke();
      }
    }
  }
  // Region and sea names.
  const spaced = (text, x, y, size, color, rot = 0, italic = false, spacing = 0.22) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.font = `${italic ? 'italic ' : ''}600 ${size * u}px Cormorant, Georgia, serif`; g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle';
    const chars = [...text], widths = chars.map(ch => g.measureText(ch).width), total = widths.reduce((a, b) => a + b, 0) + spacing * size * u * (chars.length - 1);
    let cx = -total / 2;
    chars.forEach((ch, i) => { g.fillText(ch, cx, 0); cx += widths[i] + spacing * size * u; });
    g.restore();
  };
  for (const [name, lo, la, rot] of REGIONS) spaced(name, px(lo), py(la), 30, 'rgba(110,70,40,0.55)', rot, false, 0.3);
  for (const [name, lo, la, rot] of SEAS) spaced(name, px(lo), py(la), 38, 'rgba(50,80,95,0.62)', rot, true, 0.12);
  // Cities.
  const city = (name, [lo, la], major) => {
    const x = px(lo), y = py(la), s = major ? 7 : 5;
    g.beginPath(); g.arc(x, y, s * u, 0, Math.PI * 2); g.fillStyle = major ? '#8f1d26' : '#5e4628'; g.fill();
    g.lineWidth = 1.6 * u; g.strokeStyle = '#f1e3c0'; g.stroke();
    const side = LABEL_SIDE[name] || 'r', fs = (major ? 27 : 22) * u;
    g.font = `${major ? 700 : 600} ${fs}px Cormorant, Georgia, serif`; g.textBaseline = 'middle';
    const w = g.measureText(name).width;
    const tx = side === 'l' ? x - w - 11 * u : side === 'r' ? x + 11 * u : x - w / 2, ty = side === 't' ? y - 18 * u : side === 'b' ? y + 19 * u : y;
    g.lineWidth = 5 * u; g.strokeStyle = 'rgba(232,214,174,0.9)'; g.textAlign = 'left'; g.strokeText(name, tx, ty);
    g.fillStyle = major ? '#3b2412' : '#5a4228'; g.fillText(name, tx, ty);
  };
  for (const [n, p] of Object.entries(EXTRA)) city(n, p, false);
  for (const [n, p] of Object.entries(CITY)) city(n, p, true);
  // Compass rose.
  { const x = px(44.6), y = py(46.6), R = 78 * u;
    g.save(); g.translate(x, y);
    g.beginPath(); g.arc(0, 0, R * 0.82, 0, Math.PI * 2); g.strokeStyle = '#6b5233'; g.lineWidth = 1.5 * u; g.stroke();
    g.beginPath(); g.arc(0, 0, R * 0.74, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, len = i % 4 === 0 ? R : i % 2 ? R * 0.42 : R * 0.62, w = i % 4 === 0 ? R * 0.13 : R * 0.08;
      for (const side of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * len, -Math.cos(a) * len); g.lineTo(Math.sin(a + side * 0.5) * w, -Math.cos(a + side * 0.5) * w); g.closePath(); g.fillStyle = side < 0 ? (i % 4 === 0 ? '#8f1d26' : '#6b5233') : '#efe0bb'; g.fill(); g.strokeStyle = '#4e3a22'; g.lineWidth = 0.8 * u; g.stroke(); }
    }
    g.font = `700 ${24 * u}px Cormorant, Georgia, serif`; g.fillStyle = '#4e3a22'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Şimal', 0, -R - 16 * u); g.fillText('Cenub', 0, R + 16 * u);
    g.restore(); }
  // Title cartouche.
  { const x = px(15.7), y = py(33.95), w = 330 * u, h = 108 * u;
    g.fillStyle = 'rgba(240,226,190,0.92)'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#6b5233'; g.lineWidth = 3 * u; g.strokeRect(x, y, w, h); g.lineWidth = 1 * u; g.strokeRect(x + 7 * u, y + 7 * u, w - 14 * u, h - 14 * u);
    g.fillStyle = '#8f1d26'; g.font = `700 ${34 * u}px Cormorant, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Sefer Haritası', x + w / 2, y + h * 0.4);
    g.fillStyle = '#5a4228'; g.font = `italic 600 ${21 * u}px Cormorant, Georgia, serif`; g.fillText('Memâlik-i Mahrûse ve serhadleri', x + w / 2, y + h * 0.72); }
  // Frame with degree bars.
  g.strokeStyle = '#4e3a22'; g.lineWidth = 6 * u; g.strokeRect(9 * u, 9 * u, CW - 18 * u, CH - 18 * u);
  g.lineWidth = 1.4 * u; g.strokeRect(22 * u, 22 * u, CW - 44 * u, CH - 44 * u);
  for (let lo = LON0; lo < LON1; lo++) { g.fillStyle = lo % 2 ? '#4e3a22' : '#efe0bb'; g.fillRect(px(lo), 10 * u, px(lo + 1) - px(lo), 11 * u); g.fillRect(px(lo), CH - 21 * u, px(lo + 1) - px(lo), 11 * u); }
  for (let la = LAT0; la < LAT1; la++) { g.fillStyle = la % 2 ? '#4e3a22' : '#efe0bb'; g.fillRect(10 * u, py(la + 1), 11 * u, py(la) - py(la + 1)); g.fillRect(CW - 21 * u, py(la + 1), 11 * u, py(la) - py(la + 1)); }
  // Darkened, worn edges.
  const v = g.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * 0.42, CW / 2, CH / 2, Math.max(CW, CH) * 0.72);
  v.addColorStop(0, 'rgba(90,60,30,0)'); v.addColorStop(1, 'rgba(90,60,30,0.38)');
  g.fillStyle = v; g.fillRect(0, 0, CW, CH);
  return c;
}

// ---------- Tokens ----------
function armyToken() {
  const b = new Builder();
  b.cyl(0, 0, 0, 3.4, 0.5, '#d8b35a', 18).cyl(0, 0.3, 0, 3.15, 0.7, '#9e1f2b', 18);
  b.cyl(0.6, 1, 0.4, 1.7, 1.5, '#f1e8d6', 12).cone(0.6, 2.5, 0.4, 2.1, 2.0, '#b3262f', 12).cyl(0.6, 2.45, 0.4, 2.08, 0.25, '#d8b35a', 12);
  b.cyl(-1.6, 1, -0.9, 0.12, 7.6, '#5a4030', 5).sphere(-1.6, 8.75, -0.9, 0.42, '#d8b35a', 6, 4).cone(-1.6, 5.8, -0.9, 0.7, 2.6, '#2a2420', 6);
  b.box(-0.1, 6.8, -0.9, 2.8, 1.8, 0.12, '#b3262f').add(shapes.sphere(8, 4), 0.1, 7.7, -0.82, 0.5, 0.5, 0.08, '#f4ecd8').add(shapes.sphere(8, 4), 0.25, 7.72, -0.8, 0.42, 0.42, 0.09, '#b3262f');
  return b;
}
function istanbulToken() {
  const b = new Builder();
  b.cyl(0, 0, 0, 2.6, 0.5, '#d8b35a', 16).box(0, 0.5, 0, 3, 1.2, 3, '#efe7d6').dome(0, 1.7, 0, 1.4, '#a0abb6', 1.2, 12, 4).alem(0, 2.85, 0, 0.6);
  for (const x of [-1.9, 1.9]) b.cyl(x, 0.5, 0, 0.22, 3.6, '#efe7d6', 6).cone(x, 4.1, 0, 0.28, 1.1, '#a0abb6', 6);
  return b;
}
function pinToken() { return new Builder().cyl(0, 0, 0, 1.15, 0.5, '#5a4030', 10).cyl(0, 0.5, 0, 0.55, 1.1, '#6b4a31', 8).sphere(0, 1.75, 0, 0.62, '#d8b35a', 8, 6); }
function castleToken(color) {
  const b = new Builder();
  b.cyl(0, 0, 0, 3.2, 0.5, '#5a4030', 16).box(0, 0.5, 0, 4.2, 2.2, 4.2, '#bfb29a');
  for (const [x, z] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) b.cyl(x, 0.5, z, 0.85, 3.2, '#b3a68e', 8).cone(x, 3.7, z, 1.0, 1.4, '#9a4a3a', 8);
  b.cyl(0, 2.7, 0, 0.1, 4, '#5a4030', 5).box(0.8, 5.6, 0, 1.6, 1.0, 0.1, color);
  return b;
}
function campToken(color) {
  const b = new Builder();
  b.cyl(0, 0, 0, 3.2, 0.5, '#5a4030', 16);
  for (const [x, z] of [[-1.3, -0.8], [1.2, 0.9], [1.1, -1.4]]) b.cyl(x, 0.5, z, 1.0, 0.9, '#e8e0d0', 9).cone(x, 1.4, z, 1.2, 1.3, color, 9);
  b.cyl(-0.8, 0.5, 1.3, 0.1, 5, '#5a4030', 5).box(0.2, 4.5, 1.3, 2.0, 1.2, 0.1, color);
  return b;
}
function flagToken() { return new Builder().cyl(0, 0, 0, 0.09, 3.6, '#5a4030', 5).box(0.75, 2.9, 0, 1.5, 0.95, 0.08, '#b3262f').sphere(0, 3.65, 0, 0.18, '#d8b35a', 6, 4); }

export class WarTable {
  constructor(engine) {
    this.engine = engine;
    this.scene = new THREE.Scene();
    this.on = false;
    this.t = 0;
    this.tokenPos = new THREE.Vector3(); this.camPos = new THREE.Vector3();
    engine.add(dt => this.update(dt));
  }
  async build() {
    if (this.built) return;
    try { await Promise.race([Promise.all([document.fonts.load('600 40px Cormorant', 'İŞĞÜÖÇışğüöç'), document.fonts.load('italic 600 40px Cormorant', 'İŞĞÜÖÇışğüöç'), document.fonts.load('700 40px Cormorant', 'İŞĞÜÖÇışğüöç')]), new Promise(r => setTimeout(r, 1500))]); } catch { /* fonts are optional */ }
    const S = this.scene, low = this.engine.quality === 'low';
    S.background = new THREE.Color('#120d09');
    S.fog = new THREE.Fog('#120d09', 260, 620);
    const tex = new THREE.CanvasTexture(drawMap(low ? 1400 : 2048));
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, this.engine.renderer.capabilities.getMaxAnisotropy());
    // The parchment, slightly curled at its edges.
    const pg = new THREE.PlaneGeometry(MW, MH, 48, 34).rotateX(-Math.PI / 2);
    const pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) pp.setY(i, paperY(pp.getX(i), pp.getZ(i)));
    pg.computeVertexNormals();
    const paper = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: tex }));
    paper.receiveShadow = true;
    // The campaign table: dark planks with a carved rim.
    const T = new Builder(), tw = MW + 90, td = MH + 80;
    for (let i = 0; i < 9; i++) { const z = -td / 2 + (i + 0.5) * td / 9; T.box(0, -7, z, tw, 7, td / 9 - 0.5, ['#4a3222', '#432d1f', '#503626'][i % 3]); }
    T.box(0, -7.6, 0, tw - 1, 7, td - 1, '#2a1c12');
    for (const s of [-1, 1]) { T.box(0, -7, s * (td / 2 + 2.5), tw + 10, 9.5, 5, '#3a281a'); T.box(s * (tw / 2 + 2.5), -7, 0, 5, 9.5, td + 10, '#3a281a'); }
    // Inkwell, quill, coins and candles.
    const ix = -MW / 2 - 22, iz = MH / 2 - 8;
    T.cyl(ix, 0, iz, 4, 4.5, '#1d2430', 14).cyl(ix, 4.5, iz, 2.2, 1, '#d8b35a', 12).cyl(ix, 5.5, iz, 1.3, 0.6, '#0b0d10', 10);
    T.add(shapes.cone(6), ix + 3, 5.2, iz - 1, 0.25, 20, 0.25, '#efe6d2', 0, 1.1, 0.7);
    for (let i = 0; i < 7; i++) T.cyl(MW / 2 + 16 + (i % 3) * 3.2, i * 0.45, MH / 2 - 14 + Math.floor(i / 3) * 3, 1.5, 0.42, '#d8b35a', 14);
    this.candles = [];
    for (const [cx, cz] of [[-MW / 2 - 24, -MH / 2 + 4], [MW / 2 + 24, -MH / 2 + 10]]) {
      T.cyl(cx, 0, cz, 4.2, 1.2, '#a8823e', 14).cyl(cx, 1.2, cz, 1.6, 15, '#efe6cf', 12);
      const L = new THREE.PointLight('#ffb35a', 2600, 260, 1.6); L.position.set(cx, 20, cz); S.add(L);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6).scale(0.8, 1.9, 0.8), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false }));
      flame.position.set(cx, 17.8, cz); S.add(flame);
      this.candles.push({ L, flame, ph: Math.random() * 10 });
    }
    const table = T.mesh(lit()); table.receiveShadow = true; table.castShadow = true;
    S.add(paper, table);
    // Light: a warm lamp from the upper left and the candles.
    S.add(new THREE.HemisphereLight('#ffeacc', '#2a1a10', 0.75));
    const key = new THREE.DirectionalLight('#ffe0b0', 2.1);
    key.position.set(-90, 220, 120); key.target.position.set(0, 0, 0);
    key.castShadow = this.engine.renderer.shadowMap.enabled;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -180, right: 180, top: 140, bottom: -140, near: 50, far: 500 });
    key.shadow.bias = -0.0008; key.shadow.normalBias = 0.3;
    S.add(key, key.target);
    // Tokens.
    this.army = armyToken().mesh(lit()); this.army.castShadow = true; this.army.scale.setScalar(1.45);
    S.add(this.army);
    this.ist = istanbulToken().mesh(lit()); this.ist.castShadow = true;
    this.ist.position.set(mx(CITY['İstanbul'][0]), 0.35, mz(CITY['İstanbul'][1]));
    S.add(this.ist);
    this.dyn = new THREE.Group(); S.add(this.dyn);
    this.built = true;
  }
  route(id) {
    const pts = [], stages = [];
    for (const p of ROUTES[id]) { const [lo, la] = typeof p === 'string' ? CITY[p] : p; if (typeof p === 'string') stages.push(pts.length); pts.push(new THREE.Vector3(mx(lo), 0, mz(la))); }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    return { pts, cum, stages: stages.map(i => cum[i]), total: cum.at(-1) };
  }
  at(d, out) {
    const R = this.R; d = clamp(d, 0, R.total);
    let i = 1; while (i < R.cum.length - 1 && R.cum[i] < d) i++;
    const a = R.pts[i - 1], b = R.pts[i], t = (d - R.cum[i - 1]) / Math.max(1e-6, R.cum[i] - R.cum[i - 1]);
    out.lerpVectors(a, b, t); out.y = paperY(out.x, out.z);
    return out;
  }
  // A red dashed road, and a solid line over the distance already marched.
  ribbon(from, to, dash, width, color, lift) {
    const pos = [], A = new THREE.Vector3(), B = new THREE.Vector3(), step = 0.7;
    for (let d = from; d < to - 1e-3; d += step) {
      if (dash && Math.floor(d / 2.2) % 2) continue;
      this.at(d, A); this.at(Math.min(to, d + step), B);
      const dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * width / 2, nz = dx / l * width / 2, y = Math.max(A.y, B.y) + lift;
      pos.push(A.x + nx, y, A.z + nz, B.x + nx, y, B.z + nz, B.x - nx, y, B.z - nz, A.x + nx, y, A.z + nz, B.x - nx, y, B.z - nz, A.x - nx, y, A.z - nz);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false }));
  }
  async show(id, { step = 0, conquests = [] } = {}) {
    await this.build();
    for (const o of [...this.dyn.children]) { this.dyn.remove(o); o.geometry?.dispose(); }
    this.R = this.route(id);
    const t = TARGETS[id];
    this.dyn.add(this.ribbon(0, this.R.total, true, 0.9, '#8f1d26', 0.12));
    this.done = this.ribbon(0, this.R.total, false, 1.25, '#b3262f', 0.18);
    this.dyn.add(this.done);
    const V = new THREE.Vector3();
    this.R.stages.forEach((d, i) => {
      if (i === 0) return;
      const last = i === this.R.stages.length - 1;
      const m = (last ? (t.kind === 'siege' ? castleToken(t.color) : campToken(t.color)) : pinToken()).mesh(lit());
      this.at(d, V); m.position.copy(V); m.castShadow = true;
      if (last) { m.scale.setScalar(1.25); this.goal = m; }
      this.dyn.add(m);
    });
    for (const c of conquests) { const p = CITY[TARGETS[c]?.name]; if (!p) continue; const f = flagToken().mesh(lit()); f.position.set(mx(p[0]) + 2.5, 0.4, mz(p[1]) - 1.5); f.castShadow = true; this.dyn.add(f); }
    this.t = this.R.stages[clamp(step, 0, this.R.stages.length - 1)];
    this.place();
    this.on = true;
    const R = this.R, a = R.pts[0], b = R.pts.at(-1);
    const mid = new THREE.Vector3((a.x + b.x) / 2, 0, (a.z + b.z) / 2), span = Math.max(Math.abs(a.x - b.x) * 1.1, Math.abs(a.z - b.z) * 1.6);
    const portrait = innerHeight > innerWidth;
    this.engine.pushView(this.scene, r => {
      r.bounds = { minX: -MW / 2, maxX: MW / 2, minZ: -MH / 2, maxZ: MH / 2, minD: 30, maxD: 300, minP: 0.5, maxP: 1.4 };
      r.groundAt = () => 0;
      r.set(mid, clamp(span * (portrait ? 2.2 : 1.3), 120, 300), 0, 1.25, true);
      r.set(this.camPos, portrait ? 170 : 110, 0, 1.18);
      r.touched = 0;
    });
    setTimeout(() => { if (this.on) this.engine.rig.follow = () => this.camPos; }, 900);
  }
  place() {
    this.at(this.t, this.tokenPos);
    const hop = this.anim ? Math.abs(Math.sin(this.t * 0.55)) * 1.6 : 0;
    this.army.position.set(this.tokenPos.x, this.tokenPos.y + hop, this.tokenPos.z);
    // Keep the token in the upper half of the screen, above the incident cards.
    this.camPos.set(this.tokenPos.x, 0, this.tokenPos.z + (innerHeight > innerWidth ? 26 : 8));
    // The solid line covers the road already marched.
    const quads = Math.floor(this.t / 0.7);
    this.done.geometry.setDrawRange(0, quads * 6);
  }
  moveTo(i) {
    const to = this.R.stages[clamp(i, 0, this.R.stages.length - 1)];
    if (Math.abs(to - this.t) < 0.01) return Promise.resolve();
    return new Promise(res => { this.anim = { from: this.t, to, k: 0, dur: 1.2 + Math.abs(to - this.t) / 55, res }; });
  }
  hide() {
    if (!this.on) return;
    this.on = false;
    if (this.anim) { this.anim.res(); this.anim = null; }
    this.engine.popView();
  }
  update(dt) {
    if (!this.on) return;
    const a = this.anim;
    if (a) {
      a.k = Math.min(1, a.k + dt / a.dur);
      const e = a.k < 0.5 ? 2 * a.k * a.k : 1 - (-2 * a.k + 2) ** 2 / 2;
      this.t = a.from + (a.to - a.from) * e;
      if (a.k >= 1) { this.anim = null; a.res(); }
    }
    this.place();
    const r = this.engine.rig;
    if (!r.follow && performance.now() - r.touched > 4500) r.follow = () => this.camPos;
    const time = this.engine.time;
    for (const c of this.candles) { const f = 0.85 + Math.sin(time * 9 + c.ph) * 0.06 + Math.sin(time * 23 + c.ph * 2) * 0.05; c.L.intensity = 2600 * f; c.flame.scale.y = 0.9 + f * 0.2; }
    if (this.goal) this.goal.rotation.y = Math.sin(time * 0.6) * 0.15;
  }
}
