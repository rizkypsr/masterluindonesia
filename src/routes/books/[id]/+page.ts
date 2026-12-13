import { fetchBookChapters, listBooksAndChapters } from '#lib/api/books.js';
import type { EntryGenerator, PageLoad } from './$types';

// Every book's table of contents is prerendered (see src/routes/book/[chapterId]/+page.ts for why a
// universal load). Books added after the build get the SPA shell and load in the browser.
export const ssr = true;
export const prerender = true;

export const entries: EntryGenerator = async () => (await listBooksAndChapters()).bookIds.map((id) => ({ id: String(id) }));

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		return { bookId: params.id, chapters: await fetchBookChapters(params.id, fetch) };
	} catch (e) {
		console.error(`Failed to preload book ${params.id}`, e);
		return { bookId: params.id, chapters: null };
	}
};
