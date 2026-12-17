import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import Icons from 'unplugin-icons/vite';
import { defineConfig, loadEnv } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Content Security Policy, emitted by SvelteKit as a <meta http-equiv> tag in every page (the site is
// static files, so there are no per-request headers to carry it; static/.htaccess adds the
// header-only parts such as frame-ancestors). SvelteKit hashes the scripts it generates itself; the
// two inline scripts in src/app.html are hashed here, so editing one keeps the policy in step.
const appHtmlScriptHashes = [...readFileSync('src/app.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
	([, body]) => `sha256-${createHash('sha256').update(body).digest('base64')}`
);

type Csp = NonNullable<NonNullable<Parameters<typeof sveltekit>[0]>['csp']>;

function csp(mode: string): Csp {
	const env = loadEnv(mode, process.cwd(), 'VITE_');
	const api = new URL(env.VITE_API_BASE_URL || 'https://api.mpermai.my.id/api', 'http://localhost').origin;
	const dev = mode === 'development';
	return {
		mode: 'hash',
		// Plain strings here; SvelteKit's typed union of sources is too narrow for host lists.
		directives: {
			'default-src': ['self'],
			// YouTube IFrame API (video player) and Google Identity Services (sign-in).
			'script-src': ['self', ...appHtmlScriptHashes, 'https://www.youtube.com', 'https://s.ytimg.com', 'https://accounts.google.com/gsi/client'],
			// Inline styles stay allowed: style="" attributes are used throughout, and with
			// 'unsafe-inline' present SvelteKit adds no style hashes (which would cancel it).
			'style-src': ['self', 'unsafe-inline', 'https://fonts.googleapis.com', 'https://accounts.google.com/gsi/style'],
			'font-src': ['self', 'data:', 'https://fonts.gstatic.com'],
			// Covers, CMS images, thumbnails and audio come from several hosts, all over https.
			'img-src': ['self', 'data:', 'blob:', 'https:'],
			'media-src': ['self', 'blob:', 'https:'],
			'connect-src': ['self', api, 'https://accounts.google.com', ...(dev ? ['ws:'] : [])],
			'frame-src': ['https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://accounts.google.com'],
			'worker-src': ['self', 'blob:'],
			'manifest-src': ['self'],
			'object-src': ['none'],
			'base-uri': ['self'],
			'form-action': ['self']
		} as unknown as Csp['directives']
	};
}

export default defineConfig(({ mode }) => ({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Static SPA: production is plain files on shared hosting (no Node process).
			// Client-only routes fall back to 200.html (index.html is the prerendered Beranda);
			// static/.htaccess lists those routes, anything else gets a real 404.
			adapter: adapter({ pages: 'build', assets: 'build', fallback: '200.html', strict: true }),
			// Transcript HTML comes from the CMS: a broken link or anchor in it must not fail the build.
			// concurrency: ~3,400 book chapters are prerendered, each one API call.
			prerender: { handleHttpError: 'warn', handleMissingId: 'ignore', concurrency: 8 },
			// The site origin; prerendering uses it as `url.origin`, which is what the API's CORS check sees.
			// Inline the global CSS (~38 KB, ~7 KB gzip) so it does not block the first render.
			inlineStyleThreshold: 40_000,
			paths: { origin: process.env.VITE_SITE_URL || 'https://masterluindonesia.com' },
			// The app version is the commit, not the build time: a rebuild of the same commit (the nightly
			// refresh) writes byte-identical pages except where the content changed, so the deploy only
			// uploads, and backs up, those. A new commit still tells open tabs to reload.
			version: { name: process.env.GITHUB_SHA || process.env.APP_VERSION || undefined },
			csp: csp(mode)
		}),
		// Icons are compiled into the bundle per import (`~icons/mdi/play`), never fetched at runtime.
		Icons({ compiler: 'svelte' })
	],
	// Port 3001 is on the backend CORS list. Dev also proxies /api to the local Node API, so it works
	// even when that instance's CORS_ORIGIN is unset (defaults to localhost:3002 only).
	server: {
		port: 3001,
		strictPort: true,
		proxy: { '/api': { target: process.env.API_PROXY_TARGET || 'http://localhost:3000', changeOrigin: true } }
	},
	preview: { port: 3001, strictPort: true }
}));
