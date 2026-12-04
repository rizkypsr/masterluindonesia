// Video teachings. Rust only (no Node routes): masterlu_api/docs/VIDEO_API.md. Public, no auth.
import { api } from './client';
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

/** Subtitle search in the clips of a sub-category's videos (`category`) or one group's (`group`), like the old Node POST /search. */
export const searchVideos = (q: string, scope: { category: number | string } | { group: number | string }, perPage = 20) =>
	api<VideoSearchItem[]>('/video/search', { query: { q, ...scope, page: 1, per_page: perPage }, auth: false });
