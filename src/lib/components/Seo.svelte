<script lang="ts">
	// Per-page head tags: title, description, canonical, Open Graph, Twitter card and JSON-LD.
	// On prerendered pages these land in the static HTML, so crawlers see them without running JS.
	import { SITE_NAME, SITE_URL } from '#lib/seo.js';

	interface Props {
		title: string;
		description?: string;
		/** Path of the canonical URL, e.g. `/audio2/123`. No query string, except one that picks the content (`/topics/detail?subId=1`). */
		path: string;
		type?: 'website' | 'article' | 'music.song';
		image?: string;
		noindex?: boolean;
		/** Append " | Master Lu Indonesia" to the <title> (off for titles that already fill ~60 characters). */
		brand?: boolean;
		jsonLd?: Record<string, unknown> | Record<string, unknown>[] | null;
	}

	let { title, description = '', path, type = 'website', image = `${SITE_URL}/web-app-manifest-512x512.png`, noindex = false, brand = true, jsonLd = null }: Props = $props();

	// Every page gets a description (Lighthouse SEO); pages without their own get the site summary.
	const desc = $derived(
		description ||
			`${title} di Master Lu Indonesia: audio tanya jawab dan Shuohua Master Lu dengan transkrip bahasa Indonesia, video bersubtitle, dan buku Xin Ling Fa Men.`
	);
	const fullTitle = $derived(!brand || title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`);
	const canonical = $derived(`${SITE_URL}${path}`);
	// `<` escaped so CMS text can never close the script tag.
	const ld = $derived(
		jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</${'script'}>` : ''
	);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={canonical} />
	{#if noindex}<meta name="robots" content="noindex" />{/if}
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={desc} />
	<meta property="og:url" content={canonical} />
	<meta property="og:image" content={image} />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={desc} />
	{@html ld}
</svelte:head>
