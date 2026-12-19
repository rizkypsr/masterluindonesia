// Books on the Rust API (contract: side-session notes books-api.md). All public GETs.
import { api, request } from './client';
import type { SearchItem } from '#lib/types/search.js';

export interface Book {
	id: number;
	book_category_id: number | null;
	url: string | null; // cover
	url_pdf: string | null;
	synopsis: string | null;
	title: string | null;
	seq: number | null;
	date: string | null;
}

export interface BookCategory {
	id: number;
	title: string;
	book: Book[];
}

export interface SubChapter {
	id: number;
	book_id: number;
	title: string;
	description: string | null;
	seq: number;
	have_child: number;
	video_category_id: number | null;
	sub?: SubChapter[];
}

export interface Chapter extends Omit<SubChapter, 'sub'> {
	sub_chapters: SubChapter[];
	book?: Book;
}

export interface BookContent {
	id: number;
	book_chapters_id: number;
	page: number;
	content: string; // HTML from the CMS
	content_wa: string; // plain text (WhatsApp share / copy / speech)
}

/** A picture of a chapter (books and Topik 2). */
export interface ChapterImage {
	id: number;
	url: string;
	width: number | null;
	height: number | null;
}

export interface ChapterContents {
	chapter_id: number;
	chapter_title: string;
	video_category_id: number | null;
	/** A plain YouTube link instead of a video group (11-character id); null when there is a group. Not deployed yet: optional. */
	youtube_id?: string | null;
	book_id?: number | null; // not deployed yet: optional
	book_title?: string | null;
	contents: BookContent[];
	/** Pictures above the text, in display order. Not deployed yet: optional. */
	images?: ChapterImage[];
}

export const fetchBookCategories = (f?: typeof fetch) => api<BookCategory[]>('/books', { fetch: f });

/** Table of contents. Level 1 children are `sub_chapters`, deeper ones `sub`; the first chapter carries the book. */
export const fetchBookChapters = async (bookId: number | string, f?: typeof fetch) =>
	(await api<Chapter[]>(`/books/${bookId}/chapters`, { fetch: f })).sort((a, b) => a.seq - b.seq);

/** No envelope; an unknown id gives `null`. */
export const fetchBook = (bookId: number | string) => request<Book | null>(`/books/${bookId}`);

export async function fetchChapterContents(chapterId: number | string, f?: typeof fetch): Promise<ChapterContents> {
	const data = await api<ChapterContents>(`/books/chapters/${chapterId}/contents`, { fetch: f });
	// Numbers from the API already; Number() only guards against numeric strings.
	const contents = (data.contents ?? [])
		.map((c) => ({ ...c, id: Number(c.id), book_chapters_id: Number(c.book_chapters_id), page: Number(c.page) }))
		.sort((a, b) => a.page - b.page);
	return { ...data, video_category_id: data.video_category_id == null ? null : Number(data.video_category_id), contents };
}

/** Chapter ids of a subtree (the chapter itself, its sub_chapters and their `sub`s). */
export function chapterIds(chapters: (Chapter | SubChapter)[]): number[] {
	const ids: number[] = [];
	const walk = (items: (Chapter | SubChapter)[]) => {
		for (const c of items) {
			ids.push(c.id);
			if ('sub_chapters' in c && c.sub_chapters) walk(c.sub_chapters);
			if ('sub' in c && c.sub) walk(c.sub);
		}
	};
	walk(chapters);
	return ids;
}

/** Book search row: header_id is "bookId#chapterId#page"; category_id = chapter id. */
export interface BookSearchItem extends SearchItem {
	category_id?: number;
	page?: number;
}

/**
 * Search inside a book or one chapter subtree: POST /search/book/deep (Node's in-book search, ported
 * 1:1 to Rust). MariaDB full-text, whole words, 20 per page. sort "relevance" = the order the old
 * POST /search gave (match score, then content id), so the first 20 equal the Nuxt app's results.
 */
export const searchBooks = (keyword: string, ids: number[], page = 1) =>
	api<BookSearchItem[]>('/search/book/deep', { method: 'POST', body: { keyword, chapter_ids: ids, page, paginate: 20, sort: 'relevance' } });

/** Result → reader URL at that page. */
export function bookSearchResultHref(item: BookSearchItem): string | null {
	const [, chapterFromHeader, pageFromHeader] = String(item.header_id ?? '').split('#');
	const chapterId = item.category_id ?? chapterFromHeader;
	const page = item.page ?? pageFromHeader;
	if (!chapterId) return null;
	return page ? `/book/${chapterId}?page=${page}` : `/book/${chapterId}`;
}

/**
 * Every book id and chapter id, for prerendering and the sitemap (build time only). The chapter lists
 * are fetched 8 at a time.
 */
export async function listBooksAndChapters(): Promise<{ bookIds: number[]; chapterIds: number[] }> {
	const bookIds = [...new Set((await fetchBookCategories()).flatMap((c) => (c.book ?? []).map((b) => b.id)))];
	const lists: number[][] = [];
	for (let i = 0; i < bookIds.length; i += 8) {
		lists.push(
			...(await Promise.all(
				bookIds.slice(i, i + 8).map((id) =>
					fetchBookChapters(id).then(
						(chapters) => chapterIds(chapters),
						(e) => {
							console.error(`Failed to list the chapters of book ${id}`, e);
							return [];
						}
					)
				)
			))
		);
	}
	return { bookIds, chapterIds: [...new Set(lists.flat())] };
}
