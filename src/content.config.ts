import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { notebookDir, publishedFiles } from './lib/published';

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    /** For search results and link previews. */
    description: z.string().max(170),
    order: z.number(),
    /** Featured projects appear on Home, in `order`. */
    featured: z.boolean().default(false),
    figure: z.enum(['sessions','betas','timeline','blend']).optional(),
    field: z.string(),
    context: z.string(),
    period: z.string(),
    /** Shown on Work, and used as the opening line of the project page. */
    question: z.string(),
    /** The one sentence to remember. Shown on Home. */
    finding: z.string(),
    /** What Atharva did, as distinct from the team. Shown on Work. */
    part: z.string(),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
  }),
});

/**
 * Notebook entries are drafts until their frontmatter says `draft: false`.
 * Production builds never load a draft at all, so its title, text, path and
 * images cannot reach the output. The dev server loads everything.
 */
const notebookPattern = import.meta.env.DEV ? ['**/*.md'] : publishedFiles();

const notebook = defineCollection({
  loader:
    notebookPattern.length > 0
      ? glob({ base: notebookDir, pattern: notebookPattern })
      : async () => [],
  schema: z.object({
    title: z.string(),
    description: z.string(),
    kind: z.enum(['Essay', 'Experiment', 'Collection', 'Note']),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    draft: z.boolean().default(true),
  }),
});

export const collections = { projects, notebook };
