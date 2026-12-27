// Kapıların ortak yardımcıları. Her kapı: `node kapi/<ad>.mjs [--dist <dizin>]`; çıkış kodu 0 = YEŞİL, 1 = KIRMIZI.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'node-html-parser';

export const KOK = process.cwd();
export const arg = (ad, varsayilan) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : varsayilan; };
export const DIST = path.resolve(arg('--dist', 'dist'));

/** Bilinen altyapı HTML'leri: site sayfası değildir (rota tablosunda, haritada, menüde yok), HTML/SEO ve buton
 *  denetimine girmez. Varlığını ve içeriğini URL kapısı bayt bayt denetler. Yol -> beklenen içerik. */
export const DOGRULAMA_DOSYALARI = {
  '/googlec557dd08f56a62af.html': 'google-site-verification: googlec557dd08f56a62af.html',
};

export function htmlDosyalari(dist = DIST) {
  const out = [];
  const gez = (d) => {
    for (const ad of fs.readdirSync(d)) {
      const p = path.join(d, ad);
      const st = fs.lstatSync(p);
      if (st.isDirectory()) gez(p);
      else if (ad.endsWith('.html') && !(siteYolu(p, dist) in DOGRULAMA_DOSYALARI)) out.push(p);
    }
  };
  gez(dist);
  return out.sort();
}

/** dist içi dosya -> site yolu (/a/b/ ya da /404.html) */
export function siteYolu(dosya, dist = DIST) {
  const g = '/' + path.relative(dist, dosya).split(path.sep).join('/');
  return g.endsWith('/index.html') ? g.slice(0, -'index.html'.length) : g;
}

export const oku = (p) => fs.readFileSync(p, 'utf8');
export const ayristir = (html) => parse(html, { comment: false, blockTextElements: { script: true, style: true, pre: true } });

/** Görünür düz metin (script/style hariç), boşluklar tekleştirilmiş. */
export function duzMetin(dugum) {
  const kopya = parse(dugum.toString());
  kopya.querySelectorAll('script, style').forEach((s) => s.remove());
  return varlikCoz(kopya.structuredText ?? kopya.text).replace(/\s+/g, ' ').trim();
}

export function varlikCoz(s) {
  return s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n)));
}

/** dist'te yolu çöz (Caddy try_files mantığı): dosya ya da dizin/index.html */
export function distteVar(yol, dist = DIST) {
  const temiz = decodeURIComponent(yol.split('#')[0].split('?')[0]);
  const tam = path.join(dist, temiz);
  try { if (fs.statSync(tam).isFile()) return tam; } catch { /* */ }
  try { if (fs.statSync(path.join(tam, 'index.html')).isFile()) return path.join(tam, 'index.html'); } catch { /* */ }
  return null;
}

export class Rapor {
  constructor(ad) { this.ad = ad; this.hatalar = []; this.notlar = []; this.sayac = 0; }
  dene(kosul, mesaj) { this.sayac++; if (!kosul) this.hatalar.push(mesaj); return kosul; }
  hata(mesaj) { this.sayac++; this.hatalar.push(mesaj); }
  not(mesaj) { this.notlar.push(mesaj); }
  bitir() {
    const durum = this.hatalar.length ? 'KIRMIZI' : 'YEŞİL';
    console.log(`\n[${this.ad}] ${durum} — ${this.sayac} denetim, ${this.hatalar.length} hata`);
    for (const n of this.notlar) console.log(`  not: ${n}`);
    for (const h of this.hatalar.slice(0, 60)) console.log(`  HATA: ${h}`);
    if (this.hatalar.length > 60) console.log(`  … ${this.hatalar.length - 60} hata daha`);
    process.exitCode = this.hatalar.length ? 1 : 0;
    return this.hatalar.length === 0;
  }
}
