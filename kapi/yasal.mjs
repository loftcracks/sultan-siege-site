// KAPI 3 — Yasal metin birebir (K2). Her yasal sayfadaki <article class="yasal"> düz metni, depodaki bayt bayt kaynak
// kopyasından BAĞIMSIZ olarak türetilen düz metinle %100 eşit olmalı. Ortak eski adreslerde sıra FW -> WoS.
// Tek belgelenmiş istisna: §13 B&S destek "reklam" sorusu (CIKARILAN). Kopyalar KAYNAK.json sha256'larıyla eşleşmeli;
// oyun deposu yerelde varsa kaynakla da.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DIST, Rapor, oku, ayristir, duzMetin, varlikCoz, KOK } from './ortak.mjs';
import { ROTALAR } from '../src/rotalar.ts';
import { CIKARILAN, kaynakDosya } from '../src/lib/yasal.mjs';

const r = new Rapor('3 · Yasal metin birebir');
const YASAL = path.join(KOK, 'src', 'icerik', 'yasal');
const kayit = JSON.parse(fs.readFileSync(path.join(YASAL, 'KAYNAK.json'), 'utf8'));
const WOS_DEPO = process.env.WOS_DEPO || 'C:/Users/sivas/Desktop/war-of-sultan';
let ozgunVar = 0;
for (const [hedef, { kaynak, sha256 }] of Object.entries(kayit.dosyalar)) {
  const kopya = fs.readFileSync(path.join(YASAL, 'kaynak', hedef));
  r.dene(crypto.createHash('sha256').update(kopya).digest('hex') === sha256, `kopya sha uyuşmuyor: ${hedef}`);
  const oz = path.join(WOS_DEPO, kaynak);
  if (fs.existsSync(oz)) { ozgunVar++; r.dene(crypto.createHash('sha256').update(fs.readFileSync(oz)).digest('hex') === sha256, `oyun deposundaki kaynak değişmiş: ${kaynak}`); }
}
r.not(ozgunVar ? `${ozgunVar}/24 kopya oyun deposundaki kaynakla da karşılaştırıldı` : 'UYARI: oyun deposu yerelde yok; yalnız KAYNAK.json sha denetlendi');

const tekle = (s) => s.replace(/\s+/g, ' ').trim();
// Blok etiketleri boşluk, satır içi etiketler (a, strong, em, span…) hiçbir şey olur — tarayıcı metin akışıyla aynı.
const BLOK = /<\/?(p|h[1-6]|li|ul|ol|table|thead|tbody|tr|td|th|div|article|section|br|hr)[^>]*>/gi;
const etiketsiz = (h) => tekle(varlikCoz(h.replace(BLOK, ' ').replace(/<[^>]+>/g, '')));
// Beklenen düz metin — üretim kodundan (src/lib/yasal.mjs biçimleyicisi) BAĞIMSIZ türetilir.
function beklenen(oyun, sayfa, dil) {
  const dosya = kaynakDosya(oyun, sayfa, dil);
  const ham = oku(dosya).replace(/\r\n?/g, '\n');
  if (dosya.endsWith('.txt')) {
    return tekle(ham.split('\n').map((s) => s.trim()).filter(Boolean).map((s) => (s.startsWith('- ') ? s.slice(2) : s)).join(' '));
  }
  if (oyun !== 'bs') return etiketsiz(ham.replaceAll('{{EPOSTA}}', 'destek@sultansiege.site'));
  let ic = ham.slice(ham.indexOf('<main><div class="ic">') + 22, ham.lastIndexOf('</div></main>'));
  for (const blok of CIKARILAN[`bs/${sayfa}.${dil}`] || []) {
    r.dene(ic.includes(blok), `§13 çıkarma bloğu kaynakta bulunamadı: bs/${sayfa}.${dil}`);
    ic = ic.replace(blok, '');
  }
  return etiketsiz(ic);
}

let karsilastirma = 0;
for (const rt of ROTALAR.filter((x) => x.tur === 'yasal' || x.tur === 'ortak-yasal')) {
  for (const dil of ['tr', 'en']) {
    const yol = rt.yol[dil];
    const kok = ayristir(oku(path.join(DIST, yol, 'index.html')));
    const makaleler = kok.querySelectorAll('article.yasal');
    const beklenenSira = rt.tur === 'yasal' ? [rt.oyun] : ['fw', 'wos'];
    r.dene(makaleler.map((m) => m.getAttribute('data-oyun')).join(',') === beklenenSira.join(','), `${yol}: yasal metin sırası ${makaleler.map((m) => m.getAttribute('data-oyun')).join(',')} (beklenen ${beklenenSira.join(',')})`);
    makaleler.forEach((m, i) => {
      const oyun = beklenenSira[i];
      if (!oyun) return;
      const gercek = etiketsiz(m.innerHTML);
      const bek = beklenen(oyun, rt.sayfa, dil);
      karsilastirma++;
      if (gercek !== bek) {
        let k = 0; while (k < gercek.length && gercek[k] === bek[k]) k++;
        r.hata(`${yol} [${oyun}]: metin kaynakla aynı değil; ilk fark ${k}. karakter: "…${gercek.slice(Math.max(0, k - 30), k + 30)}…" ≠ "…${bek.slice(Math.max(0, k - 30), k + 30)}…"`);
      } else r.dene(true, '');
      for (const blok of CIKARILAN[`${oyun}/${rt.sayfa}.${dil}`] || []) r.dene(!gercek.includes(etiketsiz(blok)), `${yol}: §13 çıkarılan blok sayfada duruyor`);
    });
  }
}
r.not(`${karsilastirma} yasal metin bloğu karşılaştırıldı (12 oyun sayfası × 2 dil + 4 ortak adres × 2 metin × 2 dil)`);
r.bitir();
