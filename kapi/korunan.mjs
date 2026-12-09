// Korunan 39 yol (brief §1.4 #1–20; App Store Connect + oyun içi + mağaza metni). BİLEREK rota tablosundan BAĞIMSIZ:
// tablodan bir satır silinirse ya da yol değişirse URL kapısı kırmızı verir.
export const KORUNAN_39 = [
  '/', '/en/',
  '/war-of-sultan/', '/war-of-sultan/en/',
  '/war-of-sultan/gizlilik/', '/war-of-sultan/en/privacy/',
  '/war-of-sultan/kosullar/', '/war-of-sultan/en/terms/',
  '/war-of-sultan/destek/', '/war-of-sultan/en/support/',
  '/war-of-sultan/hesap-silme/', '/war-of-sultan/en/delete-account/',
  '/banners-and-sails/',
  '/banners-and-sails/tr/gizlilik/', '/banners-and-sails/en/privacy/',
  '/banners-and-sails/tr/kullanim-sartlari/', '/banners-and-sails/en/terms/',
  '/banners-and-sails/tr/destek/', '/banners-and-sails/en/support/',
  '/banners-and-sails/tr/hesap-silme/', '/banners-and-sails/en/delete-account/',
  '/fatih-wars/', '/fatih-wars/en/',
  '/fatih-wars/gizlilik/', '/fatih-wars/en/privacy/',
  '/fatih-wars/kosullar/', '/fatih-wars/en/terms/',
  '/fatih-wars/destek/', '/fatih-wars/en/support/',
  '/fatih-wars/hesap-silme/', '/fatih-wars/en/delete-account/',
  '/gizlilik/', '/en/privacy/',
  '/kosullar/', '/en/terms/',
  '/destek/', '/en/support/',
  '/hesap-silme/', '/en/delete-account/',
];
/** Yeni ama zorunlu (brief §1.4 #7 EN) */
export const YENI_ZORUNLU = ['/banners-and-sails/en/'];
/** Altyapı dosyaları (Caddy kuralları bu adlara bağlı) */
export const ALTYAPI = ['/robots.txt', '/sitemap.xml', '/site.webmanifest', '/.well-known/security.txt', '/favicon.ico', '/apple-touch-icon.png', '/404.html', '/llms.txt'];
