# HANEDAN

30 Eylül 1520 sabahı Topkapı Sarayı’nda Sultan Süleyman’ı yönet. Saray, Tahtakale, Galata, Boğaz ve Üsküdar tek bir Canvas dünyasını paylaşır. Kubbealtı’ndan yürüyerek çıkabilir, yol boyunca çarşıya uğrayabilir ve kıyıdan kayıkla karşıya geçebilirsin. Saray düzeni ve kişilerin günlük işleri oyun için yorumlanmıştır.

## Saltanat arayüzü

Oyun cülûs kartıyla açılır. Kart, tarihi Hicri ve Miladi olarak gösterir. Kayıtlı bir oyunda hazinenin, itibarın ve huzurun özetini verir. Sol üstteki künyede Sultan Süleyman’ın tuğrası, bulunduğun yer, İtibar ve Huzur göstergeleri yer alır. Sağ üstte vakit kadranı güneşi veya hilali gösterir. Altında Seher, Kuşluk, Öğle, İkindi, Akşam ve Yatsı vakitleri ile Hicri tarih ve Hazine bulunur. Yeni bir semte veya binaya girince adı ekranın ortasında kitabe gibi belirir.

Padişah, kürk yakalı ve çintemani desenli kaftanı, sorguçlu büyük sarığı ve ayağının altında dönen altın gülbezekle kalabalıktan ayrılır. Önünde eğilen saray halkı “Hünkârım!”, “Padişahım çok yaşa!” gibi sözlerle selam verir. Alay nizamında muhafızlar alkış tutar. Sabah ve akşam ışık kehribar rengine döner. Gece meşale ışığı padişahın çevresini aydınlatır. Pencereler ferman ve defter sayfası gibi tasarlanmıştır. Ses açıkken düğmeler zil sesi çıkarır. Saltanata başlarken nevbet davulu çalar.

## Padişahın günü

Padişahın altı ihtiyacı vardır: Tokluk, Dinçlik, Temizlik, Keyif, Muhabbet ve Maneviyat. İhtiyaçlar oyun saatiyle azalır. Ortalamaları, düşük kalan ihtiyaçlar ve geçici tesirler ruh hâlini belirler. Ruh hâli Mesrur, Huzurlu, Dalgın, Bunalmış veya Perişan olur. Dinçlik çok azalırsa padişah yavaş yürür. Dinçlik biterse olduğu yerde uyuklar ve itibar kaybeder.

Has Oda’daki yatağa, sofraya, yazı rahlesine, seccadeye ve Harem kapısına dokunarak iş seçilir. Hünkâr Hamamı’nda kurna ve göbek taşı, Arz Odası’nda taht, Hasbahçe’de köşk, Kasımpaşa’da Okmeydanı nişangâhı bulunur. Seçilen işler alttaki iş sırasına girer. Padişah her işin yerine yürür ve işi yapar. Sıradaki bir işe dokunmak onu iptal eder. Elle yürümek bütün sırayı bırakır. Serbest irade açıkken padişah boşta kalınca en çok azalan ihtiyacını kendisi giderir. Uyurken oyun kendiliğinden hızlanır.

Şiir yazmak Şiir, ok atmak Okçuluk, arz dinlemek ve kitap okumak Siyaset hünerini geliştirir. Talim ve seferler Komuta hünerini geliştirir. Arz Odası’nda dinlenen her arz bir karar ister. Karar hazineyi, huzuru, itibarı veya ordu moralini değiştirir. Okmeydanı’nda menzil rekoru kırılırsa itibar artar.

## Hanedan ve yakınlar

Hafsa Sultan, Mahidevran, Hürrem ve Şehzade Mustafa ile Has Oda’daki Harem kapısından geçince sohbet edilebilir, hediye verilebilir veya şiir okunabilir. Valide Sultan nasihat eder. Şehzadeyle oyun oynanabilir ve dersleri dinlenebilir. Musahip İbrahim Has sofrada sohbete gelir. Sadrazam Pîrî Mehmed Paşa istişarede devletin en zayıf yanını söyler. Üç günden uzun ihmal edilen yakınlık azalır. Hürrem’le yakınlık yüksekken Şehzade Mehmed dünyaya gelebilir.

## Ordu ve sefer

