// MasterLu chatbot (`/chat/*`), port of the Nuxt useChatApi composable and chatTransport, for the
// Rust chat (masterlu_api/docs/CHAT_API.md, RUST_CHAT_PORT.md). Text fields (titles, group names,
// messages, admin replies) come back exactly as written: render them as text, or through
// `renderChatMarkdown`, never as raw HTML.
import { api, API_BASE_URL, ApiError } from '#lib/api/client.js';
import { auth } from '#lib/stores/auth.svelte.js';

export interface CategoryRef {
	id: number;
	name: string;
}

/** A question category node. Parents (non-empty `children`) are headers; only leaves are picked. */
export interface ChatCategory {
	id: number;
	name: string;
	parent_id: number | null;
	scope_count: number;
	/** Admin-written HTML, sanitised by the Rust API. */
	description?: string | null;
	children: ChatCategory[];
}

export interface GroupRef {
	id: number;
	name: string;
}

/** A user-owned folder over the conversation history (unrelated to categories). */
export interface ConversationGroup {
	id: number;
	name: string;
	seq: number;
	conversation_count: number;
	created_at: string;
	updated_at: string;
}

export interface ConversationListItem {
	id: number;
	title: string;
	category: CategoryRef | null;
	group?: GroupRef | null;
	message_count?: number;
	created_at: string;
	updated_at: string;
}

export type ChatContentType = 'book' | 'topics2' | 'topics3' | 'audio' | 'video';

/** A retrieved source of an answer (`books[]`). */
export interface ChatSource {
	content_type: ChatContentType;
	content_id: number;
	title?: string;
	category_title?: string;
	chapter_title?: string;
	segment_id?: number;
	snippet?: string;
	score?: number;
	timestamp?: number;
	timestamp_formatted?: string;
}

export interface SuggestedCategory {
	id: number;
	name: string;
}

export interface ChatBilling {
	source: 'free' | 'balance' | 'free_tier' | 'none';
	mode: 'full' | 'cheap';
	cost_mrp: number;
	cost_rp: number;
	/** Balance after the deduction. */
	balance_mrp: number;
}

export interface ChatMessageRecord {
	id: number;
	role: 'user' | 'assistant';
	content: string;
	books?: ChatSource[];
	flagged?: boolean;
	is_admin_reply?: boolean;
	suggested_categories?: SuggestedCategory[];
	created_at: string;
}

export interface ConversationDetail {
	conversation: ConversationListItem & {
		human_mode?: boolean;
		human_mode_admin_id?: number | null;
		/** Rust API only: asked for an admin, none has taken over yet. The AI is already bypassed. */
		awaiting_admin?: boolean;
	};
	messages: ChatMessageRecord[];
}

/** Sent at the end of a streamed answer (and folded from the JSON answer). */
export interface ChatMeta {
	conversation_id: number;
	message_id?: number;
	books: ChatSource[];
	grounded: boolean;
	flagged?: boolean;
	billing?: ChatBilling;
	suggested_categories?: SuggestedCategory[];
}

export interface Paged<T> {
	total: number;
	page: number;
	pageSize: number;
	conversations: T[];
}

export const chatApi = {
	categories: () => api<{ categories: ChatCategory[] }>('/chat/categories').then((d) => d.categories),
	conversations: (page = 1, pageSize = 20) => api<Paged<ConversationListItem>>('/chat/conversations', { query: { page, pageSize } }),
	conversation: (id: number) => api<ConversationDetail>(`/chat/conversations/${id}`),
	deleteConversation: (id: number) => api<unknown>(`/chat/conversations/${id}`, { method: 'DELETE' }),
	renameConversation: (id: number, title: string) =>
		api<{ id: number; title: string; updated_at: string }>(`/chat/conversations/${id}/title`, { method: 'PUT', body: { title } }),
	moveConversation: (id: number, groupId: number | null) =>
		api<{ id: number; group: GroupRef | null }>(`/chat/conversations/${id}/group`, { method: 'PUT', body: { group_id: groupId } }),
	groups: () => api<{ groups: ConversationGroup[] }>('/chat/groups').then((d) => d.groups),
	createGroup: (name: string) => api<ConversationGroup>('/chat/groups', { method: 'POST', body: { name } }),
	renameGroup: (id: number, name: string) => api<unknown>(`/chat/groups/${id}`, { method: 'PUT', body: { name } }),
	deleteGroup: (id: number) => api<unknown>(`/chat/groups/${id}`, { method: 'DELETE' }),
	/**
	 * Ask for a human admin. Without `conversationId` a new conversation starts (no category).
	 * 409: conversation cap reached (only without an id). 429: asked too often, `retry_after_seconds`.
	 * Asking again on a conversation already waiting is free and answers 200.
	 */
	requestHuman: (conversationId?: number) =>
		api<{ conversation_id: number; message_id: number; awaiting_admin: boolean }>('/chat/request-human', {
			method: 'POST',
			body: conversationId ? { conversation_id: conversationId } : {}
		}),
	/** A message in a conversation an admin has taken over: no AI answer (`human_mode: true`). */
	sendLive: (conversationId: number, message: string) =>
		api<{ conversation_id: number; human_mode?: boolean }>('/chat', {
			method: 'POST',
			body: { conversation_id: conversationId, message, stream: false }
		}),
	streamUrl: (conversationId: number) => `${API_BASE_URL}/chat/conversations/${conversationId}/stream`
};

