// Onaycı görsel incelemesi (K15) için tam sayfa ekran görüntüleri: 390 / 768 / 1440 px.
// Çıktı: kapi/rapor/ekran/<önek><genişlik>_<yol>.png (gitignore).
// Kullanım: node scripts/ekran_al.mjs [/yol1,/yol2] [--genislik 390,1440] [--cikti <dizin>] [--onek duzeltme_]
// Git Bash notu: MSYS "/basin/" gibi bağımsız değişkenleri "C:/Program Files/Git/basin/" yapar. Betik bu biçimi geri çevirir;
// yine de en güvenlisi MSYS_NO_PATHCONV=1 ile çağırmak ya da yolları baştaki "/" olmadan yazmaktır ("basin/,yasal/").
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { baslat } from './sunucu.mjs';

const VARSAYILAN = '/,/en/,/war-of-sultan/,/war-of-sultan/en/,/banners-and-sails/,/banners-and-sails/en/,/fatih-wars/,/war-of-sultan/gizlilik/,/gizlilik/,/hakkimizda/,/iletisim/,/basin/,/yasal/,/404.html';

const argv = process.argv.slice(2);
const secenek = (ad, varsayilan) => { const i = argv.indexOf(ad); if (i < 0) return varsayilan; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const genislikler = secenek('--genislik', '390,768,1440').split(',').map(Number).filter(Boolean);
const cikti = path.resolve(secenek('--cikti', path.join('kapi', 'rapor', 'ekran')));
const onek = secenek('--onek', '');

// MSYS yol dönüşümünü geri al: "C:/Program Files/Git/basin/" -> "/basin/", "C:\Program Files\Git\" -> "/".
// Git kökü EXEPATH/MSYSTEM_PREFIX'ten bulunamazsa ".../Git/" kalıbına düşülür.
const gitKokleri = [process.env.EXEPATH, process.env.MSYSTEM_PREFIX && path.dirname(process.env.MSYSTEM_PREFIX)]
  .filter(Boolean).map((k) => k.replace(/\\/g, '/').replace(/\/(bin|usr\/bin)?\/?$/i, '').toLowerCase())
  .filter((k) => /^[a-z]:\//.test(k));
function yolDuzelt(ham) {
  let y = ham.trim().replace(/\\/g, '/');
  if (/^[a-z]:\//i.test(y)) {
    const kok = gitKokleri.find((k) => y.toLowerCase().startsWith(k + '/'));
    if (kok) y = y.slice(kok.length);
    else {
      const m = y.match(/^[a-z]:\/(?:.*\/)?Git(\/.*)?$/i);
      if (!m) throw new Error(`yol anlaşılamadı (Windows yolu): ${ham} — MSYS_NO_PATHCONV=1 ile çağır`);
      y = m[1] || '/';
    }
  }
  if (!y.startsWith('/')) y = '/' + y;
  return y;
}
const yollar = (argv[0] || VARSAYILAN).split(',').filter(Boolean).map(yolDuzelt);

fs.mkdirSync(cikti, { recursive: true });
const { sunucu, taban } = await baslat('dist');
const tarayici = await chromium.launch();
try {
  for (const g of genislikler) {
    const sayfa = await tarayici.newPage({ viewport: { width: g, height: 900 } });
    for (const y of yollar) {
      await sayfa.goto(taban + y, { waitUntil: 'networkidle' });
      await sayfa.evaluate(async () => { // tembel görselleri yükle
        for (let i = 0; i < document.body.scrollHeight; i += 600) { window.scrollTo(0, i); await new Promise((c) => setTimeout(c, 40)); }
        window.scrollTo(0, 0);
      });
      await sayfa.waitForTimeout(300);
      await sayfa.screenshot({ path: path.join(cikti, `${onek}${g}_${y.replace(/[/.]/g, '_') || '_'}.png`), fullPage: true });
    }
    await sayfa.close();
  }
} finally {
  await tarayici.close();
  sunucu.close();
}
console.log(`ekran: ${yollar.length} yol × ${genislikler.join('/')} px -> ${cikti}`);
