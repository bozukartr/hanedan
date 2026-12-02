// "Tebdil": the new sultan goes among his people in disguise to find who wants him dead.
// Each mission is an async script built from the runner's steps.
import { HIPPODROME } from '../world/landmarks.js';

const IB = { name: 'İbrahim', color: '#7ab8ff' }, SU = { name: 'Süleyman', color: '#f4ce6c' };
const say = (c, who, text, sec) => c.say(who.name || who, text, sec, who.color);
const wait = ms => new Promise(r => setTimeout(r, ms));
// Points of the hippodrome's track, in its own frame (x across, z along).
export function trackPoints() {
  const o = HIPPODROME, c = Math.cos(o.rot), s = Math.sin(o.rot);
  const at = (lx, lz) => [o.cx + lx * c + lz * s, o.cz - lx * s + lz * c];
  return [[-21, -95], [-21, -20], [-21, 60], [-14, 112], [0, 124], [14, 112], [21, 60], [21, -20], [21, -95], [12, -122], [0, -128], [-12, -122]].map(([x, z]) => at(x, z));
}


// Two laps around the spina against four sipahis; resolves with the riders when the player wins.
async function race(m, G, { intro } = {}) {
  const P = G.player, T = trackPoints();
  if (G.clock.hour < 8 || G.clock.hour > 18) G.setHour(15);
  const start = T[T.length - 1], s2 = T[0], yaw = Math.atan2(s2[0] - start[0], s2[1] - start[1]);
  const side = [Math.cos(yaw), -Math.sin(yaw)];
  m.horses = [];
  const riders = [0, 1, 2, 3].map(i => {
    const x = start[0] + side[0] * (i + 1) * 2.4, z = start[1] + side[1] * (i + 1) * 2.4;
    const h = G.horses.add({ x, z, yaw, coat: ['#3a2a22', '#8a5a3a', '#c9b49a', '#5a4636'][i], cloth: ['#2f4f86', '#8f2a2a', '#2f6b4f', '#c9a24a'][i] }); h.y = G.world.height(x, z); m.horses.push(h);
    const f = m.npc('sipahi', x, z, { colors: i === 0 ? { kaftan: '#c9a24a', torso: '#8f2a2a', sleeve: '#c9a24a' } : undefined, seed: 0.1 + i * 0.2 });
    f.mount = h.saddleM; f.anim.mode = 'ride';
    return { h, f, i, cp: 0, speed: 0, skill: [13.6, 12.6, 12.2, 11.8][i] };
  });
  await m.cutscene(async c => {
    G.callHorse(true);
    P.teleport(start[0] - side[0] * 2, start[1] - side[1] * 2, yaw);
    P.mount(G.myHorse); G.myHorse.x = P.x; G.myHorse.z = P.z; G.myHorse.yaw = yaw; G.myHorse.y = G.world.height(P.x, P.z);
    if (intro) await intro(c, riders[0], yaw);
    c.shot({ pos: [start[0] - Math.sin(yaw) * 9, 4, start[1] - Math.cos(yaw) * 9], look: [start[0] + Math.sin(yaw) * 10, 1.5, start[1] + Math.cos(yaw) * 10], fov: 50 });
    for (const n of ['Üç...', 'İki...', 'Bir...']) { G.hud.say('', n); G.sound?.play('drum'); await c.wait(0.8); }
    G.hud.say('', 'KOŞ!'); G.sound?.play('drum');
  });
  const laps = 2, total = T.length * laps;
  let pcp = 0;
  m.objective('Yarışı birinci bitir', T[0], `Tur 1/${laps}`);
  const result = await m.watch(dt => {
    const tgt = T[pcp % T.length];
    if (Math.hypot(P.x - tgt[0], P.z - tgt[1]) < 11) { pcp++; G.sound?.play('tick'); if (pcp >= total) return 'player'; const n = T[pcp % T.length]; G.goal = { x: n[0], z: n[1] }; G.hud.objective('Yarışı birinci bitir', `Tur ${Math.min(laps, Math.floor(pcp / T.length) + 1)}/${laps}`); }
    for (const r of riders) {
      const t = T[r.cp % T.length], dx = t[0] - r.h.x, dz = t[1] - r.h.z, d = Math.hypot(dx, dz);
      if (d < 8) { r.cp++; if (r.cp >= total) return 'rival' + r.i; }
      const behind = (pcp - r.cp) * 1.2, top = r.skill + Math.max(-1.5, Math.min(1.8, behind));
      r.speed += Math.max(-6 * dt, Math.min(3.2 * dt, top - r.speed));
      let dy = Math.atan2(dx, dz) - r.h.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      r.h.yaw += Math.max(-2 * dt, Math.min(2 * dt, dy));
      r.h.x += Math.sin(r.h.yaw) * r.speed * dt; r.h.z += Math.cos(r.h.yaw) * r.speed * dt; r.h.y = G.world.height(r.h.x, r.h.z);
      r.h.speed = r.speed; r.f.x = r.h.x; r.f.z = r.h.z; r.f.anim.gallop = Math.min(1, r.speed / 12); r.f.anim.phase = r.h.phase;
    }
    if (P.mode !== 'horse') throw new Error('Atından indin.');
    const place = 1 + riders.filter(r => r.cp > pcp).length;
    G.hud.meter({ label: `Sıra: ${place}/5`, value: pcp / total });
    return false;
  });
  G.hud.meter(null);
  for (const r of riders) r.h.speed = 0;
  if (P.horse) P.horse.speed = 0;
  if (result !== 'player') throw new Error(result === 'rival0' ? 'Davud Bey seni geçti.' : 'Yarışı kaybettin.');
  return riders;
}

