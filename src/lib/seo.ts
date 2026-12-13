import type { Audio2Detail } from '#lib/types/audio2.js';
import { audio2FormatDate, plainText } from '#lib/utils/audio2.js';

export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://masterluindonesia.com').replace(/\/+$/, '');
export const SITE_NAME = 'Master Lu Indonesia';

/** Beranda: the site name Google shows in results, with the spelling people also type. */
// What the site is, for search engines (the home page shows no such paragraph).
const SITE_DESCRIPTION =
	'Master Lu Indonesia adalah situs berbahasa Indonesia untuk mempelajari Xin Ling Fa Men (XLFM), ajaran Buddhis yang dibabarkan Master Lu Jun Hong: audio tanya jawab dengan transkrip, video bersubtitle, buku, dan panduan paritta.';

export function homeJsonLd() {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		'@id': `${SITE_URL}/#website`,
		url: `${SITE_URL}/`,
		name: SITE_NAME,
		alternateName: ['MasterLu Indonesia', 'masterluindonesia.com'],
		keywords: 'Xin Ling Fa Men, XLFM, Master Lu Jun Hong, Guan Yin Citta',
		description: SITE_DESCRIPTION,
		inLanguage: 'id',
		about: { '@type': 'Person', name: 'Master Lu Jun Hong', alternateName: ['Lu Jun Hong', 'Master Jun Hong Lu'] },
		publisher: {
			'@type': 'Organization',
			'@id': `${SITE_URL}/#organization`,
			name: SITE_NAME,
			url: `${SITE_URL}/`,
			logo: `${SITE_URL}/web-app-manifest-512x512.png`,
			description: SITE_DESCRIPTION
		}
	};
}

/** Trim to `max` characters on a word boundary, with an ellipsis. */
export function clip(text: string, max: number) {
	const t = text.replace(/\s+/g, ' ').trim();
	if (t.length <= max) return t;
	const cut = t.slice(0, max - 1);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20))}…`;
}

// Openers/closers say nothing about the episode: keep them out of titles and descriptions.
const GENERIC_TOPIC = /^(kata\s+)?(pembuka|penutup|pengantar)\b/i;
const segmentTopics = (d: Audio2Detail) =>
	d.callers
		.flatMap((c) => c.segments)
		.map((s) => s.title_plain?.trim())
		.filter((t): t is string => !!t && !GENERIC_TOPIC.test(t));

/** e.g. "Mimpi toilet yang sangat kotor – Tanya Jawab 24 Apr 2011" (about 60 characters, no site suffix). */
export function audio2SeoTitle(d: Audio2Detail) {
	const when = audio2FormatDate(d.episode.aired_on) || d.episode.title;
	const tail = `${d.category.title} ${when}`;
	const topic = segmentTopics(d)[0];
	return topic ? `${clip(topic, Math.max(25, 60 - tail.length - 3))} – ${tail}` : `${tail} – ${SITE_NAME}`;
}

export function audio2SeoDescription(d: Audio2Detail) {
	const topics = segmentTopics(d);
	const when = audio2FormatDate(d.episode.aired_on);
	const lead = `Transkrip ${d.category.title}${when ? ` ${when}` : ''} Master Lu (XLFM)`;
	if (topics.length) return clip(`${lead}: ${topics.join('; ')}`, 158);
	const first = d.callers.flatMap((c) => c.segments)[0];
	return clip(first ? `${lead}. ${plainText(first.content)}` : `${lead} (${d.episode.title}).`, 158);
}

/** "01:29:50" → "PT1H29M50S" */
const isoDuration = (hms: string | null) => {
	const m = hms?.match(/^(\d+):(\d{2}):(\d{2})$/);
	return m ? `PT${Number(m[1]) ? `${Number(m[1])}H` : ''}${Number(m[2])}M${Number(m[3])}S` : undefined;
};

export function audio2JsonLd(d: Audio2Detail) {
	const url = `${SITE_URL}/audio2/${d.episode.id}`;
	const transcript = d.callers
		.flatMap((c) => c.segments.map((s) => `${c.label}${s.title_plain ? ` – ${s.title_plain}` : ''}\n${plainText(s.content).trim()}`))
		.join('\n\n');
	return {
		'@context': 'https://schema.org',
		'@type': 'PodcastEpisode',
		'@id': url,
		url,
		name: audio2SeoTitle(d),
		description: audio2SeoDescription(d),
		inLanguage: 'id',
		...(d.episode.aired_on ? { datePublished: d.episode.aired_on } : {}),
		partOfSeries: { '@type': 'PodcastSeries', name: `${d.category.title} – ${SITE_NAME}`, url: `${SITE_URL}/audio?view=category&category=${d.category.id}` },
		associatedMedia: {
			'@type': 'AudioObject',
			contentUrl: d.episode.url,
			encodingFormat: 'audio/mpeg',
			...(isoDuration(d.episode.duration) ? { duration: isoDuration(d.episode.duration) } : {}),
			...(transcript ? { transcript: clip(transcript, 5000) } : {})
		},
		publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL }
	};
}
