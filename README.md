# Pano Atölyesi — ilk taslak

Elektrik tesisatı uygulama panosu üzerinde eleman yerleştirmek ve serbest kablo çizmek için tarayıcıda çalışan, bağımlılıksız bir taslak.

![Pano Atölyesi — masaüstü önizlemesi](onizleme.png)

![Seçili kablo ve kablo ayarları](onizleme-secili.png)

![Üç klemensli anahtarlar, üç uçlu enerji girişi ve küçük ek noktası](onizleme-klemensler.png)

## Açmak

`index.html` dosyasını Chrome, Edge veya Firefox ile açmak yeterlidir. Kurulum, derleme veya internet bağlantısı gerekmez.

Program her açılışta temiz ve boş panoyla gelir. Denemek için sağdaki **Örnek düzeni yükle** düğmesini kullanabilirsiniz.

## Neler var

- **Elemanlar:** Buton, zil, adi anahtar, komütatör anahtar, vaviyen anahtar, ara vaviyen, sigorta, lamba, kapı otomatiği, priz, enerji girişi ve ek noktası. Kasa ve buat ayrı eleman değildir; panonun delikleridir. Anahtar türleri simgelerinden ayırt edilir.
- **Yerleştirme:** Elemanı paletten panoya sürükleyin ya da tıklayıp panoda bir noktaya tıklayın. Deliklere yakın bırakılan elemanlar delik merkezine yapışır.
- **Bağlantı noktaları:** Her elemanın kablo uçları görünür. Adi anahtarda 2, komütatör ve vaviyen anahtarda 3 uç vardır. Enerji girişinde soldaki Faz (L), sağdaki Nötr (N), alttaki Toprak (PE) ucudur.
- **Kablo çizimi:** Kablo bir bağlantı noktasından başlar ve başka bir noktaya bağlanana kadar açık kalır. Bağlanmadan Esc’ye basılır ya da pano dışına tıklanırsa iptal olur. Dik açıda boş yere her tıklama köşe koyar ve yönü yatay/düşey arasında değiştirir; serbest çizimde kablo farenin izini takip eder.
- **Dik açı:** **Dik açılı kablo** seçiliyken (varsayılan) köşeler yuvarlatılmış yatay ve düşey parçalar çizilir. Hiç köşe koymadan iki uca tıklanırsa güzergâh kendiliğinden kurulur. Eleman taşınınca dik açılar korunur. Ayar yalnızca yeni kabloları etkiler.
- **Renk:** Kahverengi (L), siyah, mavi (N), sarı-yeşil (PE), kırmızı, gri, turuncu, beyaz. Sarı-yeşil hat, toprak kablosu gibi çizilir. Renk listesi seçili kablonun rengini gösterir; seçim yoksa yeni çizgileri etkiler.
- **Kalınlık:** 1–12 px arası sürgü. Seçili kablo varsa onun kalınlığını değiştirir.
- **Düzenleme:** Yeni çizilen kablo seçilmez; renk ve kalınlık sonraki çizgilere uygulanır. Mevcut bir hattı veya elemanı değiştirmek için “Seç” aracını kullanın. Elemanı gövdesinden sürükleyerek her iki araçta da taşıyabilirsiniz; kabloda renk/kalınlık değiştirin. Sağ paneldeki çöp kutusu veya Delete tuşu seçiliyi kaldırır.
- **Simülasyon:** **Enerji ver** düğmesiyle devre denenir. Adi, komütatör ve vaviyen anahtarlar tıklayınca konum değiştirir; buton basılı tutulduğu sürece kapalıdır. Faz ve nötrü tamamlanan lamba, zil, kapı otomatiği ve priz etkinleşir; eksik olan sağ panelde yazar. Faz–nötr veya faz–toprak kısa devresinde enerji kesilir. Aynı uca gelen kablolar birbirine bağlıdır; bir elemanın farklı uçları birbirine bağlı değildir. Simülasyonda düzenleme kapalıdır (çıkış: Esc).
- **Görevler:** Sağ paneldeki listeden bir görev seçilir (adi anahtarlı lamba, topraklı priz, butonla zil, iki butonla kapı otomatiği, komütatör, vaviyen). **Kontrol et** tüm anahtar konumlarını dener; kablo güzergâhı serbesttir. Görev seçiliyken **Örnek düzeni yükle** düğmesi kapalıdır. Panoda yalnızca görevde istenen cihazlar bulunmalıdır (ek noktası serbest). Yanlış kablo rengi görevi engellemez, ipucu olarak gösterilir. Tamamlanan görevler tarayıcıda saklanır.
- **Çıktı:** **PNG olarak indir** ve **Yazdır** düğmeleri panoyu ad, tarih ve malzeme listesiyle tek görüntüye çizer.
- **Sigorta:** Simülasyonda kısa devreyi kesebiliyorsa sigorta atar; tıklayınca yeniden kurulur. Sigortalı lamba ve ara vaviyen görevleri de vardır; sigorta diğer görevlerde de kullanılabilir.
- **Kablo taşıma:** Bağlı bir kablonun parçasından tutup sürükleyin; dik açılı kabloda parça kendine dik yönde kayar, uçlar bağlı kalır. Serbest çizim tutulan yerden esner. Sürüklemeden tıklamak ek yapar.
- **Başlangıç yönü:** Kablo başladıktan sonra başlangıç noktasına tekrar tıklamak yönü yatay/düşey arasında değiştirir.
- **Ek yapma:** Ek yalnızca buat ve kasa deliklerinin içinde yapılır; kablonun delikten geçen kısmına tıklayın (gerekirse parçayı deliğin içine sürükleyin). Bir kablonun üzerine tıklayınca orada ek oluşur ve yeni kablo oradan başlar; açık bir kabloyu başka bir kablonun üzerinde bitirmek de ek yapar. Ekten çıkan kol silinince ek kalkar ve ana hat yeniden birleşir.
- **Ek noktası:** Paletten yalnızca buat veya kasa içine bırakılır; oradan geçen kabloları birleştirir. Kutudan dışarı sürüklenemez.
- **Geçmiş:** Geri al / yinele; en fazla 80 adım.
- **Kayıt:** Pano her açılışta boş gelir. Çalışma tarayıcıda otomatik saklanır ve **Son çalışmayı getir** düğmesiyle geri alınır (yalnızca bir önceki çalışma tutulur). **Kaydet** düğmesi projeyi JSON olarak indirir, **Aç** düğmesi JSON projesi yükler (panoda çalışma varsa önce onay ister).
- **Mobil:** Dar ekranlarda on iki elemanın tamamı ızgara düzeninde görünür. Dokunmatikte elemanı tıklayıp panoya dokunarak yerleştirin; bağlantı noktalarına dokunarak kablo başlatabilirsiniz. Taşıma sırasında eleman etiketleri gizlenir; seçilen elemanın adı sağ panelde görünür.

