<script lang="ts">
	// Port of the Nuxt pages/article-history.vue: the signed-in user's reading history (video, audio,
	// book), searchable, 20 per page with "Muat lebih banyak", and the retention setting.
	import { goBack as appBack } from '#lib/stores/nav.svelte.js';
	import { onMount, tick } from 'svelte';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import Seo from '#lib/components/Seo.svelte';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import {
		HISTORY_PAGE_SIZE,
		deleteHistory,
		fetchHistory,
		readRetention,
		writeRetention,
		type HistoryItem,
		type HistoryLink
	} from '#lib/api/history.js';
	import IconBack from '~icons/mdi/arrow-left';
	import IconSearch from '~icons/mdi/magnify';
	import IconCog from '~icons/mdi/cog-outline';
	import IconClose from '~icons/mdi/close';
	import IconLoading from '~icons/mdi/loading';
	import IconHistory from '~icons/mdi/history';
	import IconVideo from '~icons/mdi/play-box-outline';
	import IconAudio from '~icons/mdi/file-document-outline';
	import IconBook from '~icons/mdi/book-open-page-variant-outline';
	import IconCheck from '~icons/mdi/check';

	let items = $state<HistoryItem[]>([]);
	let loading = $state(true);
	let loadingMore = $state(false);
	let currentPage = $state(1);
	let hasMore = $state(true);

	let searchMode = $state(false);
	let searchQuery = $state('');
	let searchInput = $state<HTMLInputElement | null>(null);

	let settingsOpen = $state(false);
	let retention = $state(1);
	const retentionOptions = [
		{ label: '1 Bulan', value: 1 },
		{ label: '3 Bulan', value: 3 },
		{ label: '6 Bulan', value: 6 },
		{ label: '1 Tahun', value: 12 },
		{ label: 'Selamanya (tidak pernah di hapus)', value: 0 },
		{ label: 'Hapus semua saat buka aplikasi', value: 100 }
	];

	onMount(async () => {
		if (!auth.isAuthenticated) {
			ui.toast('Anda harus login untuk mengakses halaman ini', 'error');
			goto('/lainnya', { replaceState: true });
			return;
		}
		retention = readRetention();
		// "Hapus semua saat buka aplikasi": wipe before listing.
		if (retention === 100) await deleteHistory(100).catch((e) => console.error('Failed to delete history:', e));
		await load();
	});

	// Only the latest request may write the list: a slow search answer must not land after
	// the user cleared or closed the search.
	let requestId = 0;

	async function load(page = 1, search?: string) {
		const id = ++requestId;
		loading = page === 1;
		loadingMore = page > 1;
		try {
			const data = await fetchHistory(page, search);
			if (id !== requestId) return;
			items = page === 1 ? data : [...items, ...data];
			hasMore = data.length >= HISTORY_PAGE_SIZE;
			currentPage = page;
		} catch (e) {
			if (id !== requestId) return;
			console.error('Failed to load history', e);
			ui.toast('Gagal memuat riwayat', 'error');
		} finally {
			if (id === requestId) {
				loading = false;
				loadingMore = false;
			}
		}
	}

	function loadMore() {
		if (loadingMore || !hasMore) return;
		load(currentPage + 1, searchQuery.trim() || undefined);
	}

	async function openSearch() {
		searchMode = true;
		searchQuery = '';
		await tick();
		searchInput?.focus();
	}

	function closeSearch() {
		searchMode = false;
		searchQuery = '';
		load();
	}

	function performSearch() {
		load(1, searchQuery.trim() || undefined);
	}

	function clearSearch() {
		searchQuery = '';
		performSearch();
		searchInput?.focus();
	}

	const goBack = () => appBack('/');

	const icons = { 1: IconVideo, 2: IconAudio, 3: IconBook } as const;
	const iconFor = (type: number) => icons[type as keyof typeof icons] ?? IconHistory;

	function timeAgo(iso: string) {
		const diff = Date.now() - new Date(iso).getTime();
		const mins = Math.floor(diff / 60000);
		const hours = Math.floor(diff / 3600000);
		const days = Math.floor(diff / 86400000);
		if (mins < 1) return 'Baru saja';
		if (mins < 60) return `${mins} menit yang lalu`;
		if (hours < 24) return `${hours} jam yang lalu`;
		if (days < 7) return `${days} hari yang lalu`;
		if (days < 30) return `${Math.floor(days / 7)} minggu yang lalu`;
		return `${Math.floor(days / 30)} bulan yang lalu`;
	}

	/** Where a row leads, as in the Nuxt page (Audio v1 is not rebuilt yet: that route shows "segera hadir"). */
	function hrefFor(item: HistoryItem): string | null {
		let link: HistoryLink;
		try {
			link = JSON.parse(item.data);
		} catch {
			return null;
		}
		const title = encodeURIComponent(item.title);
		if (item.type === 1 && link.videoId) return `/video/play/sub/${link.videoId}?title=${title}`;
		if (item.type === 1 && link.video_category_id) return `/video/play/${link.video_category_id}?title=${title}`;
		if (item.type === 2 && link.audioId) {
			const sub = link.subtitleId ? `&subtitle_id=${link.subtitleId}` : '';
			return `/audio/detail?audio_id=${link.audioId}${sub}&title=${title}`;
		}
		if (item.type === 3 && link.book_id) {
			if (link.contentId) return `/book/${link.contentId}${link.page ? `?page=${link.page}` : ''}`;
			return `/books/${link.book_id}`;
		}
		return null;
	}

	function open(item: HistoryItem) {
		const href = hrefFor(item);
		if (href) goto(href);
	}

	function selectRetention(value: number) {
		retention = value;
		writeRetention(value);
		settingsOpen = false;
		ui.toast('Pengaturan disimpan', 'success');
	}
