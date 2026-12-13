<script lang="ts">
	// Port of the Nuxt pages/books/index.vue: categories of books with covers, filtered by title,
	// share a category (?categoryId= scrolls to it), scroll kept when coming back from a book.
	import { imgAttrs } from '#lib/img.js';
	import { goBack as appBack } from '#lib/stores/nav.svelte.js';
	import { onMount, tick } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { fetchBookCategories, type BookCategory } from '#lib/api/books.js';
	import { getScroll, saveScroll, shareOrCopy } from '#lib/utils/bookHtml.js';
	import IconBack from '~icons/mdi/arrow-left';
	import IconSearch from '~icons/mdi/magnify';
	import IconShare from '~icons/mdi/share-variant';
	import IconBook from '~icons/mdi/book-open-variant';
	import IconLoading from '~icons/mdi/loading';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const BANNER =
		'/img/buku-page-banner.a4c3e8b8.webp';

	// svelte-ignore state_referenced_locally
	let categories = $state<BookCategory[] | null>(data.categories?.map((c) => ({ ...c, book: c.book ?? [] })) ?? null);
	let failed = $state(false);
	let searchQuery = $state('');
	let container = $state<HTMLElement | null>(null);

	// Keep the filter when coming back (the Nuxt page was keep-alive).
	export const snapshot = { capture: () => searchQuery, restore: (v: string) => (searchQuery = v) };

	const filtered = $derived.by(() => {
		const list = categories ?? [];
		const q = searchQuery.trim().toLowerCase();
		if (!q) return list;
		return list
			.map((c) => ({ ...c, book: c.book.filter((b) => (b.title ?? '').toLowerCase().includes(q)) }))
			.filter((c) => c.book.length > 0);
	});

	async function load() {
		// The list from the build stays on screen while the fresh one loads (and if loading fails).
		const shown = !!categories?.length;
		if (!shown) categories = null;
		failed = false;
		try {
			categories = ((await fetchBookCategories()) ?? []).map((c) => ({ ...c, book: c.book ?? [] }));
		} catch (e) {
			console.error('Failed to load books', e);
			if (!shown) {
				failed = true;
				categories = [];
			}
		}
	}

	onMount(async () => {
		const shown = !!categories?.length;
		if (shown) {
			await tick();
			restoreScroll();
		}
		await load();
		if (!shown) {
			await tick();
			restoreScroll();
		}
	});

	function restoreScroll() {
		if (!container) return;
		const categoryId = page.url.searchParams.get('categoryId');
		if (categoryId) {
			const el = document.getElementById(`category-${categoryId}`);
			if (el) container.scrollTop = el.offsetTop - container.offsetTop - 16;
		} else {
			container.scrollTop = getScroll('books');
		}
	}

	beforeNavigate(() => saveScroll('books', container));

	const goBack = () => appBack('/');

	function shareCategory(category: BookCategory) {
		const url = `${location.origin}${location.pathname}?categoryId=${category.id}`;
		shareOrCopy({ title: 'Buku', text: `Buku - ${category.title}`, url }, `Lihat "${category.title}" di\n${url}`, () =>
			ui.toast('Link berhasil disalin!', 'success')
		);
	}
</script>

<Seo
	title="Buku"
	path="/books"
	description="Koleksi buku Master Lu Indonesia: Xin Ling Fa Men, Bai Hua Fo Fa, kisah nyata, dan buku lainnya untuk dibaca langsung."
/>

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<header class="shrink-0 bg-linear-to-r from-yellow-400 via-yellow-300 to-yellow-500 px-4 pt-4 pb-3 dark:from-gray-800 dark:via-gray-700 dark:to-gray-800">
		<div class="mb-3 flex items-center gap-4">
			<button aria-label="Kembali" onclick={goBack} class="flex items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconBack class="h-6 w-6 text-black dark:text-white" />
			</button>
			<h1 class="text-lg font-semibold text-black dark:text-white">Mau baca buku apa hari ini?</h1>
		</div>
		<label class="flex items-center rounded-lg bg-white px-4 py-3 dark:bg-gray-700">
			<IconSearch class="mr-2 h-5 w-5 text-gray-400" />
			<input
				bind:value={searchQuery}
				type="text"
				aria-label="Cari buku"
				placeholder="Keyword"
				class="flex-1 bg-transparent text-gray-600 placeholder-gray-500 outline-none dark:text-white dark:placeholder-gray-400"
			/>
		</label>
	</header>

	<div bind:this={container} class="flex-1 overflow-y-auto">
		<img {...imgAttrs(BANNER)} src={BANNER} alt="Banner buku" fetchpriority="high" class="h-48 w-full object-cover" loading="eager" />

		<div class="px-4 py-4">
			<p class="text-justify text-sm leading-relaxed text-gray-700 dark:text-gray-300">
				Membaca buku dapat membuka kebijaksanaan, meningkatkan tingkat kesadaran, memperbaiki segala perilaku dan kebiasaan buruk,
				mengubah nasib dan mendapatkan banyak manfaat lainnya.
			</p>
		</div>

		<div class="px-4 pb-6">
			{#if categories === null}
				<div class="flex justify-center py-12"><IconLoading class="h-8 w-8 animate-spin text-[#bf9638]" /></div>
			{:else}
				{#each filtered as category (category.id)}
					<section id="category-{category.id}" class="mb-6">
						<div class="mb-3 flex items-center justify-between border-b border-gray-300 pb-2 dark:border-gray-600">
							<h2 class="text-lg font-semibold text-black dark:text-white">{category.title}</h2>
							<button aria-label="Bagikan {category.title}" onclick={() => shareCategory(category)} class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
								<IconShare class="h-6 w-6 text-black dark:text-white" />
							</button>
						</div>
						<div class="grid grid-cols-3 gap-3">
							{#each category.book as book (book.id)}
								<a href="/books/{book.id}" class="group block">
									{#if book.url}
										<img {...imgAttrs(book.url)} src={book.url} alt={book.title ?? 'Buku'} loading="lazy" decoding="async" width="200" height="267" class="aspect-3/4 w-full rounded-xl object-cover" />
									{:else}
										<div class="flex aspect-3/4 w-full items-center justify-center rounded-xl border-2 border-gray-300 bg-white p-4 dark:border-gray-600 dark:bg-gray-800">
											<p class="line-clamp-6 text-center text-sm font-medium text-black group-active:text-primary dark:text-white dark:group-active:text-yellow-400">{book.title}</p>
										</div>
									{/if}
									<p class="mt-2 line-clamp-3 font-medium text-black group-hover:text-primary group-active:text-primary dark:text-white dark:group-hover:text-yellow-400">{book.title}</p>
								</a>
							{/each}
						</div>
					</section>
				{/each}

				{#if filtered.length === 0}
					<div class="flex flex-col items-center justify-center py-16">
						<div class="mb-4 flex h-32 w-32 items-center justify-center rounded-full border-2 border-gray-200 dark:border-gray-700">
							<IconBook class="h-16 w-16 text-gray-300 dark:text-gray-600" />
						</div>
						<p class="font-medium text-gray-500 dark:text-gray-400">{failed ? 'Gagal memuat buku' : 'Buku tidak ditemukan'}</p>
						{#if failed}
							<button onclick={load} class="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-black hover:bg-primary/90">Coba lagi</button>
						{/if}
					</div>
				{/if}
			{/if}
		</div>
	</div>
</div>
