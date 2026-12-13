<script lang="ts">
	// Same design as the Nuxt app's /video (masterlu/app/pages/video/index.vue), on the Rust menu API.
	import { imgAttrs } from '#lib/img.js';
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { fetchVideoMenu } from '#lib/api/video.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import type { VideoMenuRoot } from '#lib/types/video.js';
	import IconSearch from '~icons/mdi/magnify';
	import IconUp from '~icons/mdi/chevron-up';
	import IconDown from '~icons/mdi/chevron-down';
	import IconShare from '~icons/mdi/share-variant';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const BANNER =
		'/img/main-image-audio-screen.1520aac4.webp';

	// The menu is cached in localStorage and shown at once, then refreshed from the API (its query
	// takes ~0.5 s on production), so only the very first visit waits for the network.
	const CACHE_KEY = 'video-menu';
	function readCache(): VideoMenuRoot[] | null {
		try {
			const value = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
			return Array.isArray(value) ? value : null;
		} catch {
			return null;
		}
	}

	// The list from the build (prerendered HTML) comes first, so hydration matches the page; the cache is
	// for when there is none.
	// svelte-ignore state_referenced_locally
	let categories = $state<VideoMenuRoot[] | null>(data.menu ?? (typeof localStorage === 'undefined' ? null : readCache()));
	let error = $state<string | null>(null);
	let searchQuery = $state('');
	let expanded = $state<number[]>([]);

	const filtered = $derived.by(() => {
		const list = categories ?? [];
		const q = searchQuery.trim().toLowerCase();
		if (!q) return list;
		return list.filter((c) => c.title.toLowerCase().includes(q) || c.children.some((s) => s.title.toLowerCase().includes(q)));
	});

	const toggle = (id: number) => (expanded = expanded.includes(id) ? expanded.filter((x) => x !== id) : [...expanded, id]);

	async function share(c: VideoMenuRoot) {
		if (!expanded.includes(c.id)) expanded = [...expanded, c.id];
		const url = `${location.origin}${location.pathname}?categoryId=${c.id}`;
		if (navigator.share) {
			await navigator.share({ title: 'Video Dokumentasi', text: `Video - ${c.title}`, url }).catch(() => {});
			return;
		}
		try {
			await navigator.clipboard.writeText(`Lihat "${c.title}" di\n${url}`);
			ui.toast('Link berhasil disalin!', 'success');
		} catch {
			ui.toast('Gagal menyalin link', 'error');
		}
	}

	// Shared link: ?categoryId=113 expands that category and scrolls to it.
	async function openShared() {
		const id = Number(page.url.searchParams.get('categoryId'));
		if (!id) return;
		if (!expanded.includes(id)) expanded = [...expanded, id];
		await tick();
		document.getElementById(`category-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	async function load() {
		error = null;
		const shown = categories !== null;
		try {
			categories = (await fetchVideoMenu()) ?? [];
		} catch (e) {
			console.error('Failed to load video categories', e);
			// With the cached menu on screen, keep it rather than replacing it with an error.
			if (!shown) error = 'Gagal memuat kategori video';
			return;
		}
		try {
			localStorage.setItem(CACHE_KEY, JSON.stringify(categories));
		} catch {
			// storage full or blocked: the menu just isn't cached
		}
		if (!shown) await openShared();
	}
	onMount(() => {
		if (categories) openShared();
		load();
	});
</script>

<Seo title="Video Dokumentasi" description="Video ceramah dan seminar Dharma Master Lu dengan subtitle bahasa Indonesia." path="/video" />

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<!-- Header -->
	<div class="shrink-0 bg-linear-to-r from-yellow-400 via-yellow-300 to-yellow-500 px-4 pt-6 pb-4 shadow-md dark:from-gray-800 dark:via-gray-700 dark:to-gray-800">
		<h1 class="mb-2 font-semibold text-black dark:text-white">Video Dokumentasi</h1>
		<div class="flex items-center rounded-lg bg-white px-4 py-3 dark:bg-gray-700">
			<IconSearch class="mr-2 h-5 w-5 text-black dark:text-gray-300" />
			<input
				bind:value={searchQuery}
				type="text"
				placeholder="Keyword"
				class="flex-1 bg-transparent text-gray-600 placeholder-gray-400 outline-none dark:text-white dark:placeholder-gray-500"
			/>
		</div>
	</div>

	<!-- Content -->
	<div class="flex-1 overflow-y-auto px-4 py-4">
		<div class="pb-4">
			<img {...imgAttrs(BANNER)} src={BANNER} alt="Gambar" class="h-auto w-full rounded-lg" loading="eager" fetchpriority="high" />
		</div>

		<p class="mb-6 text-lg text-gray-600 dark:text-gray-400">
			Mendengarkan acara rekaman Master Jun Honglu setiap hari bisa membuka kebijaksanaan, meningkatkan tingkat kesadaran,
			memperbaiki segala perilaku dan kebiasaan buruk, mengubah nasib dan mendapatkan banyak manfaat lainnya.
		</p>

		{#if error}
			<div class="py-4 text-center">
				<p class="text-red-600 dark:text-red-400">{error}</p>
				<button onclick={load} class="mt-3 rounded-lg bg-primary px-4 py-2 font-medium text-black">Coba lagi</button>
			</div>
		{:else if !categories}
			<div class="space-y-4">
				{#each [1, 2, 3] as i (i)}
					<div class="animate-pulse">
						<div class="mb-2 h-6 w-1/3 rounded bg-gray-200 dark:bg-gray-700"></div>
						<div class="h-4 w-1/4 rounded bg-gray-200 dark:bg-gray-700"></div>
					</div>
				{/each}
			</div>
		{:else}
			<div class="divide-y divide-gray-200 dark:divide-gray-700">
				{#each filtered as category (category.id)}
					{@const open = expanded.includes(category.id)}
					<div id="category-{category.id}" class="py-4">
						<div class="flex items-center justify-between">
							<button onclick={() => toggle(category.id)} aria-expanded={open} class="flex flex-1 items-center justify-between">
								<div class="text-left">
									<h2 class="text-base font-semibold text-black dark:text-white">{category.title}</h2>
									<p class="text-lg text-gray-500 dark:text-gray-400">{category.children.length} subkategori</p>
								</div>
								{#if open}
									<IconUp class="h-6 w-6 text-gray-400 dark:text-gray-500" />
								{:else}
									<IconDown class="h-6 w-6 text-gray-400 dark:text-gray-500" />
								{/if}
							</button>
							<button
								aria-label="Bagikan"
								onclick={() => share(category)}
								class="ml-2 rounded p-1 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700"
							>
								<IconShare class="h-6 w-6 text-black dark:text-white" />
							</button>
						</div>

						{#if open}
							<div class="mt-3 divide-y divide-gray-100 pl-4 dark:divide-gray-800">
								{#each category.children as sub (sub.id)}
									<a
										href="/video/{category.id}/{sub.id}?title={encodeURIComponent(sub.title)}"
										class="group block w-full rounded py-3 text-left transition-colors hover:bg-gray-100 active:bg-gray-200 dark:hover:bg-gray-800 dark:active:bg-gray-700"
									>
										<span
											class="text-lg text-gray-700 transition-colors group-hover:text-primary group-active:text-primary dark:text-gray-300 dark:group-hover:text-yellow-400 dark:group-active:text-yellow-400"
										>
											{sub.title}
										</span>
									</a>
								{/each}
							</div>
						{/if}
					</div>
				{/each}
			</div>
			{#if filtered.length === 0}
				<p class="py-8 text-center text-gray-500 dark:text-gray-400">{searchQuery.trim() ? 'Kategori tidak ditemukan' : 'Belum ada video'}</p>
			{/if}
		{/if}
	</div>
</div>
