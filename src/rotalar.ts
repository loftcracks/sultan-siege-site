// TEK rota tablosu. Her sayfa burada bir kez tanımlanır; sayfalar (getStaticPaths), canonical, hreflang, dil düğmesi,
// breadcrumb, sitemap ve kapılar (kapi/*.mjs) yalnız bu tablodan okur.
// Korunan yollar (App Store Connect + oyun içi + mağaza metni) AYNEN durur: `korunan: true`. Astro'nun /en/ dil kalıbına
// uymayan yollar (ör. /war-of-sultan/en/privacy/, /banners-and-sails/tr/kullanim-sartlari/) bilinçli olarak burada.
// Not: yalnız tür silinebilir sözdizimi (Node kapıları bu dosyayı doğrudan içe aktarır).

export type Dil = 'tr' | 'en';
export type Oyun = 'wos' | 'bs' | 'fw';
export type YasalSayfa = 'gizlilik' | 'kosullar' | 'destek' | 'hesap-silme';
export type Tur = 'ana' | 'oyun' | 'fw-merkez' | 'yasal' | 'ortak-yasal' | 'hakkimizda' | 'iletisim' | 'basin' | 'kunye';

export interface Rota {
  kimlik: string;
  tur: Tur;
  oyun?: Oyun;
  sayfa?: YasalSayfa;
  yol: Record<Dil, string>;
  baslik: Record<Dil, string>;
  aciklama: Record<Dil, string>;
  /** false: noindex, follow (sitemap dışı) */
  indeks: boolean;
  /** App Store Connect / oyun içi kayıtlı yol (dil başına) */
  korunan: Record<Dil, boolean>;
}

export const ALAN = 'https://sultansiege.site';
export const DILLER: Dil[] = ['tr', 'en'];
export const EPOSTA = 'destek@sultansiege.site';

export const OYUN_AD: Record<Oyun, string> = { wos: 'War of Sultan', bs: 'Banners & Sails', fw: 'Fatih Wars' };
export const OYUN_SLUG: Record<Oyun, string> = { wos: 'war-of-sultan', bs: 'banners-and-sails', fw: 'fatih-wars' };

export const SAYFA_AD: Record<YasalSayfa, Record<Dil, string>> = {
  gizlilik: { tr: 'Gizlilik politikası', en: 'Privacy policy' },
  kosullar: { tr: 'Kullanım koşulları', en: 'Terms of use' },
  destek: { tr: 'Destek', en: 'Support' },
  'hesap-silme': { tr: 'Hesap silme', en: 'Delete account' },
};
export const YASAL_SAYFALAR: YasalSayfa[] = ['gizlilik', 'kosullar', 'destek', 'hesap-silme'];

// Yasal alt yollar. B&S Türkçe yolları farklıdır (tr/ öneki, kullanim-sartlari) — App Store kaydı; düzeltilmez.
const ALT: Record<YasalSayfa, Record<Dil, string>> = {
  gizlilik: { tr: 'gizlilik/', en: 'privacy/' },
  kosullar: { tr: 'kosullar/', en: 'terms/' },
  destek: { tr: 'destek/', en: 'support/' },
  'hesap-silme': { tr: 'hesap-silme/', en: 'delete-account/' },
};
const BS_TR_ALT: Record<YasalSayfa, string> = {
  gizlilik: 'tr/gizlilik/', kosullar: 'tr/kullanim-sartlari/', destek: 'tr/destek/', 'hesap-silme': 'tr/hesap-silme/',
};

function yasalYol(oyun: Oyun | undefined, sayfa: YasalSayfa): Record<Dil, string> {
  if (!oyun) return { tr: '/' + ALT[sayfa].tr, en: '/en/' + ALT[sayfa].en };
  const taban = `/${OYUN_SLUG[oyun]}/`;
  return {
    tr: taban + (oyun === 'bs' ? BS_TR_ALT[sayfa] : ALT[sayfa].tr),
    en: taban + 'en/' + ALT[sayfa].en,
  };
}

