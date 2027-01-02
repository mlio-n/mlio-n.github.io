# muzaffer.me

Muzaffer Sarıarslan kişisel portföy sitesi. GitHub Pages üzerinden `muzaffer.me` alan adında yayınlanır.

## Mimari ve Dosyalar

- `index.html` — İsviçre/brutalist ızgara tabanlı tek sayfa portföy ve etkileşimli `Burner-Key` geçit durumu simülatörü
- `styles.css` — 3px paylaşımlı çizgi sistemi, sıfır yuvarlatma ve duyarlı yerleşim kuralları
- `tokens.css` — OKLCH renk paleti, tipografi (`Libre Franklin` + `JetBrains Mono`) ve boşluk ölçeği
- `base.css` — Erişilebilirlik tabanı ve duotone fotoğraf katmanı
- `assets/` — Yerel optimize edilmiş duotone görsel varlıkları
- `CNAME` — Özel alan adı tanımı (`muzaffer.me`)

## Vira Motor B2B demosu

[Demoyu aç](https://muzaffer.me/b2b/) · Kurgusal bir distribütör ve iki şubeli bir bayi için hazırlanmış Türkçe sipariş ve satış simülasyonu.

1. **Bayi girişi** ile paneli açın. Nazilli şubesini seçin ve eksik hava filtresini Efeler’den aktarın.
2. Yeni sipariş ile kataloğu açın. Üç motosiklet ekleyip iskontoyu inceleyin, teslimat şubesini seçin ve siparişi gönderin.
3. Siparişte **Sevk talep et** seçeneğini onaylayın. Demo merkezi ayrılan ürünleri otomatik sevk eder. Tutar 30 gün vadeli cari borca dönüşür.
4. Teslim aldığınız araçları stokta açın. Bir araç seçin, örnek müşteri ve bedel girip fiyat teklifi hazırlayın. Tekliften rezervasyona geçerek kapora alın.
5. Bayi panelinden kalanı tahsil edin ve plakayı girin. Plakayla arayıp servis kaydı açın. Kullanılan parça şubenin stoğundan düşer.

Dağıtım merkezinin manuel onay, ret ve depo işlemlerini denemek için sağ üstteki profil simgesinden **Çıkış yap** seçeneğine basın ve **Dağıtım merkezi girişi** ile devam edin. Çıkış yaptığınızda örnek kayıtlar korunur. Bayi ve merkez aynı tarayıcıdaki kayıtları kullanır. Gerçek kimlik doğrulama, ERP bağlantısı, sipariş veya ödeme aktarımı yoktur. Gerçek müşteri bilgisi girmeyin.

Yerelde çalıştırmak için depo kökünde `python -m http.server 8000 --bind 127.0.0.1` komutunu çalıştırın ve [yerel demoyu](http://127.0.0.1:8000/b2b/) açın. İş kurallarını Node.js 24 ile `node --test scripts/b2b*.mjs` komutuyla sınayabilirsiniz.
