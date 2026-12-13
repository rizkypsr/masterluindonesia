<script lang="ts" module>
	import type { MediaItem } from '#lib/api/home.js';
	import type { Book } from '#lib/api/books.js';

	// Fetched once per session (Nuxt cached it with useAsyncData), kept across tab switches and navigation.
	let cache: { media: MediaItem[]; books: Book[] } | null = null;
</script>

<script lang="ts">
	// Nuxt TabTerbaru: carousel, Koleksi Buku, then Ensiklopedia / Topik / Kumpulan Tanya Jawab (agenda, bookmark publik and contact are left out for now).
	import { onMount } from 'svelte';
	import { fetchHomeMedia, fetchLatestBooks } from '#lib/api/home.js';
	import Carousel from './Carousel.svelte';
	import HomeTopics from './HomeTopics.svelte';
	import HomeAbout from './HomeAbout.svelte';
	import IconSpinner from '~icons/svg-spinners/ring-resize';

	/** `initial`: what was fetched at build time (prerendered page), shown until the fresh list arrives. */
	let { initial = null }: { initial?: { media: MediaItem[]; books: Book[] } | null } = $props();

	// svelte-ignore state_referenced_locally
	let data = $state(cache ?? initial);
	let failed = $state(false);

	async function load() {
		failed = false;
		const [media, books] = await Promise.allSettled([fetchHomeMedia(), fetchLatestBooks()]);
		if (media.status === 'rejected' && books.status === 'rejected') {
			failed = !data;
			return;
		}
		data = cache = {
			media: media.status === 'fulfilled' ? media.value : (data?.media ?? []),
			books: books.status === 'fulfilled' ? books.value : (data?.books ?? [])
		};
	}

	onMount(() => {
		if (!cache) load();
	});
</script>

{#if failed}
	<div class="flex min-h-100 flex-col items-center justify-center gap-4 px-4 text-center">
		<p class="text-red-500 dark:text-red-400">Gagal memuat data</p>
		<button onclick={load} class="rounded-lg border border-primary px-4 py-2 font-medium text-black dark:text-white">Coba lagi</button>
	</div>
{:else if !data}
	<div class="flex min-h-100 items-center justify-center py-6">
		<IconSpinner class="h-12 w-12 text-primary dark:text-yellow-500" />
	</div>
{:else}
	<div class="py-6">
		{#if data.media.length > 0}
			<Carousel items={data.media} basis="80%" gap={16} loop autoplay={3000}>
				{#snippet slide(item)}
					<img src={item.url} alt={item.name} width="600" height="160" fetchpriority="high" class="h-40 w-full rounded-xl object-cover" />
				{/snippet}
			</Carousel>
		{/if}

		<div class="mt-6 px-4">
			<div class="mb-4 flex items-center justify-between">
				<h2 class="text-[21px] font-semibold text-black dark:text-white">Koleksi Buku</h2>
				<a href="/books" class="font-medium text-[#8f6d1e] dark:text-yellow-400">Lihat semua</a>
			</div>
			<div class="custom-scrollbar flex gap-3 overflow-x-auto pb-3">
				{#each data.books as book (book.id)}
					<a href="/books/{book.id}" class="w-28 shrink-0">
						{#if book.url}
							<img src={book.url} alt={book.title ?? 'Buku'} loading="lazy" decoding="async" width="112" height="160" class="h-40 w-28 rounded-xl object-cover" />
						{:else}
							<div class="flex h-40 w-28 items-center justify-center rounded-xl border-2 border-gray-300 bg-white p-2 dark:border-gray-600 dark:bg-gray-800">
								<p class="line-clamp-6 text-center text-sm font-medium text-black dark:text-white">{book.title}</p>
							</div>
						{/if}
						<p class="mt-2 line-clamp-2 text-lg font-medium text-black dark:text-white">{book.title}</p>
					</a>
				{/each}
			</div>
		</div>

		<HomeTopics />
	</div>
{/if}
<HomeAbout />

<style>
	.custom-scrollbar {
		scrollbar-width: thin;
		scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
	}
	.custom-scrollbar::-webkit-scrollbar {
		height: 6px;
	}
	.custom-scrollbar::-webkit-scrollbar-thumb {
		background: rgba(0, 0, 0, 0.2);
		border-radius: 10px;
	}
</style>
