// Search v2 (Rust only, masterlu_api/docs/SEARCH_V2_API.md): one client for the four endpoints used by
// the main search page (/search) and the search boxes of single pages.
//   audio  GET /v2/search          Audio 2 transcripts
//   topics GET /v2/search/topics   Ensiklopedia (topic1), Topik 2, Topik 3
//   video  GET /v2/search/video    video titles and subtitles
//   books  GET /v2/search/books    book titles, chapter titles, pages
// Every word of `q` is required (prefix match; numbers and two-letter words whole), "quoted text" is a
// phrase, function words (di, ke, yg…) and single letters are ignored. Snippets are escaped text with every match in <mark>.
import { api } from './client';
import { topicDetailHref } from './topics';
import { audio2DetailHref } from '#lib/utils/audio2.js';

export type SearchKind = 'audio' | 'topics' | 'video' | 'books';
export type SearchIn = 'all' | 'title' | 'content';
export type SearchSort = 'relevance' | 'oldest' | 'newest' | 'order';

interface Ref {
	id: number;
	title: string;
}

export interface AudioHit {
	id: number;
	type: 'audio2';
	title: string | null;
	episode: { id: number; title: string; aired_on: string | null; url: string; duration: string | null; category: Ref };
	caller: number | null;
	caller_label: string | null;
	timestamp: number;
	timestamp_formatted: string;
	snippet: string;
}
export interface Topic1Hit {
	id: number;
	type: 'topic1';
	title: string;
	topic: Ref;
	category: Ref;
	parent_category: Ref | null;
	audio: { id: number; title: string; url: string; duration: string } | null;
	timestamp: number | null;
	timestamp_formatted: string | null;
	snippet: string;
}
export interface Topic1CategoryHit {
	id: number;
	type: 'topic1_category';
	topic: Ref;
	category: Ref;
	parent_category: Ref | null;
	snippet: string;
}
export interface CollectionHit {
	id: number;
	type: 'topic2' | 'topic3' | 'topic2_chapter' | 'topic3_chapter';
	/** null on a chapter (title) hit. */
	page: number | null;
	topic: Ref;
	chapter: Ref;
	snippet: string;
}
export interface VideoHit {
	id: number;
	type: 'video' | 'video_subtitle';
	video: { id: number; title: string; url: string };
	section: Ref | null;
	timestamp: number | null;
	timestamp_formatted: string | null;
	snippet: string;
}
export interface BookHit {
	id: number;
	type: 'book' | 'book_chapter' | 'book_content';
	book: Ref;
	chapter: Ref | null;
	page: number | null;
	snippet: string;
}
export type SearchHit = AudioHit | Topic1Hit | Topic1CategoryHit | CollectionHit | VideoHit | BookHit;

export interface SearchFacets {
	categories?: (Ref & { count: number })[];
	/** Topics endpoint: hits per topic, ignoring the topic filter. */
	topics?: (Ref & { count: number })[];
	years?: { year: number | null; count: number }[];
	/** Audio: hits per month of the chosen year (empty without one), ignoring the month filter. */
	months?: { month: number | null; count: number }[];
	sections?: { id: number | null; title: string; count: number }[];
	books?: (Ref & { count: number })[];
}

/** A near miss: some of the words, not all. `missing` are the words it lacks. */
export type PartialHit = AudioHit & { missing: string[] };

export interface SearchPage {
	total: number;
	page: number;
	per_page: number;
	items: SearchHit[];
	/** Audio, page 1, few hits: near misses, not counted in `total`. */
	partial?: PartialHit[];
	/** Audio: words of `q` that were not searched. */
	ignored?: string[];
	facets?: SearchFacets;
}

/** Endpoint filters (type, group, topic, category, chapter, year, month, section, book, episode, video). */
export type SearchFilters = Record<string, string | number | null | undefined>;