const YASAL_ACIKLAMA: Record<YasalSayfa, Record<Dil, (o: string) => string>> = {
  gizlilik: {
    tr: (o) => `${o} gizlilik politikası: hangi veriler cihazında kalır, sunucuya ne gider, neler toplanmaz ve haklarını nasıl kullanırsın.`,
    en: (o) => `${o} privacy policy: what stays on your device, what is sent to the server, what is not collected and how to use your rights.`,
  },
  kosullar: {
    tr: (o) => `${o} kullanım koşulları: oyunu kullanırken geçerli kurallar, satın almalar, hesabın ve davranış kurallarıyla ilgili hükümler.`,
    en: (o) => `${o} terms of use: the rules that apply while you play, plus the terms on purchases, your account and player conduct.`,
  },
  destek: {
    tr: (o) => `${o} destek sayfası: sık sorulan sorular, satın alma ve hesap konuları, hata bildirimi ve destek e-posta adresi.`,
    en: (o) => `${o} support: frequently asked questions, purchases and account topics, how to report a bug and the support e-mail address.`,
  },
  'hesap-silme': {
    tr: (o) => `${o} hesabını oyunun içinden ya da e-postayla nasıl silersin; neler silinir, hangi kayıtlar neden tutulur.`,
    en: (o) => `How to delete your ${o} account in the game or by e-mail; what is deleted and which records are kept, and why.`,
  },
};

const hep = (b: boolean): Record<Dil, boolean> => ({ tr: b, en: b });

function yasalRotalar(oyun: Oyun): Rota[] {
  return YASAL_SAYFALAR.map((sayfa) => ({
    kimlik: `${oyun}-${sayfa}`,
    tur: 'yasal' as const,
    oyun,
    sayfa,
    yol: yasalYol(oyun, sayfa),
    baslik: {
      tr: `${SAYFA_AD[sayfa].tr} — ${OYUN_AD[oyun]} · Sultan Siege Studio`,
      en: `${SAYFA_AD[sayfa].en} — ${OYUN_AD[oyun]} · Sultan Siege Studio`,
    },
    aciklama: { tr: YASAL_ACIKLAMA[sayfa].tr(OYUN_AD[oyun]), en: YASAL_ACIKLAMA[sayfa].en(OYUN_AD[oyun]) },
    indeks: true,
    korunan: hep(true),
  }));
}

// Ortak eski adresler: önce Fatih Wars, sonra War of Sultan metni (ikisi de birebir). Yinelenen içerik -> noindex, follow.
export const ORTAK_SIRA: Oyun[] = ['fw', 'wos'];
const ortakAd = { tr: 'Fatih Wars ve War of Sultan', en: 'Fatih Wars and War of Sultan' };

function ortakRotalar(): Rota[] {
  return YASAL_SAYFALAR.map((sayfa) => ({
    kimlik: `ortak-${sayfa}`,
    tur: 'ortak-yasal' as const,
    sayfa,
    yol: yasalYol(undefined, sayfa),
    baslik: { tr: `${SAYFA_AD[sayfa].tr} — ${ortakAd.tr}`, en: `${SAYFA_AD[sayfa].en} — ${ortakAd.en}` },
    aciklama: { tr: YASAL_ACIKLAMA[sayfa].tr(ortakAd.tr), en: YASAL_ACIKLAMA[sayfa].en(ortakAd.en) },
    indeks: false,
    korunan: hep(true),
  }));
}

