import { getCollection, type CollectionEntry } from 'astro:content';
import { publishedFiles } from './published';

export async function getProjects(): Promise<CollectionEntry<'projects'>[]> {
  return (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order);
}

const byNewest = (a: CollectionEntry<'notebook'>, b: CollectionEntry<'notebook'>) =>
  b.data.date.valueOf() - a.data.date.valueOf();

/** Published entries only. Decides whether Notebook appears in the navigation. */
export async function getPublishedNotes(): Promise<CollectionEntry<'notebook'>[]> {
  if (publishedFiles().length === 0) return [];
  return (await getCollection('notebook', ({ data }) => !data.draft)).sort(byNewest);
}

/** Entries that get a page: published ones, plus drafts on the dev server. */
export async function getVisibleNotes(): Promise<CollectionEntry<'notebook'>[]> {
  return import.meta.env.DEV ? (await getCollection('notebook')).sort(byNewest) : getPublishedNotes();
}

export const longDate = (date: Date): string =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