export interface SearchParams {
	q: string;
	include?: string[];
	exclude?: string[];
	in?: SearchIn;
	sort?: SearchSort;
	page?: number;
	perPage?: number;
	filters?: SearchFilters;
}

const PATH: Record<SearchKind, string> = {
	audio: '/v2/search',
	topics: '/v2/search/topics',
	video: '/v2/search/video',
	books: '/v2/search/books'
};

export const SEARCH_PER_PAGE = 20;
/** Chip words: at most 5 per list, each needs a searchable word (the API answers 422 otherwise). */
export const MAX_CHIPS = 5;

export function searchV2(kind: SearchKind, p: SearchParams, signal?: AbortSignal) {
	return api<SearchPage>(PATH[kind], {
		signal,
		query: {
			...p.filters,
			q: p.q.trim() || undefined,
			include: p.include,
			exclude: p.exclude,
			in: p.in && p.in !== 'all' ? p.in : undefined,
			sort: p.sort && p.sort !== 'relevance' ? p.sort : undefined,
			page: p.page ?? 1,
			per_page: p.perPage ?? SEARCH_PER_PAGE
		}
	});
}

/** Sort choices per endpoint (relevance first: the default). */
export const sortOptions = (kind: SearchKind): { value: SearchSort; label: string }[] =>
	kind === 'audio'
		? [
				{ value: 'relevance', label: 'Paling cocok' },
				{ value: 'oldest', label: 'Terlama' },
				{ value: 'newest', label: 'Terbaru' }
			]
		: [
				{ value: 'relevance', label: 'Paling cocok' },
				{ value: 'order', label: 'Urutan isi' }
			];

/** Words the way the server splits them: letters and digits only. */
export const searchWords = (s: string) => s.split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Two-letter words the server does not search (IGNORED in masterlu_api/rust/src/features/search/query.rs). */
const IGNORED = new Set(['di', 'ke', 'ya', 'si', 'ku', 'mu', 'ia', 'oh', 'ah', 'eh', 'yg', 'dg', 'dr', 'tp', 'jd', 'sy', 'kl']);
const isSearchable = (w: string) => w.length >= 3 || /^\d+$/.test(w) || (/^[a-z0-9]{2}$/i.test(w) && !IGNORED.has(w.toLowerCase()));

/** True when the server searches at least one word of `s` (a chip needs one). */
export const hasSearchableWord = (s: string) => searchWords(s).some(isSearchable);

/** True when the query can find anything: numbers and two-letter words alone (`54`) only work in audio. */
export const canSearch = (kind: SearchKind, q: string, include: string[]) =>
	[q, ...include].some((s) => (kind === 'audio' ? hasSearchableWord(s) : searchWords(s).some((w) => w.length >= 3)));

/** What to mark in the full text of a hit: the typed words, the "Tambah kata" chips, and what the
 *  server marked in the snippet (synonyms: "tubuh Dharma" for "wujud Dharma"). Longest first. */
export function markWords(q: string, include: string[], snippet: string): string[] {
	const marked = [...snippet.matchAll(/<mark>([^<&]+)<\/mark>/g)].map((m) => m[1]);
	const all = [...searchWords(q).filter(isSearchable), ...include, ...marked].map((w) => w.trim().toLowerCase()).filter(Boolean);
	return [...new Set(all)].sort((a, b) => b.length - a.length);
}

/** Escaped server snippet: keep only <mark>, styled. */
export const safeSnippet = (html: string) =>
	html.replace(/<(?!\/?mark>)/g, '&lt;').replace(/<mark>/g, '<mark class="rounded bg-yellow-200 px-0.5 text-black">');

const enc = encodeURIComponent;

