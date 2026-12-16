// The blog's posts, newest first, with what the lists and pages show about each.
import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'> & { slug: string; minutes: number; summary: string };

/** A post's markdown as plain text, for word counts and summaries. */
const plain = (md: string) =>
  md
    .replace(/^(```|~~~~)[\s\S]*?^\1/gm, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s+/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/\\([\\`*_[\]])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** What the blog's lists say about the posts: any new ones, and those kept from the old blog. */
export function intro(all: Post[]): string {
  const old = all.filter((p) => p.data.original);
  const years = old.map((p) => p.data.date.getUTCFullYear());
  const kept = `from my old blog on craigsworks.com, ${Math.min(...years)}–${Math.max(...years)}, kept as they were written. Some of the tools have since moved on.`;
  const fresh = all.length - old.length;
  if (!fresh) return `${old.length} posts ${kept}`;
  return `${fresh === 1 ? 'A new post' : `${fresh} new posts`}, and ${old.length} ${kept}`;
}

export async function posts(): Promise<Post[]> {
  const all = await getCollection('blog');
  // A copy per post: there are few, and adding the fields to each entry instead would change the
  // collection Astro caches for every page.
  // oxlint-disable-next-line oxc/no-map-spread
  const withFacts = all.map((p) => {
    const text = plain(p.body ?? '');
    const first = text.match(/^(.{60,240}?[.!?])(\s|$)/);
    const words = text.split(/\s+/).filter(Boolean).length;
    return {
      ...p,
      slug: p.id,
      minutes: Math.max(1, Math.round(words / 220)),
      summary: p.data.summary || (first ? first[1] : text.slice(0, 200).replace(/\s\S*$/, '') + '…'),
    };
  });
  return withFacts.sort((a, b) => +b.data.date - +a.data.date || a.slug.localeCompare(b.slug));
}
