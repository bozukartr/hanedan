# HANEDAN · Tebdil

**İstanbul, 1520 sonbaharı.** Süleyman tahta çıkalı bir ay olmamıştır ki hazine defterlerinin arasından mühürsüz bir mektup çıkar: *“Cuma günü Atmeydanı’nda kartal düşecek.”* Kartal, padişahın kendisidir. Divan’a gitmek, mektubu yazanı uyarmak demektir. Bu yüzden Süleyman tüccar kaftanını giyer ve tebdil-i kıyafetle halkın arasına karışır.

HANEDAN, tarayıcıda oynanan üçüncü şahıs bir açık dünya oyunudur ve önce telefon için tasarlandı. Tarihî yarımada, Galata ve Üsküdar insan ölçeğinde, yürünebilir bir şehirdir. Sokaklarda halk dolaşır, gece bekçileri devriye gezer. Ata biner, kayık kürek çeker, gün batarken Haliç’i geçersin. Görüntünün tamamı kodla üretilir. Sesler de oyun içinde sentezlenir; dışarıdan resim ya da ses dosyası yüklenmez.

## Şehir

Topkapı Sarayı ve avluları, Ayasofya, Atmeydanı, Çemberlitaş, Kapalıçarşı, Beyazıt, Eski Saray, Eminönü iskelesi, Galata ve kulesi, Tophane, Üsküdar, Kız Kulesi, Kumkapı, deniz ve kara surları haritadadır. Bunların arasını dört binden fazla bina, ağaç, çeşme, dükkân ve dar sokak doldurur.

Gün ve gece döngüsü vardır. Gündüz sokaklar kalabalıktır. Gece halk evine çekilir, yoldakiler fener taşır, pencerelerden ışık sızar ve şehir mavi ay ışığına bürünür.

## Hikâye

Altı görev bir zincir halinde ilerler. Her biri ara sahnelerle açılır ve kapanır; sahneler atlanabilir.

1. **Tebdil-i Kıyafet:** Gece yarısı Has Oda’da başlar. İbrahim’in peşinden avlulardan geçip saraydan gizlice çıkarsın.
2. **Çarşının Kulağı:** Kapalıçarşı’da Kara Yusuf’u bulur, yankesici Cafer’i sokak sokak kovalarsın.
3. **Balık Pazarı:** Eminönü’nde iki adamın konuşmasını fark edilmeden dinlersin, ardından kayıklarını Galata’ya kadar izlersin.
4. **Kırmızı Fener:** Galata’nın meyhanesinde Lorenzo’nun bravolarıyla dövüşürsün. Sonra gece bekçilerinden kaçarsın.
5. **Atmeydanı Koşusu:** Sipahi Davud Bey’le Atmeydanı’nda at yarışına girersin.
6. **Kartal Düşmeyecek:** Cuma selamlığında alayla Ayasofya’ya ilerlerken kalabalıktaki Gölge’yi yakalarsın.

İlk görevden sonra şehir serbestçe dolaşılabilir; sıradaki görevin işareti haritada bekler. Görevlerin ödülleri yeni imkânlar açar: kayık kiralamak, daha keskin bir kılıç, Rüzgâr adlı kır at ve hünkâr kaftanı.

## Yan işler

- **At yarışı:** Atmeydanı’nda dört sipahiye karşı iki tur koşulur. Bahis yatırırsın; kazanırsan bahsin iki katını alırsın.
- **Lale soğanları:** Şehrin köşelerine on iki soğan saklanmıştır. Her biri 15 akçe getirir.
- **Terzi:** Tüccar, derviş, sipahi ya da yeniçeri kılığına girersin.
- **At Pazarı:** Doru, Al ve Yağız atlarını satın alabilirsin.
- **Börekçi ve çeşmeler:** Börek yiyerek ya da çeşmeden su içerek yaralarını sararsın.
- **İskeleler:** Kayık tutup Haliç’te ya da Boğaz’da kürek çekersin.
- **Harita:** Hedef koyduğun yere giden yol mini haritada altın çizgiyle görünür.

**Asayiş.** Halktan birine kılıç vurursan bekçiler fenerlerini yakar; bir bekçiye vurmak daha ağır bir suçtur. Aranma düzeyi üç fenere kadar çıkar. Gözden kaybolursan peşini bırakırlar. Yakalanırsan en yakın karakolda uyanırsın.

## Kontroller

| | Telefon | Bilgisayar |
| --- | --- | --- |
| Yürümek | Sol yarıda başparmakla sürükle | W A S D |
| Bakmak | Sağ yarıda sürükle | Fare (tıklayınca kilitlenir) |
| Koşmak / dörtnala | Koş düğmesi | Shift |
| Kılıç | Kılıç düğmesi | Q ya da sol tık |
| Zıplamak / yuvarlanmak | Zıpla ve Yuvarlan düğmeleri | Boşluk, C |
| Eylem (bin, in, konuş, al) | Parlayan eylem düğmesi | E |
| Atı ıslıkla çağırmak | At nalı düğmesi | H |
| Harita / menü | Sağ üstteki düğmeler | M, Esc |

