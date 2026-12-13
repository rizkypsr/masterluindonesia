// Client-side SPA by default: no SSR, nothing prerendered; adapter-static writes the 200.html fallback.
// Pages that need to be in search engines (/, /audio, /audio2/[id]) turn both on in their own +page.ts.
export const ssr = false;
export const prerender = false;
