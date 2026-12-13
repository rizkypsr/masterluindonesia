import { fetchHomeMedia, fetchLatestBooks, type MediaItem } from '#lib/api/home.js';
import type { Book } from '#lib/api/books.js';
import type { PageServerLoad } from './$types';

// Beranda is prerendered (build/index.html) on its default tab, so search engines get the title, the
// introduction and crawlable links without running JS. Client-only routes fall back to 200.html
// instead (see vite.config.ts and static/.htaccess).
export const ssr = true;
export const prerender = true;

// Runs at build time only. A server load, not a universal one: its result is written into the page, so
// hydration starts from the same carousel and books as the HTML. TabTerbaru then refreshes them.
export const load: PageServerLoad = async (): Promise<{ home: { media: MediaItem[]; books: Book[] } | null }> => {
	try {
		const [media, books] = await Promise.all([fetchHomeMedia(), fetchLatestBooks()]);
		return { home: { media, books } };
	} catch (e) {
		console.error('Failed to preload /', e);
		return { home: null };
	}
};
