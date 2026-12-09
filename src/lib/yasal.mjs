// Yasal metinleri (src/icerik/yasal/kaynak/**) HTML gövdesine çevirir. Metin DEĞİŞTİRİLMEZ: yalnız biçimlenir.
// Kural (eski üreticiyle aynı): büyük harf satırı -> başlık, "- " -> liste, boş satırlarla çevrili kısa soru -> başlık,
// sürüm satırı -> .surum paragrafı, diğerleri -> paragraf. Banners & Sails sayfaları HTML'dir: <main> içeriği alınır,
// göreli bağlantılar mutlak yola çevrilir (metin aynı kalır).
// Tek istisna (§13 kararı, 09.12.2026): B&S destek SSS'sindeki "reklam" sorusu çıkarılır — CIKARILAN listesinde
// belgelenir ve yasal metin kapısı (kapi/yasal.mjs) bu listeyi kaynaktan bağımsız olarak uygular.
import fs from 'node:fs';
import path from 'node:path';

// Depo kökü: derlemede Astro bu modülü paketler (import.meta.url dist'e kayar), bu yüzden çalışma dizini esas alınır.
const KAYNAK = path.resolve(process.env.SITE_KOK || process.cwd(), 'src', 'icerik', 'yasal', 'kaynak');
export const EPOSTA = 'destek@sultansiege.site';
export const ALAN = 'https://sultansiege.site';

/** §13: kaynaktan çıkarılan, belgelenmiş HTML blokları (oyun/sayfa.dil -> tam eşleşen dize listesi). */
export const CIKARILAN = {
  'bs/destek.tr': [
    '<h3>Reklam ya da ücretli rastgele ödül var mı?</h3>\n<p>Reklam yok. Parayla satılan hiçbir şey şansa bağlı değil; her paket içeriğini açıkça gösterir.</p>\n\n',
  ],
  'bs/destek.en': [
    '<h3>Are there ads or random paid rewards?</h3>\n<p>No ads. Nothing sold for money is decided by chance; every pack shows exactly what it contains.</p>\n\n',
  ],
};

/** B&S kaynak sayfalarının canlı yolu (göreli bağlantıları çözmek için). */
export const BS_YOL = {
  'gizlilik.tr': '/banners-and-sails/tr/gizlilik/', 'gizlilik.en': '/banners-and-sails/en/privacy/',
  'kosullar.tr': '/banners-and-sails/tr/kullanim-sartlari/', 'kosullar.en': '/banners-and-sails/en/terms/',
  'destek.tr': '/banners-and-sails/tr/destek/', 'destek.en': '/banners-and-sails/en/support/',
  'hesap-silme.tr': '/banners-and-sails/tr/hesap-silme/', 'hesap-silme.en': '/banners-and-sails/en/delete-account/',
};

export function kaynakDosya(oyun, sayfa, dil) {
  const html = path.join(KAYNAK, oyun, `${sayfa}.${dil}.html`);
  if (fs.existsSync(html)) return html;
  return path.join(KAYNAK, oyun, `${sayfa}.${dil}.txt`);
}

export const oku = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n?/g, '\n');

const kac = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SURUM = /^(Sürüm|Version)\s+\d/i;
const EPOSTA_DESEN = /[A-Za-z0-9._%+-]+@sultansiege\.site|https:\/\/sultansiege\.site(?:\/[A-Za-z0-9/_\-.]*)?/g;

function baslikMi(s) {
  const govde = s.split('(')[0].trim();
  const harfler = [...govde].filter((c) => /\p{L}/u.test(c));
  return harfler.length >= 3 && !harfler.some((c) => /\p{Ll}/u.test(c)) && s.length <= 160;
}

function ayrikBaslikMi(s, onceBos, sonraBos) {
  if (!(onceBos && sonraBos) || s.length > 160 || SURUM.test(s)) return false;
  return s.endsWith('?') || !'.:;,)!'.includes(s[s.length - 1]);
}

function satirIci(s) {
  let out = '';
  let son = 0;
  for (const m of s.matchAll(EPOSTA_DESEN)) {
    out += kac(s.slice(son, m.index));
    const metin = m[0];
    const hedef = metin.replace(/\.+$/, '');
    const artik = metin.slice(hedef.length);
    if (hedef.includes('@')) out += `<a href="mailto:${hedef}">${kac(hedef)}</a>`;
    else out += `<a href="${kac(hedef.slice(ALAN.length) || '/')}">${kac(hedef)}</a>`;
    out += kac(artik);
    son = m.index + metin.length;
  }
  return out + kac(s.slice(son));
}

