// Reading history (signed-in users only), same payload as the Nuxt useHistory composable.
import { api } from './client';
import { auth } from '#lib/stores/auth.svelte.js';

export interface HistoryPayload {
	type: number; // 1=video, 2=audio, 3=book
	title: string;
	videoLink?: { videoId: number | null; video_category_id: number | null; lang: string };
	audioLink?: { audioId: number; subtitleId: number | null; lang: string };
	bookLink?: { book_id: number; contentId: number | null; page: number | null };
}

/** One row of GET /history. `data` is the link object of the POST, as a JSON string. */
export interface HistoryItem {
	id: number;
	pengguna_id: number;
	title: string;
	data: string;
	type: number; // 1 = video, 2 = audio, 3 = book
	created_at: string;
}

/** The link objects stored in `HistoryItem.data`. */
export interface HistoryLink {
	videoId?: number | null;
	video_category_id?: number | null;
	audioId?: number;
	subtitleId?: number | null;
	book_id?: number;
	contentId?: number | null;
	page?: number | null;
	lang?: string;
}

/** Page size of GET /history (the server default; the Nuxt page never sent `paginate`). */
export const HISTORY_PAGE_SIZE = 20;

export const fetchHistory = (page: number, search?: string) =>
	api<HistoryItem[]>('/history', { query: { page, search: search || undefined } });

/** 100 = delete all; N > 0 = delete what is older than N months; 0 = keep everything. */
export const deleteHistory = (range: number) => api<unknown>(`/history/${range}`, { method: 'DELETE' });

/** localStorage key of the retention choice (same as the Nuxt app): 0 forever, 1/3/6/12 months, 100 wipe on open. */
export const HISTORY_RETENTION_KEY = 'history_retention_setting';

export function readRetention(): number {
	try {
		const v = parseInt(localStorage.getItem(HISTORY_RETENTION_KEY) ?? '', 10);
		return Number.isNaN(v) ? 1 : v; // default 1 month
	} catch {
		return 1;
	}
}

export function writeRetention(value: number) {
	try {
		localStorage.setItem(HISTORY_RETENTION_KEY, String(value));
	} catch {
		// storage blocked
	}
}

/** On app start (Nuxt index.vue): delete history older than the retention choice. Fire and forget. */
export function applyHistoryRetention() {
	if (!auth.isAuthenticated) return;
	const range = readRetention();
	if (range > 0) deleteHistory(range).catch((e) => console.error('Failed to delete history:', e));
}

export async function saveHistory(payload: HistoryPayload) {
	if (!auth.isAuthenticated) return;
	try {
		await api('/history', { method: 'POST', body: payload });
	} catch (e) {
		console.error('Failed to save history:', e);
	}
}

export const saveVideoHistory = (title: string, videoId: number | null, videoCategoryId: number | null, lang = 'ID') =>
	saveHistory({ type: 1, title, videoLink: { videoId, video_category_id: videoCategoryId, lang } });

/** Nuxt saveBookHistory: the book page (title = book title). */
export const saveBookHistory = (title: string, bookId: number) =>
	saveHistory({ type: 3, title, bookLink: { book_id: bookId, contentId: null, page: null } });

/** Nuxt saveBookChapterHistory: a chapter opened in the reader ("Book - Chapter"). */
export const saveBookChapterHistory = (bookTitle: string, chapterTitle: string, bookId: number, chapterId: number) =>
	saveHistory({ type: 3, title: `${bookTitle} - ${chapterTitle}`, bookLink: { book_id: bookId, contentId: chapterId, page: null } });
