// Entry point. The city and the game are built behind the loading screen; then the title flies over
// İstanbul while the streets go on living, until the player picks a new game or carries on.
import { Engine, QUALITY, defaultQuality } from './world/engine.js';
import { OpenWorld } from './world/openworld.js';
import { Game } from './game/game.js';
import { Sound } from './ui/audio.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SETTINGS = 'hanedan.ow.settings';
const settings = (() => { try { return JSON.parse(localStorage.getItem(SETTINGS) || '{}') || {}; } catch { return {}; } })();
const saveSettings = () => { try { localStorage.setItem(SETTINGS, JSON.stringify(settings)); } catch { /* private browsing */ } };
const quality = ['low', 'medium', 'high'].includes(params.get('q')) ? params.get('q') : settings.quality || defaultQuality();
const QNAMES = { low: 'Düşük', medium: 'Orta', high: 'Yüksek' };

// Slow camera moves over the city for the title, each at its own hour. Heights are above the ground.
const SHOTS = [
  { pos: [12, 5, 56], pos2: [2, 7, 46], look: [-66, 24, -14], look2: [-66, 27, -14], hour: 6.6 },
  { pos: [-104, 7, -468], pos2: [-124, 8, -476], look: [-66, 34, -760], look2: [-66, 36, -760], hour: 18.6 },
  { pos: [-234, 2.6, -385], pos2: [-252, 2.6, -387], look: [-330, 1.6, -392], look2: [-340, 1.6, -392], hour: 7.4 },
  { pos: [138, 2.2, -36], pos2: [150, 2.4, -44], look: [182, 18, -96], look2: [182, 20, -96], hour: 16.8 },
  { pos: [-476, 2.6, -97.6], pos2: [-494, 2.6, -98], look: [-560, 2.2, -98.4], look2: [-570, 2.2, -98.4], hour: 11.5 }
];
const TIPS = [
  'Sol başparmağınla yürü, sağ tarafta sürükleyerek etrafına bak.',
  'Atını ıslıkla çağır: at nalı düğmesi ya da H tuşu.',
  'Haritaya dokunup bir hedef koy; mini haritada yol altın çizgiyle görünür.',
  'Halka kılıç vurursan bekçiler fenerlerini yakar. Gözden kaybol, peşini bıraksınlar.',
  'Lale soğanları şehrin dar sokaklarına saklanmış. On ikisini de bul.',
  'Çeşmelerden su içmek yaralarını sarar.',
  'Terzide kılık değiştir; kimse padişahı tanımasın.'
];

const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
function progress(k, text) {
  $('loadBar').style.transform = `scaleX(${k})`;
  if (text) $('loadStep').textContent = text;
}
function fail(text) {
  $('loadStep').textContent = text;
  $('loading').classList.add('error');
}

async function boot() {
  let tip = Math.floor(Math.random() * TIPS.length);
  $('loadTip').textContent = TIPS[tip];
  const tipTimer = setInterval(() => { tip = (tip + 1) % TIPS.length; $('loadTip').textContent = TIPS[tip]; }, 4200);
  await nextFrame();
  let engine;
  try { engine = new Engine($('view'), quality); }
  catch { clearInterval(tipTimer); return fail('Bu cihazda 3B çizim (WebGL) açılamadı. Tarayıcını güncellemeyi dene.'); }
  const Q = QUALITY[quality];
  engine.onQualityDrop = q => { settings.quality = q; saveSettings(); };
  const t0 = performance.now();
  const world = new OpenWorld(engine, { quality, defer: true });
  let k = 0;
  progress(0.04, 'Arazi ve kıyılar');
  await nextFrame();
  for (const step of world.stages()) { k++; progress(0.08 + k * 0.11, step); await nextFrame(); }
  world.setDrawDistance(Q.draw); world.nearDist = Q.near;
  progress(0.82, 'Halk sokaklara çıkıyor');
  await nextFrame();
  const sound = new Sound();
  sound.setOn(settings.sound !== false);
  const game = new Game({ engine, world, sound, quality });
  // Compile the shaders before the first frame so the title does not stutter.
  progress(0.92, 'Işıklar yakılıyor');
  const fixed = params.has('shot') ? +params.get('shot') : -1;
  const shot = { i: fixed >= 0 ? fixed : Math.floor(Math.random() * SHOTS.length), t: fixed >= 0 ? +(params.get('st') || 3) : 0 };
  const focus = { x: 0, y: 0, z: 0 };
  placeShot(engine, game, shot, focus, 0);
  game.titleUpdate(0.016, focus);
  try { await engine.renderer.compileAsync(engine.scene, engine.camera); } catch { /* compiled on first draw instead */ }
  clearInterval(tipTimer);
  progress(1, '');

  engine.add(dt => {
    if (game.started) { game.update(dt); return; }
    if (fixed < 0) shot.t += dt;
    const len = 11;
    if (shot.t > len) { shot.i = (shot.i + 1) % SHOTS.length; shot.t = 0; }
    document.body.classList.toggle('dip', shot.t > len - 0.7 || shot.t < 0.15);
    placeShot(engine, game, shot, focus, dt);
    game.titleUpdate(dt, focus);
  });
  engine.start(engine.scene);
  window.__build = Math.round(performance.now() - t0);
  window.__times = world.times;
  if (params.has('debug')) Object.assign(window, { G: game, E: engine, W: world });
  showTitle(game, sound);
}