/** Düz metin yasal belgeyi HTML'e çevirir (eski site_uret.py yasal_html ile aynı kural). */
export function metinHtml(metin) {
  const satirlar = metin.split('\n');
  const out = [];
  const liste = [];
  let ilkBaslik = true;
  const bosalt = () => {
    if (liste.length) {
      out.push('<ul>\n' + liste.map((x) => `<li>${satirIci(x)}</li>`).join('\n') + '\n</ul>');
      liste.length = 0;
    }
  };
  satirlar.forEach((ham, i) => {
    const s = ham.trim();
    if (!s) { bosalt(); return; }
    if (s.startsWith('- ')) { liste.push(s.slice(2).trim()); return; }
    bosalt();
    const onceBos = i === 0 || !satirlar[i - 1].trim();
    const sonraBos = i === satirlar.length - 1 || !satirlar[i + 1].trim();
    if (baslikMi(s)) {
      const e = ilkBaslik ? 'h1' : 'h2';
      ilkBaslik = false;
      out.push(`<${e}>${satirIci(s)}</${e}>`);
    } else if (ayrikBaslikMi(s, onceBos, sonraBos)) {
      out.push(`<h2>${satirIci(s)}</h2>`);
    } else if (SURUM.test(s) || (s.startsWith('(') && s.endsWith(')')) || (i === 0 && !baslikMi(s))) {
      out.push(`<p class="surum">${satirIci(s)}</p>`);
    } else {
      out.push(`<p>${satirIci(s)}</p>`);
    }
  });
  bosalt();
  return out.join('\n');
}

/** B&S kaynak sayfasından <main> içeriği; göreli bağlantılar mutlak; §13 çıkarmaları uygulanır. */
export function bsGovde(sayfa, dil) {
  const ham = oku(kaynakDosya('bs', sayfa, dil));
  const bas = ham.indexOf('<main><div class="ic">');
  const son = ham.lastIndexOf('</div></main>');
  if (bas < 0 || son < 0) throw new Error(`B&S kaynağında <main> bulunamadı: ${sayfa}.${dil}`);
  let ic = ham.slice(bas + '<main><div class="ic">'.length, son);
  for (const blok of CIKARILAN[`bs/${sayfa}.${dil}`] || []) {
    if (!ic.includes(blok)) throw new Error(`§13 çıkarma bloğu kaynakta yok: bs/${sayfa}.${dil}`);
    ic = ic.replace(blok, '');
  }
  const taban = ALAN + BS_YOL[`${sayfa}.${dil}`];
  ic = ic.replace(/href="([^"]+)"/g, (m, h) => {
    if (/^(mailto:|https?:|#|\/)/.test(h)) return m;
    return `href="${new URL(h, taban).pathname}"`;
  });
  return ic.trim();
}

/** h1 -> h2, h2 -> h3 … (iki metin aynı sayfadayken sayfanın tek h1'i kendi başlığıdır). */
export const basliklariIndir = (g) => g.replace(/<(\/?)h([1-5])\b/g, (m, a, n) => `<${a}h${Number(n) + 1}`);

const sluglastir = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'bolum';

/** h2'lere çapa kimliği ekler, içindekiler listesini döndürür (metin değişmez). */
export function capalar(govde, onek = '') {
  const liste = [];
  const kullanilan = new Set();
  const yeni = govde.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, ic) => {
    const metin = ic.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
    let id = onek + sluglastir(metin);
    while (kullanilan.has(id)) id += '-2';
    kullanilan.add(id);
    liste.push({ id, metin });
    return `<h2 id="${id}">${ic}</h2>`;
  });
  return { govde: yeni, icindekiler: liste };
}

/** Bir oyunun yasal sayfa gövdesi (sarmalayıcısız). */
export function yasalGovde(oyun, sayfa, dil) {
  if (oyun === 'bs') return bsGovde(sayfa, dil);
  const dosya = kaynakDosya(oyun, sayfa, dil);
  const metin = oku(dosya);
  if (dosya.endsWith('.html')) return metin.trim().replaceAll('{{EPOSTA}}', EPOSTA);
  return metinHtml(metin);
}
