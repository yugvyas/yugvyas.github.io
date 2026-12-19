import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { workSchema } from './lib/work/schema.ts';

// One MDX file per project; the file name is the slug (checked in src/pages/work/[slug].astro).
const work = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/work' }),
  schema: workSchema,
});

export const collections = { work };
