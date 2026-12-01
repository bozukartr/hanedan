// Divan issues and the events that happen between seasons. Each option is a bundle of effects;
// `then` runs extra rules (family, flags, follow-up issues).
import { ageOf, consorts, children } from './content.js';

const kinOf = (s, id) => s.family.find(p => p.id === id && p.alive);
const love = (s, id, d) => { const p = kinOf(s, id); if (p) p.sevgi = Math.max(0, Math.min(100, (p.sevgi ?? 50) + d)); };
const flag = (s, k, v = true) => { s.flags[k] = v; };
const has = (s, k) => !!s.flags[k];
const vizier = (s, id) => s.court.find(v => v.id === id && !v.gone);

export const PRESENTERS = {
  sadrazam: s => ({ name: s.court.find(v => v.id === s.sadrazam)?.name ?? 'Sadrazam', title: 'Sadrazam', look: 'vizier' }),
  defterdar: () => ({ name: 'Başdefterdar', title: 'Hazine', look: 'scribe' }),
  seyhulislam: s => ({ name: s.year < 1526 ? 'Zenbilli Ali Efendi' : s.year < 1534 ? 'Kemalpaşazâde' : s.year < 1545 ? 'Çivizâde Mehmed Efendi' : 'Ebussuûd Efendi', title: 'Şeyhülislam', look: 'imam' }),
  aga: () => ({ name: 'Yeniçeri Ağası', title: 'Ocak', look: 'janissary' }),
  kapudan: s => ({ name: has(s, 'barbaros') ? 'Barbaros Hayreddin Paşa' : 'Kaptan-ı Derya', title: 'Donanma', look: 'vizier' }),
  nisanci: () => ({ name: 'Nişancı', title: 'Kanun ve tuğra', look: 'scribe' }),
  valide: s => kinOf(s, 'hafsa') ? { name: 'Hafsa Sultan', title: 'Valide Sultan', look: 'lady' } : { name: 'Haseki Sultan', title: 'Harem', look: 'lady' },
  kadi: () => ({ name: 'İstanbul Kadısı', title: 'Şehir', look: 'imam' }),
  beylerbeyi: () => ({ name: 'Rumeli Beylerbeyi', title: 'Taşra', look: 'vizier' }),
  ibrahim: () => ({ name: 'İbrahim', title: 'Has Odabaşı', look: 'page' }),
  elci: () => ({ name: 'Elçi', title: 'Diplomasi', look: 'merchant' }),
  halk: () => ({ name: 'Arzuhalci', title: 'Halk', look: 'townsman' })
};