export const STORY = [
  {
    id: 'tebdil', title: 'Tebdil-i Kıyafet', sub: 'İstanbul, 1520 sonbaharı', noLaw: true,
    reward: { money: 40, text: 'Şehir artık sana açık' },
    async run(m, G) {
      const P = G.player;
      G.setHour(23.6);
      P.setOutfit('sultan'); P.teleport(266, -50, Math.PI);
      const ib = m.npc('ibrahim', 262, -53.5, { yaw: Math.PI * 0.75, sheathed: true });
      await m.cutscene(async c => {
        c.face(ib, P.x, P.z);
        c.shot({ pos: [259.5, 3.6, -43], look: [265, 1.6, -52], pos2: [261, 2.8, -45.5], look2: [264.5, 1.6, -52], dur: 8, fov: 46 });
        await say(c, IB, 'Hünkârım, yine mi uyuyamadınız?');
        await say(c, SU, 'Babamın gölgesi hâlâ bu duvarlarda dolaşıyor İbrahim. Elindeki ne?');
        c.shot({ pos: [264.2, 2.3, -49], look: [262, 1.7, -53.5], fov: 40 });
        await say(c, IB, 'Hazine defterlerinin arasından çıktı. Ne mühür var ne imza.');
        c.shot({ pos: [262.8, 2.2, -51.6], look: [266, 1.6, -50], fov: 40 });
        await say(c, SU, '"Cuma günü Atmeydanı\'nda kartal düşecek."');
        await say(c, IB, 'Kartal sizsiniz hünkârım. Tahta çıkalı daha bir ay olmadı.');
        c.shot({ pos: [258, 3, -46], look: [265, 1.5, -52], fov: 44 });
        await say(c, SU, 'Bunu Divan\'a götürürsek, yazan da duyar. Saray duvarlarının kulağı var.');
        await say(c, IB, 'O hâlde?');
        await say(c, SU, 'O hâlde duvarların dışına çıkacağız. Halkın arasına. Kimse tanımadan.');
        await say(c, IB, 'Tebdil-i kıyafet! Size bir tüccar kaftanı hazırlamıştım zaten.');
        await c.fade(true);
        P.setOutfit('tebdil'); G.setHour(5.2);
        await c.wait(0.6);
        await c.fade(false);
        c.shot({ pos: [268, 2.4, -45], look: [262, 1.6, -53], fov: 44 });
        await say(c, IB, 'Kapıdaki yeniçerilere tembih ettim; tüccar Selim Ağa\'yı görmeyecekler. Peşimden gelin.');
      });
      m.objective('İbrahim\'i takip et');
      const path = [[262, -40], [244, -16], [222, -6], [215, 10], [205, 11], [175, 15], [134, 20], [126, 20], [70, 26], [40, 28], [24, 30], [10, 33], [0, 40]];
      const gateTalk = m.watch(() => { if (Math.hypot(G.player.x - 30, G.player.z - 30) < 9) { G.hud.say('Yeniçeri', 'Hey! Kimdir bu adam?', '#cfd8e2'); setTimeout(() => G.hud.say('İbrahim', 'Kumaşçı Selim Ağa, ağam. Haremin perdelerini getirmişti.', IB.color), 2400); setTimeout(() => G.hud.say('Yeniçeri', 'Hı... geçin, geçin.', '#cfd8e2'), 5200); setTimeout(() => G.hud.say(''), 7600); return true; } });
      await m.follow(ib, path, { speed: 2.3, near: 5, far: 12, text: 'İbrahim\'i kaybettin.', lines: [
        [IB.name, 'Has Oda\'dan çıkınca kimse bizi görmez; ağalar sabah namazında.', IB.color],
        [SU.name, 'Babam bu avluda yürürken herkes yere bakardı.', SU.color],
        [IB.name, 'Şimdi de bakarlar hünkârım. Ama bu kaftanla size değil, kumaşınıza bakacaklar.', IB.color],
        [IB.name, 'Şu Bâbüssaade. Ötesi Divan meydanı; vezirler orada hüküm verir.', IB.color],
        [SU.name, 'Mühürsüz mektubu kim yazdıysa, bu avlulardan geçmiş olmalı.', SU.color],
        [IB.name, 'Kubbealtı\'nın her köşesinde bir kulak var. O yüzden dışarıya çıkıyoruz.', IB.color],
        [IB.name, 'Orta Kapı\'yı geçince alay meydanı. Oradan Bâb-ı Hümâyun, sonra şehir.', IB.color],
        [SU.name, 'Şehir... Kaç yıldır yalnızca alayla geçtim içinden.', SU.color],
        [IB.name, 'Bugün yaya geçeceksiniz. Başınızı fazla dik tutmayın; tüccarlar eğilir.', IB.color]
      ] });
      void gateTalk;
      await m.cutscene(async c => {
        G.setHour(5.9);
        c.face(ib, G.player.x, G.player.z);
        c.shot({ pos: [6, 3.5, 52], look: [-66, 22, -14], pos2: [2, 4.5, 48], look2: [-66, 26, -14], dur: 8, fov: 50 });
        await say(c, IB, 'İstanbul uyanıyor. Hiç böyle görmemiştiniz, değil mi?');
        await say(c, SU, 'Hep pencereden gördüm. Kokusunu bilmezdim.');
        await say(c, IB, 'Simit, at, deniz... Alışırsınız.');
        c.shot({ pos: [-3, 2.2, 36], look: [0, 1.6, 40], fov: 40 });
        await say(c, IB, 'Çarşının kulağı Kara Yusuf\'tur. Kim kime ne sattı, kim kime borçlu, o bilir.');
        await say(c, IB, 'Beni sarayda arayacaklar. Ben döneyim; siz Yusuf\'u Kapalıçarşı\'da bulun.');
        await say(c, SU, 'Bulacağım.');
      });
      m.walk(ib, [[10, 33], [24, 30], [40, 28]], 1.6).then(() => m.remove(ib)).catch(() => {});
      m.objective('Kapalıçarşı\'ya git, Kara Yusuf\'u bul', [-472, -98]);
      await m.reach(-472, -98, 9);
    }
  },
  {
    id: 'carsi', title: 'Çarşının Kulağı', after: ['tebdil'], at: [-540, -57], label: 'Y', color: '#f4ce6c', noLaw: true,
    reward: { money: 60, text: 'Hatice Hanım\'ın duası' },
    async run(m, G) {
      const P = G.player;
      if (G.clock.hour < 7 || G.clock.hour > 18) G.setHour(9);
      const yusuf = m.npc('merchant', -541, -55.5, { yaw: 0, colors: { kaftan: '#7a4a2a', sleeve: '#7a4a2a', hatColor: '#f4efe4' }, gesture: 'talk', seed: 0.21 });
      const hatice = m.npc('woman', -539.5, -58.5, { yaw: Math.PI, colors: { kaftan: '#8a2f5e', torso: '#8a2f5e', sleeve: '#8a2f5e', salvar: '#8a2f5e', sash: '#8a2f5e' }, seed: 0.6 });
      const cafer = m.npc('townsman', -547, -59.5, { yaw: 1, colors: { kaftan: '#5a4a3a', torso: '#8a7a5a', hatColor: '#6b2a24' }, seed: 0.83 });
      const Y = { name: 'Kara Yusuf', color: '#e0a060' }, H = { name: 'Hatice Hanım', color: '#e8a0c8' }, C = { name: 'Cafer', color: '#c0c0a0' };
      await m.cutscene(async c => {
        P.teleport(-540, -61.5, 0);
        c.shot({ pos: [-535.5, 2.3, -60], look: [-540.5, 1.6, -56.5], fov: 44 });
        await say(c, Y, 'Hint\'ten gelme bu ipek, hanımım! Sultanların giydiği ipek!');
        await say(c, H, 'Geçen hafta da Şam\'dan gelmeydi aynı ipek, Yusuf Efendi.');
        await say(c, Y, 'Gemi hem Hint\'e hem Şam\'a uğradı, ne yapalım!');
        c.face(yusuf, P.x, P.z);
        c.shot({ pos: [-543, 2.1, -58], look: [-540, 1.6, -61], fov: 42 });
        await say(c, Y, 'Buyur ağam. Kumaş mı, baharat mı... yoksa haber mi?');
        await say(c, SU, 'Haber. Saraydan çıkan mühürsüz mektuplar.');
        c.shot({ pos: [-538.5, 2.1, -59.5], look: [-541, 1.7, -55.5], fov: 40 });
        await say(c, Y, 'Haber pahalıdır ağam. Hele saray haberi...');
        c.gesture(cafer, null);
        await say(c, H, 'Kesem! Kesemi çaldılar!', 1.6);
        await say(c, Y, 'Yankesici Cafer! Yakala şunu ağa, sonra konuşuruz!', 2.2);
      });
      const route = G.world.route(cafer.x, cafer.z, -395, -300);
      m.objective('Yankesici Cafer\'i yakala');
      await m.chase(cafer, route.slice(1), { speed: 5.0, name: 'Cafer', lose: 50 });
      await m.cutscene(async c => {
        c.face(cafer, P.x, P.z); c.face(G.player.fig, cafer.x, cafer.z); P.yaw = G.player.fig.yaw;
        cafer.anim.mode = 'kneel';
        c.shot({ pos: [cafer.x + 2.6, 1.6, cafer.z + 1.4], look: [cafer.x, 1, cafer.z], fov: 42 });
        await say(c, C, 'Aman ağa, kurban olayım! Üç gündür eve ekmek girmedi!');
        await say(c, SU, 'Keseyi ver. Açlık bir derttir, hırsızlık başka.');
        await say(c, SU, 'Al şu akçeyi. Bir daha görürsem kadıya gidersin.');
        await say(c, C, 'Allah razı olsun ağa! Sen nasıl adamsın böyle?');
      });
      cafer.anim.mode = 'move';
      m.walk(cafer, G.world.route(cafer.x, cafer.z, -380, -330).slice(1), 3.2).then(() => m.remove(cafer)).catch(() => {});
      G.state.money = Math.max(0, G.state.money - 5);
      m.objective('Keseyi Hatice Hanım\'a götür', [-540, -59]);
      await m.reach(-540, -60, 3.5);
      await m.cutscene(async c => {
        c.face(hatice, P.x, P.z); c.face(yusuf, P.x, P.z);
        c.shot({ pos: [-536, 2.2, -62], look: [-540.5, 1.6, -57], fov: 44 });
        await say(c, H, 'Allah ne muradın varsa versin evladım!');
        await say(c, Y, 'Cafer\'e bir de akçe verdin, öyle mi? Ağam, sen ya çok saf ya çok büyük adamsın.');
        c.shot({ pos: [-543.5, 2, -59], look: [-541, 1.7, -55.5], fov: 38 });
        await say(c, Y, 'Dinle öyleyse. Perşembe sabahları, ezandan önce, Eminönü balık pazarında mühür yüzüklü bir adam bir Frenk\'le buluşur.');
        await say(c, Y, 'Balıkçı Leyla her şeyi görür. Ona benim selamımı söyle.');
        await say(c, SU, 'Sağ ol Yusuf.');
        await say(c, Y, 'Sağ ol bana yetmez ama bugünlük yeter. Bir dahaki haber üç akçe!');
      });
    }
  },
  {
    id: 'balik', title: 'Balık Pazarı', after: ['carsi'], at: [-386, -389], label: 'L', color: '#7ad1ff', noLaw: true,
    reward: { money: 50, text: 'İskelelerdeki kayıklara binebilirsin', then: G => { G.state.unlocks.boats = true; } },
    async run(m, G) {
      const P = G.player;
      G.setHour(5.5);
      const leyla = m.npc('woman', -385.5, -391.5, { yaw: Math.PI, colors: { kaftan: '#2f5a6b', torso: '#2f5a6b', sleeve: '#2f5a6b', salvar: '#2f5a6b', sash: '#a8262f', hatColor: '#e8e2d6' }, prop: 'basket', seed: 0.31 });
      const hasan = m.npc('merchant', -366, -390, { yaw: Math.PI / 2, colors: { kaftan: '#8a7a2a', sleeve: '#8a7a2a', hatColor: '#e8d060' }, seed: 0.12 });
      const frank = m.npc('frank', -365, -388.6, { yaw: Math.PI / 2, seed: 0.64 });
      const L = { name: 'Leyla', color: '#9ad8ff' }, HS = { name: 'Sarı Kavuklu', color: '#e8d060' }, FR = { name: 'Frenk', color: '#d0b0ff' };
      await m.cutscene(async c => {
        P.teleport(-385.4, -389.4, Math.PI);
        c.face(leyla, P.x, P.z);
        c.shot({ pos: [-381.5, 2.4, -386], look: [-385.5, 1.5, -391.5], fov: 44 });
        await say(c, L, 'Lüfer! Kalkan! Daha bu sabah denizdeydi!');
        await say(c, SU, 'Kara Yusuf selam söyledi.');
        await say(c, L, 'O dolandırıcı mı? Ne istiyorsun?');
        await say(c, SU, 'Mühür yüzüklü bir adam. Bir de Frenk.');
        c.shot({ pos: [-390, 3, -388], look: [-366, 1.6, -389], fov: 38 });
        await say(c, L, 'Şu sarı kavuklu, yanında Galata\'dan gelen Frenk. Her hafta iskelede buluşurlar.');
        await say(c, L, 'Çok yaklaşma; şüphelenirler. Uzak da durma, kaybedersin.');
      });
      m.objective('Konuşmalarını dinle: yakın ama fark edilmeden');
      const quay = [[-358, -390], [-340, -390], [-318, -391], [-303, -391], [-300.5, -396], [-300, -404], [-300, -409]];
      const companion = m.walk(frank, quay.map(([x, z]) => [x - 0.8, z + 1.2]), 1.1);
      await m.eavesdrop(hasan, quay, { min: 3.2, max: 15, need: 17, speed: 1.1, lines: [[HS.name, 'Efendim bu sefer fazlasını istiyor.'], [FR.name, 'Messer Lorenzo sözünü tutar. Mektup hazır mı?'], [HS.name, 'Hazır. Mühürlü.'], [FR.name, 'Cuma. Atmeydanı\'nda.'], [HS.name, 'Gölge hazır olacak.'], [FR.name, 'Gece Kırmızı Fener\'de bekleriz.']] });
      void companion;
      // They take a caique to Galata.
      const boat = G.boats.add('caique', -300, -418, Math.PI); m.boats.push(boat);
      const rower = m.npc('boatman', -300, -418, { seed: 0.4 }); rower.anim.mode = 'row'; boat.rower = rower;
      for (const f of [hasan, frank]) { f.x = -300 + (f === hasan ? 0.3 : -0.3); f.z = -417 + (f === hasan ? 1.4 : 2.2); f.anim.mode = 'sit'; f.y = 0.2; }
      const target = [-103.5, -534];
      const chaseBoat = m.watch(dt => {
        const dx = target[0] - boat.x, dz = target[1] - boat.z, d = Math.hypot(dx, dz);
        if (d < 6) return true;
        const pd = Math.hypot(G.player.x - boat.x, G.player.z - boat.z), sp = G.player.mode === 'boat' ? (pd > 50 ? 2.2 : 3.6) : 0.6;
        boat.yaw = Math.atan2(dx, dz); boat.x += Math.sin(boat.yaw) * sp * dt; boat.z += Math.cos(boat.yaw) * sp * dt;
        for (const [f, o] of [[hasan, 1.4], [frank, 2.4]]) { f.x = boat.x + Math.sin(boat.yaw) * o; f.z = boat.z + Math.cos(boat.yaw) * o; f.yaw = boat.yaw; f.y = 0.2; }
        if (G.player.mode === 'boat' && pd > 110) throw new Error('Kayığı kaybettin.');
        return false;
      });
      await m.cutscene(async c => {
        c.shot({ pos: [-306, 3.5, -398], look: [-300, 0.5, -418], fov: 46 });
        await say(c, L, 'Kardeşimin kayığı iskelenin ucunda. Al, ama batırırsan babamdan duyarsın!');
      });
      G.dockBoat('eminonu');
      m.objective('İskeledeki kayığa bin', [-300, -409]);
      await m.watch(() => G.player.mode === 'boat');
      m.objective('Kayığı Galata\'ya kadar takip et', target);
      await Promise.race([chaseBoat, m.watch(() => false)]);
      m.objective('Galata İskelesi\'ne yanaş', [-110, -531]);
      await m.boatTo(-110, -531, 12);
      // Step up onto the pier and tie the caique there.
      G.player.land(-110, -533);
      G.dockBoat('karakoy');
    }
  },
  {
    id: 'fener', title: 'Kırmızı Fener', after: ['balik'], at: [-110, -566], label: 'F', color: '#e06050',
    reward: { money: 150, text: 'Daha keskin bir kılıç', then: G => { G.state.unlocks.blade = true; } },
    async run(m, G) {
      const P = G.player;
      G.setHour(21.6);
      // The tavern is one of the Genoese houses up the slope.
      let tav = null, bd = Infinity;
      for (const L of G.world.lots) if (L.kind === 'genoese') { const d = Math.hypot(L.x + 150, L.z + 618); if (d < bd) { bd = d; tav = L; } }
      const c0 = Math.cos(tav.rot), s0 = Math.sin(tav.rot), door = [tav.x - s0 * (tav.d / 2 + 2.2), tav.z - c0 * (tav.d / 2 + 2.2)];
      m.objective('Galata\'da Kırmızı Fener meyhanesini bul', door);
      await m.reach(door[0], door[1], 4);
      const face = Math.atan2(door[0] - tav.x, door[1] - tav.z);
      const lor = m.npc('frank', door[0] + Math.sin(face) * 1.5, door[1] + Math.cos(face) * 1.5, { yaw: face + Math.PI, colors: { kaftan: '#5a1a2a', torso: '#c9a24a', sleeve: '#5a1a2a', hatColor: '#5a1a2a' }, seed: 0.55 });
      const LO = { name: 'Messer Lorenzo', color: '#d0b0ff' };
      const bravos = [-1.6, 0, 1.6].map((k, i) => [door[0] + Math.sin(face) * 3 + Math.cos(face) * k * 1.4, door[1] + Math.cos(face) * 3 - Math.sin(face) * k * 1.4, i]);
      const guards = bravos.map(([x, z, i]) => m.npc('frank', x, z, { yaw: face + Math.PI, prop: 'sword', seed: 0.2 + i * 0.2, colors: { kaftan: ['#2a2a3a', '#3a2a2a', '#2a3a2a'][i], hatColor: '#1f1f1f' } }));
      await m.cutscene(async c => {
        c.face(G.player.fig, lor.x, lor.z); P.yaw = G.player.fig.yaw;
        c.shot({ pos: [P.x - Math.sin(P.yaw) * 2.2 + Math.cos(P.yaw) * 0.8, 1.9, P.z - Math.cos(P.yaw) * 2.2 - Math.sin(P.yaw) * 0.8], look: [lor.x, 1.6, lor.z], fov: 42 });
        await say(c, LO, 'Ah, bir Türk tüccar! Şarap mı, zar mı, signore?');
        await say(c, SU, 'Mektup. Mühürlü olanı.');
        c.shot({ pos: [lor.x + Math.sin(face) * 2.4, 1.7, lor.z + Math.cos(face) * 2.4], look: [lor.x, 1.5, lor.z], fov: 40 });
        await say(c, LO, 'Mektup mu? Ben şarap satarım, signore.');
        await say(c, LO, 'Bravi! Signore\'yi denize uğurlayın!');
      });
      for (const f of guards) m.spawned.splice(m.spawned.indexOf(f), 1);
      m.objective('Lorenzo\'nun bravolarını yen');
      await m.fight(guards.map(f => ['frank', f.x, f.z, { figure: f, hp: 60 }]));
      m.objective('Lorenzo\'yu yakala');
      await m.chase(lor, G.world.route(lor.x, lor.z, -70, -735).slice(1), { speed: 4.1, name: 'Lorenzo', lose: 45 });
      await m.cutscene(async c => {
        lor.anim.mode = 'kneel'; c.face(lor, P.x, P.z);
        c.shot({ pos: [lor.x + 2.2, 1.5, lor.z + 1.6], look: [lor.x, 0.9, lor.z], fov: 42 });
        await say(c, LO, 'Tamam, tamam! Mektuplar saraydan gelir. Mühürdarın mührüyle!');
        await say(c, SU, 'Mühürdar Kasım Ağa mı?');
        await say(c, LO, 'İsim bilmem! Altın verirler, ben mektubu Venedik\'e yollarım. Ama Cuma... Cuma başka.');
        await say(c, LO, 'Gölge derler bir adam. Eski yeniçeri. Atmeydanı\'nda, selamlıkta bekleyecek.');
        await say(c, 'Bekçi', 'Hey! Kim var orada? Durun!', 2);
        await say(c, LO, 'Gece bekçileri! Kaç signore, kaç!', 2);
      });
      lor.anim.mode = 'move';
      m.walk(lor, G.world.route(lor.x, lor.z, -300, -640).slice(1), 4).catch(() => {});
      m.noLaw = false;
      G.law.heat = 1.5; G.law.lostT = 0;
      m.objective('Gece bekçilerinden kurtul');
      await m.escape();
    }
  },
  {
    id: 'kosu', title: 'Atmeydanı Koşusu', after: ['fener'], at: (() => { const t = trackPoints()[0]; return [t[0] - 14, t[1] + 6]; })(), label: 'D', color: '#f0a040', noLaw: true,
    reward: { money: 100, text: 'Rüzgâr adlı kır at senin', then: G => { G.state.horse = 'ruzgar'; G.applyHorse(); G.state.unlocks.races = true; } },
    async run(m, G) {
      const P = G.player;
      const DV = { name: 'Davud Bey', color: '#f0a040' };
      const riders = await race(m, G, { intro: async (c, d) => {
        c.shot({ pos: [d.h.x + Math.sin(d.h.yaw) * 6, 3, d.h.z + Math.cos(d.h.yaw) * 6], look: [d.h.x, 2.2, d.h.z], fov: 42 });
        await say(c, DV, 'Yine mi bir tüccar? Atmeydanı\'nda tüccar at satar, binmez.');
        await say(c, SU, 'Cuma günü bu meydanı sipahilerinle sarmanı istiyorum. Kimse bilmeden.');
        await say(c, DV, 'Ben sipahiyim ağa. Sözümü, yarışta beni geçenin hatırına veririm. İki tur!');
      } });
      void P;
      await m.cutscene(async c => {
        const d = riders[0];
        for (const r of riders) r.h.speed = 0;
        P.horse.speed = 0;
        c.shot({ pos: [d.h.x + 4, 3, d.h.z + 4], look: [d.h.x, 2.2, d.h.z], fov: 42 });
        await say(c, DV, 'Bu at, bu el... Sen tüccar değilsin. Kimsin?');
        await say(c, SU, 'Cuma günü atının yanında olacak adam.');
        await c.wait(0.6);
        await say(c, DV, 'Hünkârım! Beni bağışlayın, tanıyamadım!');
        await say(c, SU, 'Bu sır aramızda kalacak Davud. Cuma günü Atmeydanı\'nın her köşesinde bir sipahin olsun.');
        await say(c, DV, 'Başım üstüne. Şu kır atı da alın; Rüzgâr derler. Benimkini bile geçer.');
      });
    }
  },
  {
    id: 'cuma', title: 'Kartal Düşmeyecek', after: ['kosu'], at: [92, 62], label: 'S', color: '#f4ce6c', noLaw: true,
    reward: { money: 500, text: 'Hanedan sana minnettar', then: G => { G.state.unlocks.royal = true; } },
    async run(m, G) {
      const P = G.player;
      G.setHour(11.8);
      if (P.mode === 'horse') P.dismount();
      P.setOutfit('sultan');
      const ib = m.npc('ibrahim', 96, 66, { yaw: -Math.PI / 2, seed: 0.3 });
      await m.cutscene(async c => {
        P.teleport(92, 64, -Math.PI / 2);
        c.shot({ pos: [86, 2.4, 70], look: [94, 1.6, 64], fov: 44 });
        await say(c, IB, 'Hünkârım, alay hazır. Davud\'un sipahileri yerlerinde.');
        await say(c, SU, 'Gölge de yerindedir. Zırhımı değil, kaftanımı giyeceğim. Bizi izlesinler.');
        await say(c, IB, 'Sizi korumak benim işim; ama bugün siz bana yol gösterin.');
      });
      // The procession: ride to Hagia Sophia between rows of bowing townsfolk.
      G.callHorse(true); P.mount(G.myHorse);
      const ibHorse = G.horses.add({ x: 96, z: 66, yaw: -Math.PI / 2, coat: '#3a2a22', cloth: '#2f4f86' }); m.horses = [ibHorse]; ibHorse.y = G.world.height(96, 66);
      ib.mount = ibHorse.saddleM; ib.anim.mode = 'ride';
      const rows = [];
      for (let i = 0; i < 26; i++) { const t = i / 25, x = 12 - t * 70, z = 33 + t * 8 + (i % 2 ? 5.5 : -5.5); rows.push(m.npc(['merchant', 'townsman', 'woman', 'imam', 'dervish', 'janissary'][i % 6], x, z, { yaw: i % 2 ? Math.PI : 0, gesture: 'bow', seed: i * 0.13 })); }
      const route = [[70, 26], [40, 28], [24, 30], [5, 34], [-30, 44], [-60, 48]];
      m.objective('Alayla Ayasofya\'ya ilerle');
      let k = 0, lineT = 2, li = 0, cheerT = 0;
      const lines = [
        [IB, 'Bakın hünkârım, şehir sizi bekliyormuş.'],
        [SU, 'Dün bu sokaklarda tüccar Selim Ağa\'ydım. Bugün herkes yere bakıyor.'],
        [IB, 'Yere bakıyorlar ama gözleri sizde. Davud\'un adamları her damda.'],
        [SU, 'Gölge de bizi izliyor İbrahim. Hissediyorum.']
      ];
      await m.watch(dt => {
        lineT -= dt; cheerT -= dt;
        if (lineT <= 0 && li < lines.length) { const [w, t] = lines[li++]; G.hud.say(w.name, t, w.color); lineT = 5.5; }
        else if (lineT <= 0.6 && lineT + dt > 0.6) G.hud.say('');
        if (cheerT <= 0) { cheerT = 2.5 + Math.random() * 2; const f = rows[Math.floor(Math.random() * rows.length)]; G.say(['Padişahım çok yaşa!', 'Allah ömürler versin!', 'Maşallah!', 'Hünkârım!'][Math.floor(Math.random() * 4)], f); }
        const t = route[k]; if (!t) return true;
        const dx = t[0] - ibHorse.x, dz = t[1] - ibHorse.z, d = Math.hypot(dx, dz);
        if (d < 2) { k++; return false; }
        const pd = Math.hypot(P.x - ibHorse.x, P.z - ibHorse.z), sp = pd > 16 ? 0 : 2.7;
        ibHorse.yaw = Math.atan2(dx, dz); ibHorse.x += Math.sin(ibHorse.yaw) * sp * dt; ibHorse.z += Math.cos(ibHorse.yaw) * sp * dt; ibHorse.y = G.world.height(ibHorse.x, ibHorse.z); ibHorse.speed = sp;
        ib.x = ibHorse.x; ib.z = ibHorse.z; ib.anim.phase = ibHorse.phase;
        if (pd > 60) throw new Error('Alaydan ayrıldın.');
        return false;
      });
      ibHorse.speed = 0; G.hud.say('');
      // The assassin strikes from the crowd.
      const shadow = m.npc('hooded', -48, 52, { yaw: Math.PI, prop: 'sword', seed: 0.9 });
      await m.cutscene(async c => {
        c.shot({ pos: [-40, 3.2, 40], look: [-48, 1.6, 52], fov: 38 });
        await say(c, IB, 'Hünkârım! Kalabalıkta, solda! Kılıcı var!', 2.2);
        c.shot({ pos: [-50, 1.9, 55.5], look: [-48, 1.6, 52], fov: 36 });
        await c.wait(1);
      });
      P.dismount();
      const path = G.world.route(-48, 52, -95, 262).slice(1);
      m.objective('Gölge\'yi yakala');
      await m.chase(shadow, path, { speed: 5.4, name: 'Gölge', lose: 60, catchAt: 4 });
      m.objective('Gölge ile dövüş');
      m.spawned.splice(m.spawned.indexOf(shadow), 1);
      await m.fight([['assassin', shadow.x, shadow.z, { figure: shadow, hp: 170, keep: true }]]);
      const SG = { name: 'Gölge', color: '#b0b0b0' };
      await m.cutscene(async c => {
        shadow.anim.mode = 'kneel'; shadow.anim.fallT = 0; c.face(shadow, P.x, P.z);
        c.face(P.fig, shadow.x, shadow.z); P.yaw = P.fig.yaw;
        // Over the sultan's shoulder, looking down on the kneeling man.
        const dx = P.x - shadow.x, dz = P.z - shadow.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
        c.shot({ pos: [P.x + ux * 1.9 - uz * 1.05, 2.15, P.z + uz * 1.9 + ux * 1.05], look: [shadow.x, 0.75, shadow.z], fov: 42 });
        await say(c, SG, 'Yeniçeriydim... Selim Han\'ın askeriydim. Beni ocaktan attılar.');
        await say(c, SU, 'Seni kim gönderdi?');
        await say(c, SG, 'Mühürdar... Kasım Ağa. Altın verdi, söz verdi...');
        await c.fade(true);
        G.combat.clear(true);
        G.setHour(16.5);
        P.teleport(167, -66, Math.PI);
        await c.wait(0.5);
        await c.fade(false);
        const kasim = m.npc('merchant', 165, -70, { yaw: 0, colors: { kaftan: '#2f6b4f', sleeve: '#2f6b4f', torso: '#e8dcc0', hatColor: '#ffffff' }, seed: 0.77 });
        kasim.anim.mode = 'kneel';
        const dv = m.npc('sipahi', 162, -67, { yaw: 1.2, colors: { kaftan: '#c9a24a', torso: '#8f2a2a', sleeve: '#c9a24a' }, seed: 0.1 });
        const ib2 = m.npc('ibrahim', 171, -67, { yaw: -1.2, seed: 0.3 });
        c.face(G.player.fig, kasim.x, kasim.z); P.yaw = G.player.fig.yaw;
        const DV = { name: 'Davud Bey', color: '#f0a040' }, KA = { name: 'Kasım Ağa', color: '#a0d0a0' };
        c.shot({ pos: [173, 3, -60], look: [165, 1.4, -70], pos2: [170, 2.6, -62], look2: [165, 1.2, -70], dur: 10, fov: 46 });
        await say(c, DV, 'Kasım Ağa mührüyle birlikte yakalandı hünkârım.');
        await say(c, KA, 'Hünkârım, bu bir iftira! Ben babanızın kuluydum!');
        await say(c, SU, 'Mührünü taşıyan mektuplar Venedik\'e gitti Kasım. Altınların Gölge\'nin kesesinden çıktı.');
        c.shot({ pos: [166, 2, -71.5], look: [167, 1.7, -66], fov: 40 });
        await say(c, SU, 'Babam korkuyla hükmetti. Ben adaletle hükmedeceğim. Onu kadıya teslim edin.');
        c.shot({ pos: [175, 2.4, -64], look: [168, 1.6, -67], fov: 42 });
        await say(c, IB, 'Peki ya tüccar Selim Ağa? O kaftan ne olacak hünkârım?');
        await say(c, SU, 'Sakla İbrahim. Bu şehir, sarayın penceresinden göründüğünden çok daha büyük.');
        void ib2;
      });
      await G.hud.card('chapter', 'HANEDAN · Tebdil', 'Son. Şehir artık senin: yarışlar, ulak işleri, lale soğanları ve gizli köşeler seni bekliyor.', 5200);
    }
  }
  ,{
    id: 'yaris', title: 'At Yarışı', repeat: true, after: ['kosu'], noLaw: true,
    async run(m, G) { await race(m, G); return { money: (G.raceBet || 0) * 2, text: 'Bahsin iki katı' }; }
  }
];
export { wait };
