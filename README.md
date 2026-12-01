# HANEDAN

**Bir saltanatın hikâyesi.** 1520 sonbaharında Topkapı’da tahta çıkan Sultan Süleyman olarak başlarsın. Divan’da hüküm verir, sarayın içinde gününü yaşar, ordunun başında sefere çıkarsın. Bir gün tahtı çocuklarından birine bırakırsın.

Oyun tarayıcıda çalışır ve öncelikle telefon için tasarlandı. Bütün görüntü, Boğaz kıyısındaki Topkapı ile tarihî yarımadanın üç boyutlu, alçak poligonlu bir maketidir. Ses de oyun içinde üretilir; ayrıca ses dosyası yoktur.

## Oynanış

Her mevsim aynı düzenle ilerler:

1. **Divan-ı Hümayun.** Sadrazam, defterdar, şeyhülislam, ocak ağası ve başkaları arz getirir. Verdiğin her karar hazineyi, devletin asayiş, şöhret ve adalet değerlerini, ayrıca halk, yeniçeri, ulema, divan ve harem zümrelerini etkiler. Siyaset hünerin arttıkça kazançlar büyür, kayıplar küçülür.
2. **Üç vakit: sabah, öğle, akşam.** Haritadaki altın işaretlerden birine dokunursun ve padişah maiyetiyle oraya yürür. Seçebileceğin faaliyetler şunlardır:
   - Has Oda’da istirahat ya da dua
   - Kubbealtı’nda kafesin ardından Divan’ı dinlemek
   - Arz Odası’nda kabul
   - Harem’de Valide Sultan ve hasekiler
   - Hünkâr Hamamı
   - Hasbahçe
   - Sofa Köşkü’nde şiir ve sohbet
   - Enderun
   - Ayasofya’ya Cuma Selamlığı
   - Çarşı’da tebdil-i kıyafet
   - Atmeydanı’nda cirit
   - Gülhane’de ok ve av

   Her faaliyet padişahın sıhhatini, keyfini ve hünerlerini (siyaset, kılıç, kalem, takva) değiştirir.
3. **Mevsimin hesabı.** Vergi gelirleri, ulûfe, saray masrafı, doğumlar, ölümler, tamamlanan eserler ve rastgele olaylar raporda gösterilir.

Panellerden şunları yönetirsin:

| Panel | İçerik |
| --- | --- |
| **Padişah** | Sıhhat, keyif, hünerler ve unvanlar |
| **Devlet** | Hazine ve vergi, zümreler, imar, kanunnameler, vezirler |
| **Ordu** | Asker toplama, talim ve sefer hazırlığı |
| **Hanedan** | Valide, hasekiler, şehzadeler ve sultanlar |
| **Defter** | Vekayinâme (olay kaydı) ve ayarlar |

**Sefer.** Seferler ilkbahar ya da yazın başında hazırlanır. Hedefler Belgrad, Rodos, Mohaç, Viyana ve Bağdat’tır. Ordu, masadaki parşömen harita üzerinde menzil menzil ilerler ve her menzilde bir olayla karşılaşır.

Savaşa padişah komuta ediyorsa emirleri sen verirsin:

- top ateşi
- ileri ya da dur
- süvari hücumu
- lağım (kuşatmada) ya da sahte ricat (meydan savaşında)
- mehter
- padişahın saflara katılması

Serdar komuta ediyorsa savaşı izleyebilir ya da yalnızca raporunu okuyabilirsin. Fetihler kalıcı gelir ve şöhret getirir.

**Hanedan.** Hasekilerle geçen vakit çocuk doğurabilir. Şehzadeler on altı yaşında sancağa çıkar, sultanlar evlenir. Padişah ölünce ya da tahttan çekilince tahta kimin geçeceğini sen seçersin. Erkek varis kalmazsa hanedan sona erer.

## Kontroller

| | Telefon | Bilgisayar |
| --- | --- | --- |
| Kaydır | Tek parmakla sürükle | Sürükle |
| Yakınlaş / uzaklaş | İki parmakla sıkıştır | Fare tekerleği |
| Döndür | İki parmakla çevir | Sağ tuşla ya da Shift ile sürükle |
| Padişahı takip et | Padişaha dokun | Padişaha tıkla |

