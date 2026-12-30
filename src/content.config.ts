import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
const posts = defineCollection({
  loader: glob({
    pattern: "**/*.md",
    base: "./src/content",
    generateId: ({ entry }) => entry,
  }),
  schema: z.object({
    chapter: z.coerce.number().int().positive().nullish(),
    quiz: z
      .object({
        question: z.string(),
        answer: z.string(),
        alternative: z.string(),
        why: z.string(),
      })
      .nullish(),
    title: z.string(),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    description: z.string(),
    category: z.string().min(1),
    author: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().nullish(),
    draft: z.boolean().default(true),
    featured: z.boolean().default(false),
    tags: z.array(z.string()).nullish(),
    cover: z.string().nullish(),
    alt: z.string().nullish(),
    seo: z.string().nullish(),
    meta: z.string().nullish(),
    og: z.string().nullish(),
    video: z
      .string()
      .regex(/^https:\/\//)
      .optional()
      .or(z.literal(""))
      .nullable(),
  }),
});
export const collections = { posts };
