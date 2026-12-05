// Built once at build time (prerendered to build/sitemap.xml): main pages (home, Audio, Video, Buku) plus every Audio 2 episode
// with a transcript. Episodes without a transcript are left out (thin pages).
import { listTranscriptEpisodes } from '#lib/api/audio2.js';
import { SITE_URL } from '#lib/seo.js';
import type { RequestHandler } from './$types';

export const prerender = true;

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: RequestHandler = async ({ fetch }) => {
	const episodes = await listTranscriptEpisodes(fetch);
	const urls = [
		{ loc: `${SITE_URL}/` },
		{ loc: `${SITE_URL}/audio` },
		{ loc: `${SITE_URL}/video` },
		{ loc: `${SITE_URL}/books` },
		...episodes.map((e) => ({ loc: `${SITE_URL}/audio2/${e.id}` }))
	];
	const body =
		'<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		urls.map((u) => `  <url><loc>${escapeXml(u.loc)}</loc></url>`).join('\n') +
		'\n</urlset>\n';
	return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