/** Body fields of an error answer that the page branches on. */
export interface ChatErrorBody {
	message?: string;
	code?: string;
	retry_after_seconds?: number;
	balance_mrp?: number;
	balance_rp?: number;
	reset_at?: string;
	quota?: unknown;
}

export const errorBody = (e: unknown): ChatErrorBody => ((e instanceof ApiError ? e.body : null) ?? {}) as ChatErrorBody;
export const errorStatus = (e: unknown) => (e instanceof ApiError ? e.status : 0);

export type SendResult =
	| { kind: 'answer'; meta: ChatMeta }
	| { kind: 'needs_category'; categories: ChatCategory[] }
	| { kind: 'human_mode'; conversationId: number };

export interface SendHandlers {
	/** A piece of the answer text. */
	onToken: (text: string) => void;
	/** Billing mode from the response headers (`X-Billing-Mode`). */
	onBillingMode?: (mode: 'full' | 'cheap') => void;
}

/**
 * POST /chat with `stream: true`. Streams `token` events to `onToken`, resolves with the `meta`.
 * Some answers come back as plain JSON (category gate, flagged input, admin takeover).
 * Non-2xx answers throw an `ApiError` with the JSON body; a mid-stream `error` event throws too.
 */
export async function sendChat(
	body: { message: string; conversation_id?: number; category_id?: number },
	handlers: SendHandlers,
	signal?: AbortSignal
): Promise<SendResult> {
	const res = await fetch(`${API_BASE_URL}/chat`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Accept: 'text/event-stream, application/json',
			...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {})
		},
		body: JSON.stringify({ ...body, stream: true }),
		credentials: 'omit',
		signal
	});

	const mode = res.headers.get('X-Billing-Mode');
	if (mode === 'full' || mode === 'cheap') handlers.onBillingMode?.(mode);

	if (!res.ok) {
		let json: ChatErrorBody | null = null;
		try {
			json = await res.json();
		} catch {
			/* not JSON */
		}
		throw new ApiError(json?.message || `HTTP ${res.status}`, res.status, json);
	}

	if (!(res.headers.get('content-type') ?? '').includes('text/event-stream') || !res.body) {
		const json = await res.json();
		if (json?.success === false) throw new ApiError(json.message || 'Request failed', res.status, json);
		const d = json?.data ?? {};
		if (d.needs_category) return { kind: 'needs_category', categories: d.categories ?? [] };
		if (d.human_mode) return { kind: 'human_mode', conversationId: d.conversation_id };
		if (d.reply) handlers.onToken(d.reply);
		return {
			kind: 'answer',
			meta: {
				conversation_id: d.conversation_id,
				message_id: d.message_id,
				books: d.books ?? [],
				grounded: d.grounded ?? false,
				flagged: d.flagged,
				billing: d.billing,
				suggested_categories: d.suggested_categories
			}
		};
	}

	let meta: ChatMeta | null = null;
	let failure: string | null = null;
	await readSse(res.body, (event, data) => {
		if (data === '[DONE]') return true;
		if (event === 'token') handlers.onToken(data);
		else if (event === 'error') failure = data || 'Terjadi kesalahan.';
		else {
			// `meta`, or a JSON frame under another name that carries a conversation_id.
			try {
				const m = JSON.parse(data) as ChatMeta;
				if (m && typeof m.conversation_id === 'number') meta = m;
			} catch {
				/* not JSON */
			}
		}
		return false;
	});
	if (failure) throw new ApiError(failure, 0, { message: failure });
	if (!meta) throw new ApiError('Jawaban terputus.', 0, null);
	return { kind: 'answer', meta };
}

/** Read an SSE body, calling `onEvent(event, data)` per frame; stops when it returns true. */
export async function readSse(body: ReadableStream<Uint8Array>, onEvent: (event: string, data: string) => boolean | void) {
	const reader = body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
			let idx: number;
			while ((idx = buffer.indexOf('\n\n')) !== -1) {
				const raw = buffer.slice(0, idx);
				buffer = buffer.slice(idx + 2);
				if (!raw.trim()) continue;
				let event = 'message';
				const lines: string[] = [];
				for (const line of raw.split('\n')) {
					if (line.startsWith('event:')) event = line.slice(6).trim();
					else if (line.startsWith('data:')) lines.push(line.slice(line.startsWith('data: ') ? 6 : 5));
				}
				if (onEvent(event, lines.join('\n'))) return;
			}
		}
	} finally {
		reader.cancel().catch(() => {});
	}
}
