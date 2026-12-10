// Thin fetch wrapper for the Node API (`{success, message, data}` envelope).
// Always the Node base URL: it fronts the endpoints already ported to Rust.
// Auth is `Authorization: Bearer` only, never cookies.
import { browser } from '$app/env';
import { auth } from '#lib/stores/auth.svelte.js';

const CLIENT_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

/**
 * In the browser: VITE_API_BASE_URL (may be the same-origin `/api` dev proxy).
 * At build time (prerender) there is no origin, so an absolute URL is needed: VITE_API_PRERENDER_URL,
 * else VITE_API_BASE_URL when it is absolute, else the local Node API.
 */
export const API_BASE_URL = (
	browser
		? CLIENT_BASE
		: import.meta.env.VITE_API_PRERENDER_URL || (/^https?:/.test(CLIENT_BASE) ? CLIENT_BASE : 'http://localhost:3000/api')
).replace(/\/+$/, '');

export interface ApiEnvelope<T> {
	success: boolean;
	message: string;
	data: T;
}

export class ApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly body?: unknown
	) {
		super(message);
		this.name = 'ApiError';
	}
}

type QueryValue = string | number | boolean | null | undefined;
/** An array value repeats the key (`include=a&include=b`). */
type Query = Record<string, QueryValue | QueryValue[]>;

export interface RequestOptions {
	/** SvelteKit's `fetch` from a load function (dedupes the prerendered request on hydration). */
	fetch?: typeof fetch;
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	query?: Query;
	/** JSON body. Sent with `Content-Type: application/json` (also when empty, e.g. sign-out). */
	body?: unknown;
	/** Send the bearer token (default: when signed in). */
	auth?: boolean;
	signal?: AbortSignal;
}

function buildUrl(path: string, query?: Query) {
	const url = new URL(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, browser ? location.origin : undefined);
	for (const [k, v] of Object.entries(query ?? {})) {
		if (Array.isArray(v)) {
			for (const x of v) if (x !== undefined && x !== null && x !== '') url.searchParams.append(k, String(x));
		} else if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
	}
	return url.toString();
}

/** The response app.html started for this page's first API call, if it is for `url` (used once). */
async function takeEarly(url: string): Promise<Response | null> {
	if (!browser) return null;
	const w = window as { __earlyApi?: { url: string; res: Promise<Response | null> } };
	const early = w.__earlyApi;
	if (!early || early.url !== url) return null;
	delete w.__earlyApi;
	const res = await early.res;
	return res && res.ok ? res : null;
}

/** Raw request: returns the parsed JSON body as-is (some endpoints, e.g. `/books/{id}`, have no envelope). */
export async function request<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
	const headers: Record<string, string> = { Accept: 'application/json' };
	const method = opts.method ?? (opts.body !== undefined ? 'POST' : 'GET');
	if (opts.body !== undefined || method !== 'GET') headers['Content-Type'] = 'application/json';
	const token = browser ? auth.token : null;
	if (token && opts.auth !== false) headers.Authorization = `Bearer ${token}`;

	const url = buildUrl(path, opts.query);
	const res = (method === 'GET' && !headers.Authorization && (await takeEarly(url))) || (await (opts.fetch ?? fetch)(url, {
		method,
		headers,
		body: opts.body !== undefined ? JSON.stringify(opts.body) : method !== 'GET' ? '{}' : undefined,
		credentials: 'omit',
		signal: opts.signal
	}));

	const text = await res.text();
	let json: unknown = null;
	try {
		json = text ? JSON.parse(text) : null;
	} catch {
		// non-JSON error page
	}
	const msg = (json as { message?: string } | null)?.message;
	if (!res.ok) throw new ApiError(msg || `HTTP ${res.status}`, res.status, json);
	if (json && typeof json === 'object' && (json as { success?: unknown }).success === false) {
		throw new ApiError(msg || 'Request failed', res.status, json);
	}
	return json as T;
}

/** Request an enveloped endpoint and unwrap `data`. */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
	return (await request<ApiEnvelope<T>>(path, opts)).data;
}
