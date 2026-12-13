// Ensiklopedia (Topik 1) and the Topik 2 / Topik 3 collections. Same endpoints and JSON as the old
// Laravel API the Nuxt pages used (old.mpermai.my.id), now served by the Rust API.
import { api } from './client';

// ---------------- Topik 1 (Ensiklopedia) ----------------
export interface Topic {
	id: number;
	category_id: number | null;
	title: string;
	short_title: string | null;
	seq: number;
	icon: number | null;
}

export interface TopicSubCategory {
	id: number;
	parent_id: number;
	topics_id: number;
	title: string;
}

export interface TopicCategory {
	id: number;
	topics_id: number;
	title: string;
	have_child: number;
	sub_category: TopicSubCategory[];
}

/** The (old, v1) audio a Topik 1 answer comes from. */
export interface TopicAudio {
	id: number;
	audio_sub_group_id: number;
	title: string;
	url: string;
	seq: number;
	duration: string;
}

export interface TopicContent {
	id: number;
	audio_id: number;
	title: string;
	description: string;
	description_wa?: string | null;
	script: string;
	script_wa?: string | null;
	/** Seconds into the audio where this answer starts. */
	timestamp?: number | null;
	audio?: TopicAudio | null;
}

export const fetchTopics = (limit?: number, f?: typeof fetch) =>
	api<Topic[]>('/topics', { query: { limit }, fetch: f }).then((list) => [...list].sort((a, b) => a.seq - b.seq));
export const fetchTopicCategories = (topicId: number | string, f?: typeof fetch) =>
	api<TopicCategory[]>(`/topics/category/${topicId}`, { fetch: f });
export const fetchTopicContents = (subId: number | string) => api<TopicContent[]>(`/topics/content/${subId}`);

// ---------------- Topik 2 / Topik 3 ----------------
export type TopicCollection = 'topics2' | 'topics3';

/** Root of /topics2 and /topics3: a group with its topics. */
export interface CollectionGroup {
	id: number;
	title: string;
	seq?: number;
	children: { id: number; book_category_id: number; title: string }[];
}

/** One chapter of a topic; the leaves open the content page. Level 3 has no `children` key. */
export interface CollectionChapter {
	id: number;
	title: string;
	video_category_id: number | null;
	children?: CollectionChapter[];
}

/** Topik 2: book-like pages. */
export interface Topic2Page {
	id: number;
	content: string;
	content_wa: string;
	page: number;
}

/** Topik 3: questions and answers, grouped by category on some chapters. */
export interface Topic3Item {
	id: number;
	content: string;
	content_wa: string;
}
export interface Topic3Category {
	id: number;
	name: string;
	description: string | null;
	contents: Topic3Item[];
}

export interface CollectionContents<T> {
	chapter_id: number;
	chapter_title: string;
	video_category_id: number | null;
	contents: T[];
}

export const collectionLabel: Record<TopicCollection, string> = {
	topics2: 'Topik',
	topics3: 'Kumpulan Tanya Jawab'
};

export const fetchCollection = (c: TopicCollection, limit?: number) => api<CollectionGroup[]>(`/${c}`, { query: { limit } });
export const fetchCollectionChapters = (c: TopicCollection, topicId: number | string) => api<CollectionChapter[]>(`/${c}/${topicId}`);
export const fetchTopic2Contents = (chapterId: number | string) => api<CollectionContents<Topic2Page>>(`/topics2/contents/${chapterId}`);
export const fetchTopic3Contents = (chapterId: number | string) =>
	api<CollectionContents<Topic3Category | Topic3Item>>(`/topics3/contents/${chapterId}`);

// ---------------- Shared ----------------
export interface InformationItem {
	id: number;
	description: string;
	type: string;
}

/** The "Informasi" text (HTML) shown by the (i) button; '' when there is none. */
export const fetchInformation = (type: string) => api<InformationItem[]>('/information', { query: { type } }).then((d) => d[0]?.description ?? '');

export interface MenuSetting {
	id: number;
	nama: string;
	code: string;
	status: boolean;
}

/** Which home sections are switched on (topic, topic2, topic3, agenda, public_bookmark, ...). */
export const fetchMenuSettings = () => api<MenuSetting[]>('/menumobile');

// ---------------- Search (Rust GET /v2/search/topics) ----------------
export type TopicSearchType = 'topic1' | 'topic2' | 'topic3';

interface Ref {
	id: number;
	title: string;
}
export interface Topic1SearchItem {
	id: number;
	type: 'topic1';
	title: string;
	topic: Ref;
	category: Ref;
	parent_category: Ref | null;
	audio: { id: number; title: string; url: string; duration: string } | null;
	timestamp: number | null;
	timestamp_formatted: string | null;
	/** Escaped plain text with every match in <mark>. */
	snippet: string;
}
export interface CollectionSearchItem {
	id: number;
	type: 'topic2' | 'topic3';
	page: number | null;
	topic: Ref;
	chapter: Ref;
	snippet: string;
}
export type TopicSearchItem = Topic1SearchItem | CollectionSearchItem;

export interface TopicSearchPage {
	total: number;
	page: number;
	per_page: number;
	items: TopicSearchItem[];
}

export const TOPIC_SEARCH_PER_PAGE = 20;

/** Content search in one topic; `category` (topic1) / `chapter` (topic2/3) narrow it further. */
export const searchTopics = (p: { type: TopicSearchType; q: string; topic: number | string; category?: number; chapter?: number; page?: number }) =>
	api<TopicSearchPage>('/v2/search/topics', {
		query: { type: p.type, q: p.q, in: 'content', topic: p.topic, category: p.category, chapter: p.chapter, sort: 'relevance', page: p.page ?? 1, per_page: TOPIC_SEARCH_PER_PAGE }
	});

/** The server ignores words shorter than 3 characters: true when nothing searchable is left. */
export const tooShortQuery = (q: string) => !q.split(/\s+/).some((w) => w.replace(/"/g, '').length >= 3);