/** Where a hit opens, carrying `q` so the page can highlight it. */
export function hitHref(h: SearchHit, q: string): string {
	const hq = q.trim() ? `&q=${enc(q.trim())}` : '';
	switch (h.type) {
		case 'audio2':
			return audio2DetailHref(h.episode.id, { segmentId: h.id, timestamp: h.timestamp });
		case 'topic1':
			return topicDetailHref(h.category.id, { title: h.category.title, itemId: h.id, q });
		case 'topic1_category':
			// A top-level category may only hold sub-categories: open the topic, scrolled to it.
			return h.parent_category
				? topicDetailHref(h.category.id, { title: h.category.title })
				: `/topics/${h.topic.id}?title=${enc(h.topic.title)}&categoryId=${h.category.id}`;
		case 'topic2':
		case 'topic2_chapter':
			return `/topics2/content/${h.chapter.id}?title=${enc(h.chapter.title)}${h.page ? `&page=${h.page}` : ''}${hq}`;
		case 'topic3':
			return `/topics3/content/${h.chapter.id}?title=${enc(h.chapter.title)}&itemId=${h.id}${hq}`;
		case 'topic3_chapter':
			return `/topics3/content/${h.chapter.id}?title=${enc(h.chapter.title)}`;
		case 'video':
		case 'video_subtitle':
			return `/video/play/sub/${h.video.id}?title=${enc(h.video.title)}${h.timestamp != null ? `&t=${h.timestamp}` : ''}`;
		case 'book':
			return `/books/${h.book.id}`;
		case 'book_chapter':
		case 'book_content':
			return h.chapter ? `/book/${h.chapter.id}?chapter=${enc(h.chapter.title)}${h.page ? `&page=${h.page}` : ''}${hq}` : `/books/${h.book.id}`;
	}
}

/** Small label above a hit: what kind of thing it is. */
export function hitKind(h: SearchHit): string {
	switch (h.type) {
		case 'audio2':
			return h.episode.category.title;
		case 'topic1':
			return 'Ensiklopedia';
		case 'topic1_category':
			return 'Kategori Ensiklopedia';
		case 'topic2_chapter':
		case 'topic3_chapter':
			return 'Judul bab';
		case 'topic2':
		case 'topic3':
			return h.topic.title;
		case 'video':
			return 'Video';
		case 'video_subtitle':
			return 'Subtitle video';
		case 'book':
			return 'Judul buku';
		case 'book_chapter':
			return 'Judul bab';
		case 'book_content':
			return 'Isi buku';
	}
}

/** Bold line of a hit (null when the snippet already is the title). */
export function hitTitle(h: SearchHit): string | null {
	switch (h.type) {
		case 'audio2':
			return [h.episode.title, h.timestamp_formatted].join(' ');
		case 'topic1':
			return h.title;
		case 'topic2':
		case 'topic3':
			return h.chapter.title;
		case 'video':
		case 'video_subtitle':
			return h.video.title;
		case 'book_content':
			return h.chapter?.title ?? h.book.title;
		default:
			return null;
	}
}

/** Grey line under the title: where the hit sits. */
export function hitWhere(h: SearchHit): string {
	switch (h.type) {
		case 'audio2':
			return [h.title ? `[${h.title}]` : '', h.caller_label].filter(Boolean).join(' · ');
		case 'topic1':
		case 'topic1_category':
			return [h.topic.title, h.parent_category?.title, h.type === 'topic1' ? h.category.title : ''].filter(Boolean).join(' › ');
		case 'topic2':
		case 'topic3':
			return h.page ? `Hal. ${h.page}` : '';
		case 'topic2_chapter':
		case 'topic3_chapter':
			return h.topic.title;
		case 'video':
		case 'video_subtitle':
			return [h.section?.title, h.timestamp_formatted].filter(Boolean).join(' · ');
		case 'book':
			return '';
		case 'book_chapter':
			return h.book.title;
		case 'book_content':
			return [h.book.title, h.page ? `Hal. ${h.page}` : ''].filter(Boolean).join(' · ');
	}
}

/** The API's 422 message (Indonesian, user-facing) when there is one. */
export function searchErrorMessage(e: unknown): string | null {
	const err = e as { status?: number; message?: string };
	return err?.status === 422 && err.message ? err.message : null;
}
