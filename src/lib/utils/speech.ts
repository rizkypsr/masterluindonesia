// Text-to-speech in Indonesian, as the Nuxt book pages did (window.speechSynthesis).
export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/**
 * onend fires only when the text was read to the end. Stopping (cancel(), or a new speak()) fires
 * the browser's "interrupted"/"canceled" error, which is not reported; any other failure, or no
 * speech support, goes to onerror.
 */
export function speak(
	text: string,
	handlers: { onstart?: () => void; onend?: () => void; onerror?: (error: string) => void } = {}
) {
	if (!speechSupported()) {
		handlers.onerror?.('unsupported');
		return;
	}
	speechSynthesis.cancel();
	const u = new SpeechSynthesisUtterance(text);
	u.lang = 'id-ID';
	u.rate = 1;
	u.pitch = 1;
	u.onstart = () => handlers.onstart?.();
	u.onend = () => handlers.onend?.();
	u.onerror = (e) => {
		if (e.error !== 'interrupted' && e.error !== 'canceled') handlers.onerror?.(e.error);
	};
	speechSynthesis.speak(u);
}

export function stopSpeech() {
	if (speechSupported()) speechSynthesis.cancel();
}

/** HTML → speakable text (search result cards). */
export const htmlToSpeech = (html: string) =>
	html
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/p>/gi, '\n')
		.replace(/<[^>]*>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
