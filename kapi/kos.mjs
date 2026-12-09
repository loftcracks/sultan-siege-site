// npm run kapi — tüm kapılar sırayla (dist üzerinde). Biri KIRMIZI ise çıkış kodu 1.
//   node kapi/kos.mjs [--dist dist] [--sadece url,html,yasal,buton,lighthouse]
import { spawnSync } from 'node:child_process';
import { arg } from './ortak.mjs';

const KAPILAR = [
  ['url', 'kapi/url.mjs', '1 · Korunan URL (39 + yeni, / ile ve onsuz 200)'],
  ['html', 'kapi/html.mjs', '2 · HTML / SEO / JSON-LD / bağlantı / yasak sözcük'],
  ['yasal', 'kapi/yasal.mjs', '2b · Yasal metin birebir (K2)'],
  ['buton', 'kapi/butonlar.mjs', '3 · Buton ≥44 px, kontrast AA, taşma (390 + 1440)'],
  ['lighthouse', 'kapi/lighthouse.mjs', '4 · Lighthouse mobil (SEO 100, Perf ≥95, A11y ≥95)'],
];
const dist = arg('--dist', 'dist');
const sadece = arg('--sadece', '')?.split(',').filter(Boolean);
const ek = process.argv.includes('--sayfalar') ? ['--sayfalar', arg('--sayfalar')] : [];
const sonuc = [];
for (const [ad, dosya, etiket] of KAPILAR) {
  if (sadece?.length && !sadece.includes(ad)) continue;
  console.log(`\n=== ${etiket}`);
  const s = spawnSync(process.execPath, [dosya, '--dist', dist, ...ek], { stdio: 'inherit' });
  sonuc.push([etiket, s.status === 0]);
}
console.log('\n=== ÖZET');
for (const [e, t] of sonuc) console.log(`  ${t ? 'YEŞİL  ' : 'KIRMIZI'}  ${e}`);
process.exit(sonuc.every(([, t]) => t) ? 0 : 1);
