import { getCollection, type CollectionEntry } from 'astro:content';

export type WorkEntry = CollectionEntry<'work'>;

/** Every project in reading order. Fails the build if a file name and its slug disagree, or two share an order. */
export async function getWork(): Promise<WorkEntry[]> {
  const entries = (await getCollection('work')).sort((a, b) => a.data.order - b.data.order);
  const orders = new Set<number>();
  for (const e of entries) {
    if (e.id !== e.data.slug) throw new Error(`work/${e.id}.mdx: slug "${e.data.slug}" must match the file name`);
    if (orders.has(e.data.order)) throw new Error(`work/${e.id}.mdx: order ${e.data.order} is used twice`);
    orders.add(e.data.order);
  }
  return entries;
}
