// KAPI 5 — Lighthouse (yerel, mobil öntanım: Moto G Power benzeri, 4× CPU, yavaş 4G simülasyonu).
// Eşikler: SEO 100, Performans >= 95, Erişilebilirlik >= 95; En iyi uygulamalar raporlanır (canlıda Cloudflare betiği
// eklendiği için hedef 93+, burada bilgi). Raporlar kapi/rapor/lighthouse/*.json (gitignore; ortanca koşu).
// Gürültüye karşı: önce tek ısınma koşusu (soğuk Chrome + soğuk disk önbelleği ilk ölçümde yanlış kırmızı veriyordu,
// sonuç atılır), sonra sayfa başına --olcum (öntanım 3) ölçüm; karar performans puanı ortanca olan koşuya göre verilir.
import fs from 'node:fs';
import path from 'node:path';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { chromium } from 'playwright';
import { DIST, Rapor, KOK, arg } from './ortak.mjs';
import { baslat } from '../scripts/sunucu.mjs';

const r = new Rapor('5 · Lighthouse (mobil, yerel)');
const SAYFALAR = (arg('--sayfalar', '/,/en/,/ar/,/war-of-sultan/,/banners-and-sails/,/tagstorm/,/war-of-sultan/gizlilik/,/hakkimizda/')).split(',');
const OLCUM = Math.max(1, Number(arg('--olcum', '3')) || 3);
const ESIK = { seo: 100, performance: 95, accessibility: 95 };
const RAPOR = path.join(KOK, 'kapi', 'rapor', 'lighthouse');
fs.mkdirSync(RAPOR, { recursive: true });

const { sunucu, taban } = await baslat(DIST);
const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ['--headless=new', '--no-sandbox'] });
const kos = (yol) => lighthouse(taban + yol, { port: chrome.port, output: 'json', logLevel: 'error' });
const puanlar = (lhr) => {
  const p = (k) => Math.round((lhr.categories[k]?.score ?? 0) * 100);
  return { performance: p('performance'), accessibility: p('accessibility'), 'best-practices': p('best-practices'), seo: p('seo') };
};
try {
  await kos(SAYFALAR[0]); // ısınma (sonuç atılır)
  for (const yol of SAYFALAR) {
    const kosular = [];
    for (let i = 0; i < OLCUM; i++) kosular.push(await kos(yol));
    kosular.sort((a, b) => puanlar(a.lhr).performance - puanlar(b.lhr).performance);
    const sonuc = kosular[Math.floor(kosular.length / 2)];
    const lhr = sonuc.lhr;
    const puan = puanlar(lhr);
    const lcp = lhr.audits['largest-contentful-paint']?.numericValue;
    const cls = lhr.audits['cumulative-layout-shift']?.numericValue;
    const tbt = lhr.audits['total-blocking-time']?.numericValue;
    const agirlik = lhr.audits['total-byte-weight']?.numericValue;
    const dizi = kosular.map((k) => puanlar(k.lhr).performance).join('/');
    console.log(`  ${yol.padEnd(28)} Perf ${puan.performance} (${dizi}) · A11y ${puan.accessibility} · BP ${puan['best-practices']} · SEO ${puan.seo} · LCP ${(lcp / 1000).toFixed(2)} sn · CLS ${cls.toFixed(3)} · TBT ${tbt.toFixed(0)} ms · ${(agirlik / 1024).toFixed(0)} KiB`);
    for (const [k, esik] of Object.entries(ESIK)) {
      if (!r.dene(puan[k] >= esik, `${yol}: ${k} ${puan[k]} < ${esik} (ortanca, ${OLCUM} ölçüm)`)) {
        const kat = lhr.categories[k];
        for (const ref of kat.auditRefs.filter((a) => a.weight > 0)) {
          const a = lhr.audits[ref.id];
          if (a.score !== null && a.score < 1) r.not(`${yol} ${k}: ${a.id} (${a.displayValue || a.score})`);
        }
      }
    }
    if (puan['best-practices'] < 100) {
      for (const ref of lhr.categories['best-practices'].auditRefs) {
        const a = lhr.audits[ref.id];
        if (a.score !== null && a.score < 1 && ref.weight > 0) r.not(`${yol} best-practices: ${a.id}`);
      }
    }
    fs.writeFileSync(path.join(RAPOR, (yol.replace(/\//g, '_') || '_') + '.json'), sonuc.report);
  }
  r.not(`1 ısınma koşusu (atıldı) + sayfa başına ${OLCUM} ölçüm; karar ortanca performans koşusuna göre`);
} finally {
  await chrome.kill();
  sunucu.close();
}
r.bitir();
