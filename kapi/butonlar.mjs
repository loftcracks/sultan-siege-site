// KAPI 4 — Butonlar / dokunma / kontrast / taşma (K7, K8, K9). Playwright (Chromium), 390 ve 1440 px, TÜM sayfalar
// (taşma ayrıca 360, 768, 1024 ve 1920 px'te; telefonda üç maket ilk ekranda):
//  - yatay kaydırma yok: documentElement.scrollWidth <= innerWidth (galeri yalnız kendi kapsayıcısında kayar)
//  - etkileşimli öğeler (buton, rozet, menü, dil, alt bilgi, kırıntı, kart buton, içindekiler, indirme) >= 44×44 px;
//    paragraf içi metin bağlantıları hariç (WCAG 2.5.8 istisnası)
//  - axe-core color-contrast: 0 ihlal (AA: metin 4,5:1, büyük metin 3:1)
//  - Tab ile odak: her odaklanan öğede outline >= 3 px ve halka/zemin kontrastı >= 3:1 (temsilî sayfalar)
//  - geçiş süresi <= 150 ms; prefers-reduced-motion: reduce altında 0
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { DIST, Rapor, htmlDosyalari, siteYolu } from './ortak.mjs';
import { baslat } from '../scripts/sunucu.mjs';

const require = createRequire(import.meta.url);
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const r = new Rapor('4 · Buton / dokunma / kontrast / taşma');
const HEDEF = [
  'a.btn', '.btn-ucuncul', 'button', 'summary', 'a.rozet', '.dil a', '.ust nav a', '.marka', '.alt a', '.kirinti a',
  'a.kart-buton', '.icindekiler a', '.indirmeler a', '.parca a', '.yol a', '.buyuk-eposta',
].join(', ');

