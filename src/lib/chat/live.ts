// Live channel of one conversation (`GET /chat/conversations/{id}/stream`): admin replies and
// takeover / release. `fetch`, not EventSource, so the Bearer header can be sent.
//
// The Rust API caps open streams per user (10, user and admin together) and answers 429 above
// that, so: always `close()` when the page or conversation goes away, never reconnect in a tight
// loop, and wait at least 30 s after a 429. Every (re)connect sends `?after_id=` so messages
// pushed while we were away are sent first.
//
// The server also ends a stream cleanly (no error event) once the session is gone or the conversation
// was deleted, checked every 25 s. The reconnect then tells which: 401 signed out, 404 deleted.
import { readSse, type SuggestedCategory } from '#lib/api/chat.js';
import { auth } from '#lib/stores/auth.svelte.js';

export interface LiveMessage {
	id: number;
	conversation_id: number;
	role: 'user' | 'assistant';
	content: string;
	is_admin_reply: boolean;
	suggested_categories: SuggestedCategory[];
	created_at: string;
}

export interface ModeChange {
	conversation_id: number;
	human_mode: boolean;
	human_mode_admin_id: number | null;
}

interface Options {
	url: string;
	onMessage: (msg: LiveMessage) => void;
	onModeChange?: (change: ModeChange) => void;
	/** Last message id already shown (0 = none). */
	getAfterId: () => number;
	/** Before every reconnect (not the first): catch a `mode_change` missed while away. */
	onResync?: () => void | Promise<void>;
	/** The server refused the stream with 429; `waitMs` until the next try. */
	onRateLimited?: (waitMs: number, message?: string) => void;
	/** 401: check the session again. Resolve true to keep reconnecting (it is still valid), false to stop. */
	onUnauthorized?: () => Promise<boolean>;
	/** 404: the conversation no longer exists. The channel has stopped. */
	onGone?: () => void;
}

/** Waits between reconnects; the last one repeats. */
const DELAYS = [1_000, 2_000, 5_000, 10_000, 20_000, 30_000];
/** A stream that lived this long was healthy: the next drop starts from the shortest wait again. */
const HEALTHY_AFTER = 10_000;
const RATE_LIMIT_DELAY = 30_000;

export function subscribeLive(opts: Options): { close: () => void } {
	let closed = false;
	let first = true;
	let attempt = 0;
	let controller: AbortController | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;

	const schedule = (ms: number) => {
		if (closed) return;
		clearTimeout(timer);
		timer = setTimeout(connect, ms);
	};
	const retry = () => schedule(DELAYS[Math.min(attempt++, DELAYS.length - 1)]);

	async function connect() {
		if (closed) return;
		if (!first) {
			try {
				await opts.onResync?.();
			} catch {
				/* keep reconnecting */
			}
			if (closed) return;
		}
		first = false;
		controller = new AbortController();
		let openedAt = 0;
		try {
			const after = opts.getAfterId();
			const url = after > 0 ? `${opts.url}${opts.url.includes('?') ? '&' : '?'}after_id=${after}` : opts.url;
			const res = await fetch(url, {
				headers: { Accept: 'text/event-stream', ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}) },
				credentials: 'omit',
				signal: controller.signal
			});
			if (res.status === 429) {
				const body = (await res.json().catch(() => ({}))) as { message?: string; retry_after_seconds?: number };
				const wait = Math.max(RATE_LIMIT_DELAY, (body.retry_after_seconds ?? 0) * 1000);
				opts.onRateLimited?.(wait, body.message);
				schedule(wait);
				return;
			}
			if (res.status === 401) {
				if (await opts.onUnauthorized?.()) retry();
				return;
			}
			if (res.status === 403) return;
			if (res.status === 404) {
				opts.onGone?.();
				return;
			}
			if (!res.ok || !res.body) throw new Error(`stream ${res.status}`);
			openedAt = Date.now();
			await readSse(res.body, (event, data) => {
				try {
					if (event === 'message') opts.onMessage(JSON.parse(data) as LiveMessage);
					else if (event === 'mode_change') opts.onModeChange?.(JSON.parse(data) as ModeChange);
				} catch {
					/* malformed frame */
				}
				// `ping` and others: ignore.
			});
		} catch (e) {
			if (closed || (e as Error)?.name === 'AbortError') return;
		}
		// Dropped or failed: try again later, waiting longer each time.
		if (openedAt && Date.now() - openedAt >= HEALTHY_AFTER) attempt = 0;
		retry();
	}

	connect();
	return {
		close() {
			closed = true;
			clearTimeout(timer);
			controller?.abort();
		}
	};
}
