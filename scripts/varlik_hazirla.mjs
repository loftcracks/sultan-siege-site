// Görsel varlıkları kaynak klasörlerden (oyun depolarından toplanmış kopyalar) siteye türetir.
// Kaynaklar DEĞİŞTİRİLMEZ; yalnız okunur. Çıktılar: src/gorsel/** (astro:assets girdisi) ve public/** (kök dosyalar,
// OG görselleri, basın kiti indirmeleri). Çıktı zaten varsa atlanır (--zorla ile yeniden yazılır).
// Kaynak kökü: VARLIK_KOK ortam değişkeni ya da depo klasörünün kardeşleri ../site_varlik ve ../site_cizim.
// Kaynak yoksa (ör. CI) hiçbir şey yapmaz: türetilmiş dosyalar depoda tutulur.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UST = process.env.VARLIK_KOK ? path.resolve(process.env.VARLIK_KOK) : path.resolve(KOK, '..');
const V = path.join(UST, 'site_varlik');
const C = path.join(UST, 'site_cizim');
const ZORLA = process.argv.includes('--zorla');

if (!fs.existsSync(V) || !fs.existsSync(C)) {
  console.log(`varlik: kaynak klasör yok (${V}); türetilmiş dosyalar olduğu gibi kullanılır.`);
  process.exit(0);
}

const k = (...p) => path.join(V, ...p);
const s = (p) => path.join(KOK, 'src', 'gorsel', p);
const pub = (p) => path.join(KOK, 'public', p);
let yazilan = 0;
let atlanan = 0;

async function yaz(hedef, uret) {
  if (!ZORLA && fs.existsSync(hedef)) { atlanan++; return; }
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  const tampon = await uret();
  fs.writeFileSync(hedef, tampon);
  yazilan++;
}

const kopya = (kaynak) => async () => fs.readFileSync(kaynak); // özgün dosya bayt bayt (yeniden sıkıştırma yok)
const webp = (img, q = 86) => img.webp({ quality: q, effort: 5 }).toBuffer();
const png = (img) => img.png({ compressionLevel: 9 }).toBuffer();
const jpg = (img, q = 84) => img.jpeg({ quality: q, mozjpeg: true }).toBuffer();

// Kırpma bölgeleri (kaynak 2868×1320 kare üzerinde, piksel)
// WoS 2_mavna_kart üzerinde oyun içi arayüz: sol üstte "Hezarfen · 5" etiketi (y ≈ 120–200), sol altta sanal çubuk
// (x < 470, y > 950), sağ altta VUR düğmesi (x > 2035, y > 1015), altta birim şeridi (y > 1095). Kırpmalar bunların dışında.
// Vitrin karesi 1_komuta'dan alınır: köprüdeki çarpışma, iki yakanın kuleleri; üstteki skor şeridi, menü düğmesi, sanal
// çubuk, birim şeridi ve kart sütunu dışarıda. Kaynak: basın kitindeki tam boy İngilizce kare (depoda hazır durur).
const WOS_VITRIN = { left: 485, top: 104, width: 1530, height: 972 };
const WOS_OG = { left: 480, top: 210, width: 1524, height: 800 }; // 1200×630 oranı (VUR ve şerit dışarıda)
// B&S şehir karelerinde oyun içi arayüz (2868×1320, piksel): üstte mağaza başlık yazısı (y < 140), kaynak sayaçları
// (x 29–1140, y 208–275) ve unvan rozeti + ayar (x > 2287, y 200–287), solda SEFER/İNŞA/GÖREVLER (x < 195, y 509–975),
// altta ordu şeridi (04: x 810–2058, y > 1169) ya da bina paneli (06: x 595–2273, y > 1116), sağ altta MAĞAZA
// (x > 2674, y > 1133); 06'da seçili Gözcü Kulesi'nin beyaz kontur çizgisi (x > 2110). Kesitler bunların tamamen dışında.
// Vitrin ve OG 01_deniz_bombardiman'dan alınır (gemiler kıyıya yanaşırken). O karede YIKIM paneli x < 1715, y < 360; kaynak
// sayaçları ile ÇEKİL düğmesi y < 312; sağlık çubukları x < 1692. Kesitler bunların sağında ve altındadır.
const BS_VITRIN = { left: 1728, top: 316, width: 1140, height: 1004 }; // beş gemi, kumsal, Roma tersanesi
const BS_OG = { left: 1700, top: 520, width: 1168, height: 613 }; // üç uzun gemi + kıyı (1200×630 oranı)

const WOS_EKRAN = ['1_komuta', '2_mavna_kart', '3_anamenu', '4_ordu'];
const WOS_ONIZLEME = ['4_zafer'];
const BS_EKRAN = ['01_deniz_bombardiman', '02_akin_hisar', '03_akin_birak', '04_sehir_viking', '05_akin_zafer', '06_sehir_cin', '07_medeniyet_secimi'];

