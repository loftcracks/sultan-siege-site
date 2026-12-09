// Yasal metin kaynaklarını oyun deposundan (salt okunur) bu depoya BAYT BAYT kopyalar ve sha256'larını
// src/icerik/yasal/KAYNAK.json'a yazar. Kaynak deposu yoksa yalnız mevcut kopyaların KAYNAK.json ile eşleştiğini denetler.
//   node scripts/yasal_esitle.mjs [--kaynak C:/Users/.../war-of-sultan] [--denetle]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HEDEF = path.join(KOK, 'src', 'icerik', 'yasal');
const arg = (ad) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : undefined; };
const KAYNAK_DEPO = path.resolve(arg('--kaynak') || process.env.WOS_DEPO || 'C:/Users/sivas/Desktop/war-of-sultan');
const SADECE_DENETLE = process.argv.includes('--denetle');

// hedef (depo içi göreli) -> kaynak (oyun deposu içi göreli)
export const DOSYALAR = {
  'wos/gizlilik.tr.txt': 'client/data/legal_gizlilik.txt',
  'wos/gizlilik.en.txt': 'client/data/legal_gizlilik_en.txt',
  'wos/kosullar.tr.txt': 'client/data/legal_kosullar.txt',
  'wos/kosullar.en.txt': 'client/data/legal_kosullar_en.txt',
  'wos/destek.tr.txt': 'client/data/legal_destek.txt',
  'wos/destek.en.txt': 'client/data/legal_destek_en.txt',
  'wos/hesap-silme.tr.html': 'site/sayfalar/hesap-silme.tr.html',
  'wos/hesap-silme.en.html': 'site/sayfalar/hesap-silme.en.html',
  'fw/gizlilik.tr.txt': 'site/fatih-wars/legal_gizlilik.txt',
  'fw/gizlilik.en.txt': 'site/fatih-wars/legal_gizlilik_en.txt',
  'fw/kosullar.tr.txt': 'site/fatih-wars/legal_kosullar.txt',
  'fw/kosullar.en.txt': 'site/fatih-wars/legal_kosullar_en.txt',
  'fw/destek.tr.txt': 'site/fatih-wars/legal_destek.txt',
  'fw/destek.en.txt': 'site/fatih-wars/legal_destek_en.txt',
  'fw/hesap-silme.tr.html': 'site/fatih-wars/hesap-silme.tr.html',
  'fw/hesap-silme.en.html': 'site/fatih-wars/hesap-silme.en.html',
  'bs/gizlilik.tr.html': 'site/banners-and-sails/tr/gizlilik/index.html',
  'bs/gizlilik.en.html': 'site/banners-and-sails/en/privacy/index.html',
  'bs/kosullar.tr.html': 'site/banners-and-sails/tr/kullanim-sartlari/index.html',
  'bs/kosullar.en.html': 'site/banners-and-sails/en/terms/index.html',
  'bs/destek.tr.html': 'site/banners-and-sails/tr/destek/index.html',
  'bs/destek.en.html': 'site/banners-and-sails/en/support/index.html',
  'bs/hesap-silme.tr.html': 'site/banners-and-sails/tr/hesap-silme/index.html',
  'bs/hesap-silme.en.html': 'site/banners-and-sails/en/delete-account/index.html',
};

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const kayitYolu = path.join(HEDEF, 'KAYNAK.json');
let hata = 0;

if (!SADECE_DENETLE && fs.existsSync(KAYNAK_DEPO)) {
  const kayit = { _not: 'Yasal metinlerin bayt bayt kopyası. Kaynak: war-of-sultan deposu (oyunun gösterdiği metin). Elle düzenleme yok; scripts/yasal_esitle.mjs yazar.', tarih: new Date().toISOString().slice(0, 10), dosyalar: {} };
  for (const [hedef, kaynak] of Object.entries(DOSYALAR)) {
    const tampon = fs.readFileSync(path.join(KAYNAK_DEPO, kaynak));
    const yol = path.join(HEDEF, 'kaynak', hedef);
    fs.mkdirSync(path.dirname(yol), { recursive: true });
    fs.writeFileSync(yol, tampon);
    kayit.dosyalar[hedef] = { kaynak, sha256: sha(tampon) };
  }
  fs.writeFileSync(kayitYolu, JSON.stringify(kayit, null, 2) + '\n');
  console.log(`yasal: ${Object.keys(DOSYALAR).length} dosya kopyalandı (${KAYNAK_DEPO}).`);
}

// Denetim: kopya ↔ KAYNAK.json ↔ (varsa) kaynak dosya
const kayit = JSON.parse(fs.readFileSync(kayitYolu, 'utf8'));
for (const [hedef, { kaynak, sha256 }] of Object.entries(kayit.dosyalar)) {
  const kopya = fs.readFileSync(path.join(HEDEF, 'kaynak', hedef));
  if (sha(kopya) !== sha256) { console.error(`HATA: ${hedef} kopyası KAYNAK.json sha'sıyla eşleşmiyor`); hata++; }
  const ozgun = path.join(KAYNAK_DEPO, kaynak);
  if (fs.existsSync(ozgun)) {
    if (sha(fs.readFileSync(ozgun)) !== sha256) { console.error(`HATA: ${hedef} kaynağı değişmiş (${kaynak}); esitle'yi yeniden çalıştır`); hata++; }
  } else {
    console.warn(`UYARI: kaynak yerelde yok, yalnız sha denetlendi: ${kaynak}`);
  }
}
if (hata) process.exit(1);
console.log('yasal: kopyalar kaynakla birebir.');
