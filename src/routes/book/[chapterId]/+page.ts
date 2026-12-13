import { fetchChapterContents, listBooksAndChapters } from '#lib/api/books.js';
import type { EntryGenerator, PageLoad } from './$types';

// Every chapter is prerendered with its text as of the build (also rebuilt nightly by the deploy
// schedule), so search engines and AI tools that read a shared link see the chapter without running JS.
// A universal load through SvelteKit's `fetch`: the build inlines the API response into the page, and
// hydration reuses it instead of calling the API again. Chapters added after the build are not
// prerendered: .htaccess serves the SPA shell for them and this load runs in the browser.
export const ssr = true;
export const prerender = true;

export const entries: EntryGenerator = async () => (await listBooksAndChapters()).chapterIds.map((id) => ({ chapterId: String(id) }));

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		return { chapterId: params.chapterId, chapter: await fetchChapterContents(params.chapterId, fetch) };
	} catch (e) {
		// The reader shows the error and its retry.
		console.error(`Failed to preload chapter ${params.chapterId}`, e);
		return { chapterId: params.chapterId, chapter: null };
	}
};
