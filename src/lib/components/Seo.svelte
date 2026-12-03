<script lang="ts">
	// Per-page head tags: title, description, canonical, Open Graph, Twitter card and JSON-LD.
	// On prerendered pages these land in the static HTML, so crawlers see them without running JS.
	import { SITE_NAME, SITE_URL } from '#lib/seo.js';

	interface Props {
		title: string;
		description?: string;
		/** Path of the canonical URL (no query string), e.g. `/audio2/123`. */
		path: string;
		type?: 'website' | 'article' | 'music.song';
		image?: string;
		noindex?: boolean;
		/** Append " | Master Lu Indonesia" to the <title> (off for titles that already fill ~60 characters). */
		brand?: boolean;
		jsonLd?: Record<string, unknown> | Record<string, unknown>[] | null;
	}

	let { title, description = '', path, type = 'website', image = `${SITE_URL}/web-app-manifest-512x512.png`, noindex = false, brand = true, jsonLd = null }: Props = $props();

	const fullTitle = $derived(!brand || title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`);
	const canonical = $derived(`${SITE_URL}${path}`);
	// `<` escaped so CMS text can never close the script tag.
	const ld = $derived(
		jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</${'script'}>` : ''
	);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	{#if description}<meta name="description" content={description} />{/if}
	<link rel="canonical" href={canonical} />
	{#if noindex}<meta name="robots" content="noindex" />{/if}
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title} />
	{#if description}<meta property="og:description" content={description} />{/if}
	<meta property="og:url" content={canonical} />
	<meta property="og:image" content={image} />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={title} />
	{#if description}<meta name="twitter:description" content={description} />{/if}
	{@html ld}
</svelte:head>
