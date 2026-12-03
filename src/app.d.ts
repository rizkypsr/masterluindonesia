// See https://svelte.dev/docs/kit/types#app.d.ts
/// <reference types="unplugin-icons/types/svelte5" />
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

interface ImportMetaEnv {
	readonly VITE_API_BASE_URL: string;
	readonly VITE_GOOGLE_CLIENT_ID: string;
	/** Absolute API URL used at build time for prerendering (defaults to VITE_API_BASE_URL when absolute). */
	readonly VITE_API_PRERENDER_URL?: string;
	readonly VITE_SITE_URL?: string;
	/** "1": Audio search uses GET /api/v2/search (Rust). Otherwise the legacy POST /api/search. */
	readonly VITE_SEARCH_V2?: string;
	/** "1": Audio lists load one month at a time via /api/audio2/v2/* (Rust). Otherwise legacy lists, sliced. */
	readonly VITE_AUDIO2_LAZY?: string;
}

export {};