Ordu yeniçeri ortaları, kapıkulu sipahileri, topçular ve toplardan oluşur. Ulûfe her yedi günde bir hazineden ödenir. Ödenmeyen ulûfe birikir, moral düşer ve yeniçeriler kazan kaldırabilir. Ordu panelinden asker yazılır, top döktürülür, talim ve erzak emredilir. İskele ambarındaki zahire de ordu erzakına ayrılabilir. Tımarlı sipahiler ve akıncılar yalnızca bir sefer için çağrılır.

Belgrad, Rodos ve Mohaç seferleri sırayla açılır. Sefer haritasında ordu menzil menzil ilerler. Her menzilde yağmur, salgın, bahşiş isteği gibi bir olay seçim ister. Varışta kuşatma veya meydan savaşı başlar. Her turda top ateşi, lağım, akıncı baskını, süvari veya yeniçeri hücumu, aman teklifi ya da geri çekilme emredilir. Zafer ganimet, itibar ve kalıcı günlük gelir getirir. Sefer süresince İstanbul’da geçen günlerin geliri ve ulûfesi dönüşte hesaplanır.

## Yerelde oyna

Proje kökünde `python3 -m http.server 8080 --directory dist` çalıştır, ardından tarayıcıda `http://localhost:8080` aç. Python 3 yeterlidir. Oyun ES modüllerini HTTP üzerinden yükler. Paket kurulumu gerekmez.

## Kontroller

| Girdi | İşlev |
| --- | --- |
| WASD veya yön tuşları | Hareket |
| Shift + hareket | Koş |
| Tıkla veya dokun | Zemine yürü veya görevliye yaklaş |
| E | Yakındaki görevli, at veya tezgâhla etkileş |
| F | Hüküm ver ve vekil görevlendir |
| G | Muhafız çağır veya maiyetin yürüyüş nizamını değiştir |
| M | İstanbul haritasını aç ve hedef seç |
| Y | Padişahın hâli: ihtiyaçlar, tesirler, hünerler ve günün işleri |
| H | Hanedan ve yakınlar |
| O | Ordu ve sefer |
| 1 · 2 · 3 | Oyun hızı: normal, hızlı, çok hızlı |
| J | Vekayinâmeyi aç |
| Boşluk | Duraklat veya sürdür |
| Esc | Pencereyi kapat veya oyunu duraklat |

Saray görevlilerini maiyetine alabilir, görevlerine gönderebilir ve ihsanda bulunabilirsin. Fermanlar görevlilerin rotalarını, sarayın görünümünü veya hazineyi değiştirir. Görevliler binaların açık kapılarından yürüyerek geçer. Akşam meydan görevlileri Kubbealtı’na çekilir. Hazineye gece yarısında tahsisat gelir. İlerleme aynı tarayıcıda ve aynı site adresinde otomatik kaydedilir.

## Kaynak düzeni

| Dosya | Sorumluluk |
| --- | --- |
| dist/src/data.js | Yer adları, iş noktaları, günlük rotalar ve ferman tanımları |
| dist/src/geography.js | Dünya koordinatları, bina ayak izleri, kıyılar ve çarpışmalar |
| dist/src/protocol.js · foot-traffic.js | Maiyet, yol verme ve ulakların eşgüdümü |
| dist/src/world-route.js | Oyuncu ve halk için ortak yol bulma |
| dist/src/terrain.js · cartography.js | Dünya karoları, radar ve şehir haritası |
| dist/src/simulation.js | Dünya saati, emirler, maiyet, NPC davranışı, kayıt ve olaylar |
| dist/src/sultan.js | Padişahın ihtiyaçları, ruh hâli, iş sırası, eşyalar, hünerler, arzlar ve hanedan |
| dist/src/army.js | Ordu, ulûfe, sefer menzilleri, olaylar ve savaş turları |
| dist/src/chambers.js · warfare-art.js | Döşenmiş odalar, faaliyet duruşları, güvercinler, gece ışıkları, sefer haritası ve savaş sahnesi |
| dist/src/art.js | Canvas 2D mimari, bitki, su, kıyafet ve portre çizim komutları |
| dist/src/render.js | Kesintisiz kamera, görünen karoların önbelleği, çatıların açılması ve animasyon |
| dist/src/main.js | Giriş, oyun döngüsü, defterler, ses ve kullanıcı arayüzü |
| test/palace.test.js | Başsız simülasyon ve rota testleri |
| test/life.test.js | İhtiyaç, iş sırası, serbest irade, hanedan, ulûfe ve sefer testleri |

