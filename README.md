# sultansiege.site — Sultan Siege Studio

Astro (statik) ile üretilen stüdyo sitesi: War of Sultan, Banners & Sails, yapım aşamasındaki Tagstorm ve Fatih Wars'ın
destek/yasal sayfaları. Diller: Türkçe ve İngilizce; Arapça yalnız ana sayfada ve oyun sayfalarında.
App Store Connect'te kayıtlı 39 yol AYNEN korunur (yönlendirme yok); liste `kapi/korunan.mjs`.

## Komutlar

```bash
npm ci
npm run build        # varlık türetme (kaynak varsa) + astro build -> dist/
npm run kapi         # 5 kapı: URL, HTML/SEO, yasal metin birebir, buton/kontrast/taşma, Lighthouse
npm run kapi:kor     # her kapının bozuk örnekte KIRMIZI verdiğinin kanıtı
npm run preview      # dist/ için Caddy try_files kopyası yerel sunucu (http://127.0.0.1:4321/)
npm run yasal        # yasal metinleri oyun deposundan bayt bayt kopyala + sha denetimi
```

## Yapı

- `src/rotalar.ts` — TEK rota tablosu: her sayfanın yolu (TR/EN, varsa AR), başlığı, açıklaması, indeks durumu.
  Bir sayfada olmayan dil hreflang'e yazılmaz; x-default İngilizce sayfadır. Sayfalar,
  canonical, hreflang, dil düğmesi, kırıntı, sitemap ve kapılar buradan okur.
- `src/pages/[...yol].astro` — tablodaki tüm sayfaları üretir; `src/gorunum/` sayfa şablonları, `src/bilesenler/` bileşenler.
- `src/icerik/oyunlar/*.md` — oyun içerik koleksiyonu (TR/EN/AR ayrı yazılmış metinler). `magaza` alanı olmayan oyun
  "yapım aşamasında" sayılır: rozet, fiyat, tarih ve Smart App Banner üretilmez.
- `src/icerik/yasal/kaynak/` — yasal metinlerin bayt bayt kopyası; `KAYNAK.json` sha256. Metin değiştirilmez.
- `src/gorsel/` — astro:assets girdileri (AVIF/WebP'ye çevrilir). `public/` — kök dosyalar, OG, basın kiti.
- `src/stil/site.css` — tek stil dosyası. Üç yazı tipi (Barlow Semi Condensed, Manrope, Cairo) OFL lisanslıdır; metinleri
  `public/font/` altındadır.
- `public/googlec557dd08f56a62af.html` ve ana sayfalardaki `google-site-verification` etiketi: Search Console doğrulaması.
  Silinirse doğrulama düşer; URL ve HTML kapıları ikisini de denetler.
- `scripts/varlik_hazirla.mjs` — görselleri oyun varlıklarından türetir (kaynak klasör yoksa atlar).

## Yayın

`dist/` sunucudaki `/opt/cenk/site_yayin/` içeriğiyle değiştirilir; Caddyfile değişmez. Satır içi stil/betik yoktur
(CSP `default-src 'self'`); özetli dosyalar `/gorsel/a/` altındadır (mevcut 7 günlük önbellek kuralı).
