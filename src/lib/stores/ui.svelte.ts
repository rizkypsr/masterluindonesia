// App-wide UI state: the bottom nav override (the Audio player takes its place) and toasts.
type ToastKind = 'success' | 'error' | 'info';
interface Toast {
	id: number;
	title: string;
	kind: ToastKind;
	description?: string;
}

class UiStore {
	/** Number of open bottom players; the nav is hidden while > 0. */
	playerCount = $state(0);
	toasts = $state<Toast[]>([]);
	#nextId = 1;

	get hideBottomNav() {
		return this.playerCount > 0;
	}

	toast(title: string, kind: ToastKind = 'info', description?: string) {
		const id = this.#nextId++;
		this.toasts.push({ id, title, kind, description });
		setTimeout(() => {
			this.toasts = this.toasts.filter((t) => t.id !== id);
		}, description ? 5000 : 2500); // longer when there is more to read
	}
}

export const ui = new UiStore();

/** Share a link with the native sheet, falling back to the clipboard. */
export async function shareLink(title: string, url: string, text?: string) {
	if (navigator.share) {
		await navigator.share({ title, text, url }).catch(() => {});
		return;
	}
	try {
		await navigator.clipboard.writeText(text ? `${text}\n${url}` : url);
		ui.toast('Link disalin ke clipboard', 'success');
	} catch {
		ui.toast('Gagal menyalin link', 'error');
	}
}
