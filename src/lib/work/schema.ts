// Frontmatter of the `work` collection (one MDX file per project). Kept apart from
// src/content.config.ts so unit tests can exercise it without Astro's virtual modules.
import { z } from 'astro/zod';
import { PROJECT_SLUGS } from '../claims/types.ts';
import { allClaims } from '../claims/registry.ts';
import { QUANTYX_CLAIM_IDS } from '../live/quantyx.ts';

/** A run of two or more digits is a number, and numbers must come from the registry. "10-K" is a form name. */
const hasNumber = (s: string) => /\d{2,}/.test(s.replaceAll('10-K', ''));
const prose = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((s) => !hasNumber(s), 'Numbers must be registry claims, not typed into the copy');

// The live quantyx claims are registered when a page fetches them, after this schema runs.
const knownClaims = () => new Set<string>([...allClaims().map((c) => c.id), ...QUANTYX_CLAIM_IDS]);

export const workSchema = z.object({
  title: z.string().min(1),
  slug: z.enum(PROJECT_SLUGS),
  oneLine: prose(200),
  /** About two lines on the recruiter screen. */
  problem: prose(200),
  /** Two or three lines on the recruiter screen. */
  built: prose(320),
  order: z.number().int().positive(),
  tags: z.array(z.string().min(1)).min(2).max(4),
  links: z.strictObject({
    code: z
      .url()
      .refine((u) => !/yugvyas\/raksha/i.test(u), 'The WithYou repo is private: never link it')
      .optional(),
    demo: z.url().optional(),
  }),
  dates: z.string().min(1),
  role: z.string().min(1),
  resultClaims: z.array(z.string().refine((id) => knownClaims().has(id), 'Unknown claim id')),
  stack: z.array(z.string().min(1)).min(1),
  featured: z.boolean().optional(),
  alsoBuilt: z.boolean().optional(),
});

export type WorkData = z.infer<typeof workSchema>;
