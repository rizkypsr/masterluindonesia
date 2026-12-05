// Legacy auth flow (docs/AUTH_DESIGN.md): POST /auth/logingoogle {idToken} → token,
// then GET /auth/get-session. Bearer header only, no cookies. Do not use /auth/v2/* until the
// backend confirms it is routed in production.
import { ApiError, request } from '#lib/api/client.js';

const KEY = 'auth_token';

export interface SessionUser {
	id: string | number;
	name: string;
	email: string;
	image: string | null;
	username?: string;
	is_admin?: boolean;
}

interface LoginResponse {
	success: boolean;
	message: string;
	data?: { token: string; token_type: string };
}

function read() {
	try {
		return localStorage.getItem(KEY);
	} catch {
		return null;
	}
}

class AuthStore {
	token = $state<string | null>(read());
	user = $state<SessionUser | null>(null);

	get isAuthenticated() {
		return !!this.token;
	}
	get isAdmin() {
		return !!this.user?.is_admin;
	}

	setToken(token: string | null) {
		this.token = token;
		try {
			if (token) localStorage.setItem(KEY, token);
			else localStorage.removeItem(KEY);
		} catch {
			// storage blocked
		}
	}

	/** Exchange a Google ID token (JWT) for our session token. Send only the ID token. */
	async loginWithGoogle(idToken: string) {
		const res = await request<LoginResponse>('/auth/logingoogle', { method: 'POST', body: { idToken }, auth: false });
		if (!res?.success || !res.data?.token) throw new Error(res?.message || 'Login failed');
		this.setToken(res.data.token);
		await this.fetchSession();
	}

	/**
	 * `get-session` returns a bare `{user, session}` or null (expired / unknown token). Only that, or a
	 * 401 / 403, signs the user out: a server error or no connection keeps the token (the next
	 * ensureSession() tries again), so a flaky network does not log anyone out.
	 */
	async fetchSession() {
		if (!this.token) {
			this.user = null;
			return null;
		}
		try {
			const res = await request<{ user: SessionUser } | null>('/auth/get-session');
			if (res?.user) {
				this.user = res.user;
				return res;
			}
		} catch (e) {
			console.error('get-session failed', e);
			if (!(e instanceof ApiError && (e.status === 401 || e.status === 403))) return null;
		}
		this.setToken(null);
		this.user = null;
		return null;
	}

	/** Load the user after a reload, when only the token is stored. */
	async ensureSession() {
		if (this.token && !this.user) await this.fetchSession();
		return this.user;
	}

	async logout() {
		if (this.token) {
			try {
				// Sends Content-Type: application/json with `{}` (better-auth rejects other bodies with 415).
				await request('/auth/sign-out', { method: 'POST', body: {} });
			} catch (e) {
				console.error('Logout failed', e);
			}
		}
		this.setToken(null);
		this.user = null;
	}
}

export const auth = new AuthStore();
