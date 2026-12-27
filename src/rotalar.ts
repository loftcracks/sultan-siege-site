// TEK rota tablosu. Her sayfa burada bir kez tanımlanır; sayfalar (getStaticPaths), canonical, hreflang, dil düğmesi,
// breadcrumb, sitemap ve kapılar (kapi/*.mjs) yalnız bu tablodan okur.
// Korunan yollar (App Store Connect + oyun içi + mağaza metni) AYNEN durur: `korunan: true`. Astro'nun /en/ dil kalıbına
// uymayan yollar (ör. /war-of-sultan/en/privacy/, /banners-and-sails/tr/kullanim-sartlari/) bilinçli olarak burada.
// Arapça yalnız dört sayfada vardır (ana + üç oyun); `ar` alanı olmayan rotanın Arapça bağlantısı İngilizceye gider (bag()).
// Not: yalnız tür silinebilir sözdizimi (Node kapıları bu dosyayı doğrudan içe aktarır).

export type Dil = 'tr' | 'en' | 'ar';
/** Türkçe ve İngilizce zorunlu, Arapça isteğe bağlı. */
export type DilMetni<T = string> = Record<'tr' | 'en', T> & { ar?: T };
export type Oyun = 'wos' | 'bs' | 'tag' | 'fw';
/** Kendi destek ve yasal sayfaları olan oyunlar (Tagstorm henüz yayında değil). */
export type YasalOyun = Exclude<Oyun, 'tag'>;
export type YasalSayfa = 'gizlilik' | 'kosullar' | 'destek' | 'hesap-silme';
export type Tur = 'ana' | 'oyun' | 'fw-merkez' | 'yasal' | 'ortak-yasal' | 'hakkimizda' | 'iletisim' | 'basin' | 'kunye';

export interface Rota {
  kimlik: string;
  tur: Tur;
  oyun?: Oyun;
  sayfa?: YasalSayfa;
  yol: DilMetni;
  baslik: DilMetni;
  aciklama: DilMetni;
  /** Kırıntıdaki kısa ad (yalnız stüdyo sayfaları) */
  kisaAd?: DilMetni;
  /** false: noindex, follow (sitemap dışı) */
  indeks: boolean;
  /** App Store Connect / oyun içi kayıtlı yol (dil başına) */
  korunan: DilMetni<boolean>;
}

export const ALAN = 'https://sultansiege.site';
export const DILLER: Dil[] = ['tr', 'en', 'ar'];
/** hreflang x-default: ziyaretçilerin çoğu Türkçe bilmez, dili eşleşmeyene İngilizce sayfa verilir. */
export const VARSAYILAN_DIL: Dil = 'en';
export const EPOSTA = 'destek@sultansiege.site';

export const OYUN_AD: Record<Oyun, string> = { wos: 'War of Sultan', bs: 'Banners & Sails', tag: 'Tagstorm', fw: 'Fatih Wars' };
export const OYUN_SLUG: Record<Oyun, string> = { wos: 'war-of-sultan', bs: 'banners-and-sails', tag: 'tagstorm', fw: 'fatih-wars' };

export const SAYFA_AD: Record<YasalSayfa, Record<Dil, string>> = {
  gizlilik: { tr: 'Gizlilik politikası', en: 'Privacy policy', ar: 'سياسة الخصوصية' },
  kosullar: { tr: 'Kullanım koşulları', en: 'Terms of use', ar: 'شروط الاستخدام' },
  destek: { tr: 'Destek', en: 'Support', ar: 'الدعم' },
  'hesap-silme': { tr: 'Hesap silme', en: 'Delete account', ar: 'حذف الحساب' },
};
export const YASAL_SAYFALAR: YasalSayfa[] = ['gizlilik', 'kosullar', 'destek', 'hesap-silme'];

// Yasal alt yollar. B&S Türkçe yolları farklıdır (tr/ öneki, kullanim-sartlari) — App Store kaydı; düzeltilmez.
const ALT: Record<YasalSayfa, Record<'tr' | 'en', string>> = {
  gizlilik: { tr: 'gizlilik/', en: 'privacy/' },
  kosullar: { tr: 'kosullar/', en: 'terms/' },
  destek: { tr: 'destek/', en: 'support/' },
  'hesap-silme': { tr: 'hesap-silme/', en: 'delete-account/' },
};
const BS_TR_ALT: Record<YasalSayfa, string> = {
  gizlilik: 'tr/gizlilik/', kosullar: 'tr/kullanim-sartlari/', destek: 'tr/destek/', 'hesap-silme': 'tr/hesap-silme/',
};

