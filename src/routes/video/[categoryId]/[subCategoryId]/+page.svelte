<script lang="ts">
	// Same design as the Nuxt app's /video/[categoryId]/[subCategoryId], on the Rust video API.
	// Both search boxes use the search v2 video endpoint (titles + subtitles of every video; see searchVideos).
	import { goBack as appBack } from '#lib/stores/nav.svelte.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import Seo from '#lib/components/Seo.svelte';
	import FabZoom from '#lib/components/FabZoom.svelte';
	import FindInPage from '#lib/components/FindInPage.svelte';
	import { fetchVideoCategory, searchVideos } from '#lib/api/video.js';
	import { ApiError } from '#lib/api/client.js';
	import { speak as speakText, stopSpeech } from '#lib/utils/speech.js';
	import VideoSearchResultCard from '#lib/components/video/VideoSearchResultCard.svelte';
	import { ui } from '#lib/stores/ui.svelte.js';
	import type { VideoCategoryDetail, VideoGroup, VideoSearchItem } from '#lib/types/video.js';
	import IconSpinner from '~icons/mdi/autorenew';
	import IconBack from '~icons/mdi/arrow-left';
	import IconShare from '~icons/mdi/share-variant';
	import IconSearch from '~icons/mdi/magnify';
	import IconClose from '~icons/mdi/close';
	import IconDots from '~icons/mdi/dots-vertical';

	const subId = $derived(page.params.subCategoryId ?? '');

	let data = $state<VideoCategoryDetail | null>(null);
	let error = $state<string | null>(null);
	let notFound = $state(false);
	let contentEl = $state<HTMLElement | null>(null);
	let fontSize = $state(18);
	let fabOpen = $state(false);
	let showMenu = $state(false);
	let showFind = $state(false);

	// Global search (whole page) and per-group search, as the old page kept them.
	let globalQuery = $state('');
	let searchedKeyword = $state('');
	let hasGlobalSearched = $state(false);
	let isSearching = $state(false);
	let searchFailed = $state(false);
	let searchReq = 0;
	let searchResults = $state<VideoSearchItem[]>([]);
	let groupSearchOpen = $state<Record<number, boolean>>({});
	let groupQuery = $state<Record<number, string>>({});
	let groupResults = $state<Record<number, VideoSearchItem[]>>({});
	let groupLoading = $state<Record<number, boolean>>({});
	let groupFailed = $state<Record<number, boolean>>({});
	const groupReq: Record<number, number> = {};
	let expanded = $state(new Set<string>());
	let speakingKey = $state<string | null>(null);

	const pageTitle = $derived(page.url.searchParams.get('title') || data?.category.title || 'Video');

	/** A group's videos as the old page listed them: its sub-groups. The group's own video is listed
	 *  only when it has no sub-groups (the old page never showed it, which left such groups empty). */
	// `id` is the group id: /video/play/{groupId} like the old app (shared links keep working).
	const items = (g: VideoGroup) =>
		g.children.length
			? g.children.map((c) => ({ key: `c${c.id}`, id: c.id, title: c.title || c.video.title || 'Video' }))
			: g.video
				? [{ key: `g${g.id}`, id: g.id, title: g.video.title || g.title || 'Video' }]
				: [];

	const itemKey = (i: VideoSearchItem, scope: string) => `${scope}-${i.type}-${i.header_id}-${i.id}-${i.timestamp || ''}`;
	function toggleExpand(k: string) {
		const next = new Set(expanded);
		if (next.has(k)) next.delete(k);
		else next.add(k);
		expanded = next;
	}

	async function handleGlobalSearch() {
		if (!globalQuery.trim()) return;
		searchedKeyword = globalQuery.trim();
		hasGlobalSearched = true;
		isSearching = true;
		searchFailed = false;
		searchResults = [];
		const req = ++searchReq;
		try {
			const found = await searchVideos(searchedKeyword, { section: subId });
			if (req === searchReq) searchResults = found;
		} catch (e) {
			console.error('Search failed:', e);
			if (req === searchReq) searchFailed = true;
		} finally {
			if (req === searchReq) isSearching = false;
		}
	}

	function clearGlobalSearch() {
		searchReq++;
		isSearching = false;
		searchFailed = false;
		globalQuery = '';
		searchedKeyword = '';
		hasGlobalSearched = false;
		searchResults = [];
		expanded = new Set();
	}

	async function handleGroupSearch(groupId: number) {
		const q = groupQuery[groupId]?.trim();
		const req = (groupReq[groupId] = (groupReq[groupId] ?? 0) + 1);
		groupFailed[groupId] = false;
		groupResults[groupId] = [];
		if (!q) {
			groupLoading[groupId] = false;
			return;
		}
		groupLoading[groupId] = true;
		try {
			const g = data?.groups.find((x) => x.id === groupId);
			const videos = [...new Set([g?.video?.id, ...(g?.children ?? []).map((c) => c.video?.id)].filter((id): id is number => id != null))];
			const found = videos.length ? await searchVideos(q, { videos }) : [];
			if (req === groupReq[groupId]) groupResults[groupId] = found;
		} catch (e) {
			console.error('Sub-category search failed:', e);
			if (req === groupReq[groupId]) groupFailed[groupId] = true;
		} finally {
			if (req === groupReq[groupId]) groupLoading[groupId] = false;
		}
	}

	function openGroupSearch(groupId: number) {
		for (const id of Object.keys(groupSearchOpen).map(Number)) if (id !== groupId && groupSearchOpen[id]) closeGroupSearch(id);
		groupSearchOpen[groupId] = true;
		groupQuery[groupId] = '';
		groupResults[groupId] = [];
	}

	function closeGroupSearch(groupId: number) {
		groupReq[groupId] = (groupReq[groupId] ?? 0) + 1;
		groupLoading[groupId] = false;
		groupFailed[groupId] = false;
		groupSearchOpen[groupId] = false;
		groupQuery[groupId] = '';
		groupResults[groupId] = [];
	}

	const openResult = (i: VideoSearchItem) =>
		goto(`/video/play/sub/${i.header_id}?title=${encodeURIComponent(i.title || '')}${i.timestamp ? `&t=${i.timestamp}` : ''}`);

	function speak(i: VideoSearchItem, k: string) {
		if (speakingKey === k) {
			stopSpeech();
			speakingKey = null;
			return;
		}
		const text = i.full_detail
			.replace(/<br\s*\/?>/gi, '\n')
			.replace(/<\/p>/gi, '\n')
			.replace(/<[^>]*>/g, '')
			.replace(/&nbsp;/g, ' ')
			.replace(/\n{3,}/g, '\n\n')
			.trim();
		speakText(text, {
			onstart: () => (speakingKey = k),
			onend: () => speakingKey === k && (speakingKey = null),
			onerror: (err) => {
				if (speakingKey === k) speakingKey = null;
				ui.toast(err === 'unsupported' ? 'Perangkat tidak mendukung suara' : 'Gagal memutar suara', 'error');
			}
		});
	}

	async function load(id: string) {
		data = null;
		error = null;
		notFound = false;
		try {
			const d = await fetchVideoCategory(id);
			if (id !== subId) return;
			data = d;
		} catch (e) {
			console.error('Failed to load video category', e);
			if (id !== subId) return;
			notFound = e instanceof ApiError && e.status === 404;
			error = notFound ? 'Kategori video tidak ditemukan' : 'Gagal memuat video';
			return;
		}
		// Shared link to one group: ?groupId=35
		const groupId = page.url.searchParams.get('groupId');
		if (groupId) {
			await tick();
			const el = document.getElementById(`group-${groupId}`);
			if (el && contentEl) contentEl.scrollTop = el.offsetTop - contentEl.offsetTop - 16;
		}
	}
	$effect(() => {
		load(subId);
	});

	async function share(url: string, title: string, text?: string) {
		if (navigator.share) {
			await navigator.share({ title, text, url }).catch(() => {});
			return;
		}
		try {
			await navigator.clipboard.writeText(text ? `${text}\n${url}` : url);
			ui.toast('Link berhasil disalin!', 'success');
		} catch {
			ui.toast('Gagal menyalin link', 'error');
		}
	}
	const baseUrl = () => `${location.origin}${location.pathname}?title=${encodeURIComponent(pageTitle)}`;
	const shareContent = () => share(baseUrl(), pageTitle);
	const shareGroup = (g: VideoGroup) => share(`${baseUrl()}&groupId=${g.id}`, 'Video', `${pageTitle} - ${g.title ?? ''}`);

	const play = (id: number, title: string) => goto(`/video/play/${id}?title=${encodeURIComponent(title)}`);

	const goBack = () => appBack(`/video?categoryId=${page.params.categoryId}`);

	const itemClass =
		'relative block w-full rounded py-2 text-left transition-colors hover:bg-gray-100 active:scale-95 active:bg-gray-200 dark:hover:bg-gray-800 dark:active:bg-gray-700';
	const itemText =
		'text-gray-700 transition-colors hover:text-primary active:text-primary dark:text-gray-300 dark:hover:text-yellow-400 dark:active:text-yellow-400';
