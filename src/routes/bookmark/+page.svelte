<script lang="ts" module>
	import { SvelteSet } from 'svelte/reactivity';
	// The Nuxt page was kept alive: open folders and the search survive leaving and coming back.
	const expanded = new SvelteSet<number>();
	const saved = { searchMode: false, query: '', param: '' };
</script>

<script lang="ts">
	// Port of the Nuxt /bookmark page: the signed-in user's bookmarks, search and share link.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { api, request } from '#lib/api/client.js';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { bookmarkError } from '#lib/stores/bookmark.svelte.js';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { btn, type BookmarkNode } from '#lib/bookmarks.js';
	import Seo from '#lib/components/Seo.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import BookmarkTree from '#lib/components/bookmark/BookmarkTree.svelte';
	import IconBack from '~icons/mdi/arrow-left';
	import IconShare from '~icons/mdi/share-variant';
	import IconSearch from '~icons/mdi/magnify';
	import IconEdit from '~icons/mdi/square-edit-outline';
	import IconClose from '~icons/mdi/close';
	import IconLoading from '~icons/mdi/loading';
	import IconEmpty from '~icons/mdi/bookmark-outline';
	import IconCopy from '~icons/mdi/content-copy';

	interface ShareLink {
		share_token: string;
		created_at: string;
		expires_at: string | null;
		is_active: boolean;
		access_count: number;
	}

	let bookmarks = $state<BookmarkNode[]>([]);
	let loading = $state(true);
	let failed = $state<string | null>(null);
	let searchMode = $state(saved.searchMode);
	let query = $state(saved.query);
	let param = $state(saved.param);
	$effect(() => {
		saved.searchMode = searchMode;
		saved.query = query;
		saved.param = param;
	});

	let shareOpen = $state(false);
	let share = $state<ShareLink | null>(null);
	let creating = $state(false);
	let deleting = $state(false);
	const shareUrl = $derived(share ? `${location.origin}/shared/${share.share_token}` : '');
	const date = (iso: string) => new Date(iso).toLocaleDateString('id-ID');

	let seq = 0;
	async function load() {
		const mine = ++seq;
		loading = true;
		failed = null;
		try {
			const data = await api<BookmarkNode[]>('/bookmark', { query: { search: param || undefined } });
			if (mine === seq) bookmarks = data ?? [];
		} catch (e) {
			console.error('Failed to load bookmarks', e);
			if (mine === seq) failed = bookmarkError(e, 'memuat bookmark');
		} finally {
			if (mine === seq) loading = false;
		}
	}

	async function loadShare() {
		try {
			share = await api<ShareLink>('/bookmark/share');
		} catch {
			// 404 when there is no active link
			share = null;
		}
	}

	onMount(() => {
		if (!auth.isAuthenticated) {
			ui.toast('Anda harus login untuk mengakses halaman ini', 'error');
			goto('/lainnya', { replaceState: true });
			return;
		}
		load();
		loadShare();
	});

	function openSearch() {
		searchMode = true;
		query = '';
	}
	function closeSearch() {
		searchMode = false;
		query = '';
		if (param) {
			param = '';
			load();
		}
	}
	function search() {
		const q = query.trim();
		if (q === param) return;
		param = q;
		load();
	}

	async function createShare() {
		if (creating) return;
		creating = true;
		try {
			const res = await request<{ message: string; data: ShareLink }>('/bookmark/share', { method: 'POST', body: {} });
			share = res.data;
			ui.toast(res.message, 'success');
		} catch (e) {
			ui.toast(bookmarkError(e, 'membuat link share'), 'error');
		} finally {
			creating = false;
		}
	}

	async function copyShare() {
		try {
			await navigator.clipboard.writeText(shareUrl);
			ui.toast('Link berhasil disalin', 'success');
		} catch {
			ui.toast('Gagal menyalin link', 'error');
		}
	}

	async function deactivateShare() {
		if (deleting) return;
		deleting = true;
		try {
			const res = await request<{ message: string }>('/bookmark/share', { method: 'DELETE' });
			share = null;
			ui.toast(res.message, 'success');
		} catch (e) {
			ui.toast(bookmarkError(e, 'menonaktifkan link share'), 'error');
		} finally {
			deleting = false;
		}
	}

	const headBtn = 'flex cursor-pointer items-center justify-center p-1';
</script>

