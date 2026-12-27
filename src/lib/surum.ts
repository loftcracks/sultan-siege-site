// Kök dosyalar (public/) için önbellek sürümü: ?v=<içerik özeti 8>. Özetli Astro çıktıları (/gorsel/a/) bunu gerektirmez.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Dil } from '../rotalar';

const PUBLIC = path.resolve(process.cwd(), 'public');
const bellek = new Map<string, string>();

export function surumlu(yol: string): string {
  if (!bellek.has(yol)) {
    const dosya = path.join(PUBLIC, yol.replace(/^\//, ''));
    const ozet = crypto.createHash('sha256').update(fs.readFileSync(dosya)).digest('hex').slice(0, 8);
    bellek.set(yol, `${yol}?v=${ozet}`);
  }
  return bellek.get(yol)!;
}

export function boyutMetni(yol: string, dil: Dil): string {
  const bayt = fs.statSync(path.join(PUBLIC, yol.replace(/^\//, ''))).size;
  const mb = bayt / (1024 * 1024);
  const sayi = mb >= 1 ? mb.toFixed(1) : (bayt / 1024).toFixed(0);
  const birim = mb >= 1 ? 'MB' : 'KB';
  return `${dil === 'tr' ? sayi.replace('.', ',') : sayi} ${birim}`;
}