Telefon hem yatay hem dikey tutulabilir. Dikey tutulduğunda kamera biraz geri çekilir ve arayüz yeniden yerleşir.

## Kayıt

Oyun kendi kendine kaydeder: her görevin sonunda, menüden çıkarken ve serbest dolaşırken yirmi saniyede bir. Kayıt tarayıcının yerel deposunda tutulur. Açılış ekranındaki **Devam** düğmesi kaldığın yerden sürdürür.

## Yapı

Derleme adımı yoktur. `dist/` klasörü olduğu gibi yayımlanır ve bütün kod tarayıcıda çalışan ES modülleridir.

```
dist/
  index.html            Yükleme ekranı, açılış menüsü, HUD ve dokunmatik düğmeler
  styles/app.css        Mobil öncelikli arayüz (yatay ve dikey)
  src/main.js           Açılış: dünyayı adım adım kurar, açılış ekranında şehri gezdirir
  src/world/            Şehir ve çizim
    map.js              Kıyılar, tepeler, yollar, kapılar, iskeleler, yer adları ve arazi
    streets.js          Sokak ağı, yol bulma (A*) ve ayrı ağların birleştirilmesi
    grid.js             Yürünebilirlik ve çatı yükseklikleri
    city.js             Surlar, evlerin ve ağaçların yerleşimi
    landmarks.js        Saray, camiler, çarşı, Galata, iskeleler
    models.js, geometry.js  Yapı parçaları ve birleştirilmiş geometri
    openworld.js        Parçalara bölünmüş dünya, su, gökyüzü, uzak görünüm
    sky.js, engine.js   Gün ve gece ışığı; çizici, kalite kademeleri, kare döngüsü
  src/actors/           Eklemli, örneklenmiş insanlar ve atlar
  src/game/             Oyun
    game.js             Oyun döngüsü, dükkânlar, kayıt, açılış ve başlangıç
    player.js, camera.js, input.js  Oyuncu, üçüncü şahıs kamera, dokunmatik ve klavye girişi
    crowd.js, law.js, combat.js     Halk, bekçiler ve aranma, dövüş
    missions.js, story.js           Görev adımları ve “Tebdil” hikâyesi
    fx.js               İşaretler ve efektler
  src/ui/               HUD, mini harita, sentezlenen ses ve simgeler
  vendor/three.min.js   three.js 0.187.0 (yalnızca kullanılan sınıflar)
  fonts/                Cormorant Garamond (SIL OFL)
test/                   Dünya ve hikâye testleri
tools/three-entry.js    three.js paketine giren sınıfların listesi
```

Telefonda akıcı çalışması için şu yollara başvuruldu:

- Şehir, birleştirilmiş geometri parçalarına bölünür. Uzaktaki parçalar sade hallerine geçer, görüş dışındakiler hiç çizilmez.
- İnsanlar, atlar ve ağaçlar örneklenmiş ağlarla (instanced mesh) çizilir.
- Gölgelendiriciler yükleme ekranında önceden derlenir.
- Grafik kalitesi Düşük, Orta ve Yüksek kademelerinden birine ayarlanabilir. Kare hızı düşerse kalite kendiliğinden bir kademe azalır.

## Çalıştırma ve test

```bash
npm start
```

Ardından tarayıcıda `http://localhost:8080` adresini aç.

```bash
npm test
```

Testler Node’un yerleşik test aracıyla tarayıcısız çalışır ve şunları sınar:

- arazi ve kıyılar
- sokak ağının bütünlüğü ve yol bulma
- evlerin sokaklara ve birbirine taşmaması
- iskeleler ve karakollar
- görev zincirinin, işaretlerin ve yarış pistinin tutarlılığı
- modül bağlantıları

Geliştirme için adres parametreleri:

- `?debug` oyunu `window.G`, motoru `window.E`, dünyayı `window.W` olarak açar.
- `?q=low|medium|high` grafik kalitesini seçer.
- `?shot=0..4&st=saniye` açılış ekranında tek bir kamera çekimini sabitler.

### three.js paketini yeniden üretmek

```bash
npm i --no-save three@0.187.0 esbuild
```

```bash
npx esbuild tools/three-entry.js --bundle --minify --format=esm --legal-comments=eof --outfile=dist/vendor/three.min.js
```

Yeni bir three.js sınıfı kullanıldığında `tools/three-entry.js` dosyasına eklenmelidir. Paket değişince `dist/src/three.js` ve `index.html` içindeki `three.min.js?v=` sürüm numarası birlikte artırılır; testler ikisinin aynı olduğunu denetler. Modüller three.js’i `dist/src/three.js` üzerinden göreli yolla alır, bu yüzden oyun import map desteklemeyen tarayıcılarda da açılır.

## Yayın

Her güncelleme güncel `main` üzerinden açılan ayrı bir dalda hazırlanır. Dal gönderildiğinde GitHub Actions `main` hedefli bir PR açar ya da açık olanı kullanır. Ardından birleşim sonucunu test eder; testler geçerse birleştirir ve GitHub Pages yayınını başlatır.

## Lisanslar

- three.js: MIT
- Cormorant Garamond: SIL Open Font License (`dist/fonts/OFL.txt`)