export const ROTALAR: Rota[] = [
  {
    kimlik: 'ana', tur: 'ana', yol: { tr: '/', en: '/en/' },
    baslik: { tr: 'Sultan Siege Studio — Mobil strateji oyunları', en: 'Sultan Siege Studio — Mobile strategy games' },
    aciklama: {
      tr: 'Sultan Siege Studio, kuşatmayı, denizi ve komutayı oyun kuralına dönüştüren iOS strateji oyunları yapar: War of Sultan ve Banners & Sails.',
      en: 'Sultan Siege Studio makes iOS strategy games that turn sieges, sea power and command into game rules: War of Sultan and Banners & Sails.',
    },
    indeks: true, korunan: hep(true),
  },
  {
    kimlik: 'wos', tur: 'oyun', oyun: 'wos', yol: { tr: '/war-of-sultan/', en: '/war-of-sultan/en/' },
    baslik: { tr: 'War of Sultan – Gerçek Zamanlı PvP Kart Savaşı (iPhone)', en: 'War of Sultan – Real-Time PvP Card Battle Game for iPhone' },
    aciklama: {
      tr: "Kurgusal bir Anadolu dünyasında gerçek zamanlı 1v1 kart savaşları ve kule savunma. 8 kartlık desteni kur, askerini bizzat yönet. App Store'da ücretsiz.",
      en: 'Real-time 1v1 card battles and tower defense in a fictional Anatolian world. Build an 8-card deck, then take command of a single soldier. Free on the App Store.',
    },
    indeks: true, korunan: hep(true),
  },
  ...yasalRotalar('wos'),
  {
    kimlik: 'bs', tur: 'oyun', oyun: 'bs', yol: { tr: '/banners-and-sails/', en: '/banners-and-sails/en/' },
    baslik: { tr: 'Banners & Sails (İskele Sancak) — Şehir kurma ve akın', en: 'Banners & Sails — Harbor city builder and naval raids' },
    aciklama: {
      tr: 'Banners & Sails (İskele Sancak): dört medeniyetten birini seç, boğaz kıyısında liman şehrini kur, karadan ve denizden rakip şehirlere akın et.',
      en: 'Banners & Sails: pick one of four civilizations, build a harbor city on a strait and raid rival cities by land and sea. Free on the App Store for iOS.',
    },
    indeks: true, korunan: { tr: true, en: false },
  },
  ...yasalRotalar('bs'),
  {
    kimlik: 'fw', tur: 'fw-merkez', oyun: 'fw', yol: { tr: '/fatih-wars/', en: '/fatih-wars/en/' },
    baslik: { tr: 'Fatih Wars — destek ve yasal sayfalar', en: 'Fatih Wars — support and legal pages' },
    aciklama: {
      tr: 'Fatih Wars oyuncuları için destek, gizlilik politikası, kullanım koşulları ve hesap silme sayfaları; iletişim adresi.',
      en: 'Support, privacy policy, terms of use and account deletion pages for Fatih Wars players, with the contact address.',
    },
    indeks: true, korunan: hep(true),
  },
  ...yasalRotalar('fw'),
  ...ortakRotalar(),
  {
    kimlik: 'hakkimizda', tur: 'hakkimizda', yol: { tr: '/hakkimizda/', en: '/en/about/' },
    baslik: { tr: 'Hakkımızda — Sultan Siege Studio', en: 'About — Sultan Siege Studio, iOS strategy games' },
    aciklama: {
      tr: "Sultan Siege Studio, Türkiye'de iOS strateji oyunları geliştiren bağımsız bir stüdyo. Oyunlarımız, yaklaşımımız ve iletişim bilgisi.",
      en: 'Sultan Siege Studio is an independent studio in Türkiye making strategy games for iOS. Our games, how we work and how to reach us.',
    },
    indeks: true, korunan: hep(false),
  },
  {
    kimlik: 'iletisim', tur: 'iletisim', yol: { tr: '/iletisim/', en: '/en/contact/' },
    baslik: { tr: 'İletişim — Sultan Siege Studio', en: 'Contact us — Sultan Siege Studio' },
    aciklama: {
      tr: 'Oyun desteği, basın ve genel sorular için Sultan Siege Studio ile iletişim: destek sayfaları ve e-posta adresi destek@sultansiege.site.',
      en: 'Contact Sultan Siege Studio for game support, press and general questions: support pages and the e-mail address destek@sultansiege.site.',
    },
    indeks: true, korunan: hep(false),
  },
  {
    kimlik: 'basin', tur: 'basin', yol: { tr: '/basin/', en: '/en/press/' },
    baslik: { tr: 'Basın kiti — War of Sultan ve Banners & Sails', en: 'Press kit — War of Sultan and Banners & Sails' },
    aciklama: {
      tr: 'Sultan Siege Studio basın kiti: War of Sultan ve Banners & Sails bilgi kutuları, kısa açıklamalar, logolar, ikonlar ve ekran görüntüleri.',
      en: 'Sultan Siege Studio press kit: fact sheets, short descriptions, logos, app icons and screenshots for War of Sultan and Banners & Sails.',
    },
    indeks: true, korunan: hep(false),
  },
  {
    kimlik: 'kunye', tur: 'kunye', yol: { tr: '/yasal/', en: '/en/legal/' },
    baslik: { tr: 'Yasal bilgiler ve site gizlilik notu — Sultan Siege Studio', en: 'Legal information and site privacy note — Sultan Siege' },
    aciklama: {
      tr: 'Sultan Siege Studio künyesi, bu web sitesinin gizlilik notu, oyunlarımızın tüm yasal sayfaları ve yazı tipi lisansı tek yerde.',
      en: 'Sultan Siege Studio imprint, the privacy note for this website, every legal page of our games and the typeface license in one place.',
    },
    indeks: true, korunan: hep(false),
  },
];

