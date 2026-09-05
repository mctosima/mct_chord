import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const NOTE = /^[A-G](#|b)?(m|min)?$/;

const songs = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/songs' }),
  schema: z.object({
    title: z.string().min(1),
    artist: z.string().min(1),
    key: z.string().regex(NOTE, 'key harus berupa nada, mis. "G" atau "F#m"'),
    capo: z.number().int().min(0).max(12).default(0),
    tempo: z.number().int().positive().optional(),
    time: z.string().optional(),
    duration: z.string().optional(),
    youtube: z.string().optional(),
  }),
});

export const collections = { songs };
