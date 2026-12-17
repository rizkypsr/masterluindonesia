// Shared by /bookmark, /bookmark-manager and /shared/[token] (ported from the Nuxt pages).
import type { Component } from 'svelte';
import IconFolder from '~icons/mdi/folder-outline';
import IconVideo from '~icons/mdi/play-box-outline';
import IconAudio from '~icons/mdi/file-document-outline';
import IconBook from '~icons/mdi/book-open-page-variant-outline';
import IconTopic1 from '~icons/mdi/book-alphabet';
import IconTopic2 from '~icons/mdi/text-box-outline';
import IconTopic3 from '~icons/mdi/comment-question-outline';
import IconBookmark from '~icons/mdi/bookmark-outline';
import { topicDetailHref } from '#lib/api/topics.js';

/** A row of GET /bookmark (folders carry their children) or /bookmark/shared/{token}. */
export interface BookmarkNode {
	id: number;
	title: string;
	/** 0 = folder, 1 = video, 2 = audio, 3 = book, 4 = topic 1, 5 = topic 2, 6 = topic 3 */
	type: number;
	/** JSON of the link (or null); the old API called it `link`. */
	data?: string | Record<string, unknown> | null;
	link?: string | null;
	child?: BookmarkNode[];
}

const ICONS: Record<number, Component> = {
	0: IconFolder,
	1: IconVideo,
	2: IconAudio,
	3: IconBook,
	4: IconTopic1,
	5: IconTopic2,
	6: IconTopic3
};

/** The Nuxt /bookmark-manager only knew types 0–3; the others show the bookmark icon there. */
export const bookmarkIcon = (type: number, upTo = 6): Component => (type <= upTo && ICONS[type]) || IconBookmark;

type Link = Record<string, unknown>;

function linkOf(item: BookmarkNode): Link | null {
	let raw = item.data ?? item.link ?? null;
	if (typeof raw === 'string') {
		try {
			raw = JSON.parse(raw) as Link;
		} catch {
			return null;
		}
	}
	if (!raw || typeof raw !== 'object') return null;
	// New rows nest the link ({ videoLink: {...} }); old rows are flat.
	const r = raw as Link;
	return (r.videoLink || r.audioLink || r.bookLink || r.topic1Link || r.topic2Link || r.topic3Link || r) as Link;
}

function href(path: string, query: Record<string, unknown> = {}) {
	const q = new URLSearchParams();
	for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
	const s = q.toString();
	return s ? `${path}?${s}` : path;
}

/** Where a bookmark opens, or null (folders, rows without a usable link). */
export function bookmarkHref(item: BookmarkNode): string | null {
	if (item.type === 0) return null;
	const l = linkOf(item);
	if (!l) return null;
	switch (item.type) {
		case 1:
			if (l.video_category_id) return href(`/video/play/${l.video_category_id}`, { title: item.title });
			if (l.videoId) return href(`/video/play/sub/${l.videoId}`, { title: item.title });
			return null;
		case 2:
			if (!l.audioId) return null;
			if (l.source === 'audio2') return `/audio2/${l.audioId}`;
			return href('/audio/detail', { audio_id: l.audioId, subtitle_id: l.subtitleId || undefined, title: item.title });
		case 3: {
			const chapterId = l.contentId || l.chapterId;
			if (chapterId) return href(`/book/${chapterId}`, { page: l.page || undefined, chapter: item.title });
			const bookId = l.book_id || l.bookId;
			return bookId ? `/books/${bookId}` : null;
		}
		case 4:
			return l.subId ? topicDetailHref(String(l.subId), { title: String(l.title || item.title) }) : null;
		case 5:
			return l.contentId ? href(`/topics2/content/${l.contentId}`, { page: l.page || undefined }) : null;
		case 6:
			return l.contentId ? href(`/topics3/content/${l.contentId}`, { itemId: l.itemId || undefined }) : null;
		default:
			return null;
	}
}

/** Nuxt UI UButton (size md unless noted) classes used by the bookmark pages and modals. */
export const btn = {
	base: 'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-75',
	block: 'w-full justify-center',
	outline: 'text-primary ring ring-primary/50 ring-inset hover:bg-primary/10',
	outlineError: 'text-red-500 ring ring-red-500/50 ring-inset hover:bg-red-500/10 dark:text-red-400 dark:ring-red-400/50 dark:hover:bg-red-400/10',
	solidError: 'bg-red-500 text-white hover:bg-red-500/75 dark:bg-red-400 dark:text-gray-900 dark:hover:bg-red-400/75'
};