// ---------------------------------------------------------------- stüdyo
const IKON = path.join(C, 'B_ikon_1024.png');
const FAVICON = path.join(C, 'B_favicon_kaynak.png'); // bayraksız küçük boy sürümü
await yaz(s('studyo/ikon.png'), () => png(sharp(IKON).resize(256, 256)));
await yaz(pub('apple-touch-icon.png'), () => png(sharp(IKON).resize(180, 180)));
await yaz(pub('gorsel/icon-192.png'), () => png(sharp(IKON).resize(192, 192)));
await yaz(pub('gorsel/icon-512.png'), () => png(sharp(IKON).resize(512, 512)));
await yaz(pub('gorsel/icon-maskable-512.png'), () => png(sharp(IKON).resize(512, 512)));
await yaz(pub('gorsel/studyo-logo-512.png'), () => png(sharp(IKON).resize(512, 512)));
await yaz(pub('gorsel/favicon-16.png'), () => png(sharp(FAVICON).resize(16, 16)));
await yaz(pub('gorsel/favicon-32.png'), () => png(sharp(FAVICON).resize(32, 32)));
await yaz(pub('favicon.ico'), async () => {
  // ICO: PNG gömülü girişler (16, 32, 48).
  const boyutlar = [16, 32, 48];
  const resimler = await Promise.all(boyutlar.map((b) => sharp(FAVICON).resize(b, b).png().toBuffer()));
  const bas = Buffer.alloc(6 + 16 * boyutlar.length);
  bas.writeUInt16LE(0, 0);
  bas.writeUInt16LE(1, 2);
  bas.writeUInt16LE(boyutlar.length, 4);
  let ofset = bas.length;
  boyutlar.forEach((b, i) => {
    const o = 6 + 16 * i;
    bas.writeUInt8(b, o);
    bas.writeUInt8(b, o + 1);
    bas.writeUInt16LE(1, o + 4);
    bas.writeUInt16LE(32, o + 6);
    bas.writeUInt32LE(resimler[i].length, o + 8);
    bas.writeUInt32LE(ofset, o + 12);
    ofset += resimler[i].length;
  });
  return Buffer.concat([bas, ...resimler]);
});

// ---------------------------------------------------------------- War of Sultan
const WOS_EKRAN_KOK = k('war-of-sultan', 'ekran', 'appstore_2868x1320');
const WOS_ONIZ_KOK = k('war-of-sultan', 'ekran', 'onizleme_2868x1320');
await yaz(s('wos/logo.png'), () => png(sharp(k('war-of-sultan', 'logo', 'wos_ana_logo_2048.png')).resize(1000)));
await yaz(s('wos/ikon.png'), () => png(sharp(k('war-of-sultan', 'ikon', 'wos_ios_icon_1024.png')).resize(256, 256)));
await yaz(s('wos/kart.webp'), () => webp(sharp(pub('basin/war-of-sultan-ekran-1.jpg')).extract(WOS_VITRIN)));
for (const dil of ['tr', 'en']) {
  for (const ad of WOS_EKRAN) {
    await yaz(s(`wos/ekran/${dil}/${ad}.webp`), () => webp(sharp(path.join(WOS_EKRAN_KOK, dil, `${ad}.png`)).resize(1600)));
  }
  for (const ad of WOS_ONIZLEME) {
    await yaz(s(`wos/ekran/${dil}/${ad}.webp`), () => webp(sharp(path.join(WOS_ONIZ_KOK, dil, `${ad}.png`)).resize(1600)));
  }
}

// ---------------------------------------------------------------- Banners & Sails
const BS_EKRAN_KOK = k('banners-and-sails', 'ekran_depo');
await yaz(s('bs/ikon.png'), () => png(sharp(k('banners-and-sails', 'ikon', 'bs_ios_icon_1024.png')).resize(256, 256)));
// Resmî kare logo (gemi + "BANNERS & SAILS" yazısı, opak). Saydam yatay logo gelirse src/gorsel/bs/logo.png olarak eklenir.
const BS_LOGO_KARE = k('banners-and-sails', 'logo', 'bs_logo_kare_1024.jpg');
if (fs.existsSync(BS_LOGO_KARE)) {
  await yaz(s('bs/logo_kare.webp'), () => webp(sharp(BS_LOGO_KARE).resize(512, 512), 90));
  await yaz(pub('basin/banners-and-sails-logo-1024.jpg'), kopya(BS_LOGO_KARE));
}
const BS_GEMILER = path.join(BS_EKRAN_KOK, 'tr', '01_deniz_bombardiman_2868x1320.jpg');
await yaz(s('bs/kart.webp'), () => webp(sharp(BS_GEMILER).extract(BS_VITRIN)));
for (const dil of ['tr', 'en']) {
  for (const ad of BS_EKRAN) {
    await yaz(s(`bs/ekran/${dil}/${ad}.webp`), () => webp(sharp(path.join(BS_EKRAN_KOK, dil, `${ad}_2868x1320.jpg`)).resize(1600)));
  }
}

