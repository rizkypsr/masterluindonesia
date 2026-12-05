import { browser, building } from '$app/env';
import { fetchCategories, fetchTimelineMonth } from '#lib/api/audio2.js';
import { audio2List as s } from '#lib/stores/audio2.svelte.js';
import type { Audio2Category, Audio2MonthPage, Audio2TimelineEpisode } from '#lib/types/audio2.js';
import type { PageLoad } from './$types';

// /audio is prerendered with its default view (timeline, oldest year and month, transcripts only), so
// search engines get the title, description and crawlable episode links without running JS. The page
// keeps refreshing the list in the browser, so new episodes show up before the next build.
export const ssr = true;
export const prerender = true;

// While prerendering, SvelteKit's fetch checks CORS against paths.origin (the canonical site), which the
// API does not allow; the global fetch has no such check. In the browser keep SvelteKit's fetch.
export const load: PageLoad = async ({ fetch: kitFetch }) => {
	const fetch = building ? globalThis.fetch : kitFetch;
	const empty = {
		categories: null as Audio2Category[] | null,
		timeline: null as Audio2MonthPage<Audio2TimelineEpisode> | null
	};
	// Coming back with filters already chosen (module-level state): the page loads what it needs itself.
	if (browser && (s.view !== 'timeline' || s.showAll || s.tlYear !== undefined)) return empty;
	try {
		const [categories, timeline] = await Promise.all([fetchCategories(fetch), fetchTimelineMonth(false, { fetch })]);
		return { categories, timeline };
	} catch (e) {
		console.error('Failed to preload /audio', e);
		return empty;
	}
};
