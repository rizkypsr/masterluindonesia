import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import Icons from 'unplugin-icons/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Static SPA: production is plain files on shared hosting (no Node process).
			// Every route falls back to index.html; static/.htaccess rewrites unknown paths to it.
			adapter: adapter({ pages: 'build', assets: 'build', fallback: 'index.html', strict: true }),
			// Transcript HTML comes from the CMS: a broken link or anchor in it must not fail the build.
			prerender: { handleHttpError: 'warn', handleMissingId: 'ignore' },
			// The site origin; prerendering uses it as `url.origin`, which is what the API's CORS check sees.
			// Inline the global CSS (~38 KB, ~7 KB gzip) so it does not block the first render.
			inlineStyleThreshold: 40_000,
			paths: { origin: process.env.VITE_SITE_URL || 'https://masterluindonesia.com' }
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
});
