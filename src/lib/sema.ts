// schema.org düğümleri (brief §9.3). Kişi bilgisi YOK (founder/member yazılmaz); puan/yorum YOK (uydurma yasak).
import { ALAN, DILLER, EPOSTA, OYUN_AD, kirintilar, yol, type Dil, type Oyun, type Rota } from '../rotalar';

export const STUDYO_ID = `${ALAN}/#studyo`;
export const SITE_ID = `${ALAN}/#site`;

export function organizasyon() {
  return {
    '@type': 'Organization',
    '@id': STUDYO_ID,
    name: 'Sultan Siege Studio',
    url: `${ALAN}/`,
    logo: { '@type': 'ImageObject', url: `${ALAN}/gorsel/studyo-logo-512.png`, width: 512, height: 512 },
    email: EPOSTA,
    sameAs: ['https://apps.apple.com/developer/id6826686861'],
  };
}

export function webSitesi() {
  return { '@type': 'WebSite', '@id': SITE_ID, url: `${ALAN}/`, name: 'Sultan Siege Studio', inLanguage: DILLER, publisher: { '@id': STUDYO_ID } };
}

export function webSayfasi(r: Rota, dil: Dil) {
  return {
    '@type': 'WebPage',
    '@id': `${ALAN}${r.yol[dil]}#sayfa`,
    url: `${ALAN}${r.yol[dil]}`,
    name: r.baslik[dil],
    description: r.aciklama[dil],
    inLanguage: dil,
    isPartOf: { '@id': SITE_ID },
    publisher: { '@id': STUDYO_ID },
  };
}

export function kirintiListesi(r: Rota, dil: Dil) {
  // Görünür kırıntıdaki çapalı ara adım ("Oyunlar" -> /#oyunlar) yapısal veriye alınmaz.
  const ogeler = kirintilar(r, dil).filter((k) => k.yol && !k.yol.includes('#'));
  if (ogeler.length < 2) return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: ogeler.map((k, i) => ({ '@type': 'ListItem', position: i + 1, name: k.ad, item: `${ALAN}${k.yol}` })),
  };
}

/** Ana sayfadaki üç oyun, sayfadaki sırayla. */
export function oyunListesi(oyunlar: Oyun[], dil: Dil) {
  return {
    '@type': 'ItemList',
    '@id': `${ALAN}${yol('ana', dil)}#oyunlar`,
    numberOfItems: oyunlar.length,
    itemListElement: oyunlar.map((o, i) => ({ '@type': 'ListItem', position: i + 1, name: OYUN_AD[o], url: `${ALAN}${yol(o, dil)}` })),
  };
}

export interface OyunVerisi {
  ad: string; digerAd?: string; aciklama: string; url: string; gorsel: string; tur: string[]; dil: Dil; yas: string;
  /** Yalnız yayındaki oyunda dolu; yapımdaki oyunda mağaza, fiyat ve tarih alanı üretilmez. */
  magaza?: { cikis: string; url: string };
}

const TEKLIF_ACIKLAMA: Record<Dil, string> = {
  tr: 'Ücretsiz; uygulama içi satın alma içerir.',
  en: 'Free; offers in-app purchases.',
  ar: 'مجانية؛ تتضمن مشتريات داخل التطبيق.',
};

export function videoOyun(o: OyunVerisi) {
  return {
    '@type': ['VideoGame', 'MobileApplication'],
    '@id': `${o.url}#oyun`,
    name: o.ad,
    ...(o.digerAd ? { alternateName: o.digerAd } : {}),
    description: o.aciklama,
    url: o.url,
    image: o.gorsel,
    operatingSystem: 'iOS',
    applicationCategory: 'GameApplication',
    gamePlatform: 'iOS',
    genre: o.tur,
    playMode: 'MultiPlayer',
    inLanguage: o.dil,
    contentRating: o.yas,
    publisher: { '@id': STUDYO_ID },
    author: { '@id': STUDYO_ID },
    ...(o.magaza
      ? {
          datePublished: o.magaza.cikis,
          installUrl: o.magaza.url,
          offers: {
            '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: o.magaza.url,
            description: TEKLIF_ACIKLAMA[o.dil],
          },
        }
      : { creativeWorkStatus: 'In development' }),
  };
}

export function sssSayfasi(sorular: { soru: string; cevap: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: sorular.map((s) => ({ '@type': 'Question', name: s.soru, acceptedAnswer: { '@type': 'Answer', text: s.cevap } })),
  };
}
