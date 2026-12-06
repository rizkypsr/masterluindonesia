<script lang="ts">
	// Port of the Nuxt /shared/[token] page: someone's bookmarks through their share link (no login).
	import { page } from '$app/state';
	import { SvelteSet } from 'svelte/reactivity';
	import { ApiError, api } from '#lib/api/client.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import type { BookmarkNode } from '#lib/bookmarks.js';
	import Seo from '#lib/components/Seo.svelte';
	import BookmarkTree from '#lib/components/bookmark/BookmarkTree.svelte';
	import IconLoading from '~icons/mdi/loading';
	import IconAlert from '~icons/mdi/alert-circle-outline';
	import IconEmpty from '~icons/mdi/bookmark-outline';

	let bookmarks = $state<BookmarkNode[]>([]);
	let loading = $state(true);
	let error = $state('');
	const expanded = new SvelteSet<number>();

	async function load(token: string) {
		loading = true;
		error = '';
		expanded.clear();
		try {
			bookmarks = (await api<BookmarkNode[]>(`/bookmark/shared/${encodeURIComponent(token)}`, { auth: false })) ?? [];
		} catch (e) {
			error =
				e instanceof ApiError && e.status < 500
					? 'Link tidak ditemukan atau sudah kadaluarsa'
					: e instanceof ApiError
						? 'Gagal memuat bookmark'
						: 'Gagal memuat bookmark, periksa koneksi internet';
			ui.toast(error, 'error');
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		load(page.params.token ?? '');
	});
</script>

<Seo title="Bookmark Dibagikan" path="/shared/{page.params.token}" noindex />

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<div class="shrink-0 bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
		<div class="flex items-center justify-between">
			<h1 class="text-lg font-semibold text-black dark:text-white">Bookmark Dibagikan</h1>
		</div>
	</div>

	<div class="flex-1 overflow-y-auto px-4 py-4">
		{#if loading}
			<div class="flex justify-center py-12"><IconLoading class="h-8 w-8 animate-spin text-[#bf9638] dark:text-yellow-400" /></div>
		{:else if error}
			<div class="py-12 text-center text-gray-500 dark:text-gray-400">
				<IconAlert class="mx-auto mb-4 h-16 w-16 opacity-50" />
				<p>{error}</p>
			</div>
		{:else if bookmarks.length === 0}
			<div class="py-12 text-center text-gray-500 dark:text-gray-400">
				<IconEmpty class="mx-auto mb-4 h-16 w-16 opacity-50" />
				<p>Tidak ada bookmark</p>
			</div>
		{:else}
			<BookmarkTree items={bookmarks} {expanded} />
		{/if}
	</div>
</div>