function yasalYol(oyun: YasalOyun | undefined, sayfa: YasalSayfa): DilMetni {
  if (!oyun) return { tr: '/' + ALT[sayfa].tr, en: '/en/' + ALT[sayfa].en };
  const taban = `/${OYUN_SLUG[oyun]}/`;
  return {
    tr: taban + (oyun === 'bs' ? BS_TR_ALT[sayfa] : ALT[sayfa].tr),
    en: taban + 'en/' + ALT[sayfa].en,
  };
}

const YASAL_ACIKLAMA: Record<YasalSayfa, Record<'tr' | 'en', (o: string) => string>> = {
  gizlilik: {
    tr: (o) => `${o} gizlilik politikası: hangi veriler cihazında kalır, sunucuya ne gider, neler toplanmaz ve haklarını nasıl kullanırsın.`,
    en: (o) => `${o} privacy policy: what stays on your device, what is sent to the server, what is not collected and how to use your rights.`,
  },
  kosullar: {
    tr: (o) => `${o} kullanım koşulları: oyunu kullanırken geçerli kurallar, satın almalar, hesabın ve davranış kurallarıyla ilgili hükümler.`,
    en: (o) => `${o} terms of use: the rules that apply while you play, plus the terms on purchases, your account and player conduct.`,
  },
  destek: {
    tr: (o) => `${o} destek sayfası: sık sorulan sorular, satın alma ve hesap konuları, hata bildirme yolu ve destek e-posta adresi.`,
    en: (o) => `${o} support: frequently asked questions, purchases and account topics, how to report a bug and the support e-mail.`,
  },
  'hesap-silme': {
    tr: (o) => `${o} hesabını oyunun içinden ya da e-postayla nasıl silersin, neler silinir, hangi kayıtlar neden tutulur: adım adım anlatım.`,
    en: (o) => `How to delete your ${o} account inside the game or by e-mail, what is deleted, which records are kept and why they are kept.`,
  },
};

const hep = (b: boolean): DilMetni<boolean> => ({ tr: b, en: b });

