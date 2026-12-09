// Copy helpers for the Ensiklopedia / Topik pages (port of the Nuxt useCopySubtitle).
import { ui } from '#lib/stores/ui.svelte.js';

/** Decodes every HTML entity (&quot;, &#39;, &nbsp; …), so copied text never shows them. */
export function decodeEntities(text: string) {
	if (!text.includes('&') || typeof document === 'undefined') return text;
	const el = document.createElement('textarea');
	el.innerHTML = text;
	return el.value;
}

/** CMS HTML → plain text with line breaks kept. */
export function htmlToText(html: string) {
	return decodeEntities(
		html
			.replace(/<br\s*\/?>/gi, '\n')
			.replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
			.replace(/<[^>]*>/g, '')
	)
		.replace(/ /g, ' ')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

/** The WhatsApp-formatted text (`*_wa` fields): literal "\n", speaker labels "*Master:*" on their own line. */
export function formatWaText(text: string) {
	return decodeEntities(text)
		.replace(/\\n/g, '\n')
		.split('\n')
		.map((l) => l.trimStart())
		.join('\n')
		.replace(/(\*[^*]+:\*)\s*/g, '$1\n')
		.replace(/\n(\*[^*]+:\*)/g, '\n\n$1')
		.trim();
}

export async function copyText(text: string) {
	try {
		await navigator.clipboard.writeText(text);
		ui.toast('Teks disalin', 'success');
	} catch (e) {
		console.error('Copy failed', e);
		ui.toast('Gagal menyalin teks', 'error', 'Izinkan akses clipboard di browser, lalu coba lagi.');
	}
}
