import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const ekran = (image: any) => z.object({ dosya: image(), alt: z.string().min(10) });

const oyunlar = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/icerik/oyunlar' }),
  schema: ({ image }) => z.object({
    kimlik: z.enum(['wos', 'bs', 'fw']),
    dil: z.enum(['tr', 'en']),
    ad: z.string(),
    altAd: z.string().optional(),
    vitrinde: z.boolean(),
    sira: z.number(),
    tur: z.string(),
    genre: z.array(z.string()),
    kisaAciklama: z.string().max(160),
    h1: z.string(),
    giris: z.string(),
    kartAciklama: z.string(),
    maddeler: z.array(z.string()).length(3),
    appStoreId: z.string(),
    appStoreUrl: z.string().url().or(z.literal('')),
    yas: z.string(),
    cikis: z.string(),
    cikisMetin: z.string(),
    baglanti: z.string(),
    renk: z.string(),
    kartGorsel: image(),
    kartAlt: z.string(),
    adimlar: z.array(z.object({ baslik: z.string(), metin: z.string() })).length(3),
    oneCikanlar: z.array(z.object({ baslik: z.string(), metin: z.string(), gorsel: image(), alt: z.string() })).min(3).max(4),
    ekranlar: z.array(ekran(image)).min(4).max(7),
    sss: z.array(z.object({ soru: z.string(), cevap: z.string() })).min(4).max(6),
    basin50: z.string(),
    basin100: z.string(),
  }),
});

export const collections = { oyunlar };
