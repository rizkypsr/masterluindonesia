import { fetchTopicContents, listTopicSubCategories, type TopicSubMeta } from '#lib/api/topics.js';
import type { EntryGenerator, PageLoad } from './$types';

// Every Ensiklopedia sub-category is prerendered with its answers as of the build (rebuilt nightly),
// so search engines read the transcripts without running JS. Universal load through SvelteKit's
// `fetch`: the build inlines both responses and hydration reuses them. Sub-categories added after the
// build are not prerendered: .htaccess serves the SPA shell and this load runs in the browser (its
// meta file is then missing, and the page falls back to the link's ?title=).
export const ssr = true;
export const prerender = true;

export const entries: EntryGenerator = async () => [...(await listTopicSubCategories()).keys()].map((id) => ({ subId: String(id) }));

export const load: PageLoad = async ({ params, fetch }) => {
	const id = params.subId;
	const [items, meta] = await Promise.all([
		fetchTopicContents(id, fetch).catch((e) => {
			// The page shows the error and its retry.
			console.error(`Failed to preload Ensiklopedia answers ${id}`, e);
			return null;
		}),
		fetch(`/topics/meta/${id}.json`)
			.then((r) => (r.ok ? (r.json() as Promise<TopicSubMeta>) : null))
			.catch(() => null)
	]);
	return { subId: id, items, meta };
};