const yollar = htmlDosyalari().map((d) => siteYolu(d));
const { sunucu, taban } = await baslat(DIST);
const tarayici = await chromium.launch();
try {
  // Ekran dışı bölümler content-visibility ile ertelenir; axe bunları "belirsiz" sayıp atlar. Ölçümden önce hepsi açılır.
  const HEPSI_ACIK = { content: '*{content-visibility:visible!important}' };
  for (const genislik of [390, 1440]) {
    const bag = await tarayici.newContext({ viewport: { width: genislik, height: genislik === 390 ? 844 : 900 }, deviceScaleFactor: 1 });
    const sayfa = await bag.newPage();
    let olculen = 0;
    for (const yol of yollar) {
      await sayfa.goto(taban + yol, { waitUntil: 'load' });
      await sayfa.addStyleTag(HEPSI_ACIK);
      // taşma
      const tasma = await sayfa.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      r.dene(tasma.sw <= tasma.iw, `${genislik}px ${yol}: yatay taşma (scrollWidth ${tasma.sw} > ${tasma.iw})`);
      // dokunma hedefleri
      const kucukler = await sayfa.evaluate((sec) => {
        const out = [];
        let n = 0;
        for (const el of document.querySelectorAll(sec)) {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || el.closest('[hidden]') || el.closest('.gorunmez')) continue;
          if (el.closest('details:not([open]) > :not(summary)')) continue; // kapalı panel içi
          const k = el.getBoundingClientRect();
          if (k.width === 0 && k.height === 0) continue;
          n++;
          if (k.width < 44 - 0.5 || k.height < 44 - 0.5) out.push(`${el.tagName.toLowerCase()}.${el.className || ''} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${k.width.toFixed(0)}×${k.height.toFixed(0)}`);
        }
        return { out, n };
      }, HEDEF);
      olculen += kucukler.n;
      for (const k of kucukler.out) r.hata(`${genislik}px ${yol}: dokunma hedefi < 44 px: ${k}`);
      r.dene(true, '');
      // kontrast (axe)
      await sayfa.addScriptTag({ content: AXE });
      const sonuc = await sayfa.evaluate(async () => {
        // eslint-disable-next-line no-undef
        const s = await axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast', 'link-in-text-block'] }, resultTypes: ['violations'] });
        return s.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} — ${(n.any[0]?.message || '').slice(0, 120)}`));
      });
      for (const v of sonuc) r.hata(`${genislik}px ${yol}: ${v}`);
      r.dene(true, '');
    }
    r.not(`${genislik}px: ${yollar.length} sayfa, ${olculen} etkileşimli öğe ölçüldü`);

    // mobil menü açıkken bağlantılar 52 px ve taşma yok
    if (genislik === 390) {
      await sayfa.goto(taban + '/', { waitUntil: 'load' });
      await sayfa.click('.menu-mobil summary');
      const menu = await sayfa.evaluate(() => [...document.querySelectorAll('.menu-panel a')].map((a) => a.getBoundingClientRect().height));
      r.dene(menu.length >= 6 && menu.every((h) => h >= 44), `390px mobil menü bağlantıları: ${menu.map((h) => h.toFixed(0)).join(',')}`);
      const t = await sayfa.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      r.dene(t, '390px mobil menü açıkken yatay taşma');
      // K3 davet kutusu: ?davet= varken görünür, kod büyük harf; HTML enjeksiyonu metin olarak kalır
      await sayfa.goto(taban + '/?davet=ab12', { waitUntil: 'load' });
      const davet = await sayfa.evaluate(() => ({ gizli: document.getElementById('davet').hidden, kod: document.getElementById('davet-kod').textContent }));
      r.dene(!davet.gizli && davet.kod === 'AB12', `davet kutusu: gizli=${davet.gizli} kod="${davet.kod}"`);
      await sayfa.goto(taban + '/?davet=' + encodeURIComponent('<img src=x onerror=alert(1)>zz'), { waitUntil: 'load' });
      const enj = await sayfa.evaluate(() => ({ html: document.getElementById('davet-kod').innerHTML, img: document.querySelectorAll('#davet img').length }));
      r.dene(enj.img === 0 && !enj.html.includes('<'), `davet enjeksiyonu metin olarak kalmadı: ${enj.html}`);
      await sayfa.goto(taban + '/', { waitUntil: 'load' });
      r.dene(await sayfa.evaluate(() => document.getElementById('davet').hidden), 'davet kutusu ?davet= yokken görünüyor');
    }

    // odak halkası (Tab), temsilî sayfalar
    for (const yol of ['/', '/ar/', '/war-of-sultan/', '/banners-and-sails/en/', '/tagstorm/', '/war-of-sultan/gizlilik/', '/basin/']) {
      await sayfa.goto(taban + yol, { waitUntil: 'load' });
      for (let i = 0; i < 30; i++) {
        await sayfa.keyboard.press('Tab');
        const o = await sayfa.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const st = getComputedStyle(el);
          const renk = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
          const lum = ([R, G, B]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(R) + 0.7152 * f(G) + 0.0722 * f(B); };
          let zemin = 'rgb(255, 253, 247)';
          for (let p = el.parentElement; p; p = p.parentElement) { const b = getComputedStyle(p).backgroundColor; if (b && !/rgba\(.*, 0\)|transparent/.test(b)) { zemin = b; break; } }
          const a = lum(renk(st.outlineColor)); const b = lum(renk(zemin));
          const oran = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          return { ad: `${el.tagName.toLowerCase()} "${(el.textContent || '').trim().slice(0, 24)}"`, w: parseFloat(st.outlineWidth), stil: st.outlineStyle, oran };
        });
        if (!o) continue;
        r.dene(o.stil !== 'none' && o.w >= 3, `${genislik}px ${yol}: odak halkası yok/ince (${o.ad}: ${o.stil} ${o.w}px)`);
        r.dene(o.oran >= 3, `${genislik}px ${yol}: odak halkası kontrastı ${o.oran.toFixed(2)} < 3 (${o.ad})`);
      }
    }

    // telefonun ilk ekranında üç oyunun üçü de görünür
    if (genislik === 390) {
      for (const yol of ['/', '/en/', '/ar/']) {
        await sayfa.goto(taban + yol, { waitUntil: 'load' });
        const altlar = await sayfa.evaluate(() => [...document.querySelectorAll('.masa .parca')].map((p) => p.getBoundingClientRect().bottom));
        r.dene(altlar.length === 3 && altlar.every((b) => b <= 844), `390px ${yol}: üç maket ilk ekrana sığmıyor (${altlar.map((b) => b.toFixed(0)).join(',')})`);
      }
    }

    // geçiş süresi + azaltılmış hareket
    await sayfa.goto(taban + '/', { waitUntil: 'load' });
    const sure = await sayfa.evaluate(() => [...document.querySelectorAll('.btn, .kart-buton, a')].map((e) => Math.max(...getComputedStyle(e).transitionDuration.split(',').map((s) => parseFloat(s) * (s.includes('ms') ? 1 : 1000)))));
    r.dene(sure.every((s) => s <= 150), `${genislik}px geçiş süresi > 150 ms: ${Math.max(...sure)}`);
    await sayfa.emulateMedia({ reducedMotion: 'reduce' });
    await sayfa.goto(taban + '/', { waitUntil: 'load' });
    const sure0 = await sayfa.evaluate(() => [...document.querySelectorAll('.btn, .kart-buton')].map((e) => parseFloat(getComputedStyle(e).transitionDuration)));
    r.dene(sure0.every((s) => s === 0), `${genislik}px reduced-motion altında geçiş 0 değil`);
    const hareket = await sayfa.evaluate(() => [...document.querySelectorAll('.isin path, .kara')].filter((e) => { const s = getComputedStyle(e); return s.animationName !== 'none' || parseFloat(s.transitionDuration) > 0; }).length);
    r.dene(hareket === 0, `${genislik}px reduced-motion altında ${hareket} öğe hareketli`);
    await bag.close();
  }
  // ara genişliklerde yalnız taşma + maket etiketlerinin kırpılmaması (masa overflow:hidden olduğu için taşma ölçümü görmez)
  for (const genislik of [360, 768, 1024, 1920]) {
    const sayfa = await tarayici.newPage({ viewport: { width: genislik, height: 900 } });
    for (const yol of yollar) {
      await sayfa.goto(taban + yol, { waitUntil: 'load' });
      await sayfa.addStyleTag(HEPSI_ACIK);
      const sw = await sayfa.evaluate(() => document.documentElement.scrollWidth);
      r.dene(sw <= genislik, `${genislik}px ${yol}: yatay taşma (scrollWidth ${sw})`);
      const kirpik = await sayfa.evaluate(() => [...document.querySelectorAll('.kunye')].map((e) => e.getBoundingClientRect()).filter((k) => k.left < 0 || k.right > innerWidth).length);
      r.dene(kirpik === 0, `${genislik}px ${yol}: ${kirpik} maket etiketi ekranın dışına taşıyor`);
    }
    await sayfa.close();
  }
} finally {
  await tarayici.close();
  sunucu.close();
}
r.bitir();
