// Yerel önizleme sunucusu — üretimdeki Caddy davranışının birebir kopyası:
//   try_files {path} {path}/index.html  -> yönlendirme YOK (sondaki / olsun olmasın 200)
//   bulunamazsa 404 koduyla /404.html (handle_errors)
// Kullanım: node scripts/sunucu.mjs [--dist dist] [--port 4321]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TUR = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

function dosyaBul(kok, istek) {
  let yol;
  try { yol = decodeURIComponent(istek.split('?')[0].split('#')[0]); } catch { return null; }
  const tam = path.normalize(path.join(kok, yol));
  if (!tam.startsWith(kok)) return null;
  const adaylar = [tam, path.join(tam, 'index.html')];
  for (const a of adaylar) {
    try { if (fs.statSync(a).isFile()) return a; } catch { /* yok */ }
  }
  return null;
}

export function baslat(dist, port = 0) {
  const kok = path.resolve(dist);
  const sunucu = http.createServer((ist, yan) => {
    const dosya = dosyaBul(kok, ist.url || '/');
    const yaz = (kod, yol) => {
      const govde = fs.readFileSync(yol);
      yan.writeHead(kod, { 'content-type': TUR[path.extname(yol)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      yan.end(ist.method === 'HEAD' ? undefined : govde);
    };
    if (dosya) return yaz(200, dosya);
    const yok = path.join(kok, '404.html');
    if (fs.existsSync(yok)) return yaz(404, yok);
    yan.writeHead(404); yan.end();
  });
  return new Promise((coz) => sunucu.listen(port, '127.0.0.1', () => coz({ sunucu, taban: `http://127.0.0.1:${sunucu.address().port}` })));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : v; };
  const { taban } = await baslat(arg('--dist', 'dist'), Number(arg('--port', 4321)));
  console.log(`önizleme: ${taban}/  (Caddy try_files kopyası; Ctrl+C ile kapat)`);
}
