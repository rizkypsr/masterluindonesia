import { ui } from '#lib/stores/ui.svelte.js';

/** Share the current page (Web Share), else copy "title\nurl" to the clipboard with a toast. */
export async function shareLink(title: string, url = `${location.origin}${location.pathname}`) {
	if (navigator.share) {
		try {
			await navigator.share({ title, text: title, url });
		} catch {
			// cancelled
		}
		return;
	}
	try {
		await navigator.clipboard.writeText(`${title}\n${url}`);
		ui.toast('Link disalin ke clipboard', 'success');
	} catch {
		ui.toast('Gagal menyalin link', 'error');
	}
}