export const rota = (kimlik: string): Rota => {
  const r = ROTALAR.find((x) => x.kimlik === kimlik);
  if (!r) throw new Error(`rota yok: ${kimlik}`);
  return r;
};
export const yol = (kimlik: string, dil: Dil): string => rota(kimlik).yol[dil];
export const yasalKimlik = (oyun: Oyun, sayfa: YasalSayfa) => `${oyun}-${sayfa}`;

/** Altyapı dosyaları (Caddy kuralları bu adlara bağlı) */
export const ALTYAPI = ['/robots.txt', '/sitemap.xml', '/site.webmanifest', '/.well-known/security.txt', '/favicon.ico', '/apple-touch-icon.png', '/404.html', '/llms.txt'];

export interface Kirinti { ad: string; yol?: string }

/** Breadcrumb (görünür + BreadcrumbList). Son öğe sayfanın kendisi. */
export function kirintilar(r: Rota, dil: Dil): Kirinti[] {
  const ana = { ad: dil === 'tr' ? 'Ana sayfa' : 'Home', yol: yol('ana', dil) };
  const destek = { ad: dil === 'tr' ? 'Destek' : 'Support', yol: yol('iletisim', dil) };
  const bu = { ad: '', yol: r.yol[dil] };
  switch (r.tur) {
    case 'ana': return [];
    // Görünür kırıntı = BreadcrumbList (ikisi de 2 öğe). Çapalı "Oyunlar" ara adımı yapısal veriye girmediği için kaldırıldı.
    case 'oyun': return [ana, { ...bu, ad: OYUN_AD[r.oyun!] }];
    case 'fw-merkez': return [ana, destek, { ...bu, ad: 'Fatih Wars' }];
    case 'yasal': {
      const merkez = { ad: OYUN_AD[r.oyun!], yol: yol(r.oyun!, dil) };
      const zincir = r.oyun === 'fw' ? [ana, destek, merkez] : [ana, merkez];
      return [...zincir, { ...bu, ad: SAYFA_AD[r.sayfa!][dil] }];
    }
    case 'ortak-yasal': return [ana, { ...bu, ad: SAYFA_AD[r.sayfa!][dil] }];
    default: return [ana, { ...bu, ad: r.baslik[dil].split(' — ')[0] }];
  }
}