### Klavye kısayolları

| Kısayol | İşlev |
| --- | --- |
| Ctrl/Cmd + Z | Geri al |
| Ctrl/Cmd + Shift + Z | Yinele |
| Delete / Backspace | Seçili elemanı veya kabloyu kaldır |
| Esc | Yerleştirmeyi veya aktif kablo çizimini iptal et, seçimi bırak |

## Pano yerleşimi

Ahşap zemin üzerinde, 622 × 740 px tasarım ölçüsünde, orta eksene göre simetrik:

| Delik | Adet | Yer |
| --- | --- | --- |
| Büyük | 3 buat | Orta sütun |
| Orta | 8 kasa (anahtar, priz…) | İki yanda ikişer, iki sıra; dört sütun eşit aralıklı |
| Küçük | 6 alıcı çıkışı (lamba, zil, kapı otomatiği…) | En dış sütunlar, buat sıraları |
| Küçük | 2 enerji girişi | En altta, ortada |

Görseli yeniden üretmek için delik listesini `tools/pano-uret.mjs` ve `app.js` içindeki `HOLES` dizisinde birlikte değiştirip `node tools/pano-uret.mjs` çalıştırın (Brave veya Chromium gerekir). Zemin: `assets/ahsap-zemin.webp`, sonuç: `assets/pano-temiz.webp`.

## Teknik yapı

- Saf HTML, CSS ve JavaScript. Çerçeve veya harici kütüphane yok.
- Harici bir CDN'e bağlı değildir; tüm görseller ve yazı tipleri `assets/` altındadır.
- Elemanlar SVG sembolleriyle çizilir; kablolar ayrı bir `canvas` katmanında tutulur.
- Proje verisi JSON olarak dışa aktarılabilir. Biçim:

```json
{
  "app": "pano-atolyesi",
  "version": 1,
  "project": {
    "name": "Yeni pano",
    "components": [{ "id": "...", "kind": "buton", "x": 244, "y": 212 }],
    "wires": [{ "id": "...", "color": "brown", "width": 5, "points": [[318, 688], [346, 604]], "from": { "componentId": "...", "terminalId": "sol" }, "to": null }]
  },
  "settings": { "tool": "wire", "color": "brown", "width": 5 }
}
```

## Bu taslağın bilinçli sınırları

- Kablo yalnızca uçlarından bağlanır. Bir uca bağlı kablo eleman taşınınca birlikte gelir; eleman silinirse kablo yerinde kalır ve bağlantısı kopar.
- Simülasyon yalnızca bağlantıyı denetler; akım, güç, kesit hesabı yapmaz. Seri bağlı alıcılar ve topraklama denetimi desteklenmez.
- SVG dışa aktarma yoktur; PDF için **Yazdır** penceresinden “PDF olarak kaydet” seçilir.
- Mobil görünüm çalışır durumdadır; bu ilk taslak masaüstü kullanımına göre kurgulanmıştır.

## Kaynaklar ve lisanslar

- Pano delik yerleşimi: kullanıcının yüklediği plançete fotoğrafı.
- Ahşap yüzey dokusu: **Oak Veneer 05**, Jenelle van Heerden, Poly Haven, CC0.
  <https://polyhaven.com/a/oak_veneer_05>
- Yazı tipleri: **Manrope** (SIL OFL) ve **IBM Plex Mono** (SIL OFL).
- Arayüz kodu ve SVG ikonlar: bu taslak için sıfırdan hazırlandı.
