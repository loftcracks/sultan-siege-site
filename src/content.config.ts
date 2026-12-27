import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const ekran = (image: any) => z.object({ dosya: image(), alt: z.string().min(10) });

const oyunlar = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/icerik/oyunlar' }),
  schema: ({ image }) => z.object({
    kimlik: z.enum(['wos', 'bs', 'tag']),
    dil: z.enum(['tr', 'en', 'ar']),
    ad: z.string(),
    /** Türkçe mağaza adı gibi ikinci ad */
    altAd: z.string().optional(),
    sira: z.number(),
    tur: z.string(),
    /** Ana sayfadaki maket etiketinde ad altındaki kısa tür */
    etiketTur: z.string().max(24),
    genre: z.array(z.string()),
    /** Ana sayfa bölümü: büyük söz + iki cümle */
    slogan: z.string(),
    anlat: z.string(),
    /** Oyun sayfası H1'i: büyük söz + oyunun adını ve türünü söyleyen ikinci satır */
    h1: z.string(),
    h1Tur: z.string(),
    giris: z.string(),
    yas: z.string(),
    /** Yalnız App Store'daki oyunda bulunur; yoksa oyun "yapım aşamasında" gösterilir. */
    magaza: z.object({ id: z.string(), url: z.string().url(), cikis: z.string(), cikisMetin: z.string() }).optional(),
    baglanti: z.string().optional(),
    gereken: z.string().optional(),
    kartGorsel: image(),
    kartAlt: z.string(),
    maketAlt: z.string(),
    adimlar: z.array(z.object({ baslik: z.string(), metin: z.string() })).length(3),
    oneCikanlar: z.array(z.object({ baslik: z.string(), metin: z.string(), gorsel: image(), alt: z.string() })).min(3).max(4),
    /** Galerinin üstündeki not (ör. ekranlar başka dildeyse) */
    ekranNotu: z.string().optional(),
    ekranlar: z.array(ekran(image)).min(4).max(7),
    sss: z.array(z.object({ soru: z.string(), cevap: z.string() })).min(4).max(6),
    /** Basın kiti metinleri; Arapça basın sayfası olmadığı için orada boş kalır. */
    basin50: z.string().optional(),
    basin100: z.string().optional(),
  }),
});

export const collections = { oyunlar };
