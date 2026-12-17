// Built once at build time (prerendered to build/sitemap.xml): main pages (home, Audio, Video, Buku, Ensiklopedia), the Ensiklopedia topics and their answer pages, the guides, every book and chapter, plus every Audio 2 episode
// with a transcript. Episodes without a transcript are left out (thin pages).
import { listTranscriptEpisodes } from '#lib/api/audio2.js';
import { listBooksAndChapters } from '#lib/api/books.js';
import { fetchTopics, listTopicSubCategories } from '#lib/api/topics.js';
import { SITE_URL } from '#lib/seo.js';
import type { RequestHandler } from './$types';

// Prerendered static pages (src/routes/tentang, src/routes/edukasi), listed by hand.
const GUIDES = [
	'/tentang/master-lu-jun-hong',
	'/tentang/xin-ling-fa-men',
	'/tentang/lima-pusaka/membaca-paritta',
	'/tentang/lima-pusaka/berikrar',
	'/tentang/lima-pusaka/melepaskan-makhluk-hidup',
	'/tentang/lima-pusaka/membaca-bai-hua-fo-fa',
	'/tentang/lima-pusaka/pertobatan-agung',
	'/edukasi/baca-pr',
	'/edukasi/tata-cara-sembahyang',
	'/edukasi/xiao-fang-zi',
	'/edukasi/altar-kecil',
	'/edukasi/altar-besar',
	'/edukasi/permohonan-bimbingan-spiritual',
	'/edukasi/permohonan-penggantian-nama'
];

export const prerender = true;

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: RequestHandler = async ({ fetch }) => {
	const [episodes, books, topics, subs] = await Promise.all([listTranscriptEpisodes(fetch), listBooksAndChapters(), fetchTopics(), listTopicSubCategories()]);
	const urls = [
		{ loc: `${SITE_URL}/` },
		{ loc: `${SITE_URL}/audio` },
		{ loc: `${SITE_URL}/video` },
		{ loc: `${SITE_URL}/books` },
		{ loc: `${SITE_URL}/topics` },
		...topics.map((t) => ({ loc: `${SITE_URL}/topics/${t.id}` })),
		...[...subs.keys()].map((id) => ({ loc: `${SITE_URL}/topics/detail/${id}` })),
		...GUIDES.map((p) => ({ loc: `${SITE_URL}${p}` })),
		...episodes.map((e) => ({ loc: `${SITE_URL}/audio2/${e.id}` })),
		...books.bookIds.map((id) => ({ loc: `${SITE_URL}/books/${id}` })),
		...books.chapterIds.map((id) => ({ loc: `${SITE_URL}/book/${id}` }))
	];
	const body =
		'<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		urls.map((u) => `  <url><loc>${escapeXml(u.loc)}</loc></url>`).join('\n') +
		'\n</urlset>\n';
	return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