<Seo title="Bookmark" path="/bookmark" noindex />

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	{#if !searchMode}
		<div class="shrink-0 bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-3">
					<button aria-label="Kembali" onclick={() => goBack('/')} class="flex cursor-pointer items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
						<IconBack class="h-6 w-6 text-black dark:text-white" />
					</button>
					<h1 class="text-lg font-semibold text-black dark:text-white">Bookmark</h1>
				</div>
				<div class="flex gap-2">
					<button aria-label="Bagikan bookmark" onclick={() => (shareOpen = true)} class={headBtn}><IconShare class="h-6 w-6 text-black dark:text-white" /></button>
					<button aria-label="Cari bookmark" onclick={openSearch} class={headBtn}><IconSearch class="h-6 w-6 text-black dark:text-white" /></button>
					<a aria-label="Kelola bookmark" href="/bookmark-manager" class={headBtn}><IconEdit class="h-6 w-6 text-black dark:text-white" /></a>
				</div>
			</div>
		</div>
	{:else}
		<div class="shrink-0 bg-white px-4 py-4 shadow-md dark:bg-gray-800">
			<div class="flex items-center gap-3">
				<button aria-label="Tutup pencarian" onclick={closeSearch} class="p-1"><IconBack class="inline-block h-6 w-6 align-baseline text-black dark:text-white" /></button>
				<!-- svelte-ignore a11y_autofocus -->
				<input
					bind:value={query}
					onkeyup={(e) => e.key === 'Enter' && search()}
					type="text"
					placeholder="Cari bookmark..."
					aria-label="Cari bookmark"
					autofocus
					class="flex-1 bg-transparent text-black placeholder-gray-400 focus:outline-none dark:text-white dark:placeholder-gray-500"
				/>
				{#if query}
					<button aria-label="Hapus pencarian" onclick={() => ((query = ''), search())} class="p-1"><IconClose class="inline-block h-5 w-5 align-baseline text-gray-500 dark:text-gray-400" /></button>
				{/if}
			</div>
		</div>
	{/if}

	<div class="flex-1 overflow-y-auto px-4 py-4">
		{#if loading}
			<div class="flex justify-center py-12"><IconLoading class="h-8 w-8 animate-spin text-[#bf9638] dark:text-yellow-400" /></div>
		{:else if failed}
			<div class="py-12 text-center">
				<p class="text-red-500 dark:text-red-400">{failed}</p>
				<button onclick={load} class="mt-4 {btn.base} {btn.outline}">Coba Lagi</button>
			</div>
		{:else if bookmarks.length === 0}
			<div class="py-12 text-center text-gray-500 dark:text-gray-400">
				<IconEmpty class="mx-auto mb-4 h-16 w-16 opacity-50" />
				<p>Belum ada bookmark</p>
			</div>
		{:else}
			<BookmarkTree items={bookmarks} {expanded} />
		{/if}
	</div>
</div>

<Modal bind:open={shareOpen} label="Bagikan Bookmark">
	<div class="bg-white p-6 dark:bg-gray-900">
		<h3 class="mb-4 text-lg font-semibold text-black dark:text-white">Bagikan Bookmark</h3>
		{#if share}
			<div class="mb-6">
				<div class="mb-3 rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
					<div class="mb-2 flex items-center justify-between">
						<span class="text-sm font-medium text-gray-700 dark:text-gray-300">Link Aktif</span>
						<span class="text-xs text-gray-500 dark:text-gray-400">{share.access_count} kali diakses</span>
					</div>
					<div class="mb-2 flex items-center gap-2">
						<input
							value={shareUrl}
							readonly
							aria-label="Link berbagi"
							class="flex-1 rounded border border-gray-300 bg-white px-3 py-2 text-sm text-black dark:border-gray-600 dark:bg-gray-700 dark:text-white"
						/>
						<button aria-label="Salin link" onclick={copyShare} class="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-white hover:bg-primary/75 dark:text-gray-900">
							<IconCopy class="h-4 w-4" />
						</button>
					</div>
					<div class="text-xs text-gray-500 dark:text-gray-400">
						<div>Dibuat: {date(share.created_at)}</div>
						{#if share.expires_at}<div>Kadaluarsa: {date(share.expires_at)}</div>{:else}<div>Tidak ada batas waktu</div>{/if}
					</div>
				</div>
				<button disabled={deleting} onclick={deactivateShare} class="{btn.base} {btn.block} {btn.outlineError}">
					{#if deleting}<IconLoading class="h-5 w-5 animate-spin" />{/if}Nonaktifkan Link
				</button>
			</div>
		{:else}
			<div>
				<p class="mb-4 text-sm text-gray-600 dark:text-gray-400">Buat link untuk membagikan semua bookmark Anda dengan orang lain</p>
				<button disabled={creating} onclick={createShare} class="{btn.base} {btn.block} bg-primary text-black hover:bg-primary/90">
					{#if creating}<IconLoading class="h-5 w-5 animate-spin" />{/if}Buat Link Berbagi
				</button>
			</div>
		{/if}
		<div class="mt-6 flex justify-end">
			<button onclick={() => (shareOpen = false)} class="{btn.base} {btn.outline}">Tutup</button>
		</div>
	</div>
</Modal>