// ---------------------------------------------------------------- Fatih Wars (yalnız destek sayfaları)
await yaz(s('fw/logo.png'), () => png(sharp(k('fatih-wars', 'fw_ana_logo_2048.png')).resize(600)));

// ---------------------------------------------------------------- Tagstorm (yapım aşamasında: ekran tasarımları)
// sahne.png: ekran tasarımlarındaki salon + iki dron + Ember blaster'ı (nişan dronda; karede insan yok).
// Takım modu, lobi ve kürsü ekranları bilerek alınmaz (o özellikler duyurulmadı).
const TAG_EKRAN = ['ana', 'solo', 'nasil-3', 'blaster-liste', 'guvenlik', 'tarama', 'blaster-ayrinti'];
await yaz(s('tag/ikon.png'), () => png(sharp(k('tagstorm', 'ikon_1024.png')).resize(256, 256)));
await yaz(s('tag/logo.svg'), kopya(k('tagstorm', 'logo.svg')));
await yaz(s('tag/kart.webp'), () => webp(sharp(k('tagstorm', 'sahne.png'))));
for (const ad of TAG_EKRAN) await yaz(s(`tag/ekran/${ad}.webp`), () => webp(sharp(k('tagstorm', 'ekran', `${ad}.jpg`)).resize(1600)));

// ---------------------------------------------------------------- uygulama ikonları
for (const ad of ['fellow', 'hyper', 'cut']) await yaz(s(`uygulama/${ad}.png`), () => png(sharp(k('uygulama', `${ad}.png`)).resize(256, 256)));

// ---------------------------------------------------------------- ana sayfa maketi (masa + saydam üç parça)
/** Saydam kenar boşluğunu atar: alfa > 40 olan en küçük kutu + 10 px pay. */
async function parcaKirp(kaynak) {
  const { data, info } = await sharp(kaynak).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] <= 40) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    }
  }
  const [sol, ust] = [Math.max(0, x0 - 10), Math.max(0, y0 - 10)];
  return sharp(kaynak).extract({ left: sol, top: ust, width: Math.min(info.width, x1 + 10) - sol, height: Math.min(info.height, y1 + 10) - ust });
}
const PARCALAR = ['nehir', 'liman', 'oda'];
for (const ad of PARCALAR) await yaz(s(`maket/${ad}.webp`), async () => webp(await parcaKirp(k('maket', `${ad}.png`)), 90));
await yaz(s('maket/zemin.webp'), () => webp(sharp(k('maket', 'zemin.png')).removeAlpha(), 88));
// Telefonda yalnız ortası görünür: dar kesit, aynı baytla iki kat keskinlik.
await yaz(s('maket/zemin_dik.webp'), () => webp(sharp(k('maket', 'zemin.png')).removeAlpha().extract({ left: 516, top: 0, width: 640, height: 941 }), 88));

