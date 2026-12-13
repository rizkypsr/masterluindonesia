# Master Lu Indonesia — Svelte frontend

SvelteKit 3 (Svelte 5 runes) + Tailwind 4, built as a fully static SPA for shared hosting
(Hostinger `public_html`, no Node process). Replaces the Nuxt app in `../masterlu` screen by
screen, following the backend port to Rust in `../masterlu_api`.

## Run

```bash
npm install
npm run dev      # http://localhost:3001 (proxies /api → http://localhost:3000)
npm run build    # static files in build/ (index.html = Beranda, 200.html = SPA shell for client-only routes, .htaccess)
npm run check
```

## API

- Always the Node base URL. Dev: `/api` proxied by Vite to `http://localhost:3000/api`
  (`API_PROXY_TARGET` overrides). Prod: `https://mpermai.my.id/api` (`.env.production`).
  Never call the Rust service (:3100) directly.
- Envelope `{success, message, data}`; `src/lib/api/client.ts` unwraps it and throws `ApiError`.
  `request()` returns raw JSON for endpoints without an envelope (e.g. `/books/{id}`).
- Auth: `Authorization: Bearer` only, no cookies (`src/lib/stores/auth.svelte.ts`).

## SEO

- Every Audio 2 episode **with a transcript** is prerendered at build time to `build/audio2/<id>.html`
  (full transcript in the HTML, title, description, canonical, Open Graph, `PodcastEpisode` JSON-LD).
  Other ids use the SPA fallback. `build/sitemap.xml` lists `/`, `/audio` and those episodes.
- `/audio` is prerendered to `build/audio.html` with its default view (timeline, oldest year, first
  month): title, description, H1 and episode links in the HTML. The browser refreshes the list on load.
- The build fetches the episode list from the API (`VITE_API_PRERENDER_URL`, else `VITE_API_BASE_URL`),
  with `paths.origin` (`VITE_SITE_URL`) as the origin the API's CORS check sees.
  **New transcripts appear on Google only after a rebuild + upload.**
- `static/.htaccess` serves `/audio` and `/audio2/<id>` from their `.html` files before the SPA fallback.
- After the first deploy: submit `https://masterluindonesia.com/sitemap.xml` in Google Search Console.

## Deploy

Upload the **contents** of `build/` (including `.htaccess`) to `public_html`. `VITE_*` values are
baked in at build time.

GitHub Actions (`.github/workflows/deploy.yml`) does this on every push to `v2`, on demand
(Run workflow) and nightly: `npm ci`, `npm run build`, then `rsync` of `build/` over SSH. It needs
the secrets `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_PRIVATE_KEY` and `DEPLOY_PATH` (see the file).
The nightly run only fires when the workflow is on the repository's default branch.

## Status

| Area | State |
| --- | --- |
| Shell (max-w-md, bottom nav, light/dark/system theme, toasts) | done |
| Audio 2 list (`/audio`) and detail (`/audio2/[id]`) | done |
| Audio 2 scoped search (category / year / episode) | via Node `POST /api/search` (not ported to Rust), simplified result card |
| Video (`/video`, `/video/[root]/[sub]`, `/video/play/[id]`, `/video/play/sub/[id]`) | old Nuxt design on the Rust video API; client-only. `play/[id]` takes a group id like Nuxt (`/api/video/by-group/{id}`), `play/sub/[id]` a video id. Chapter video lists (`/video/{book,topic2,topic3}-chapter/[id]`), video bookmarks (star + sheet) and watch history done. Not ported: video search |
| Books, public bookmarks | placeholder pages |
| Google sign-in (legacy `/auth/logingoogle`) | not started; token store + Bearer header ready |
| Bookmark star in player, "Informasi Audio", find-in-page | left out (user bookmarks not ported) |
