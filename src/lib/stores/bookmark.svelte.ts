// Bookmarks (signed-in users), ported from the Nuxt useBookmark composable: per-type cache for the
// star state, and the "Tambah Bookmark" sheet (BookmarkModal.svelte, mounted in the root layout).
import { goto } from '$app/navigation';
import { ApiError, api } from '#lib/api/client.js';

/** What to tell the user when saving fails (never the server's raw message). */
export const bookmarkError = (e: unknown, what: string) =>
	e instanceof ApiError && (e.status === 401 || e.status === 403)
		? 'Sesi login berakhir, silakan login lagi'
		: e instanceof ApiError
			? `Gagal ${what}`
			: `Gagal ${what}, periksa koneksi internet`;
import { auth } from '#lib/stores/auth.svelte.js';
import { ui } from '#lib/stores/ui.svelte.js';

export interface BookmarkItem {
	id: number;
	pengguna_id: number;
	parent_id: number | null;
	title: string;
	data: string | null;
	type: number;
}

export interface VideoLink {
	videoId: number | null;
	video_category_id: number | null;
	lang: string;
}

/** What the sheet saves; only the non-null *Link keys are sent (they become the row's JSON data). */
export interface BookmarkDraft {
	type: number; // 0=folder, 1=video, 2=audio, 3=book, 4=topic1, 5=topic2, 6=topic3
	title: string;
	videoLink?: VideoLink | null;
	/** Audio episode (`source: 'audio2'`, so it is told apart from old Audio 1 rows with the same titles). */
	audioLink?: { audioId: number; audio_category_id: number; source: 'audio2' } | null;
	/** Book: { bookId } for the book, { bookId, chapterId, page } for a chapter page. */
	bookLink?: { bookId: number; chapterId?: number; page?: number } | null;
	/** Ensiklopedia sub-category (the /topics/detail page). */
	topic1Link?: { subId: number; title: string } | null;
	/** Topik 2 chapter page. */
	topic2Link?: { contentId: number; page: number } | null;
	/** Topik 3 chapter, or one question in it (`itemId`). */
	topic3Link?: { contentId: number; itemId?: number } | null;
}

class BookmarkStore {
	byType = $state<Record<number, BookmarkItem[]>>({});
	folders = $state<BookmarkItem[]>([]);
	isModalOpen = $state(false);
	isLoading = $state(false);
	title = $state('');
	folderId = $state<number | null>(null);
	#draft: BookmarkDraft | null = null;
	#loading = new Set<number>();

	async fetchByType(type: number) {
		if (!auth.isAuthenticated || this.#loading.has(type)) return;
		this.#loading.add(type);
		try {
			this.byType[type] = await api<BookmarkItem[]>('/bookmark/detail', { query: { type } });
		} catch (e) {
			console.error('Failed to fetch bookmarks:', e);
		} finally {
			this.#loading.delete(type);
		}
	}

	isBookmarked(type: number, title: string) {
		return (this.byType[type] ?? []).some((b) => b.title === title);
	}

	/** Audio episodes are matched by id, not title (old Audio 1 rows share the titles). */
	isAudio2Bookmarked(episodeId: number) {
		return (this.byType[2] ?? []).some((b) => {
			let link: unknown = b.data;
			if (typeof link === 'string') {
				try {
					link = JSON.parse(link);
				} catch {
					return false;
				}
			}
			const l = link as { audioLink?: { source?: string; audioId?: unknown }; source?: string; audioId?: unknown } | null;
			const a = l?.audioLink ?? l;
			return a?.source === 'audio2' && Number(a?.audioId) === episodeId;
		});
	}

	async fetchFolders() {
		try {
			this.folders = await api<BookmarkItem[]>('/bookmark/detail', { query: { type: 0 } });
		} catch (e) {
			console.error('Failed to fetch folders:', e);
		}
	}

	open(draft: BookmarkDraft) {
		if (!auth.isAuthenticated) {
			ui.toast('Silakan login terlebih dahulu', 'info');
			goto('/lainnya');
			return;
		}
		this.#draft = draft;
		this.title = draft.title;
		this.folderId = null;
		this.isModalOpen = true;
		this.fetchFolders();
	}

	async save() {
		const draft = this.#draft;
		if (this.isLoading || !draft || !this.title.trim()) return;
		this.isLoading = true;
		try {
			const body: Record<string, unknown> = { title: this.title, type: draft.type };
			if (this.folderId) body.folderId = this.folderId;
			for (const [k, v] of Object.entries(draft)) if (k.endsWith('Link') && v != null) body[k] = v;
			await api('/bookmark', { method: 'POST', body });
			ui.toast('Bookmark berhasil disimpan', 'success');
			this.isModalOpen = false;
			await this.fetchByType(draft.type);
		} catch (e) {
			console.error('Failed to save bookmark', e);
			ui.toast(bookmarkError(e, 'menyimpan bookmark'), 'error');
		} finally {
			this.isLoading = false;
		}
	}

	async createFolder(name: string) {
		await api('/bookmark', {
			method: 'POST',
			body: { id: null, type: 0, folderId: null, title: name, videoLink: null, audioLink: null, bookLink: null, recipeLink: null }
		});
		await this.fetchFolders();
	}
}

export const bookmarks = new BookmarkStore();
