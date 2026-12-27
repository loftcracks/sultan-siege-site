// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROTALAR, ALAN, DILLER, EPOSTA, VARSAYILAN_DIL, rotaDilleri } from './src/rotalar.ts';

// URL -> rota (sitemap hreflang ve filtre için)
const URL_ROTA = new Map();
for (const r of ROTALAR) for (const dil of rotaDilleri(r)) URL_ROTA.set(ALAN + r.yol[dil], r);

/** Derleme sonrası kök dosyalar: /sitemap.xml (korunan ad), robots.txt, security.txt (Expires = +365 gün). */
function kokDosyalar() {
  return {
    name: 'sultan-kok-dosyalar',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const dist = fileURLToPath(dir);
        const parca = path.join(dist, 'sitemap-0.xml');
        if (!fs.existsSync(parca)) throw new Error('sitemap-0.xml üretilmedi');
        fs.copyFileSync(parca, path.join(dist, 'sitemap.xml'));
        fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ALAN}/sitemap.xml\n`);
        const bitis = new Date(Date.now() + 365 * 864e5).toISOString().replace(/\.\d{3}Z$/, 'Z');
        fs.mkdirSync(path.join(dist, '.well-known'), { recursive: true });
        fs.writeFileSync(path.join(dist, '.well-known', 'security.txt'),
          `Contact: mailto:${EPOSTA}\nExpires: ${bitis}\nPreferred-Languages: tr, en, ar\nCanonical: ${ALAN}/.well-known/security.txt\n`);
      },
    },
  };
}

export default defineConfig({
  site: ALAN,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', assets: 'gorsel/a', inlineStylesheets: 'never' },
  i18n: { locales: DILLER, defaultLocale: 'tr', routing: { prefixDefaultLocale: false } },
  prefetch: false,
  devToolbar: { enabled: false },
  image: { responsiveStyles: false },
  integrations: [
    sitemap({
      filter: (sayfa) => {
        const r = URL_ROTA.get(sayfa);
        return Boolean(r && r.indeks);
      },
      serialize: (oge) => {
        const r = URL_ROTA.get(oge.url);
        if (!r) return undefined;
        return {
          ...oge,
          links: [
            ...rotaDilleri(r).map((dil) => ({ lang: dil, url: ALAN + r.yol[dil] })),
            { lang: 'x-default', url: ALAN + r.yol[VARSAYILAN_DIL] },
          ],
        };
      },
    }),
    kokDosyalar(),
  ],
});
