import type { APIRoute, GetStaticPaths } from 'astro';
import rss from '@astrojs/rss';
import { site } from '../../config/site';
import { getPublishedNotes } from '../../lib/content';
import { absolute } from '../../lib/url';

// Builds /notebook/rss.xml once something is published, and nothing before.
export const getStaticPaths = (async () =>
  (await getPublishedNotes()).length > 0 ? [{ params: { feed: 'rss' } }] : []) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ site: origin }) =>
  rss({
    title: `${site.name}: Notebook`,
    description: 'Essays, experiments, collections and notes.',
    site: absolute('/notebook/', origin),
    items: (await getPublishedNotes()).map(({ id, data }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.date,
      link: absolute(`/notebook/${id}/`, origin),
    })),
  });
