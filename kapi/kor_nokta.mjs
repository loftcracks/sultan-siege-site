// K11 kör nokta kanıtı: her kapı, bilerek bozulmuş bir dist kopyasında KIRMIZI vermeli.
// dist'in kopyası kapi/rapor/kor/<örnek>/ altına alınır, tek bir kusur eklenir, ilgili kapı o kopya üzerinde çalışır.
// Beklenen: kapı çıkış kodu 1 + kusuru adlandıran HATA satırı. Yeşil kalan kapı = kör nokta = bu betik KIRMIZI.
//   node kapi/kor_nokta.mjs [--sadece url,html,yasal,buton,lighthouse]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { arg, KOK } from './ortak.mjs';

const DIST = path.join(KOK, 'dist');
const KOR = path.join(KOK, 'kapi', 'rapor', 'kor');
const sadece = arg('--sadece', '')?.split(',').filter(Boolean);

function linkVarMi(dizin) {
  for (const ad of fs.readdirSync(dizin)) {
    const p = path.join(dizin, ad);
    const st = fs.lstatSync(p);
    if (st.isSymbolicLink()) return p;
    if (st.isDirectory()) { const l = linkVarMi(p); if (l) return l; }
  }
  return null;
}
function guvenliSil(dizin) {
  if (!fs.existsSync(dizin)) return;
  if (!dizin.startsWith(path.join(KOK, 'kapi', 'rapor'))) throw new Error(`silme reddedildi (rapor dışı): ${dizin}`);
  const link = linkVarMi(dizin);
  if (link) throw new Error(`silme reddedildi: içinde link var: ${link}`);
  fs.rmSync(dizin, { recursive: true });
}
const yaz = (d, yol, f) => { const p = path.join(d, yol); fs.writeFileSync(p, f(fs.readFileSync(p, 'utf8'))); };
const css = (d) => { const a = path.join(d, 'gorsel', 'a'); return path.join('gorsel', 'a', fs.readdirSync(a).find((x) => x.endsWith('.css'))); };
const degistir = (a, b) => (s) => { if (!s.includes(a)) throw new Error(`kusur eklenemedi, dize yok: ${a.slice(0, 60)}`); return s.replace(a, b); };