// ---------------------------------------------------------------- OG görselleri (1200×630 JPEG)
// WoS OG: gerçek savaş karesi (karartılmış) + sitedeki 3B ana logo (eski ince logolu site_canli/og.jpg artık kullanılmaz).
await yaz(pub('og/war-of-sultan.jpg'), async () => {
  const zemin = await sharp(path.join(WOS_EKRAN_KOK, 'en', '2_mavna_kart.png')).extract(WOS_OG).resize(1200, 630)
    .modulate({ brightness: 0.55 }).removeAlpha().toBuffer();
  const logo = await sharp(k('war-of-sultan', 'logo', 'wos_ana_logo_2048.png')).resize(660).png().toBuffer();
  const { height: lY } = await sharp(logo).metadata();
  return jpg(sharp(zemin).composite([{ input: logo, left: Math.round((1200 - 660) / 2), top: Math.round((630 - lY) / 2) }]), 86);
});
await yaz(pub('og/banners-and-sails.jpg'), () => jpg(sharp(BS_GEMILER).extract(BS_OG).resize(1200, 630), 86));
await yaz(pub('og/tagstorm.jpg'), () => jpg(sharp(k('tagstorm', 'sahne.png')).extract({ left: 0, top: 120, width: 1700, height: 892 }).resize(1200, 630), 86));
await yaz(pub('og/fatih-wars.jpg'), () => jpg(sharp(k('fatih-wars', 'site_canli', 'fw_og.jpg')).resize(1200, 630)));
// Stüdyo OG: ana sayfadaki masa ve üstünde üç maket (nehir, liman, oda), aynı sırayla.
await yaz(pub('og/studyo.jpg'), async () => {
  const zemin = await sharp(k('maket', 'zemin.png')).removeAlpha().extract({ left: 86, top: 120, width: 1500, height: 788 }).resize(1200, 630).toBuffer();
  const yerler = [{ ad: 'nehir', gen: 455, sol: -8, alt: 520 }, { ad: 'liman', gen: 455, sol: 374, alt: 560 }, { ad: 'oda', gen: 440, sol: 768, alt: 520 }];
  const katman = [];
  for (const y of yerler) {
    const parca = await (await parcaKirp(k('maket', `${y.ad}.png`))).resize(y.gen).png().toBuffer();
    const { width: g, height: h } = await sharp(parca).metadata();
    const alfa = await sharp(parca).extractChannel('alpha').blur(12).linear(0.5, 0).toBuffer();
    const golge = await sharp({ create: { width: g, height: h, channels: 3, background: '#03302b' } }).joinChannel(alfa).png().toBuffer();
    const kes = Math.max(0, -y.sol); // tuvalin dışına taşan sol kenar
    const dar = async (g0) => (kes ? sharp(g0).extract({ left: kes, top: 0, width: g - kes, height: h }).png().toBuffer() : g0);
    katman.push({ input: await dar(golge), left: Math.max(0, y.sol), top: y.alt - h + 20 }, { input: await dar(parca), left: Math.max(0, y.sol), top: y.alt - h });
  }
  return jpg(sharp(zemin).composite(katman), 86);
});

// ---------------------------------------------------------------- eski adresler (önceki sitenin paylaşım önizlemeleri)
// Eski sayfalar ve sosyal ağ önbellekleri bu adreslere bağlı; canlı siteden alınmış kopyalar bayt bayt korunur.
// Sitede hiçbir sayfa bunlara bağlanmaz (sitedeki tek WoS logosu src/gorsel/wos/logo.png).
const ESKI = path.join(V, '_site', 'gorsel');
for (const ad of ['og.jpg', 'fw_og.jpg', 'wos_logo.webp']) {
  if (fs.existsSync(path.join(ESKI, ad))) await yaz(pub(`gorsel/${ad}`), kopya(path.join(ESKI, ad)));
}

// ---------------------------------------------------------------- basın kiti indirmeleri (tam çözünürlük)
await yaz(pub('basin/sultan-siege-studio-ikon-1024.png'), kopya(IKON));
await yaz(pub('basin/war-of-sultan-logo-2048.png'), kopya(k('war-of-sultan', 'logo', 'wos_ana_logo_2048.png')));
await yaz(pub('basin/war-of-sultan-ikon-1024.png'), kopya(k('war-of-sultan', 'ikon', 'wos_ios_icon_1024.png')));
await yaz(pub('basin/war-of-sultan-anahtar-gorsel-1920x1080.png'), kopya(k('war-of-sultan', 'anahtar', 'wos_acilis_yatay_1920x1080.png')));
for (const [i, ad] of WOS_EKRAN.entries()) {
  await yaz(pub(`basin/war-of-sultan-ekran-${i + 1}.jpg`), () => jpg(sharp(path.join(WOS_EKRAN_KOK, 'en', `${ad}.png`)), 88));
}
await yaz(pub('basin/banners-and-sails-ikon-1024.png'), kopya(k('banners-and-sails', 'ikon', 'bs_ios_icon_1024.png')));
for (const [i, ad] of ['01_deniz_bombardiman', '02_akin_hisar', '04_sehir_viking', '07_medeniyet_secimi'].entries()) {
  await yaz(pub(`basin/banners-and-sails-ekran-${i + 1}.jpg`), () => jpg(sharp(path.join(BS_EKRAN_KOK, 'en', `${ad}_2868x1320.jpg`)), 88));
}

// Tagstorm: ikon ve ekran tasarımları (oyun geliştiriliyor; oyundan alınmış kare değildir)
await yaz(pub('basin/tagstorm-ikon-1024.png'), kopya(k('tagstorm', 'ikon_1024.png')));
for (const [i, ad] of ['ana', 'solo', 'blaster-liste'].entries()) {
  await yaz(pub(`basin/tagstorm-ekran-tasarimi-${i + 1}.jpg`), kopya(k('tagstorm', 'ekran', `${ad}.jpg`)));
}

console.log(`varlik: ${yazilan} dosya yazıldı, ${atlanan} dosya zaten vardı.`);
