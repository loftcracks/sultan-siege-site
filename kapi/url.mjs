// KAPI 1 — Korunan URL'ler (K1): 39 yol + yeni sayfalar dist'te index.html olarak var; yerel Caddy kopyası
// sunucuda hem "/yol/" hem "/yol" 200 döner, hiçbiri 3xx değil; olmayan yol 404 + 404 sayfası; altyapı dosyaları 200;
// Google Search Console doğrulama dosyası yerinde ve içeriği bayt bayt aynı.
import fs from 'node:fs';
import path from 'node:path';
import { DIST, Rapor, DOGRULAMA_DOSYALARI } from './ortak.mjs';
import { KORUNAN_39, YENI_ZORUNLU, ALTYAPI } from './korunan.mjs';
import { baslat } from '../scripts/sunucu.mjs';

/** Yeni görünümle gelen sayfalar (27.12.2026): Tagstorm ve Arapça sürüm. korunan.mjs değişmez. */
const YENI = [...YENI_ZORUNLU, '/tagstorm/', '/tagstorm/en/', '/tagstorm/ar/', '/ar/', '/war-of-sultan/ar/', '/banners-and-sails/ar/'];

const r = new Rapor('1 · Korunan URL');
r.dene(KORUNAN_39.length === 39, `korunan liste 39 değil: ${KORUNAN_39.length}`);

for (const yol of [...KORUNAN_39, ...YENI]) {
  r.dene(fs.existsSync(path.join(DIST, yol, 'index.html')), `dist'te yok: ${yol}index.html`);
}
for (const yol of [...ALTYAPI, ...Object.keys(DOGRULAMA_DOSYALARI)]) r.dene(fs.existsSync(path.join(DIST, yol)), `altyapı dosyası yok: ${yol}`);

const { sunucu, taban } = await baslat(DIST);
try {
  const iste = async (yol) => {
    const y = await fetch(taban + yol, { redirect: 'manual' });
    return { kod: y.status, govde: await y.text() };
  };
  let tamam = 0;
  for (const yol of [...KORUNAN_39, ...YENI]) {
    const biçimler = yol === '/' ? ['/', '/?davet=ab12'] : [yol, yol.replace(/\/$/, '')];
    for (const b of biçimler) {
      const { kod, govde } = await iste(b);
      if (r.dene(kod === 200, `${b} -> ${kod} (200 bekleniyordu)`)) {
        r.dene(/<html lang="(tr|en|ar)"/.test(govde), `${b} HTML sayfası değil`);
        tamam++;
      }
    }
  }
  for (const yol of ALTYAPI) {
    const { kod } = await iste(yol);
    r.dene(kod === (yol === '/404.html' ? 200 : 200), `${yol} -> ${kod}`);
  }
  for (const [yol, icerik] of Object.entries(DOGRULAMA_DOSYALARI)) {
    const { kod, govde } = await iste(yol);
    r.dene(kod === 200 && govde === icerik, `${yol} -> ${kod}, doğrulama içeriği farklı: "${govde.slice(0, 80)}"`);
  }
  const yok = await iste('/boyle-bir-sayfa-yok/');
  r.dene(yok.kod === 404, `olmayan yol ${yok.kod} döndü (404 bekleniyordu)`);
  r.dene(yok.govde.includes('Sayfa bulunamadı'), 'olmayan yolda 404 sayfası gelmedi');
  r.not(`${tamam} istek 200 (39 korunan + ${YENI.length} yeni yol × sondaki / ile ve onsuz, kökte ?davet=)`);
} finally {
  sunucu.close();
}
r.bitir();