const ORNEKLER = [
  ['url', 'kapi/url.mjs', 'korunan B&S koşullar sayfası silindi', (d) => fs.rmSync(path.join(d, 'banners-and-sails/tr/kullanim-sartlari/index.html'))],
  ['url', 'kapi/url.mjs', 'robots.txt silindi', (d) => fs.rmSync(path.join(d, 'robots.txt'))],
  ['url', 'kapi/url.mjs', 'Google doğrulama dosyası silindi', (d) => fs.rmSync(path.join(d, 'googlec557dd08f56a62af.html'))],
  ['url', 'kapi/url.mjs', 'Google doğrulama dosyasının içeriği değişti', (d) => yaz(d, 'googlec557dd08f56a62af.html', (s) => s + ' ')],
  ['html', 'kapi/html.mjs', 'ikinci <h1>', (d) => yaz(d, 'hakkimizda/index.html', degistir('</main>', '<h1>Fazla başlık</h1></main>'))],
  ['html', 'kapi/html.mjs', 'alt bilgiye "reklam yok"', (d) => yaz(d, 'index.html', degistir('</footer>', '<p>Reklam yok.</p></footer>'))],
  ['html', 'kapi/html.mjs', 'İngilizce sayfaya "coming soon"', (d) => yaz(d, 'en/index.html', degistir('</main>', '<p>New season coming soon.</p></main>'))],
  ['html', 'kapi/html.mjs', 'künyeye kişi adı', (d) => yaz(d, 'iletisim/index.html', degistir('Sultan Siege Studio <span aria-hidden="true">·</span>', 'Sultan Siege Studio · Ahsen Kılıç <span aria-hidden="true">·</span>'))],
  ['html', 'kapi/html.mjs', 'img alt boşaltıldı', (d) => yaz(d, 'war-of-sultan/index.html', (s) => { const y = s.replace(/(<img(?![^>]*data-sus)[^>]*?) alt="[^"]+"/, '$1 alt=""'); if (y === s) throw new Error('kusur eklenemedi: alt'); return y; })],
  ['html', 'kapi/html.mjs', 'kırık iç bağlantı', (d) => yaz(d, 'basin/index.html', degistir('</main>', '<p><a href="/olmayan-sayfa/">x</a></p></main>'))],
  ['html', 'kapi/html.mjs', 'title 30 karakterin altına', (d) => yaz(d, 'yasal/index.html', (s) => s.replace(/<title>[^<]*<\/title>/, '<title>Yasal</title>'))],
  ['html', 'kapi/html.mjs', 'hreflang karşılıklılığı bozuldu', (d) => yaz(d, 'war-of-sultan/en/index.html', degistir('hreflang="tr" href="https://sultansiege.site/war-of-sultan/"', 'hreflang="tr" href="https://sultansiege.site/banners-and-sails/"'))],
  ['html', 'kapi/html.mjs', 'JSON-LD bozuk', (d) => yaz(d, 'banners-and-sails/index.html', degistir('<script type="application/ld+json">{', '<script type="application/ld+json">{,'))],
  ['html', 'kapi/html.mjs', 'satır içi style=""', (d) => yaz(d, 'index.html', degistir('<main id="icerik"', '<main style="color:red" id="icerik"'))],
  ['html', 'kapi/html.mjs', 'x-default Türkçe sayfaya çevrildi', (d) => yaz(d, 'tagstorm/index.html', degistir('hreflang="x-default" href="https://sultansiege.site/tagstorm/en/"', 'hreflang="x-default" href="https://sultansiege.site/tagstorm/"'))],
  ['html', 'kapi/html.mjs', 'Arapça sayfada dir="rtl" kaldırıldı', (d) => yaz(d, 'ar/index.html', degistir('<html lang="ar" dir="rtl">', '<html lang="ar">'))],
  ['html', 'kapi/html.mjs', 'Arapça sayfada İngilizceye giden bağlantının hreflang\'i silindi', (d) => yaz(d, 'ar/index.html', degistir('href="/en/press/" hreflang="en"', 'href="/en/press/"'))],
  ['html', 'kapi/html.mjs', 'Tagstorm şemasına fiyat eklendi', (d) => yaz(d, 'tagstorm/en/index.html', degistir('"creativeWorkStatus":', '"offers":{"@type":"Offer","price":"0"},"creativeWorkStatus":'))],
  ['html', 'kapi/html.mjs', 'Tagstorm sayfasına tescilli ad', (d) => yaz(d, 'tagstorm/index.html', degistir('</main>', '<p>Lazer Tag</p></main>'))],
  ['html', 'kapi/html.mjs', 'ana sayfadan Google doğrulama etiketi silindi', (d) => yaz(d, 'en/index.html', (s) => { const y = s.replace(/<meta name="google-site-verification"[^>]*>/, ''); if (y === s) throw new Error('kusur eklenemedi: doğrulama'); return y; })],
  ['yasal', 'kapi/yasal.mjs', 'yasal metinde tek sayı değişti (90 gün -> 60 gün)', (d) => yaz(d, 'war-of-sultan/gizlilik/index.html', degistir('90 gün', '60 gün'))],
  ['yasal', 'kapi/yasal.mjs', 'ortak adreste sıra WoS -> FW', (d) => yaz(d, 'gizlilik/index.html', (s) => s.replace('data-oyun="fw"', 'data-oyun="TMP"').replace('data-oyun="wos"', 'data-oyun="fw"').replace('data-oyun="TMP"', 'data-oyun="wos"'))],
  ['yasal', 'kapi/yasal.mjs', '§13 ile çıkarılan "reklam" sorusu geri kondu', (d) => yaz(d, 'banners-and-sails/tr/destek/index.html', degistir('<h3>Satın aldığım gelmedi', '<h3>Reklam ya da ücretli rastgele ödül var mı?</h3>\n<p>Reklam yok. Parayla satılan hiçbir şey şansa bağlı değil; her paket içeriğini açıkça gösterir.</p>\n\n<h3>Satın aldığım gelmedi'))],
  ['buton', 'kapi/butonlar.mjs', 'alt bilgi bağlantısı 20 px', (d) => yaz(d, css(d), (s) => s + '\n.alt li a{min-height:20px!important;padding:0}')],
  ['buton', 'kapi/butonlar.mjs', 'ikincil metin kontrastı düşürüldü', (d) => yaz(d, css(d), (s) => s + '\n:root{--metin-2:#b8c4c4!important}')],
  ['buton', 'kapi/butonlar.mjs', 'galeri sayfayı yatay taşırıyor', (d) => yaz(d, css(d), (s) => s + '\n.galeri{overflow:visible!important}')],
  ['buton', 'kapi/butonlar.mjs', 'maket ızgarası masadan taşıyor (kırpılan etiket)', (d) => yaz(d, css(d), (s) => s + '\n@media(min-width:761px) and (max-width:1100px){.masa .maket{grid-template-columns:repeat(3,minmax(420px,1fr))!important}}')],
  ['buton', 'kapi/butonlar.mjs', 'odak halkası 1 px', (d) => yaz(d, css(d), (s) => s + '\n*:focus-visible{outline-width:1px!important}')],
  ['lighthouse', 'kapi/lighthouse.mjs', 'ana sayfada description ve lang kaldırıldı', (d) => yaz(d, 'index.html', (s) => s.replace(/<meta name="description"[^>]*>/, '').replace('<html lang="tr">', '<html>')), ['--sayfalar', '/']],
];

fs.mkdirSync(KOR, { recursive: true });
const sonuclar = [];
for (const [kapi, betik, ad, bozan, ek = []] of ORNEKLER) {
  if (sadece?.length && !sadece.includes(kapi)) continue;
  const d = path.join(KOR, `${kapi}-${sonuclar.length + 1}`);
  guvenliSil(d);
  fs.cpSync(DIST, d, { recursive: true });
  bozan(d);
  const s = spawnSync(process.execPath, [betik, '--dist', d, ...ek], { encoding: 'utf8' });
  const cikti = (s.stdout || '') + (s.stderr || '');
  const kanit = cikti.split('\n').find((l) => l.includes('HATA')) || cikti.split('\n').find((l) => /Error|hata/i.test(l)) || '';
  const kirmizi = s.status === 1;
  sonuclar.push({ kapi, ad, kirmizi, kanit: kanit.trim().slice(0, 170) });
  console.log(`${kirmizi ? 'KIRMIZI (beklenen)' : 'YEŞİL KALDI — KÖR NOKTA'}  [${kapi}] ${ad}\n    ${kanit.trim().slice(0, 170)}`);
  guvenliSil(d);
}
const kor = sonuclar.filter((x) => !x.kirmizi);
console.log(`\n[Kör nokta] ${kor.length ? 'KIRMIZI' : 'YEŞİL'} — ${sonuclar.length} bozuk örnek, ${sonuclar.length - kor.length} tanesi yakalandı`);
process.exit(kor.length ? 1 : 0);