Saray, karakterler, portreler ve harita kodla çizilir. Oyun harici resim, yazı tipi veya ağ servisi yüklemez.

## Sistemi genişletme

Bir modülü `game.register(ad, { tick, event })` ile simülasyona bağla. `tick(dt, game)` dünya çalışırken geçen saniyeyi alır. `event(tür, veri, game)` ferman ve kayıt olaylarını dinler. Örneğin yeni bir ekonomi modülü, `decree` olayında emir kimliğini okuyup iaşe talebi oluşturabilir. Yeni durum alanlarını `fresh()` içine ekle ve `restore()` içinde önceki kayıtlar için varsayılan değer tanımla. Kullanıcıya gösterilecek olayları `game.log(metin)` ile vekayinâmeye ekle.

Ekonomi, diplomasi, savaş, hanedan ve veraset bu arayüz üzerinden genişletilebilir. Bu prototipte hazine, günlük tahsisat, itibar ve huzur işler. Kapsamlı devlet sistemleri ileriki sürümlerin kapsamındadır.

## Testler

Node.js 20 veya yenisiyle proje kökünde `npm test` çalıştır. Testler eşiklerden yürümeyi, Boğaz geçişini, eski kayıtların dönüşümünü, çarpışmayı, günlük rotaları, fermanların maliyetini ve NPC hareketini, kayıt yüklemeyi ve sistem olaylarını kontrol eder.

## İstanbul ve oyun içi HUD

Kamera oyuncuyu izler. Saraydan doğuya yürüyerek ahırlara ve çarşıya, güneydoğuya yürüyerek iskeleye ulaşılır. Radara dokunarak haritayı açabilir ve işaret koyabilirsin. Sağ alttaki Buyruk mührü (Tab) altı kısayolu açar. Hüküm vermek için F, maiyeti çağırmak için G, vakıf kurmak için V kullanılır. Teşkilat (T), Harita (M), Defter (J) ve Heybe (I) klavyeden veya defter sekmelerinden açılır. Esc açık paneli kapatır veya oyun menüsünü açar. Dokunmatik ekranda sol çubuğu sürükleyerek yürür, kenarına çekerek koşarsın. Teşkilat araması tüm kadroda isim, görev ve birim bulur. Kırat’ın yanında E ile bin, R ile in. E ile çeşmede matara doldurabilir, çarşıda ekmek alabilir veya iskele ambarında bir vekile sevk emri verebilirsin.

## Huzur ve maiyet

Muhafız çağrısı en yakındaki müsait muhafızları yürüyerek huzura getirir. Yakın nizamda iki yanına, alay nizamında daha geniş aralıklarla saf tutarlar. Açık kapılardan geçerken saf daralır. Seni gören halk eğilir, muhafızlar selam verir. Yoluna çıkan kişi yer bulunca kenara çekilir ve başladığı işe döner. Karşılaşan yayalar da dar yolda birbirine yol verir.

Hüküm defterindeki arz, bölgenin kiler kaydı, huzuru ve mevcut muhafız sayısına göre hazırlanır. Mühürlenen hükmü vekilin icra eder. Müsait bir posta görevlisi sonucu icra noktasından alır ve seni bulur. Beklemek istersen ekrandaki hüküm kaydını açıp **Sonraki arza kadar bekle** düğmesine dokunabilirsin. Kayıt yüklendiğinde yoldaki ulak görevini sürdürür.

## Mesai ve hükümler

F ile hüküm defterinde bölge, miktar ve vekil seçilir. Zahire sevki iskele stokundan ayrılır. Hamal başka vazifedeyken iskeleye yeni mal girmez. Bölgeye ulaşan zahireyle aş dağıttırılabilir. Muhafız konuşlandırmak tahsilatın huzura maliyetini düşürür. Aynı anda birden çok vekile ayrı emirler verilebilir.

Mesai defteri 281 kişinin görevini, amirini, tamamladığı işleri ve birim stoklarını gösterir. Mesai, öğle molası ve istirahat oyun saatine bağlıdır. Her NPC kendi iş noktasına yürür. Gerekli malzeme eksikse bekler. Oyuncu başka bölgedeyken veya defterden zaman geçirirken aynı simülasyon çalışır. Tarayıcı kapalıyken oyun saati durur.

