// Ports of the Nuxt utils/html.ts used by the book reader.

/** HTML → plain text with tidy paragraph breaks (reader search). */
export function stripHtml(html: string): string {
	return html
		.replace(/<p\s*><\/p>/gi, '')
		.replace(/<p\s*>\s*<\/p>/gi, '')
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/p>/gi, '\n')
		.replace(/<p[^>]*>/gi, '')
		.replace(/<\/div>/gi, '\n')
		.replace(/<[^>]*>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/\n\s*\n\s*\n/g, '\n\n')
		.replace(/\n\s*\n/g, '\n\n')
		.trim();
}

/**
 * CMS HTML → text with newlines, keeping only the highlight colours (green / yellow / red speaker
 * labels → <mark>) and bold. Rendered inside a `whitespace-pre-line` block.
 */
export function processHtmlForDisplay(html: string): string {
	const result = html
		.replace(/<p[^>]*>\s*<\/p>/gi, '\n')
		.replace(/<br\s*\/?>\s*<br\s*\/?>/gi, '\n\n')
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/p>/gi, '\n')
		.replace(/<p[^>]*>/gi, '')
		.replace(/<span[^>]*background-color:\s*rgb\(0,\s*255,\s*0\)[^>]*>(.*?)<\/span>/gi, '<mark class="bg-green-200 font-bold text-black px-1 rounded">$1</mark>')
		.replace(/<span[^>]*background-color:\s*rgb\(255,\s*255,\s*0\)[^>]*>(.*?)<\/span>/gi, '<mark class="bg-yellow-200 font-bold text-black px-1 rounded">$1</mark>')
		.replace(/<span[^>]*background-color:\s*rgb\(255,\s*0,\s*0\)[^>]*>(.*?)<\/span>/gi, '<mark class="bg-red-200 font-bold text-black px-1 rounded">$1</mark>')
		.replace(/<\/div>/gi, '\n')
		.replace(/<(?!\/?(mark|strong|b)\b)[^>]*>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/\n\s*\n\s*\n+/g, '\n\n')
		.trim();

	// A blank line before each speaker label, none right after one.
	const out: string[] = [];
	let prevSpeaker = false;
	for (const raw of result.split('\n')) {
		const line = raw.trim();
		const isSpeaker = /<mark[^>]*>(?:Penelepon|Master|Catatan Editor)[^<]*<\/mark>/.test(line);
		if (isSpeaker) {
			if (out.length > 0 && (out[out.length - 1]?.trim() ?? '') !== '') out.push('');
			out.push(line);
			prevSpeaker = true;
		} else if (line !== '') {
			out.push(line);
			prevSpeaker = false;
		} else if (!prevSpeaker) {
			out.push(line);
		}
	}
	return out.join('\n');
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wrap matches of `term` in <mark>, in text nodes only (never inside tags). */
export function markTerm(html: string, term: string, cls = 'bg-yellow-300'): string {
	if (!term.trim()) return html;
	const re = new RegExp(`(${escapeRegex(term.trim())})`, 'gi');
	return html.replace(/(<[^>]+>)|([^<]+)/g, (_, tag, text) => tag ?? text.replace(re, `<mark class="${cls}">$1</mark>`));
}

/** Marks every word of a search query (3+ letters, quotes ignored), like the server's matching. */
export function markWords(html: string, query: string, cls = 'bg-yellow-300 text-black'): string {
	const words = query.replace(/"/g, ' ').split(/\s+/).filter((w) => w.length >= 3).map(escapeRegex);
	if (!words.length) return html;
	const re = new RegExp(`(${words.join('|')})`, 'gi');
	return html.replace(/(<[^>]+>)|([^<]+)/g, (_, tag, text) => tag ?? text.replace(re, `<mark class="${cls}">$1</mark>`));
}

/** Plain text → escaped HTML (for rendering a stripped snippet with {@html}). */
export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** In-memory scroll positions per page key, like the Nuxt keepalive + useScrollState. */
const scrolls = new Map<string, number>();
export const saveScroll = (key: string, el: HTMLElement | null) => el && scrolls.set(key, el.scrollTop);
export const getScroll = (key: string) => scrolls.get(key) ?? 0;

/** navigator.share, else copy to clipboard (Nuxt pages alerted "Link berhasil disalin!"). */
export async function shareOrCopy(data: { title: string; text: string; url: string }, fallbackText: string, onCopied?: () => void) {
	if (navigator.share) {
		try {
			await navigator.share(data);
		} catch {
			// cancelled
		}
		return;
	}
	try {
		await navigator.clipboard.writeText(fallbackText);
		onCopied?.();
	} catch (e) {
		console.error('Copy failed', e);
	}
}