export const CARDS = [
  { id: 'culus', who: 'aga', prio: 100, once: true, when: s => s.turn === 0,
    title: 'Cülûs bahşişi', text: 'Ocak, yeni padişahın tahta çıkışında âdet olan bahşişi bekliyor. Kışlalarda kazanlar başında konuşulan tek şey bu.',
    options: [
      { t: 'Bol bahşiş dağıt', e: { hazine: -300, yeniceri: 18, halk: -2 }, log: 'Cülûs bahşişi cömertçe dağıtıldı.' },
      { t: 'Âdet üzere dağıt', e: { hazine: -180, yeniceri: 8 }, log: 'Cülûs bahşişi âdet üzere dağıtıldı.' },
      { t: 'Hazine dar, beklesinler', e: { yeniceri: -16, asayis: -6 }, log: 'Bahşiş ertelendi; ocakta homurtular var.' }
    ] },
  { id: 'canberdi', who: 'sadrazam', prio: 90, once: true, when: s => s.turn >= 1 && s.year <= 1522,
    title: 'Şam’da isyan', text: 'Şam Beylerbeyi Canberdi Gazâlî, Yavuz Sultan Selim’in vefatını fırsat bilip kendini sultan ilan etti. Halep kuşatılmış.',
    options: [
      { t: 'Ferhad Paşa’yı orduyla gönder', e: { hazine: -140, asayis: 8, sohret: 5, ordu_moral: 3 }, log: 'Ferhad Paşa Canberdi isyanını bastırdı.' },
      { t: 'Eman teklif et', e: { asayis: -5, sohret: -6, divan: -2 }, log: 'Canberdi’ye eman teklif edildi; taşrada itibar sarsıldı.' },
      { t: 'Oyala, mektupla cevap ver', e: { asayis: -3 }, then: s => flag(s, 'canberdi_buyudu'), log: 'Şam isyanına mektupla cevap verildi.' }
    ] },
  { id: 'canberdi2', who: 'beylerbeyi', prio: 85, once: true, when: s => has(s, 'canberdi_buyudu'),
    title: 'İsyan büyüdü', text: 'Canberdi’nin adamları Trablusşam’a kadar ilerledi. Suriye’nin vergisi gelmiyor.',
    options: [
      { t: 'Büyük bir kuvvet gönder', e: { hazine: -260, asayis: 10, sohret: 3, ordu_moral: -2 }, log: 'Suriye’ye büyük bir kuvvet gönderildi.' },
      { t: 'Bölgeyi beylere bırak', e: { asayis: -10, hazine: -120, sohret: -6 }, log: 'Suriye’nin idaresi yerel beylere kaldı.' }
    ] },
  { id: 'ipek', who: 'defterdar', when: s => s.turn >= 1 && !has(s, 'ipek'), once: true,
    title: 'İran ipeği yasağı', text: 'Babanızın koyduğu İran ipeği yasağı sürüyor. Bursa’nın tezgâhları boş, tüccarlar iflas ediyor.',
    options: [
      { t: 'Yasağı kaldır', e: { halk: 6, hazine: 90, sohret: -1 }, then: s => flag(s, 'ipek'), log: 'İran ipeği yasağı kaldırıldı; Bursa tezgâhları yeniden işliyor.' },
      { t: 'Yasak sürsün', e: { ulema: 2, halk: -5, hazine: -40 }, then: s => flag(s, 'ipek'), log: 'İpek yasağı sürdürüldü.' }
    ] },
  { id: 'venedik', who: 'elci', when: s => s.turn >= 2, cool: 12,
    title: 'Venedik ahidnamesi', text: 'Venedik balyosu ticaret ahidnamesinin yenilenmesini istiyor. Karşılığında gümrük ve hediye vaat ediyor.',
    options: [
      { t: 'Yenile, gümrüğü al', e: { hazine: 150, divan: 2, sohret: 1 }, log: 'Venedik ahidnamesi yenilendi.' },
      { t: 'Şartları ağırlaştır', e: { hazine: 240, sohret: 3, halk: -2 }, then: s => flag(s, 'venedik_kirgin'), log: 'Venedik’e ağır şartlar kabul ettirildi.' },
      { t: 'Reddet', e: { sohret: 2, hazine: -60, halk: -3 }, log: 'Venedik’in talebi reddedildi.' }
    ] },
  { id: 'narh', who: 'kadi', cool: 6,
    title: 'Ekmek narhı', text: 'Fırıncılar narhtan fazla fiyat istiyor, ekmeğin gramajı düşmüş. Halk kadılığın kapısına yığıldı.',
    options: [
      { t: 'Muhtesibe sıkı denetim emret', e: { halk: 6, adalet: 4, hazine: -20 }, log: 'Muhtesip narhı sıkı denetledi.' },
      { t: 'Hileli fırıncıları teşhir et', e: { adalet: 2, halk: 4, asayis: 2 }, log: 'Hileli fırıncılar teşhir edildi.' },
      { t: 'Piyasa kendi düzelir', e: { halk: -6, adalet: -3 }, log: 'Narh meselesine müdahale edilmedi.' }
    ] },
  { id: 'zam', who: 'aga', cool: 8, when: s => s.factions.yeniceri < 60 && s.turn >= 2,
    title: 'Ulûfe artışı', text: 'Yeniçeriler akçenin değeri düştü diyerek ulûfelerinin artırılmasını istiyor.',
    options: [
      { t: 'Kalıcı zam ver', e: { yeniceri: 12 }, then: s => { s.army.zam += 10; }, log: 'Yeniçeri ulûfesine kalıcı zam yapıldı.' },
      { t: 'Bir defalık bahşiş', e: { hazine: -120, yeniceri: 6 }, log: 'Ocağa bir defalık bahşiş verildi.' },
      { t: 'Reddet', e: { yeniceri: -10, asayis: -3 }, log: 'Ulûfe artışı reddedildi.' }
    ] },
  { id: 'kanun', who: 'nisanci', once: true, when: s => s.turn >= 2,
    title: 'Kanunların derlenmesi', text: 'Babanız ve dedeniz zamanından kalma kanunlar dağınık. Nişancı, hepsini tek bir kanunnamede toplamayı teklif ediyor.',
    options: [
      { t: 'Derleme başlasın', e: { hazine: -80, adalet: 5, siyaset: 12 }, then: s => flag(s, 'kanunname'), log: 'Kanunların derlenmesine başlandı.' },
      { t: 'Şimdilik kalsın', e: { divan: -1 }, then: s => flag(s, 'kanun_ertele'), log: 'Kanun derlemesi ertelendi.' }
    ] },
  { id: 'veba', who: 'kadi', prio: 70, when: s => has(s, 'veba'),
    title: 'Şehirde veba', text: 'Galata’dan başlayan veba Haliç’in iki yakasına yayıldı. Her gün cenazeler kalkıyor.',
    options: [
      { t: 'Hekimler ve karantina', e: { hazine: -110, halk: 5, asayis: 3 }, then: s => flag(s, 'veba', false), log: 'Vebaya karşı hekimler görevlendirildi.' },
      { t: 'Saray Edirne’ye taşınsın', e: { halk: -8, sohret: -2, keyif: 4 }, then: s => flag(s, 'veba', false), log: 'Saray veba yüzünden Edirne’ye geçti.' },
      { t: 'Dua ve sabır', e: { ulema: 3, halk: -6 }, then: s => { flag(s, 'veba', false); flag(s, 'veba_iz'); }, log: 'Veba için dualar okundu.' }
    ] },
  { id: 'yangin', who: 'kadi', prio: 70, when: s => has(s, 'yangin'),
    title: 'Büyük yangın', text: 'Unkapanı’ndan çıkan yangın rüzgârla yüzlerce ahşap evi kül etti.',
    options: [
      { t: 'Hazineden yardım', e: { hazine: -150, halk: 9 }, then: s => flag(s, 'yangin', false), log: 'Yangınzedelere hazineden yardım edildi.' },
      { t: 'Kâgir yapı şartı getir', e: { halk: -2, asayis: 4 }, then: s => { flag(s, 'yangin', false); flag(s, 'kagir'); }, log: 'Yeni evlerin kâgir yapılması emredildi.' },
      { t: 'Halk kendi toparlansın', e: { halk: -8, asayis: -4 }, then: s => flag(s, 'yangin', false), log: 'Yangın bölgesine yardım gönderilmedi.' }
    ] },
  { id: 'behram', who: 'sadrazam', prio: 60, once: true, when: s => s.year >= 1521 && !s.conquests.includes('belgrad'),
    title: 'Elçiye hakaret', text: 'Macar Kralı, haraç istemeye giden çavuşumuzu hapsetti. Divan’da öfke büyük.',
    options: [
      { t: 'Sefer hazırlığına başla', e: { sohret: 5, yeniceri: 6, ordu_moral: 5 }, then: s => flag(s, 'belgrad_hazir'), log: 'Macar Krallığı’na karşı sefer hazırlığı başladı.' },
      { t: 'Bir sene daha bekle', e: { sohret: -4 }, log: 'Macar meselesi ertelendi.' },
      { t: 'Hakareti yut', e: { sohret: -9, yeniceri: -6 }, log: 'Macar hakaretine karşılık verilmedi.' }
    ] },
  { id: 'rodos_korsan', who: 'kapudan', once: true, when: s => s.year >= 1521 && !s.conquests.includes('rodos'),
    title: 'Hacı gemileri', text: 'Rodos şövalyeleri Mısır yolunda hacı ve tüccar gemilerine saldırıyor.',
    options: [
      { t: 'Rodos için donanma hazırlansın', e: { hazine: -100, sohret: 3 }, then: s => flag(s, 'rodos_hazir'), log: 'Rodos için donanma hazırlığı başladı.' },
      { t: 'Kadırgalarla karşılık ver', e: { hazine: -60, sohret: 2 }, log: 'Kadırgalar korsanların peşine düştü.' },
      { t: 'Venedik aracılığıyla şikâyet', e: { sohret: -3 }, log: 'Rodos meselesi diplomasiye bırakıldı.' }
    ] },
  { id: 'ibrahim_terfi', who: 'valide', once: true, when: s => s.year >= 1523 && vizier(s, 'ibrahim') && s.sadrazam !== 'ibrahim',
    title: 'İbrahim’in yükselişi', text: 'Has Odabaşı İbrahim’e duyduğunuz güven sarayda konuşuluyor. Valide, onun için ne düşündüğünüzü soruyor.',
    options: [
      { t: 'Sadrazam yap', e: { divan: -6, sohret: 2 }, then: s => appoint(s, 'ibrahim'), log: 'İbrahim Paşa sadrazamlığa getirildi.' },
      { t: 'Rumeli Beylerbeyi yap', e: { divan: 2 }, then: s => { const v = vizier(s, 'ibrahim'); if (v) v.makam = 'Rumeli Beylerbeyi'; }, log: 'İbrahim Rumeli Beylerbeyi oldu.' },
      { t: 'Has Oda’da kalsın', e: { keyif: 3 }, log: 'İbrahim Has Oda’daki görevinde kaldı.' }
    ] },
  { id: 'ahmed_isyan', who: 'beylerbeyi', once: true, prio: 50, when: s => s.sadrazam !== 'ahmed' && vizier(s, 'ahmed') && s.turn >= 8,
    title: 'Mısır’dan haber', text: 'Sadrazamlık umduğu olmayan Ahmed Paşa Mısır’a vali gitti; şimdi orada bağımsızlık hazırlığında olduğu söyleniyor.',
    options: [
      { t: 'Derhal azlet ve yakalat', e: { hazine: -100, asayis: 5, divan: -2 }, then: s => { const v = vizier(s, 'ahmed'); if (v) v.gone = true; }, log: 'Ahmed Paşa azledildi.' },
      { t: 'Gözetlet', e: {}, then: s => flag(s, 'ahmed_tehlike'), log: 'Ahmed Paşa gözetim altına alındı.' }
    ] },
  { id: 'ahmed_isyan2', who: 'sadrazam', once: true, prio: 80, when: s => has(s, 'ahmed_tehlike') && s.turn >= 11,
    title: 'Hain Ahmed Paşa', text: 'Ahmed Paşa Kahire’de kendini sultan ilan etti, para bastırıyor.',
    options: [
      { t: 'Sadrazamı Mısır’a gönder', e: { hazine: -220, asayis: 6, sohret: 3 }, then: s => { const v = vizier(s, 'ahmed'); if (v) v.gone = true; flag(s, 'ahmed_tehlike', false); }, log: 'Mısır isyanı bastırıldı, Ahmed Paşa öldürüldü.' }
    ] },
  { id: 'timar', who: 'beylerbeyi', cool: 10, when: s => s.turn >= 3,
    title: 'Dirlik şikâyetleri', text: 'Tımarlı sipahiler dirliklerin haksız dağıtıldığından, beylerbeyinin yakınlarını kayırdığından şikâyetçi.',
    options: [
      { t: 'Yeni tahrir yaptır', e: { hazine: -100, adalet: 5, ordu_moral: 4 }, log: 'Rumeli’de yeni tahrir yapıldı.' },
      { t: 'Beylerbeyine bırak', e: { divan: 2, adalet: -3, ordu_moral: -2 }, log: 'Dirlik şikâyetleri beylerbeyine havale edildi.' }
    ] },
  { id: 'kizilbas', who: 'seyhulislam', cool: 10, when: s => s.turn >= 3,
    title: 'Anadolu’da huzursuzluk', text: 'Safevî halifeleri Anadolu köylerinde dolaşıyor, Türkmen oymaklar arasında huzursuzluk var.',
    options: [
      { t: 'Sert tedbir al', e: { asayis: 5, halk: -4, ulema: 4 }, log: 'Anadolu’da sert tedbirler alındı.' },
      { t: 'Vakıf ve imaretle gönülleri kazan', e: { hazine: -120, halk: 5, asayis: 2 }, log: 'Anadolu’da yeni imaretler açıldı.' },
      { t: 'Görmezden gel', e: { asayis: -6 }, log: 'Anadolu’daki huzursuzluk görmezden gelindi.' }
    ] },
  { id: 'kalender', who: 'beylerbeyi', once: true, prio: 40, when: s => s.year >= 1527,
    title: 'Kalenderoğlu ayaklandı', text: 'Kalender Çelebi, binlerce Türkmen ve sipahiyle Orta Anadolu’da isyan etti.',
    options: [
      { t: 'Ordu gönder', e: { hazine: -150, asayis: 8, ordu_moral: -2, halk: -2 }, log: 'Kalenderoğlu isyanı bastırıldı.' },
      { t: 'Elinden alınan dirlikleri iade et', e: { asayis: 5, divan: -3, adalet: 3 }, log: 'İsyancı sipahilerin dirlikleri iade edildi; isyan dağıldı.' }
    ] },
  { id: 'fransa', who: 'elci', once: true, when: s => s.year >= 1525,
    title: 'Fransa’dan mektup', text: 'Pavia’da esir düşen Fransa Kralı Fransuva’nın annesi, Habsburg’a karşı yardım diliyor.',
    options: [
      { t: 'Dostluk mektubu gönder', e: { sohret: 6, divan: 2, kalem: 6 }, then: s => flag(s, 'fransa'), log: 'Fransa Kralı’na “Ben ki sultanlar sultanı…” diye başlayan mektup gönderildi.' },
      { t: 'Kâfirler arası işe karışmayız', e: { ulema: 3, sohret: -2 }, log: 'Fransa’nın talebi geri çevrildi.' }
    ] },
  { id: 'barbaros', who: 'kapudan', once: true, when: s => s.year >= 1533,
    title: 'Cezayir’den bir reis', text: 'Cezayir Beylerbeyi Hızır Reis, donanmasıyla birlikte hizmete girmek istiyor.',
    options: [
      { t: 'Kaptan-ı derya yap', e: { hazine: -100, sohret: 4 }, then: s => flag(s, 'barbaros'), log: 'Barbaros Hayreddin kaptan-ı derya oldu.' },
      { t: 'Cezayir’de kalsın', e: { divan: 1 }, log: 'Hızır Reis Cezayir’de bırakıldı.' }
    ] },
  { id: 'sinan', who: 'sadrazam', once: true, when: s => s.year >= 1535 || s.turn >= 30,
    title: 'Mimar Sinan', text: 'Seferlerde köprüler kuran Yeniçeri Sinan’ın ustalığı dilden dile dolaşıyor.',
    options: [
      { t: 'Mimarbaşı yap', e: { ulema: 2 }, then: s => flag(s, 'sinan'), log: 'Sinan Hassa Mimarbaşı oldu.' },
      { t: 'Saray mimarları yeter', e: {}, log: 'Sinan ordudaki görevinde kaldı.' }
    ] },
  { id: 'nakkas', who: 'nisanci', cool: 12, when: s => s.turn >= 4,
    title: 'Nakkaşhane', text: 'Ehl-i hiref, saltanatınızı anlatan bir minyatür albümü hazırlamak istiyor.',
    options: [
      { t: 'Himaye et', e: { hazine: -60, sohret: 3, kalem: 8 }, log: 'Nakkaşhane’ye yeni bir albüm sipariş edildi.' },
      { t: 'İsraftır', e: { ulema: 1 }, log: 'Nakkaşların talebi reddedildi.' }
    ] },
  { id: 'tagsis', who: 'defterdar', cool: 14, when: s => s.hazine < 600 && s.turn >= 3,
    title: 'Akçenin ayarı', text: 'Hazine daraldı. Defterdar, akçedeki gümüşü azaltarak hızla para basmayı teklif ediyor.',
    options: [
      { t: 'Ayarı düşür', e: { hazine: 320, halk: -10, yeniceri: -8, asayis: -4 }, log: 'Akçenin ayarı düşürüldü; çarşıda fiyatlar arttı.' },
      { t: 'Asla', e: { adalet: 2 }, log: 'Tağşiş teklifi reddedildi.' }
    ] },
  { id: 'rusvet', who: 'halk', cool: 8,
    title: 'Kadı rüşvet alıyor', text: 'Galata kadısının rüşvet aldığına dair bir arzuhal geldi. Şahitler hazır bekliyor.',
    options: [
      { t: 'Azlet ve cezalandır', e: { adalet: 6, ulema: -2, halk: 2 }, log: 'Galata kadısı azledildi.' },
      { t: 'Tahkik ettir', e: { adalet: 2 }, log: 'Kadı hakkında soruşturma açıldı.' },
      { t: 'İftiradır', e: { adalet: -5, halk: -3 }, log: 'Rüşvet şikâyeti dikkate alınmadı.' }
    ] },
  { id: 'valide_vakif', who: 'valide', once: true, when: s => !!kinOf(s, 'hafsa') && s.turn >= 2,
    title: 'Manisa’da bir külliye', text: 'Valide Sultan, sancak yıllarınızın geçtiği Manisa’da bir cami ve imaret yaptırmak istiyor.',
    options: [
      { t: 'Destekle', e: { hazine: -150, harem: 6, ulema: 3, sohret: 1 }, then: s => love(s, 'hafsa', 8), log: 'Manisa’da Valide Sultan Külliyesi’nin temeli atıldı.' },
      { t: 'Şimdi değil', e: { harem: -5 }, then: s => love(s, 'hafsa', -6), log: 'Valide Sultan’ın vakfı ertelendi.' }
    ] },
  { id: 'rekabet', who: 'valide', cool: 8, when: s => !!kinOf(s, 'mahidevran') && !!kinOf(s, 'hurrem') && s.turn >= 3,
    title: 'Haremde kıskançlık', text: 'Mahidevran ile Hürrem arasında söz düellosu kavgaya döndü. Harem iki gruba ayrıldı.',
    options: [
      { t: 'Mahidevran’ın yanında ol', e: { harem: 2 }, then: s => { love(s, 'mahidevran', 8); love(s, 'hurrem', -12); }, log: 'Haremde Mahidevran’ın sözü geçti.' },
      { t: 'Hürrem’i koru', e: { harem: -3, keyif: 3 }, then: s => { love(s, 'hurrem', 12); love(s, 'mahidevran', -10); }, log: 'Hürrem padişahın himayesine alındı.' },
      { t: 'Valide çözsün', e: { harem: 3 }, then: s => { love(s, 'hurrem', -3); love(s, 'mahidevran', -3); love(s, 'hafsa', 4); }, log: 'Valide Sultan haremi yatıştırdı.' }
    ] },
  { id: 'nikah', who: 'valide', once: true, when: s => { const h = kinOf(s, 'hurrem'); return h && h.sevgi >= 75 && s.family.filter(c => c.mother === 'hurrem').length >= 2; },
    title: 'Nikâh', text: 'Hürrem’e duyduğunuz bağlılık herkesçe biliniyor. Onunla resmen nikâhlanmak istiyorsunuz; bu, asırlık bir geleneği bozmak demek.',
    options: [
      { t: 'Nikâh kıy', e: { keyif: 12, harem: -3, ulema: -2, sohret: 1 }, then: s => { const h = kinOf(s, 'hurrem'); if (h) { h.role = 'haseki'; h.sevgi = Math.min(100, h.sevgi + 15); } }, log: 'Padişah ile Hürrem’in nikâhı kıyıldı; İstanbul şenliklerle çınladı.' },
      { t: 'Gelenek bozulmasın', e: { ulema: 1 }, then: s => love(s, 'hurrem', -10), log: 'Nikâh fikrinden vazgeçildi.' }
    ] },
  { id: 'sunnet', who: 'sadrazam', once: true, when: s => children(s).filter(c => c.sex === 'm' && ageOf(s, c) >= 7 && ageOf(s, c) <= 14).length >= 2,
    title: 'Sünnet düğünü', text: 'Şehzadelerin sünnet düğünü için Atmeydanı’nda şenlik hazırlanabilir. Halk günlerce eğlenir, elçiler davet edilir.',
    options: [
      { t: 'Muhteşem bir şenlik', e: { hazine: -400, halk: 10, sohret: 8, keyif: 10, yeniceri: 4 }, then: s => flag(s, 'senlik', 2), log: 'Atmeydanı’nda günlerce süren sünnet şenliği yapıldı.' },
      { t: 'Mütevazı bir tören', e: { hazine: -100, halk: 3 }, log: 'Şehzadeler sade bir törenle sünnet edildi.' }
    ] },
  { id: 'safevi', who: 'sadrazam', once: true, when: s => s.year >= 1532,
    title: 'Doğu sınırı', text: 'Bitlis hanı Şah Tahmasb’a sığındı. Safevî kuvvetleri Bağdat’ı ve Van’ı elinde tutuyor.',
    options: [
      { t: 'Irakeyn seferi hazırlansın', e: { ulema: 3, sohret: 3 }, then: s => flag(s, 'bagdat_hazir'), log: 'Doğu seferi için hazırlık başladı.' },
      { t: 'Barış ve ticaret', e: { hazine: 80, ulema: -3 }, log: 'Safevîlerle barış yolu seçildi.' }
    ] },
  { id: 'kitlik', who: 'defterdar', prio: 60, when: s => has(s, 'kitlik'),
    title: 'Kıtlık', text: 'Kuraklık yüzünden Anadolu’da hasat yarıya indi. Zahire fiyatları üç katına çıktı.',
    options: [
      { t: 'Ambarları aç', e: { hazine: -130, halk: 7 }, then: s => flag(s, 'kitlik', false), log: 'Devlet ambarları halka açıldı.' },
      { t: 'Vergileri bir mevsim ertele', e: { hazine: -90, halk: 4, divan: -2 }, then: s => flag(s, 'kitlik', false), log: 'Kıtlık bölgelerinin vergisi ertelendi.' },
      { t: 'Bir şey yapma', e: { halk: -9, asayis: -5 }, then: s => flag(s, 'kitlik', false), log: 'Kıtlığa karşı tedbir alınmadı.' }
    ] },
  { id: 'gaza', who: 'aga', cool: 8, when: s => s.turn - (s.lastCampaign ?? -1) >= 8 && s.turn >= 6,
    title: 'Ocak sefer istiyor', text: 'Uzun zamandır sefere çıkılmadı. Yeniçeriler ganimetsiz kışlalarda sıkılıyor.',
    options: [
      { t: 'Yakında sefer var', e: { yeniceri: 5 }, then: s => flag(s, 'sefer_sozu', s.turn + 4), log: 'Ocağa yakında sefere çıkılacağı müjdelendi.' },
      { t: 'Barış devam edecek', e: { yeniceri: -8, halk: 2 }, log: 'Ocağın sefer isteği geri çevrildi.' }
    ] },
  { id: 'cizye', who: 'defterdar', cool: 12, when: s => s.turn >= 3,
    title: 'Ek vergi teklifi', text: 'Defterdar, gayrimüslim reayadan alınan cizyeye ek bir “avarız” konmasını teklif ediyor.',
    options: [
      { t: 'Ek vergiyi koy', e: { hazine: 130, halk: -6, adalet: -4 }, log: 'Reayaya ek avarız vergisi kondu.' },
      { t: 'Kanun neyse o', e: { adalet: 2 }, log: 'Ek vergi teklifi reddedildi.' }
    ] },
  { id: 'medrese', who: 'seyhulislam', cool: 16, when: s => s.turn >= 5,
    title: 'Medreselerin dersleri', text: 'Medreselerde riyaziye ve hey’et derslerinin azaldığı söyleniyor.',
    options: [
      { t: 'Akli ilimlere yer açılsın', e: { ulema: -3, adalet: 2, siyaset: 6 }, log: 'Medreselerde riyaziye dersleri artırıldı.' },
      { t: 'Gelenek sürsün', e: { ulema: 3 }, log: 'Medrese müfredatı korundu.' }
    ] },
  { id: 'piri_emekli', who: 'sadrazam', once: true, when: s => s.sadrazam === 'piri' && s.year >= 1523,
    title: 'Pîrî Paşa yoruldu', text: 'Yetmişini aşan Pîrî Mehmed Paşa emekliliğini istiyor. Yerine kimin geçeceğini soruyor.',
    options: [
      { t: 'İbrahim geçsin', e: { divan: -5 }, when: s => !!vizier(s, 'ibrahim'), then: s => { retire(s, 'piri'); appoint(s, 'ibrahim'); }, log: 'Pîrî Paşa emekli oldu, İbrahim Paşa sadrazam.' },
      { t: 'Ahmed Paşa geçsin', e: { divan: 3 }, when: s => !!vizier(s, 'ahmed'), then: s => { retire(s, 'piri'); appoint(s, 'ahmed'); }, log: 'Pîrî Paşa emekli oldu, Ahmed Paşa sadrazam.' },
      { t: 'Biraz daha kalsın', e: { divan: -1 }, log: 'Pîrî Paşa’dan görevine devam etmesi istendi.' }
    ] },
  { id: 'deprem', who: 'kadi', prio: 70, when: s => has(s, 'deprem'),
    title: 'Zelzele', text: 'Şiddetli bir deprem surları ve minareleri yıktı, Fatih Camii’nin kubbesi çatladı.',
    options: [
      { t: 'Hassa mimarları onarsın', e: { hazine: -180, halk: 5, ulema: 3 }, then: s => flag(s, 'deprem', false), log: 'Depremde yıkılan yapılar onarıldı.' },
      { t: 'Vakıflar onarsın', e: { hazine: -40, halk: -3 }, then: s => flag(s, 'deprem', false), log: 'Onarım vakıflara bırakıldı.' }
    ] },
  { id: 'kazan', who: 'aga', prio: 95, when: s => s.factions.yeniceri < 20,
    title: 'Kazan kaldırdılar!', text: 'Yeniçeriler çorba kazanlarını devirip Atmeydanı’na toplandı. Vezirlerin kellesini istiyorlar.',
    options: [
      { t: 'Taleplerini karşıla', e: { hazine: -300, yeniceri: 22, sohret: -4 }, log: 'Yeniçeri ayaklanması bahşişle yatıştırıldı.' },
      { t: 'Sadrazamı feda et', e: { yeniceri: 14, divan: -12 }, then: s => { const id = s.sadrazam; retire(s, id); const next = s.court.find(v => !v.gone && v.id !== id); if (next) appoint(s, next.id); }, log: 'Sadrazam azledildi; ocak yatıştı.' },
      { t: 'Sipahileri üzerlerine sür', e: { yeniceri: 6, asayis: -10, ordu_moral: -10, halk: -4 }, log: 'Yeniçeri isyanı kanla bastırıldı.' }
    ] },
  { id: 'isyan', who: 'kadi', prio: 95, when: s => s.factions.halk < 18,
    title: 'Şehirde ayaklanma', text: 'Pahalılıktan bunalan halk, kadılığı bastı. Esnaf dükkânlarını kapattı.',
    options: [
      { t: 'Vergileri indir, ekmek dağıt', e: { hazine: -200, halk: 16 }, then: s => { s.tax = Math.max(0, s.tax - 1); }, log: 'Halkın öfkesi vergi indirimiyle yatıştı.' },
      { t: 'Bostancılar dağıtsın', e: { asayis: 4, halk: 4, adalet: -6 }, log: 'Ayaklanma zorla dağıtıldı.' }
    ] },
  { id: 'fetva', who: 'seyhulislam', prio: 90, when: s => s.factions.ulema < 18,
    title: 'Ulemanın öfkesi', text: 'Medreselerde padişahın dinden uzaklaştığı konuşuluyor. Bazı müderrisler hutbeleri boykot ediyor.',
    options: [
      { t: 'Yeni medreseler vakfet', e: { hazine: -220, ulema: 18 }, log: 'Ulemanın gönlü yeni medreselerle alındı.' },
      { t: 'Şeyhülislamı azlet', e: { ulema: 8, sohret: -5, adalet: -3 }, log: 'Şeyhülislam azledildi.' }
    ] },
  { id: 'entrika', who: 'ibrahim', prio: 90, when: s => s.factions.divan < 18,
    title: 'Divan’da entrika', text: 'Vezirler arasında sadrazamı düşürmek için gizli bir ittifak kurulduğu haber veriliyor.',
    options: [
      { t: 'Elebaşını sürgüne gönder', e: { divan: 12, asayis: 2 }, log: 'Divan’daki entrikanın elebaşı sürgün edildi.' },
      { t: 'Vezirlere hil’at ve ihsan', e: { hazine: -160, divan: 16 }, log: 'Vezirlere hil’atler giydirildi.' }
    ] },
  { id: 'harem_entrika', who: 'valide', prio: 90, when: s => s.factions.harem < 18,
    title: 'Haremde fitne', text: 'Harem ağaları ve kalfalar arasında husumet büyüdü; mektuplar dışarı sızıyor.',
    options: [
      { t: 'Darüssaade ağasını değiştir', e: { harem: 14, hazine: -60 }, log: 'Darüssaade ağası değiştirildi.' },
      { t: 'Haremi Valide’ye emanet et', e: { harem: 10, keyif: -4 }, then: s => love(s, 'hafsa', 6), log: 'Harem tamamen Valide Sultan’a emanet edildi.' }
    ] },
  { id: 'hal', who: 'sadrazam', prio: 120, when: s => s.stats.asayis < 12 && s.factions.yeniceri < 16,
    title: 'Saltanat tehlikede', text: 'Yeniçeriler ve ulema Atmeydanı’nda toplandı. “Padişah tahttan insin” diye bağırıyorlar.',
    options: [
      { t: 'Hazineyi aç, her ne pahasına', e: { hazine: -500, yeniceri: 25, asayis: 10 }, when: s => s.hazine >= 500, log: 'Hazinenin kapıları açıldı; isyan son anda yatıştı.' },
      { t: 'Tahtı veliahda bırak', e: {}, then: s => flag(s, 'feragat'), log: 'Padişah tahttan feragat etti.' }
    ] }
];

