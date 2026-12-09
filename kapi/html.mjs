// KAPI 2 — Her HTML: tek H1, başlık sırası, title 30–60 (yasal 70), description 70–160 ve tekil, canonical mutlak ve
// kendi yolu, hreflang tr/en/x-default karşılıklı, lang, JSON-LD parse + @type + zorunlu alan, img alt/width/height,
// kırık iç bağlantı yok, dış bağlantı izin listesi, satır içi stil/betik yok (CSP), yasak sözcükler (K11; yasal metin
// hariç, ayrıca raporlanır), künyede kişi adı yok, Smart App Banner, OG görseli 1200×630, sitemap/robots/llms/security,
// i18n eşleşmesi (K12), oyun sayfası gövdesi ≥400 kelime.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { DIST, Rapor, htmlDosyalari, siteYolu, oku, ayristir, duzMetin, distteVar, varlikCoz } from './ortak.mjs';
import { ROTALAR, ALAN } from '../src/rotalar.ts';

const r = new Rapor('2 · HTML / SEO / içerik');
const YASAK = ['reklam yok', 'reklamsız', 'no ads', 'ad-free', 'yakında', 'coming soon', 'her zaman', 'hiçbir zaman', 'asla', 'garanti',
  'always', 'never', 'guarantee', 'forever free', 'sonsuza', 'ücretsiz kalacak', 'beta', 'casino', 'kumar', 'bahis', 'slot', 'betting',
  'çerez kullanmaz', 'no cookies', 'izleyici yok', 'google play', 'android'];
