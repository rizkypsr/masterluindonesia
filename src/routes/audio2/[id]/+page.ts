import { fetchDetail, listTranscriptEpisodes } from '#lib/api/audio2.js';
import { ApiError } from '#lib/api/client.js';
import type { Audio2Detail } from '#lib/types/audio2.js';
import type { EntryGenerator, PageLoad } from './$types';

// Episodes with a transcript are prerendered at build time into static HTML (transcript, title,
// description, JSON-LD), so search engines read them without running JS. Any other id is served by
// the SPA fallback and loaded in the browser.
export const ssr = true;
export const prerender = true;

export const entries: EntryGenerator = async () =>
	(await listTranscriptEpisodes()).map((e) => ({ id: String(e.id) }));

export const load: PageLoad = async ({ params, fetch }) => {
	let detail: Audio2Detail | null = null;
	let notFound = false;
	try {
		detail = await fetchDetail(params.id, fetch);
	} catch (e) {
		notFound = e instanceof ApiError && e.status === 404;
		console.error(`Failed to load Audio 2 episode ${params.id}`, e);
	}
	return { detail, notFound };
};