// Events between seasons. `p` is a per-season probability.
export const EVENTS = [
  { id: 'bereket', p: s => s.season === 1 || s.season === 2 ? 0.18 : 0, title: 'Bereketli hasat', text: 'Rumeli ve Anadolu’da hasat bol oldu.', e: { hazine: 90, halk: 4 } },
  { id: 'ticaret', p: () => 0.1, title: 'Baharat gemileri', text: 'İskenderiye’den gelen baharat gemileri gümrüğü doldurdu.', e: { hazine: 80 } },
  { id: 'veba', p: s => (s.season === 1 ? 0.08 : 0.03) * (s.buildings.suyolu?.done ? 0.5 : 1), title: 'Veba', text: 'Şehirde veba görüldü.', then: s => flag(s, 'veba'), e: { halk: -3 }, sick: 0.25 },
  { id: 'yangin', p: s => (s.season === 1 || s.season === 2 ? 0.08 : 0.03) * (has(s, 'kagir') ? 0.5 : 1), title: 'Yangın', text: 'Şehirde büyük bir yangın çıktı.', then: s => flag(s, 'yangin'), e: { halk: -3 } },
  { id: 'kitlik', p: s => s.season === 1 ? 0.06 : 0.02, title: 'Kuraklık', text: 'Yağmur yağmadı, ekinler kurudu.', then: s => flag(s, 'kitlik'), e: { halk: -2 } },
  { id: 'deprem', p: () => 0.02, title: 'Deprem', text: 'İstanbul’u şiddetli bir deprem salladı.', then: s => flag(s, 'deprem'), e: { asayis: -5, halk: -4 } },
  { id: 'kuyruklu', p: () => 0.03, title: 'Kuyruklu yıldız', text: 'Gökyüzünde kuyruklu bir yıldız görüldü; müneccimler kötü alamet diyor.', e: { ulema: -2, keyif: -3 } },
  { id: 'nikris', p: s => { const su = s.family.find(p => p.id === s.sultan); return su && (s.year + s.season * 0.25 - su.born) > 40 ? 0.1 : 0; }, title: 'Nikris ağrısı', text: 'Padişahın ayaklarındaki nikris ağrısı arttı.', e: { saglik: -8, keyif: -5 } },
  { id: 'elci_hediye', p: () => 0.06, title: 'Elçi hediyeleri', text: 'Lehistan elçisi kürk ve şahin hediyeleriyle geldi.', e: { sohret: 2, hazine: 40 } }
];

export function appoint(s, id) {
  const v = s.court.find(x => x.id === id);
  if (!v) return;
  const prev = s.court.find(x => x.id === s.sadrazam);
  if (prev && prev.id !== id && !prev.gone) prev.makam = 'Vezir';
  v.makam = 'Sadrazam'; v.gone = false; v.musahip = false;
  s.sadrazam = id;
}
export function retire(s, id) { const v = s.court.find(x => x.id === id); if (v) { v.gone = true; v.makam = 'Emekli'; } }
export { consorts };