const YASAK_KELIME = new RegExp(`(^|[^\\p{L}])(${YASAK.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=$|[^\\p{L}])`, 'iu');
const KISI = /ahsen|kılıç|kilic/i;
const IZINLI_DIS = [/^https:\/\/apps\.apple\.com\//, /^mailto:destek@sultansiege\.site$/];

const URL_ROTA = new Map();
for (const rt of ROTALAR) for (const dil of ['tr', 'en']) URL_ROTA.set(rt.yol[dil], { rota: rt, dil });

const sayfalar = new Map(); // yol -> {kok, ...}
for (const dosya of htmlDosyalari()) sayfalar.set(siteYolu(dosya), { dosya, kok: ayristir(oku(dosya)), ham: oku(dosya) });

// K12: rota tablosundaki her sayfa dist'te
for (const [yol] of URL_ROTA) r.dene(sayfalar.has(yol), `rota tablosundaki sayfa üretilmemiş: ${yol}`);

const aciklamalar = new Map();
const basliklar = new Map();
const yasalIcerik = [];

for (const [yol, { kok, ham }] of sayfalar) {
  const bilgi = URL_ROTA.get(yol);
  const sayfa404 = yol === '/404.html';
  if (!bilgi && !sayfa404) { r.hata(`rota tablosunda olmayan sayfa: ${yol}`); continue; }
  const yasalMi = bilgi && ['yasal', 'ortak-yasal'].includes(bilgi.rota.tur);
  const html = kok.querySelector('html');
  const head = kok.querySelector('head');

  // lang
  const lang = html?.getAttribute('lang');
  r.dene(sayfa404 ? lang === 'tr' : lang === bilgi.dil, `${yol}: lang="${lang}"`);

  // H1 + başlık sırası
  const h1 = kok.querySelectorAll('h1');
  r.dene(h1.length === 1, `${yol}: ${h1.length} adet h1`);
  let onceki = 0;
  for (const h of kok.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    const n = Number(h.tagName[1]);
    if (onceki && n > onceki + 1) { r.hata(`${yol}: başlık seviyesi atlanıyor (h${onceki} -> h${n}: "${h.text.trim().slice(0, 40)}")`); break; }
    onceki = n;
  }

  // title + description
  const title = varlikCoz(head?.querySelector('title')?.text ?? '').trim();
  const tmax = yasalMi ? 70 : 60;
  r.dene(title.length >= 30 && title.length <= tmax, `${yol}: title ${title.length} karakter (30–${tmax}): "${title}"`);
  const desc = varlikCoz(head?.querySelector('meta[name="description"]')?.getAttribute('content') ?? '');
  r.dene(desc.length >= 70 && desc.length <= 160, `${yol}: description ${desc.length} karakter (70–160)`);
  if (aciklamalar.has(desc)) r.hata(`${yol}: description ${aciklamalar.get(desc)} ile aynı`); else aciklamalar.set(desc, yol);
  if (basliklar.has(title)) r.hata(`${yol}: title ${basliklar.get(title)} ile aynı`); else basliklar.set(title, yol);

  // robots
  const robots = head?.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '';
  if (sayfa404) r.dene(/noindex/.test(robots), `404: noindex yok`);
  else r.dene(bilgi.rota.indeks ? !/noindex/.test(robots) : robots === 'noindex, follow', `${yol}: robots="${robots}" (indeks=${bilgi.rota.indeks})`);

  if (!sayfa404) {
    // canonical
    const can = head.querySelectorAll('link[rel="canonical"]');
    r.dene(can.length === 1 && can[0].getAttribute('href') === ALAN + yol, `${yol}: canonical "${can[0]?.getAttribute('href')}" (beklenen ${ALAN + yol})`);
    // hreflang karşılıklı
    const hl = Object.fromEntries(head.querySelectorAll('link[rel="alternate"][hreflang]').map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')]));
    for (const d of ['tr', 'en', 'x-default']) r.dene(Boolean(hl[d]), `${yol}: hreflang ${d} yok`);
    r.dene(hl['x-default'] === hl.tr, `${yol}: x-default TR değil`);
    r.dene(hl[bilgi.dil] === ALAN + yol, `${yol}: kendi dilinin hreflang'i kendisi değil`);
    const karsiDil = bilgi.dil === 'tr' ? 'en' : 'tr';
    const karsi = (hl[karsiDil] || '').replace(ALAN, '');
    const karsiSayfa = sayfalar.get(karsi);
    if (r.dene(Boolean(karsiSayfa), `${yol}: hreflang ${karsiDil} hedefi dist'te yok (${karsi})`)) {
      const geri = karsiSayfa.kok.querySelector(`head link[rel="alternate"][hreflang="${bilgi.dil}"]`)?.getAttribute('href');
      r.dene(geri === ALAN + yol, `${yol}: hreflang karşılıklı değil (${karsi} -> ${geri})`);
    }
    // dil düğmesi karşı sayfaya gider (K12)
    const dilLink = kok.querySelector(`.dil-masa a[hreflang="${karsiDil}"]`)?.getAttribute('href');
    r.dene(dilLink === karsi, `${yol}: dil düğmesi ${dilLink} (beklenen ${karsi})`);
  }

  // OG
  const og = head?.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '';
  if (r.dene(og.startsWith(ALAN + '/'), `${yol}: og:image mutlak değil`)) {
    const ogDosya = distteVar(og.replace(ALAN, ''));
    if (r.dene(Boolean(ogDosya), `${yol}: og:image dosyası yok (${og})`)) {
      const m = await sharp(ogDosya).metadata();
      r.dene(m.width === 1200 && m.height === 630, `${yol}: og:image ${m.width}×${m.height}`);
    }
  }
  r.dene(Boolean(head?.querySelector('meta[property="og:image:alt"]')?.getAttribute('content')), `${yol}: og:image:alt yok`);
  r.dene(head?.querySelector('meta[name="twitter:card"]')?.getAttribute('content') === 'summary_large_image', `${yol}: twitter:card yok`);

  // Smart App Banner
  const banner = head?.querySelector('meta[name="apple-itunes-app"]')?.getAttribute('content');
  const beklenenId = bilgi?.rota.oyun === 'wos' ? 'app-id=6841590605' : bilgi?.rota.oyun === 'bs' ? 'app-id=6837544504' : undefined;
  r.dene(banner === beklenenId, `${yol}: apple-itunes-app "${banner}" (beklenen ${beklenenId})`);

  // JSON-LD
  const ldler = kok.querySelectorAll('script[type="application/ld+json"]');
  r.dene(ldler.length >= 1, `${yol}: JSON-LD yok`);
  const turler = [];
  for (const s of ldler) {
    let veri;
    try { veri = JSON.parse(s.text); } catch (e) { r.hata(`${yol}: JSON-LD parse edilemedi: ${e.message}`); continue; }
    const dugumler = veri['@graph'] ?? [veri];
    r.dene(veri['@context'] === 'https://schema.org', `${yol}: JSON-LD @context yok`);
    for (const d of dugumler) {
      const t = [].concat(d['@type']);
      turler.push(...t);
      if (t.includes('Organization')) {
        r.dene(d.name === 'Sultan Siege Studio' && d.url && d.logo?.url && d.email, `${yol}: Organization zorunlu alan eksik`);
        r.dene(!d.founder && !d.member && !d.employee, `${yol}: Organization kişi bilgisi içeriyor`);
      }
      if (t.includes('VideoGame')) {
        for (const a of ['name', 'description', 'url', 'image', 'operatingSystem', 'applicationCategory', 'offers', 'publisher', 'datePublished']) r.dene(d[a] !== undefined, `${yol}: VideoGame.${a} yok`);
        r.dene(d.offers?.price === '0' && d.offers?.priceCurrency, `${yol}: VideoGame.offers fiyat`);
        r.dene(!d.aggregateRating && !d.review, `${yol}: uydurma puan/yorum`);
        r.dene(!/android/i.test(JSON.stringify(d)), `${yol}: VideoGame Android içeriyor`);
      }
      if (t.includes('BreadcrumbList')) {
        const ogeler = d.itemListElement ?? [];
        r.dene(ogeler.length >= 2 && ogeler.every((o, i) => o.position === i + 1 && o.item?.startsWith(ALAN) && distteVar(o.item.replace(ALAN, ''))), `${yol}: BreadcrumbList geçersiz`);
      }
      if (t.includes('FAQPage')) {
        for (const q of d.mainEntity ?? []) r.dene(duzMetin(kok).includes(q.name), `${yol}: FAQPage sorusu sayfada görünmüyor: ${q.name}`);
      }
    }
  }
  for (const t of ['Organization', 'WebSite']) r.dene(turler.includes(t), `${yol}: JSON-LD ${t} yok`);
  if (bilgi && bilgi.rota.tur !== 'ana') r.dene(turler.includes('BreadcrumbList'), `${yol}: BreadcrumbList yok`);
  if (bilgi?.rota.tur === 'oyun') for (const t of ['VideoGame', 'MobileApplication', 'FAQPage']) r.dene(turler.includes(t), `${yol}: ${t} yok`);

  // görseller
  for (const img of kok.querySelectorAll('img')) {
    const alt = img.getAttribute('alt');
    r.dene(alt !== undefined && alt.trim().length > 0, `${yol}: img alt boş (${img.getAttribute('src')})`);
    r.dene(img.getAttribute('width') && img.getAttribute('height'), `${yol}: img width/height yok (${img.getAttribute('src')})`);
    const src = img.getAttribute('src') || '';
    r.dene(src.startsWith('/') && distteVar(src), `${yol}: img kaynağı yerel değil ya da yok (${src})`);
    for (const parca of (img.getAttribute('srcset') || '').split(',').map((x) => x.trim().split(' ')[0]).filter(Boolean)) r.dene(distteVar(parca), `${yol}: srcset dosyası yok (${parca})`);
  }
  for (const s of kok.querySelectorAll('source')) {
    for (const parca of (s.getAttribute('srcset') || '').split(',').map((x) => x.trim().split(' ')[0]).filter(Boolean)) r.dene(distteVar(parca), `${yol}: source dosyası yok (${parca})`);
  }

  // bağlantılar
  for (const a of kok.querySelectorAll('[href]')) {
    const h = a.getAttribute('href');
    if (a.tagName === 'LINK' && /^(canonical|alternate)$/.test(a.getAttribute('rel'))) continue;
    if (/^https?:|^mailto:|^\/\//.test(h)) {
      r.dene(IZINLI_DIS.some((d) => d.test(h)), `${yol}: izin listesi dışı dış bağlantı: ${h}`);
      continue;
    }
    if (h.startsWith('#')) {
      const id = h.slice(1);
      r.dene(!id || kok.querySelector(`[id="${id}"]`), `${yol}: sayfa içi çapa hedefi yok: ${h}`);
      continue;
    }
    const tam = new URL(h, ALAN + yol);
    const hedef = distteVar(tam.pathname);
    if (!r.dene(Boolean(hedef), `${yol}: kırık iç bağlantı: ${h}`)) continue;
    if (tam.hash && hedef.endsWith('.html')) {
      const hk = sayfalar.get(siteYolu(hedef))?.kok;
      r.dene(hk?.querySelector(`[id="${tam.hash.slice(1)}"]`), `${yol}: çapa hedefi yok: ${h}`);
    }
    if (a.tagName === 'A' && hedef.endsWith('.html') && !h.includes('.')) r.dene(tam.pathname.endsWith('/'), `${yol}: iç bağlantı sondaki / olmadan: ${h}`);
  }

  // CSP uyumu (K10)
  r.dene(!/<style[\s>]/i.test(ham), `${yol}: satır içi <style> var`);
  r.dene(!/\sstyle="/i.test(ham), `${yol}: style="" özniteliği var`);
  for (const s of kok.querySelectorAll('script')) {
    const tur = s.getAttribute('type');
    if (tur === 'application/ld+json') continue;
    r.dene(s.getAttribute('src')?.startsWith('/'), `${yol}: satır içi ya da dış <script> var`);
  }
  r.dene(!/\son[a-z]+="/i.test(ham), `${yol}: satır içi olay işleyicisi var`);

  // K11 yasak sözcükler + künye kişi adı (yasal metin hariç; yasal metindekiler ayrıca raporlanır)
  const kopya = ayristir(ham);
  for (const art of kopya.querySelectorAll('article.yasal')) { yasalIcerik.push({ yol, metin: duzMetin(art) }); art.remove(); }
  kopya.querySelectorAll('script').forEach((s) => s.remove());
  const metin = duzMetin(kopya.querySelector('body') ?? kopya) + ' ' + title + ' ' + desc;
  const bulunan = metin.match(YASAK_KELIME);
  r.dene(!bulunan, `${yol}: yasak sözcük "${bulunan?.[2]}" (yasal metin dışı)`);
  r.dene(!KISI.test(metin), `${yol}: kişi adı yasal metin dışında geçiyor`);
  const alt = duzMetin(kok.querySelector('footer') ?? kok);
  r.dene(alt.includes('Sultan Siege Studio') && alt.includes('Türkiye') && alt.includes('destek@sultansiege.site') && !KISI.test(alt), `${yol}: künye satırı hatalı`);
  r.dene(new RegExp(`© ${new Date().getFullYear()} Sultan Siege Studio`).test(alt), `${yol}: © derleme yılı yok`);

  // oyun sayfası gövde metni ≥400 kelime
  if (bilgi?.rota.tur === 'oyun') {
    const govde = kok.querySelector('.uzun-metin');
    const kelime = govde ? duzMetin(govde).split(/\s+/).filter((w) => /\p{L}/u.test(w)).length : 0;
    r.dene(kelime >= 400, `${yol}: oyun hakkında metni ${kelime} kelime (≥400)`);
    r.not(`${yol}: "oyun hakkında" ${kelime} kelime`);
  }
}

// yasal metinlerdeki yasak sözcükler: KIRMIZI değil, bilgi (metin oyunların resmî metni; §13 kararı dışında değiştirilmez)
const yasalBulgu = new Map();
for (const { yol, metin } of yasalIcerik) {
  const m = metin.match(new RegExp(YASAK_KELIME.source, 'giu'));
  if (m) yasalBulgu.set(yol, [...new Set(m.map((x) => x.trim().toLowerCase()))].join(', '));
}
for (const [yol, k] of yasalBulgu) r.not(`yasal metin içinde (değiştirilmedi): ${yol} -> ${k}`);

// K13 sitemap / robots / llms / security
const sm = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const loclar = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const indeksliler = ROTALAR.filter((x) => x.indeks).flatMap((x) => [x.yol.tr, x.yol.en]);
r.dene(loclar.length === indeksliler.length, `sitemap ${loclar.length} URL, beklenen ${indeksliler.length}`);
for (const u of loclar) {
  const y = u.replace(ALAN, '');
  r.dene(sayfalar.has(y), `sitemap URL'si dist'te yok: ${u}`);
  r.dene(URL_ROTA.get(y)?.rota.indeks, `sitemap'te noindex sayfa: ${u}`);
}
for (const y of indeksliler) r.dene(loclar.includes(ALAN + y), `sitemap'te eksik: ${y}`);
r.dene((sm.match(/hreflang="x-default"/g) || []).length === loclar.length, 'sitemap hreflang x-default eksik');
r.dene(/xmlns:xhtml/.test(sm), 'sitemap xhtml ad alanı yok');
const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
r.dene(robots.includes(`Sitemap: ${ALAN}/sitemap.xml`) && /Allow: \//.test(robots), 'robots.txt hatalı');
r.dene(fs.readFileSync(path.join(DIST, 'llms.txt'), 'utf8').startsWith('# Sultan Siege Studio'), 'llms.txt hatalı');
const sec = fs.readFileSync(path.join(DIST, '.well-known', 'security.txt'), 'utf8');
const exp = new Date(sec.match(/Expires: (\S+)/)?.[1] ?? 0);
const gun = (exp - Date.now()) / 864e5;
r.dene(gun >= 300 && gun <= 366, `security.txt Expires ${gun.toFixed(0)} gün ilerde`);
r.dene(/Contact: mailto:destek@sultansiege\.site/.test(sec), 'security.txt Contact yok');

r.not(`${sayfalar.size} HTML sayfası denetlendi`);
r.bitir();