</script>

<Seo
	title={pageTitle}
	description={data ? `Video ${data.category.parent ? `${data.category.parent.title} ` : ''}${data.category.title} Master Lu dengan subtitle bahasa Indonesia.` : ''}
	path="/video/{page.params.categoryId}/{subId}"
/>

<div class="relative flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
	<!-- Header -->
	<div class="flex shrink-0 items-center gap-3 bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
		<button aria-label="Kembali" onclick={goBack} class="p-1">
			<IconBack class="h-6 w-6 text-black dark:text-white" />
		</button>
		<h1 class="flex-1 text-lg font-semibold text-black dark:text-white">{pageTitle}</h1>
		<button aria-label="Bagikan" onclick={shareContent} class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
			<IconShare class="h-6 w-6 text-black dark:text-white" />
		</button>
		<div class="relative">
			<button aria-label="Menu" onclick={() => (showMenu = !showMenu)} class="p-1">
				<IconDots class="h-6 w-6 text-black dark:text-white" />
			</button>
			{#if showMenu}
				<div class="absolute right-0 z-20 mt-2 w-48 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
					<button
						onclick={() => ((showMenu = false), (showFind = true))}
						class="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-black hover:bg-gray-50 dark:text-white dark:hover:bg-gray-700"
					>
						<IconSearch class="h-5 w-5" />
						<span>Cari di Halaman</span>
					</button>
				</div>
			{/if}
		</div>
	</div>

	<FindInPage bind:isOpen={showFind} targetSelector="#video-content" />

	<!-- Search Input -->
	<div class="shrink-0 bg-white px-4 py-4 dark:bg-gray-800">
		<div class="flex items-center gap-2 rounded-md bg-white px-3 py-2 ring-1 ring-gray-300 focus-within:ring-2 focus-within:ring-primary dark:bg-gray-900 dark:ring-gray-700">
			<input
				bind:value={globalQuery}
				onkeyup={(e) => e.key === 'Enter' && handleGlobalSearch()}
				placeholder="Cari dalam video ini..."
				class="min-w-0 flex-1 bg-transparent text-black outline-none placeholder:text-gray-400 dark:text-white"
			/>
			{#if globalQuery.trim()}
				<button onclick={handleGlobalSearch} class="rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-black hover:bg-primary/90">Cari</button>
			{/if}
		</div>
	</div>

	<!-- Content -->
	<div id="video-content" bind:this={contentEl} class="flex-1 overflow-y-auto p-4">
		{#if hasGlobalSearched}
			<div class="mb-4 flex items-center justify-between">
				<p class="text-sm tracking-wide text-gray-400 uppercase dark:text-gray-500">HASIL PENCARIAN "{searchedKeyword}"</p>
				<button onclick={clearGlobalSearch} class="text-sm text-black hover:underline dark:text-primary">Kembali</button>
			</div>
			{#if isSearching}
				<div class="flex justify-center py-8"><IconSpinner class="h-8 w-8 animate-spin text-gray-500 dark:text-gray-400" /></div>
			{:else if searchResults.length > 0}
				<div class="space-y-4">
					{#each searchResults as item, n (`${n}-${itemKey(item, 'g')}`)}
						{@const k = `${n}-${itemKey(item, 'g')}`}
						<VideoSearchResultCard
							{item}
							isExpanded={expanded.has(k)}
							{fontSize}
							isSpeaking={speakingKey === k}
							searchKeyword={searchedKeyword}
							ontoggle={() => toggleExpand(k)}
							onnavigate={() => openResult(item)}
							onspeak={() => speak(item, k)}
						/>
					{/each}
				</div>
			{:else if searchFailed}
				<div class="py-8 text-center">
					<p class="text-gray-500 dark:text-gray-400">Pencarian gagal</p>
					<button onclick={handleGlobalSearch} class="mt-3 rounded-lg bg-primary px-4 py-2 font-medium text-black">Coba lagi</button>
				</div>
			{:else}
				<div class="py-8 text-center"><p class="text-gray-500 dark:text-gray-400">Tidak ada hasil ditemukan</p></div>
			{/if}
		{:else if error}
			<div class="py-8 text-center">
				<p class="text-red-600 dark:text-red-400">{error}</p>
				{#if !notFound}
					<button onclick={() => load(subId)} class="mt-3 rounded-lg bg-primary px-4 py-2 font-medium text-black">Coba lagi</button>
				{/if}
			</div>
		{:else if !data}
			<div class="space-y-6">
				{#each [1, 2, 3] as i (i)}
					<div class="animate-pulse">
						<div class="mb-3 h-5 w-1/2 rounded bg-gray-200 dark:bg-gray-700"></div>
						<div class="space-y-2 pl-4">
							<div class="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-700"></div>
							<div class="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-700"></div>
						</div>
					</div>
				{/each}
			</div>
		{:else}
			{#if data.groups.length === 0}
				<p class="py-8 text-center text-gray-500 dark:text-gray-400">Belum ada video</p>
			{/if}
			{#each data.groups as group (group.id)}
				{@const all = items(group)}
				{@const gq = groupQuery[group.id] ?? ''}
				{@const gr = groupResults[group.id] ?? []}
				<div id="group-{group.id}" class="mb-4 border-b border-gray-400 pb-2 dark:border-gray-600">
					{#if !groupSearchOpen[group.id]}
						<div class="mb-3 flex items-center justify-between">
							<h2 class="font-semibold text-black dark:text-white" style="font-size: {fontSize + 4}px">{group.title}</h2>
							<div class="flex items-center gap-2">
								<button aria-label="Bagikan" onclick={() => shareGroup(group)} class="rounded p-1 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700">
									<IconShare class="h-6 w-6 text-black dark:text-white" />
								</button>
								<button aria-label="Cari dalam kategori ini" onclick={() => openGroupSearch(group.id)} class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
									<IconSearch class="h-6 w-6 text-black dark:text-white" />
								</button>
							</div>
						</div>
					{:else}
						<div class="mb-3 flex items-center gap-3">
							<!-- svelte-ignore a11y_autofocus -->
							<input
								bind:value={groupQuery[group.id]}
								type="text"
								placeholder="Cari dalam kategori ini..."
								autofocus
								onkeyup={(e) => e.key === 'Enter' && handleGroupSearch(group.id)}
								class="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2 text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-white"
							/>
							{#if gq.trim()}
								<button onclick={() => handleGroupSearch(group.id)} class="rounded bg-primary px-3 py-2 text-sm font-medium text-black hover:bg-primary/90">Cari</button>
							{/if}
							<button aria-label="Tutup pencarian" onclick={() => closeGroupSearch(group.id)} class="p-1">
								<IconClose class="h-6 w-6 text-black dark:text-white" />
							</button>
						</div>
					{/if}

					<!-- Group search results (the old page showed "no results" as soon as a keyword was typed) -->
					{#if groupSearchOpen[group.id] && (groupLoading[group.id] || gr.length > 0 || groupFailed[group.id] || (gq.trim() && gr.length === 0))}
						{#if groupLoading[group.id]}
							<div class="flex justify-center py-8"><IconSpinner class="h-8 w-8 animate-spin text-gray-500 dark:text-gray-400" /></div>
						{:else if groupFailed[group.id]}
							<div class="py-8 text-center">
								<p class="text-gray-500 dark:text-gray-400">Pencarian gagal</p>
								<button onclick={() => handleGroupSearch(group.id)} class="mt-3 rounded-lg bg-primary px-4 py-2 font-medium text-black">Coba lagi</button>
							</div>
						{:else if gr.length > 0}
							<div class="mb-4 space-y-4">
								{#each gr as item, n (`${n}-${itemKey(item, `s${group.id}`)}`)}
									{@const k = `${n}-${itemKey(item, `s${group.id}`)}`}
									<VideoSearchResultCard
										{item}
										isExpanded={expanded.has(k)}
										{fontSize}
										isSpeaking={speakingKey === k}
										searchKeyword={gq}
										ontoggle={() => toggleExpand(k)}
										onnavigate={() => openResult(item)}
										onspeak={() => speak(item, k)}
									/>
								{/each}
							</div>
						{:else}
							<div class="py-8 text-center"><p class="text-gray-500 dark:text-gray-400">Tidak ada hasil ditemukan</p></div>
						{/if}
					{/if}

					<!-- Video items (when not searching, or when the search has no results) -->
					{#if !groupSearchOpen[group.id] || !gr.length}
						<div class="space-y-2">
							{#each items(group) as v (v.key)}
								<button onclick={() => play(v.id, v.title)} class={itemClass}>
									<span class={itemText} style="font-size: {fontSize}px">{v.title}</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			{/each}
		{/if}
	</div>

	<FabZoom
		bind:isOpen={fabOpen}
		class="absolute right-4 bottom-4 z-10"
		onzoomin={() => (fontSize = Math.min(fontSize + 2, 28))}
		onzoomout={() => (fontSize = Math.max(fontSize - 2, 12))}
		onscrolltop={() => contentEl?.scrollTo({ top: 0, behavior: 'smooth' })}
	/>
</div>
