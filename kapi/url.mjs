// KAPI 1 — Korunan URL'ler (K1): 39 yol + yeni /banners-and-sails/en/ dist'te index.html olarak var; yerel Caddy kopyası
// sunucuda hem "/yol/" hem "/yol" 200 döner, hiçbiri 3xx değil; olmayan yol 404 + 404 sayfası; altyapı dosyaları 200.
import fs from 'node:fs';
import path from 'node:path';
import { DIST, Rapor } from './ortak.mjs';
import { KORUNAN_39, YENI_ZORUNLU, ALTYAPI } from './korunan.mjs';
import { baslat } from '../scripts/sunucu.mjs';

const r = new Rapor('1 · Korunan URL');
r.dene(KORUNAN_39.length === 39, `korunan liste 39 değil: ${KORUNAN_39.length}`);

for (const yol of [...KORUNAN_39, ...YENI_ZORUNLU]) {
  r.dene(fs.existsSync(path.join(DIST, yol, 'index.html')), `dist'te yok: ${yol}index.html`);
}
for (const yol of ALTYAPI) r.dene(fs.existsSync(path.join(DIST, yol)), `altyapı dosyası yok: ${yol}`);

const { sunucu, taban } = await baslat(DIST);
try {
  const iste = async (yol) => {
    const y = await fetch(taban + yol, { redirect: 'manual' });
    return { kod: y.status, govde: await y.text() };
  };
  let tamam = 0;
  for (const yol of [...KORUNAN_39, ...YENI_ZORUNLU]) {
    const biçimler = yol === '/' ? ['/', '/?davet=ab12'] : [yol, yol.replace(/\/$/, '')];
    for (const b of biçimler) {
      const { kod, govde } = await iste(b);
      if (r.dene(kod === 200, `${b} -> ${kod} (200 bekleniyordu)`)) {
        r.dene(/<html lang="(tr|en)"/.test(govde), `${b} HTML sayfası değil`);
        tamam++;
      }
    }
  }
  for (const yol of ALTYAPI) {
    const { kod } = await iste(yol);
    r.dene(kod === (yol === '/404.html' ? 200 : 200), `${yol} -> ${kod}`);
  }
  const yok = await iste('/boyle-bir-sayfa-yok/');
  r.dene(yok.kod === 404, `olmayan yol ${yok.kod} döndü (404 bekleniyordu)`);
  r.dene(yok.govde.includes('Sayfa bulunamadı'), 'olmayan yolda 404 sayfası gelmedi');
  r.not(`${tamam} istek 200 (39 korunan + 1 yeni yol × sondaki / ile ve onsuz, kökte ?davet=)`);
} finally {
  sunucu.close();
}
r.bitir();
