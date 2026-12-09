// schema.org düğümleri (brief §9.3). Kişi bilgisi YOK (founder/member yazılmaz); puan/yorum YOK (uydurma yasak).
import { ALAN, EPOSTA, kirintilar, type Dil, type Rota } from '../rotalar';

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
  return { '@type': 'WebSite', '@id': SITE_ID, url: `${ALAN}/`, name: 'Sultan Siege Studio', inLanguage: ['tr', 'en'], publisher: { '@id': STUDYO_ID } };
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

export interface OyunVerisi {
  ad: string; aciklama: string; url: string; gorsel: string; tur: string[]; dil: Dil; cikis: string; yas: string; appStoreUrl: string;
}

export function videoOyun(o: OyunVerisi) {
  return {
    '@type': ['VideoGame', 'MobileApplication'],
    '@id': `${o.url}#oyun`,
    name: o.ad,
    description: o.aciklama,
    url: o.url,
    image: o.gorsel,
    operatingSystem: 'iOS',
    applicationCategory: 'GameApplication',
    gamePlatform: 'iOS',
    genre: o.tur,
    playMode: 'MultiPlayer',
    inLanguage: o.dil,
    datePublished: o.cikis,
    contentRating: o.yas,
    publisher: { '@id': STUDYO_ID },
    author: { '@id': STUDYO_ID },
    installUrl: o.appStoreUrl,
    offers: {
      '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: o.appStoreUrl,
      description: o.dil === 'tr' ? 'Ücretsiz; uygulama içi satın alma içerir.' : 'Free; offers in-app purchases.',
    },
  };
}

export function sssSayfasi(sorular: { soru: string; cevap: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: sorular.map((s) => ({ '@type': 'Question', name: s.soru, acceptedAnswer: { '@type': 'Answer', text: s.cevap } })),
  };
}
