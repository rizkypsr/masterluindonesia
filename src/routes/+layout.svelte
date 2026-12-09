<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Toaster from '#lib/components/Toaster.svelte';
	import BookmarkModal from '#lib/components/BookmarkModal.svelte';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { onMount } from 'svelte';
	import { applyHistoryRetention } from '#lib/api/history.js';
	import { afterNavigate } from '$app/navigation';
	import { trackNavigation } from '#lib/stores/nav.svelte.js';
	import AudioPlayer from '#lib/components/audio2/AudioPlayer.svelte';
	import { player } from '#lib/stores/player.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Top-level tabs show the bottom nav; the Audio player takes its place while open.
	const mainPages = ['/', '/audio', '/video', '/lainnya'];
	const path = $derived(page.url.pathname.replace(/\/+$/, '') || '/');
	// App start (Nuxt index.vue): drop reading history older than the user's retention choice.
	onMount(applyHistoryRetention);
	afterNavigate(trackNavigation);

	// The Audio player follows the user between the episode list and episode pages, and stops when
	// they leave the Audio menu. Audio started from another page (an Ensiklopedia answer, `href`) stops
	// when they leave that page.
	const audioPage = $derived(path === '/audio' || path.startsWith('/audio2/'));
	$effect(() => {
		const ep = player.episode;
		if (!ep) return;
		const keep = ep.href ? `${page.url.pathname}${page.url.search}` === ep.href : audioPage;
		if (!keep) player.close();
	});

	const showBottomNav = $derived(!ui.hideBottomNav && !player.episode && mainPages.includes(path));
</script>

<div class="h-dvh overflow-hidden bg-gray-100 dark:bg-gray-950">
	<div class="mx-auto flex h-full max-w-md flex-col overflow-hidden bg-white dark:bg-gray-900">
		<main class="min-h-0 flex-1 overflow-hidden">
			{@render children()}
		</main>
		<AudioPlayer />
		{#if showBottomNav}
			<div class="relative z-20 shrink-0"><BottomNav /></div>
		{/if}
	</div>
</div>
<BookmarkModal />
<Toaster />