// Put the camera on the current title shot.
function placeShot(engine, game, shot, focus, dt) {
  const s = SHOTS[shot.i], e = Math.min(1, shot.t / 11), k = e * e * (3 - 2 * e) * 0.4 + e * 0.6;
  const W = game.world, lerp = (a, b) => { const x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k; return [x, Math.max(0, W.height(x, z)) + a[1] + (b[1] - a[1]) * k, z]; };
  const p = lerp(s.pos, s.pos2), l = lerp(s.look, s.look2), cam = engine.camera;
  cam.position.set(p[0], p[1], p[2]); cam.lookAt(l[0], l[1], l[2]);
  const fov = innerHeight > innerWidth ? 62 : 46;
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  focus.x = l[0] * 0.6 + p[0] * 0.4; focus.z = l[2] * 0.6 + p[2] * 0.4; focus.y = 0;
  if (shot.hourSet !== shot.i) { shot.hourSet = shot.i; game.setHour(s.hour); }
  void dt;
}

function showTitle(game, sound) {
  const title = $('title');
  $('loading').classList.add('done');
  setTimeout(() => { $('loading').hidden = true; }, 900);
  title.hidden = false;
  const cont = $('continueBtn'), fresh = $('newBtn');
  const has = Game.hasSave();
  cont.hidden = !has;
  if (has) {
    const S = game.state, done = S.story.done.length;
    cont.querySelector('small').textContent = `${done}/6 görev · ${S.money} akçe`;
  }
  const soundBtn = $('soundBtn'), qBtn = $('qualityBtn');
  const label = () => {
    soundBtn.textContent = sound.on ? 'Ses: Açık' : 'Ses: Kapalı';
    qBtn.textContent = `Görüntü: ${QNAMES[settings.quality || quality]}`;
  };
  label();
  soundBtn.onclick = () => { sound.unlock(); sound.setOn(!sound.on); settings.sound = sound.on; saveSettings(); label(); };
  qBtn.onclick = () => {
    const order = ['low', 'medium', 'high'], cur = settings.quality || quality;
    settings.quality = order[(order.indexOf(cur) + 1) % 3]; saveSettings(); label();
    qBtn.classList.add('note');
    $('titleNote').textContent = 'Görüntü ayarı yeniden yüklemede uygulanır.';
  };
  let confirmT = 0;
  const go = isNew => {
    sound.unlock();
    sound.play('drum');
    title.classList.add('out');
    document.body.classList.add('fade');
    setTimeout(() => {
      title.hidden = true;
      document.body.classList.remove('dip');
      game.begin(isNew);
      setTimeout(() => document.body.classList.remove('fade'), 120);
    }, 650);
  };
  fresh.onclick = () => {
    if (has && performance.now() - confirmT > 3500) {
      confirmT = performance.now();
      fresh.querySelector('span').textContent = 'Kayıt silinsin mi? Tekrar dokun';
      setTimeout(() => { fresh.querySelector('span').textContent = 'Yeni Oyun'; }, 3500);
      return;
    }
    go(true);
  };
  cont.onclick = () => go(false);
}

boot().catch(e => { console.error(e); fail('Bir şeyler ters gitti: ' + (e?.message || e)); });
