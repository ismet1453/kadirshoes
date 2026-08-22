# Kadir Shoes — kurulum notları

## Klasör

```
index.html      vitrin (Gece teması)
yonetim.html    yönetim paneli  →  /yonetim
ks-data.js      ortak veri katmanı — iki taraf da bunu okur
support.js      şablon runtime'ı
vendor/         React (yerel, CDN'e bağımlı değil)
assets/         logo ve görseller
vercel.json     deploy ayarları
```

## Yönetim paneline giriş

Adres: `siteadi.vercel.app/yonetim`
Parola: **`kadir2024`** — Ayarlar bölümünden değiştirin.

Parola girerken büyük/küçük harf ve baştaki-sondaki boşluk önemli değil;
`KADIR2024` da `Kadir2024` da kabul edilir. Parolayı unutursanız giriş
ekranında yanlış bir deneme yapın, altta çıkan "Parolayı kadir2024 yap"
düğmesine basın — ürünlere ve siparişlere dokunmaz.

Parola tarayıcıda tutuluyor, sunucu tarafında doğrulama yok. Meraklı birini
uzak tutar, kararlı birini tutmaz. Gerçek koruma için sunucu tarafı giriş gerekir.

## Site ile panel nasıl bağlı

Her ikisi de `ks-data.js` dosyasını okur. Zincir şöyle işler:

1. Panelde ürünü **Yayında** yaparsınız → sitede görünür.
2. **Taslak** bıraktığınız ürün sitede hiç görünmez.
3. Numara stoğunu 0 girerseniz o numara sitede üstü çizili çıkar.
4. Hiç girmediğiniz numara sitede listelenmez.
5. Fotoğraf, fiyat, renk, açıklama, rozet — hepsi panelden gelir.
6. Ayarlar'daki duyuru şeridi, kargo ücreti, WhatsApp ve Instagram
   doğrudan siteye yansır.
7. Müşteri sipariş verince sipariş panele düşer **ve stok otomatik azalır**.

Mağaza boşken ana sayfada "Koleksiyon hazırlanıyor" mesajı ve WhatsApp
düğmesi çıkar; ilk ürünü ekleyince kendiliğinden kaybolur.

## Veri nerede duruyor

Tarayıcının `localStorage`'ında, `ks_store_v2` anahtarında. Bu şu demek:

- Ürünleri hangi cihaz ve tarayıcıdan girdiyseniz sadece orada görünür.
- Tarayıcı verilerini temizlerseniz her şey gider.
- Müşteriler sizin girdiğiniz ürünleri **göremez** — kendi tarayıcılarında
  örnek veri açılır.

Demo için uygun; gerçek satış için veritabanı gerekir.

## Yedek

Ayarlar > Yedeği indir — JSON dosyası olarak tüm veriyi alır.
Ayarlar > Yedekten geri yükle — o dosyayı geri yükler.
Cihaz değiştirirken veya tarayıcı temizlemeden önce mutlaka yedek alın.

## Fotoğraflar

Kutuya dokunup seçtiğiniz fotoğraf tarayıcıda 800px'e küçültülüp JPEG'e
çevriliyor, sonra veriyle birlikte saklanıyor. Sol alttaki "Depo" çubuğu
doluluk oranını gösterir; %85'i geçerse yeni fotoğraf eklemeden önce
yedek alıp birkaç ürünü temizleyin.

## Vercel'e yükleme

1. Bu klasörü bir GitHub reposuna atın.
2. vercel.com > Add New > Project > repoyu seçin.
3. Framework: **Other**. Build command boş, output directory boş.
4. Deploy.

Ya da klasörün içinde: `npx vercel --prod`