Meslek girdileri ve çıktıları `dist/src/work.js`, bölge hesapları ve emirlerin icrası `dist/src/council.js` içinde tanımlıdır.

## Teşkilat

Mevcut on bir karaktere otuz birimde dokuzar kadro eklenir. Sicil kimlikleri sabittir. Eski kayıtlardaki ilerleme korunur. İsimler, görev dağılımı ve yetki basamakları oynanış için kurgulanmıştır.

Birim amirine uzmanlığına uygun bir hüküm verildiğinde müsait astlarından biri işi sahada yürütür. Her ikisi de sonuç alınana veya hüküm geri çekilene kadar meşguldür. F menüsündeki mesai defterinde birimin işlerine altı saat öncelik verilebilir. Atölyelerde kabul, işleme, denetim, onay ve teslim aşamaları ayrı stok tutar. Deri saraçlara, koşum ahıra, dokuma terzilere gider. Birimler, makamlar ve iş tarifleri `institutions.js`, siciller ve bağlılıklar `roster.js` içindedir.

## İstanbul, mesai ve izin

Harita (M) bütün İstanbul’u gösterir. Haritaya dokun veya listeden bir yer seç ve **Buraya git** düğmesine bas. Radar seçtiğin rotayı gösterir. Bir yön tuşu veya dokunmatik çubuk yolculuğu keser. Oyuncu suya ulaştığında yolculuk kayıkla sürer. Karaya çıkınca yürüyüşe devam eder. Binaya yaklaşıp eşiği geçtiğinde çatı açılır, sokak görünür kalır. Önceki sürümde kaydedilmiş yerel konumlar ilk yüklemede dünya koordinatlarına dönüştürülür. Saray yaklaşımında Alay Meydanı ve Bâbüsselâm, Divan Meydanı’nın batısında Kubbealtı ve doğusunda mutfaklar yer alır. Bâbüssaâde iç avluya, Arz Odası’na ve Hasbahçe yoluna açılır. Semt mesafeleri, bina içleri ve parseller oynanış ölçeğinde yorumlanmıştır.

Atölye görevlileri girdileri alır, tezgâha taşır, işler ve teslim noktasına yürür. Ürün teslimde kayda geçer. Haftalık izin sırası, akşam gezisi, yemek ve gece nöbeti kişiye göre değişir. Galata meyhanesi ile han 1520’de açıktır. Tahtakale’de şerbet tezgâhı başlangıçta kullanılabilir. Kahvehane oyun takviminde 1554’te açılır.

Harita → Emlak ve imar ile ev veya mevcut yalı satın alınır. İki ayrı arsa cami ve yalı yapımına ayrılmıştır. Kalfayla usta sahaya geldikten sonra 120 oyun dakikası çalışır. Tamamlanan yapının içi ziyaret edilebilir.

Yerleşim ve dönem için [Milli Saraylar](https://www.millisaraylar.gov.tr/Lokasyon/2/Topkapi-Sarayi) ve [TDV İslâm Ansiklopedisi](https://islamansiklopedisi.org.tr/kahvehane) esas alındı.

## Mahalle sofraları ve yeni semtler

Eyüp İmareti, Kasımpaşa Kalafathanesi ve Beşiktaş Kayıkhanesi tek haritada ziyaret edilebilir. Haritayı sürükleyebilir, büyütebilir ve seçtiğin yere rota çizebilirsin.

Buyruk → Vakıflar ile seçtiğin mahalleye 360 akçe ayırabilirsin. Her dağıtım bir çuval zahire ve 120 akçe kullanır. Vekil iskeleye gidip zahireyi mahalleye götürür. Sofraya ulaşan en çok dört hane pay alır. Aynı mahallede günde bir kez dağıtım yapılır. Dağıtım kaydı ve pay alan kişilerin hatırası oyunla birlikte saklanır.

Kişinin mizacı yürüyüş temposuna, selamlaşmasına ve akşam uğradığı yerlere yansır. Hareket ve kamera çizimleri, sabit aralıklarla çalışan simülasyonun iki adımı arasındaki konumu kullanır.
