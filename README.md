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

1. Katalogdan üç motosiklet ekleyip sepetteki ek iskontoyu inceleyin. Şubeyi seçerek sipariş verin.
2. Sipariş içinden merkeze geçin. Onaylayıp sevk edin. Ayrılan limit, sevkte 30 gün vadeli cari borca dönüşür.
3. Bayiye dönüp teslim alın. Bayi stoğunda her araç ayrı bir şasiyle görünür.
4. Bir araç seçin, örnek müşteri ve kapora girin. Kalanı tahsil edip örnek bir plaka ile teslim edin.
5. Servis kaydında parça seçin ve şube stoğunun değiştiğini kontrol edin. Tekrar denemek için sayfa altından demoyu sıfırlayın.

Veriler tarayıcının yerel depolama alanında tutulur. İki rol aynı tarayıcıda aynı kayıtlar üzerinde çalışır. Gerçek kimlik doğrulama, ERP bağlantısı, sipariş veya ödeme aktarımı yoktur. Gerçek müşteri bilgisi girmeyin.

Yerelde çalıştırmak için depo kökünde `python -m http.server 8000 --bind 127.0.0.1` komutunu çalıştırın ve [yerel demoyu](http://127.0.0.1:8000/b2b/) açın. İş kurallarını Node.js 24 ile `node --test scripts/b2b.test.mjs` komutuyla sınayabilirsiniz.
