import { fetchTopicCategories, fetchTopics } from '#lib/api/topics.js';
import type { EntryGenerator, PageLoad } from './$types';

// Every Ensiklopedia topic is prerendered with its categories as of the build (rebuilt nightly), so
// search engines read it without running JS. Universal load through SvelteKit's `fetch`: the build
// inlines the API responses and hydration reuses them. The topic's title comes from the topic list,
// not from `?title=` (the prerendered page has no query string).
export const ssr = true;
export const prerender = true;

export const entries: EntryGenerator = async () => (await fetchTopics()).map((t) => ({ id: String(t.id) }));

export const load: PageLoad = async ({ params, fetch }) => {
	const [topics, categories] = await Promise.all([
		fetchTopics(undefined, fetch).catch((e) => {
			console.error('Failed to preload the topic list', e);
			return null;
		}),
		fetchTopicCategories(params.id, fetch).catch((e) => {
			console.error(`Failed to preload topic ${params.id}`, e);
			return null;
		})
	]);
	return { id: params.id, title: topics?.find((t) => String(t.id) === params.id)?.title ?? '', categories };
};
