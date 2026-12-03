// Reading history (signed-in users only), same payload as the Nuxt useHistory composable.
import { api } from './client';
import { auth } from '#lib/stores/auth.svelte.js';

export interface HistoryPayload {
	type: number; // 1=video, 2=audio, 3=book
	title: string;
	videoLink?: { videoId: number | null; video_category_id: number | null; lang: string };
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