function yasalRotalar(oyun: YasalOyun): Rota[] {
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
export const ORTAK_SIRA: YasalOyun[] = ['fw', 'wos'];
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
    kimlik: 'ana', tur: 'ana', yol: { tr: '/', en: '/en/', ar: '/ar/' },
    baslik: {
      tr: 'Sultan Siege Studio: iPhone Savaş ve Strateji Oyunları',
      en: 'Sultan Siege Studio: War and Strategy Games for iPhone',
      ar: 'Sultan Siege Studio: ألعاب حرب واستراتيجية للآيفون',
    },
    aciklama: {
      tr: 'Sultan Siege Studio iPhone için savaş ve strateji oyunları yapar: War of Sultan, Banners & Sails ve yapım aşamasındaki Tagstorm. Üç oyun, üç savaş alanı.',
      en: 'Sultan Siege Studio makes war and strategy games for iPhone: War of Sultan, Banners & Sails and Tagstorm (in development). Three games, three battlefields.',
      ar: 'يطوّر استوديو Sultan Siege Studio ألعاب حرب واستراتيجية للآيفون: War of Sultan وBanners & Sails، ولعبة Tagstorm قيد التطوير. ثلاث ألعاب، ثلاث ساحات قتال.',
    },
    indeks: true, korunan: hep(true),
  },
  {
    kimlik: 'wos', tur: 'oyun', oyun: 'wos', yol: { tr: '/war-of-sultan/', en: '/war-of-sultan/en/', ar: '/war-of-sultan/ar/' },
    baslik: {
      tr: 'War of Sultan: Gerçek Zamanlı Kart Savaşı Oyunu (iPhone)',
      en: 'War of Sultan: Real-Time Card Battle Game for iPhone',
      ar: 'War of Sultan: لعبة بطاقات حربية في الوقت الحقيقي للآيفون',
    },
    aciklama: {
      tr: "iPhone için gerçek zamanlı 1'e 1 kart savaşı oyunu. 8 kartlık desteni kur, bir askerini kendin yönet, üç dakikada kuleleri yık. App Store'da ücretsiz.",
      en: 'Real-time 1v1 card battle game for iPhone. Build an 8-card deck, take command of one soldier and bring down the towers in three minutes. Free to download.',
      ar: 'لعبة بطاقات حربية في الوقت الحقيقي للآيفون، لاعب ضد لاعب. كوّن مجموعة من 8 بطاقات، وتولَّ قيادة أحد جنودك بنفسك، واهدم الأبراج في ثلاث دقائق. مجانية.',
    },
    indeks: true, korunan: hep(true),
  },
  ...yasalRotalar('wos'),
  {
    kimlik: 'bs', tur: 'oyun', oyun: 'bs', yol: { tr: '/banners-and-sails/', en: '/banners-and-sails/en/', ar: '/banners-and-sails/ar/' },
    baslik: {
      tr: 'İskele Sancak (Banners & Sails): Şehir Kurma ve Akın Oyunu',
      en: 'Banners & Sails: Naval City Builder & Raid Game for iPhone',
      ar: 'Banners & Sails: لعبة بناء مدينة وغارات بحرية للآيفون',
    },
    aciklama: {
      tr: 'İskele Sancak, iPhone için şehir kurma ve akın oyunu. Dört medeniyetten birini seç, boğaz kıyısında liman şehrini kur, karadan ve denizden akın et.',
      en: 'Naval city builder and raid game for iPhone. Pick one of four civilizations, build a harbor city on a strait and raid rival cities by land and sea.',
      ar: 'لعبة بناء مدينة وغارات بحرية للآيفون. اختر واحدة من أربع حضارات، وابنِ مدينة ميناء على ضفة مضيق، وأغِر على مدن الخصوم من البر والبحر. تنزيلها مجاني.',
    },
    indeks: true, korunan: { tr: true, en: false },
  },
  ...yasalRotalar('bs'),
  {
    kimlik: 'tag', tur: 'oyun', oyun: 'tag', yol: { tr: '/tagstorm/', en: '/tagstorm/en/', ar: '/tagstorm/ar/' },
    baslik: {
      tr: 'Tagstorm: Artırılmış Gerçeklik Lazer Oyunu (AR Laser Tag)',
      en: 'Tagstorm: AR Laser Tag Game for iPhone, in Development',
      ar: 'Tagstorm: لعبة ليزر بالواقع المعزز للآيفون (AR Laser Tag)',
    },
    aciklama: {
      tr: "Tagstorm odanı artırılmış gerçeklik arenasına çevirir: aynı odada arkadaşınla 1'e 1 karşılaş ya da dron dalgalarını karşıla. iPhone için yapım aşamasında.",
      en: 'Tagstorm is an AR laser tag game for iPhone: face a friend 1v1 in the same room, or hold off waves of drones on your own. The game is in development.',
      ar: 'Tagstorm لعبة ليزر بالواقع المعزز للآيفون: واجه صديقك وجهًا لوجه في الغرفة نفسها، أو تصدَّ وحدك لموجات من طائرات الدرون. اللعبة قيد التطوير حاليًا.',
    },
    indeks: true, korunan: hep(false),
  },
  {
    kimlik: 'fw', tur: 'fw-merkez', oyun: 'fw', yol: { tr: '/fatih-wars/', en: '/fatih-wars/en/' },
    baslik: { tr: 'Fatih Wars: destek ve yasal sayfalar', en: 'Fatih Wars: support and legal pages' },
    aciklama: {
      tr: 'Fatih Wars oyuncuları için destek, gizlilik politikası, kullanım koşulları ve hesap silme sayfaları ile Sultan Siege Studio destek e-posta adresi.',
      en: 'Support, privacy policy, terms of use and account deletion pages for Fatih Wars players, plus the support e-mail address of Sultan Siege Studio.',
    },
    indeks: true, korunan: hep(true),
  },
  ...yasalRotalar('fw'),
  ...ortakRotalar(),
  {
    kimlik: 'hakkimizda', tur: 'hakkimizda', yol: { tr: '/hakkimizda/', en: '/en/about/' },
    kisaAd: { tr: 'Stüdyo', en: 'Studio' },
    baslik: { tr: 'Sultan Siege Studio Hakkında: Bağımsız iPhone Oyun Stüdyosu', en: 'About Sultan Siege Studio, an Independent iPhone Game Studio' },
    aciklama: {
      tr: "Sultan Siege Studio, Türkiye'de iPhone oyunları ve uygulamaları yapan bağımsız bir stüdyo. Oyunlarımız, uygulamalarımız ve nasıl çalıştığımız bu sayfada.",
      en: 'Sultan Siege Studio is an independent studio in Türkiye making games and apps for iPhone. Read about our games, our apps, how we work and how to reach us.',
    },
    indeks: true, korunan: hep(false),
  },
  {
    kimlik: 'iletisim', tur: 'iletisim', yol: { tr: '/iletisim/', en: '/en/contact/' },
    kisaAd: { tr: 'İletişim', en: 'Contact' },
    baslik: { tr: 'İletişim ve oyun desteği: Sultan Siege Studio', en: 'Contact and game support: Sultan Siege Studio' },
    aciklama: {
      tr: 'Oyun desteği, basın ve genel sorular için Sultan Siege Studio ile iletişim: oyunların destek sayfaları ve e-posta adresimiz destek@sultansiege.site.',
      en: 'Contact Sultan Siege Studio for game support, press and general questions: the support page of each game and our e-mail address destek@sultansiege.site.',
    },
    indeks: true, korunan: hep(false),
  },
  {
    kimlik: 'basin', tur: 'basin', yol: { tr: '/basin/', en: '/en/press/' },
    kisaAd: { tr: 'Basın kiti', en: 'Press kit' },
    baslik: { tr: 'Basın kiti: War of Sultan, Banners & Sails ve Tagstorm', en: 'Press kit: War of Sultan, Banners & Sails and Tagstorm' },
    aciklama: {
      tr: 'Sultan Siege Studio basın kiti: War of Sultan, Banners & Sails ve Tagstorm için bilgi tabloları, kısa tanıtımlar, logolar, ikonlar ve ekran görüntüleri.',
      en: 'Sultan Siege Studio press kit: fact sheets, short descriptions, logos, app icons and screenshots for War of Sultan, Banners & Sails and Tagstorm.',
    },
    indeks: true, korunan: hep(false),
  },
  {
    kimlik: 'kunye', tur: 'kunye', yol: { tr: '/yasal/', en: '/en/legal/' },
    kisaAd: { tr: 'Yasal bilgiler', en: 'Legal information' },
    baslik: { tr: 'Yasal bilgiler ve site gizlilik notu: Sultan Siege Studio', en: 'Legal information and privacy note: Sultan Siege Studio' },
    aciklama: {
      tr: 'Sultan Siege Studio künyesi, bu web sitesinin gizlilik notu, oyunlarımızın bütün yasal sayfaları ve sitede kullanılan yazı tiplerinin lisansları.',
      en: 'The Sultan Siege Studio imprint, the privacy note for this website, every legal page of our games and the licenses of the typefaces used on the site.',
    },
    indeks: true, korunan: hep(false),
  },
];

