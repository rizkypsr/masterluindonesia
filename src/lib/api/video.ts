// Video teachings. Rust only (no Node routes): masterlu_api/docs/VIDEO_API.md. Public, no auth.
import { api } from './client';
import { safeSnippet, searchV2, type SearchFilters, type VideoHit } from './searchV2.js';
import type { ChapterVideos, VideoCategoryDetail, VideoDetail, VideoMenuRoot, VideoSearchItem } from '#lib/types/video.js';

export const fetchVideoMenu = (f?: typeof fetch) => api<VideoMenuRoot[]>('/video/categories', { fetch: f, auth: false });

export const fetchVideoCategory = (id: number | string, f?: typeof fetch) =>
	api<VideoCategoryDetail>(`/video/categories/${id}`, { fetch: f, auth: false });

export const fetchVideo = (id: number | string, f?: typeof fetch) => api<VideoDetail>(`/video/${id}`, { fetch: f, auth: false });

/** The video of a group (its first by seq, else its first sub-group's). The old Nuxt /video/play/{id} took this group id. */
export const fetchVideoByGroup = (groupId: number | string, f?: typeof fetch) =>
	api<VideoDetail>(`/video/by-group/${groupId}`, { fetch: f, auth: false });

/** Videos linked to a book / topics2 / topics3 chapter (old Node /videos/{type}-chapter/{id}). */
export const fetchChapterVideos = (type: 'book' | 'topic2' | 'topic3', chapterId: number | string, f?: typeof fetch) =>
	api<ChapterVideos>(`/video/chapter/${type}/${chapterId}`, { fetch: f, auth: false });

/**
 * Keyword search of a video category page, on GET /api/v2/search/video: titles, synopses and
 * subtitle lines of every video. The old GET /api/video/search only looked in the clips of a
 * `video_sub_group`, so a category whose videos have no clips (e.g. 340, Ceramah di Radio) never
 * found anything. Hits are shaped as the old rows so VideoSearchResultCard keeps working.
 * - `{ section }`: the whole sub-category page (`/video/{categoryId}/{section}`);
 * - `{ videos }`: one group's videos (its own and its sub-groups'), one request per video.
 */
export async function searchVideos(q: string, scope: { section: number | string } | { videos: number[] }, perPage = 20) {
	const run = (filters: SearchFilters, sort?: 'order') =>
		searchV2('video', { q, filters, sort, perPage }).then((p) => (p.items as VideoHit[]).map(toOldRow));
	if ('section' in scope) return run({ section: scope.section });
	const pages = await Promise.all(scope.videos.map((video) => run({ video }, 'order')));
	return pages.flat();
}

function toOldRow(h: VideoHit): VideoSearchItem {
	const html = safeSnippet(h.snippet);
	const plain = html.replace(/<[^>]*>/g, '');
	return {
		id: h.id,
		header_id: h.video.id,
		title: h.video.title,
		detail: plain,
		full_detail: html,
		timestamp: h.timestamp ?? 0,
		timestamp_formatted: h.timestamp_formatted,
		type: h.type,
		description_wa: '', // Salin already copies title + detail
		sub_group_name: h.section?.title ?? null
	};
}
