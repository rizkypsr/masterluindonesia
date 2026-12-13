import { fetchTopics } from '#lib/api/topics.js';
import type { PageServerLoad } from './$types';

// Prerendered with the list as it is at build time (also refreshed nightly by the deploy schedule), so
// search engines read it without running JS. The page refreshes it from the API in the browser.
// A server load: its result is written into the page, so hydration starts from the same list as the HTML.
export const ssr = true;
export const prerender = true;

export const load: PageServerLoad = async () => {
	try {
		return { topics: (await fetchTopics()) ?? null };
	} catch (e) {
		console.error('Failed to preload /topics', e);
		return { topics: null };
	}
};