export const rota = (kimlik: string): Rota => {
  const r = ROTALAR.find((x) => x.kimlik === kimlik);
  if (!r) throw new Error(`rota yok: ${kimlik}`);
  return r;
};
/** Rotanın gerçekten var olduğu diller. */
export const rotaDilleri = (r: Rota): Dil[] => DILLER.filter((d) => r.yol[d] !== undefined);
/** Bağlantı öznitelikleri: sayfa bu dilde yoksa İngilizcesine gider ve hreflang="en" taşır. */
export const bag = (kimlik: string, dil: Dil): { href: string; hreflang?: Dil } => {
  const r = rota(kimlik);
  const y = r.yol[dil];
  return y !== undefined ? { href: y } : { href: r.yol.en, hreflang: 'en' };
};
export const yol = (kimlik: string, dil: Dil): string => bag(kimlik, dil).href;
export const yasalKimlik = (oyun: YasalOyun, sayfa: YasalSayfa) => `${oyun}-${sayfa}`;

/** Altyapı dosyaları (Caddy kuralları bu adlara bağlı) */
export const ALTYAPI = ['/robots.txt', '/sitemap.xml', '/site.webmanifest', '/.well-known/security.txt', '/favicon.ico', '/apple-touch-icon.png', '/404.html', '/llms.txt'];

export interface Kirinti { ad: string; yol?: string }

/** Breadcrumb (görünür + BreadcrumbList). Son öğe sayfanın kendisi. */
export function kirintilar(r: Rota, dil: Dil): Kirinti[] {
  const ana = { ad: { tr: 'Ana sayfa', en: 'Home', ar: 'الرئيسية' }[dil], yol: yol('ana', dil) };
  const destek = { ad: SAYFA_AD.destek[dil], yol: yol('iletisim', dil) };
  const bu = { ad: '', yol: r.yol[dil] };
  switch (r.tur) {
    case 'ana': return [];
    case 'oyun': return [ana, { ...bu, ad: OYUN_AD[r.oyun!] }];
    case 'fw-merkez': return [ana, destek, { ...bu, ad: 'Fatih Wars' }];
    case 'yasal': {
      const merkez = { ad: OYUN_AD[r.oyun!], yol: yol(r.oyun!, dil) };
      const zincir = r.oyun === 'fw' ? [ana, destek, merkez] : [ana, merkez];
      return [...zincir, { ...bu, ad: SAYFA_AD[r.sayfa!][dil] }];
    }
    case 'ortak-yasal': return [ana, { ...bu, ad: SAYFA_AD[r.sayfa!][dil] }];
    default: return [ana, { ...bu, ad: r.kisaAd![dil]! }];
  }
}
