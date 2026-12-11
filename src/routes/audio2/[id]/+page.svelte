<script lang="ts">
	import { goBack as appBack } from '#lib/stores/nav.svelte.js';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Seo from '#lib/components/Seo.svelte';
	import EpisodeView from '#lib/components/audio2/EpisodeView.svelte';
	import { audio2JsonLd, audio2SeoDescription, audio2SeoTitle } from '#lib/seo.js';
	import type { PageProps } from './$types';
	import type { Audio2Detail } from '#lib/types/audio2.js';
	import IconPlus from '~icons/mdi/magnify-plus-outline';
	import IconMinus from '~icons/mdi/magnify-minus-outline';
	import IconUp from '~icons/mdi/arrow-up';

	let { data }: PageProps = $props();

	const episodeId = $derived(page.params.id ?? '');
	// The player loads the episode itself when the page load failed (or on "Coba lagi"); use that too.
	let loaded = $state<Audio2Detail | null>(null);
	const detail = $derived(data.detail ?? (loaded && String(loaded.episode.id) === episodeId ? loaded : null));

	// Deep link: ?t=seconds&segment=id&only=1. The prerendered HTML has no query (whole episode), so
	// the first client render must match it: read the query only after mount, which remounts the view
	// below with the segment. Reading it during hydration made Svelte keep the server's first segment's
	// text under the shared segment's number (a shared link showed the wrong answer).
	let hydrated = $state(false);
	onMount(() => (hydrated = true));
	const query = $derived(browser && hydrated ? page.url.searchParams : new URLSearchParams());
	const optionalNumber = (v: string | null) => {
		if (v === null || v === '') return null;
		const n = Number(v);
		return Number.isFinite(n) ? n : null;
	};
	const segmentParam = $derived(optionalNumber(query.get('segment')));
	const tParam = $derived(optionalNumber(query.get('t')));
	const onlySegment = $derived(query.get('only') === '1');
	// Remount on a new episode, segment or single-segment mode (e.g. the Detail button).
	const viewKey = $derived(`${episodeId}-${segmentParam ?? ''}-${onlySegment ? 1 : ''}`);

	// Opened by tapping a row in the episode list: start playing (the tap allows audio).
	const autoplay = $derived(browser && (page.state as { autoplay?: boolean }).autoplay === true);

	let fontSize = $state(18);
	let scrollEl = $state<HTMLElement | null>(null);

	// Back to where we came from inside the app, else (direct link / new tab) to the Audio menu;
	// a shared single segment (?only=1) falls back to its whole episode instead.
	const goBack = () => (onlySegment ? appBack(`/audio2/${episodeId}`, { replace: true }) : appBack('/audio'));

	// Zoom / to-top only help with text: none on the loading, error and audio-only states.
	const hasText = $derived(!!detail?.callers.some((c) => c.segments.length > 0));

	const fab = 'flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/5 dark:bg-gray-700 dark:ring-white/10';
</script>

{#if detail}
	<Seo
		title={audio2SeoTitle(detail)}
		description={audio2SeoDescription(detail)}
		path="/audio2/{detail.episode.id}"
		type="article"
		brand={false}
		jsonLd={audio2JsonLd(detail)}
	/>
{:else}
	<Seo title="Audio" path="/audio2/{episodeId}" />
{/if}

<div class="relative h-full bg-white dark:bg-gray-900">
	<div bind:this={scrollEl} class="h-full overflow-y-auto pb-40">
		{#key viewKey}
			<EpisodeView
				{episodeId}
				initial={detail}
				onloaded={(d) => (loaded = d)}
				onback={goBack}
				segmentId={segmentParam}
				startAt={tParam}
				{onlySegment}
				{autoplay}
				{fontSize}
			/>
		{/key}
	</div>

	{#if hasText}
		<div class="absolute right-3 bottom-3 z-10 flex flex-col gap-2">
			<button aria-label="Perbesar teks" class={fab} onclick={() => (fontSize = Math.min(fontSize + 2, 26))}>
				<IconPlus class="h-6 w-6 text-black dark:text-white" />
			</button>
			<button aria-label="Perkecil teks" class={fab} onclick={() => (fontSize = Math.max(fontSize - 2, 12))}>
				<IconMinus class="h-6 w-6 text-black dark:text-white" />
			</button>
			<button aria-label="Ke atas" class={fab} onclick={() => scrollEl?.scrollTo({ top: 0, behavior: 'smooth' })}>
				<IconUp class="h-6 w-6 text-black dark:text-white" />
			</button>
		</div>
	{/if}
</div>