## Yapı

Derleme adımı yoktur. `dist/` klasörü olduğu gibi yayımlanır ve bütün kod tarayıcıda çalışan ES modülleridir.

```
dist/
  index.html          Ekran iskeleti (HUD, paneller, savaş arayüzü)
  styles/app.css      Mobil öncelikli arayüz
  src/main.js         Açılış: motor, dünya ve arayüz
  src/core/           Saf oyun kuralları, tarayıcısız da çalışır
    state.js          Durum, rastgelelik, etkiler, kayıt
    content.js        Hanedan, faaliyetler, eserler, kanunlar, hedefler
    cards.js          Divan arzları ve mevsim olayları
    game.js           Mevsim döngüsü, bütçe, hanedan ve veraset
    campaign.js       Sefer hazırlığı, menzil olayları, savaş sonrası
    battle.js         Alay düzeyinde savaş benzetimi
  src/world/          Üç boyutlu dünya (three.js)
    engine.js         Çizici, kalite kademeleri, dokunmatik kamera
    terrain.js, sky.js, architecture.js, nature.js, effects.js
    people.js         Örneklenmiş (instanced) insanlar ve atlar
    life.js, scenes.js  Saray halkı ve faaliyet sahneleri
    wartable.js       Sefer haritası masası
    battlefield.js    Savaş meydanı
  src/ui/             Arayüz, simgeler, portreler ve ses
  vendor/three.min.js three.js 0.187.0 (yalnızca kullanılan sınıflar)
  fonts/              Cormorant Garamond (SIL OFL)
test/core.test.js     Kural testleri
tools/three-entry.js  three.js paketine giren sınıfların listesi
```

Telefonda akıcılık için şu yollara başvuruldu:

- Bütün saray tek bir birleştirilmiş geometri olarak çizilir.
- Evler, ağaçlar ve insanlar örneklenmiş ağlarla (instanced mesh) çizilir.
- Grafik kalitesi Düşük, Orta ve Yüksek kademelerinden birine ayarlanabilir.
- Kare hızı düşerse kalite kendiliğinden bir kademe azalır.

## Çalıştırma ve test

```bash
npm start
```

Ardından tarayıcıda `http://localhost:8080` adresini aç.

```bash
npm test
```

Testler Node’un yerleşik test aracıyla yalnızca oyun kurallarını sınar. Sınanan konular şunlardır:

- cülûs
- vakitler
- imar
- kanunlar
- doğum
- veraset
- Belgrad seferi
- kayıt
- 200 mevsimlik bir saltanat

Geliştirme için adres parametreleri:

- `?debug` dünyayı `window.__world`, `__engine` ve `__app` olarak açar. `debug` ile birlikte şu parametreler de çalışır:
  - `season=0..3`
  - `hour=0..24`
  - `weather=rain|snow`
  - `proj=selimiye:1` (eserin inşa ilerlemesi)
  - `cam=x,z,mesafe,yaw,pitch` (kamera konumu)
- `?q=low|medium|high` grafik kalitesini seçer.

### three.js paketini yeniden üretmek

```bash
npm i --no-save three@0.187.0 esbuild
```

```bash
npx esbuild tools/three-entry.js --bundle --minify --format=esm --legal-comments=eof --outfile=dist/vendor/three.min.js
```

Yeni bir three.js sınıfı kullanıldığında `tools/three-entry.js` dosyasına eklenmeli ve `index.html` içindeki `three.min.js?v=` sürüm numarası artırılmalıdır.

## Yayın

Her güncelleme güncel `main` üzerinden açılan ayrı bir dalda hazırlanır. Dal gönderildiğinde GitHub Actions `main` hedefli bir PR açar (ya da açık olanı kullanır). Ardından birleşim sonucunu test eder; testler geçerse birleştirir ve GitHub Pages yayınını başlatır.

## Lisanslar

- three.js: MIT
- Cormorant Garamond: SIL Open Font License (`dist/fonts/OFL.txt`)