</script>

<Seo title="Riwayat Artikel" path="/article-history" />

<svelte:window onkeydown={(e) => settingsOpen && e.key === 'Escape' && (settingsOpen = false)} />

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	{#if !searchMode}
		<header class="shrink-0 bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-3">
					<button aria-label="Kembali" onclick={goBack} class="flex items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
						<IconBack class="h-6 w-6 text-black dark:text-white" />
					</button>
					<h1 class="text-lg font-semibold text-black dark:text-white">Riwayat Artikel</h1>
				</div>
				<div class="flex gap-2">
					<button aria-label="Cari" onclick={openSearch} class="flex items-center justify-center p-1">
						<IconSearch class="h-6 w-6 text-black dark:text-white" />
					</button>
					<button aria-label="Pengaturan" onclick={() => (settingsOpen = true)} class="flex items-center justify-center p-1">
						<IconCog class="h-6 w-6 text-black dark:text-white" />
					</button>
				</div>
			</div>
		</header>
	{:else}
		<header class="shrink-0 bg-white px-4 py-4 shadow-md dark:bg-gray-800">
			<div class="flex items-center gap-3">
				<button aria-label="Tutup pencarian" onclick={closeSearch} class="p-1">
					<IconBack class="h-6 w-6 text-black dark:text-white" />
				</button>
				<input
					bind:this={searchInput}
					bind:value={searchQuery}
					type="text"
					aria-label="Cari riwayat"
					placeholder="Cari riwayat..."
					onkeyup={(e) => e.key === 'Enter' && performSearch()}
					class="flex-1 bg-transparent text-black placeholder-gray-400 focus:outline-none dark:text-white dark:placeholder-gray-500"
				/>
				{#if searchQuery}
					<button aria-label="Hapus kata kunci" onclick={clearSearch} class="p-1">
						<IconClose class="h-5 w-5 text-gray-500 dark:text-gray-400" />
					</button>
				{/if}
			</div>
		</header>
	{/if}

	<div class="flex-1 overflow-y-auto px-4 py-4">
		{#if loading}
			<div class="flex justify-center py-12">
				<IconLoading class="h-8 w-8 animate-spin text-[#bf9638] dark:text-yellow-400" />
			</div>
		{:else if items.length === 0}
			<div class="py-12 text-center text-gray-500 dark:text-gray-400">
				<IconHistory class="mx-auto mb-4 h-16 w-16 opacity-50" />
				<p>Belum ada riwayat artikel</p>
			</div>
		{:else}
			<div class="space-y-1">
				{#each items as item (item.id)}
					{@const Icon = iconFor(item.type)}
					<button
						type="button"
						onclick={() => open(item)}
						class="flex w-full items-start gap-3 rounded-lg border-b border-gray-100 p-3 text-left hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
					>
						<Icon class="mt-0.5 h-6 w-6 shrink-0 text-[#bf9638] dark:text-yellow-400" />
						<div class="min-w-0 flex-1">
							<p class="leading-snug text-black dark:text-white">{item.title}</p>
							<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">{timeAgo(item.created_at)}</p>
						</div>
					</button>
				{/each}

				{#if hasMore}
					<div class="flex justify-center py-4">
						<button onclick={loadMore} disabled={loadingMore} class="px-4 py-2 font-medium text-[#8f6d1e] dark:text-yellow-400">
							{#if loadingMore}
								<IconLoading class="h-5 w-5 animate-spin" />
							{:else}
								<span>Muat lebih banyak</span>
							{/if}
						</button>
					</div>
				{/if}
			</div>
		{/if}
	</div>
</div>

{#if settingsOpen}
	<div class="fixed inset-0 z-50">
		<button aria-label="Tutup" class="absolute inset-0 bg-gray-900/75" transition:fade={{ duration: 150 }} onclick={() => (settingsOpen = false)}></button>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="retention-title"
			class="absolute top-1/2 left-1/2 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg shadow-lg"
			transition:fade={{ duration: 150 }}
		>
			<div class="rounded-t-2xl bg-white dark:bg-gray-800">
				<div class="border-b border-gray-200 px-6 py-4 dark:border-gray-700">
					<h3 id="retention-title" class="text-lg font-semibold text-black dark:text-white">Waktu simpan riwayat</h3>
				</div>
				<div class="py-2">
					{#each retentionOptions as option (option.value)}
						<button onclick={() => selectRetention(option.value)} class="flex w-full items-center justify-between px-6 py-4 text-left hover:bg-gray-100 dark:hover:bg-gray-700">
							<span class="text-black dark:text-white">{option.label}</span>
							{#if retention === option.value}<IconCheck class="h-5 w-5 text-black dark:text-white" />{/if}
						</button>
					{/each}
				</div>
			</div>
		</div>
	</div>
{/if}
