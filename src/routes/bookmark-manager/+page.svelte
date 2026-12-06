<script lang="ts">
	// Port of the Nuxt /bookmark-manager page: rename, delete, new folder.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { api } from '#lib/api/client.js';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { bookmarkError } from '#lib/stores/bookmark.svelte.js';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { bookmarkIcon, btn, type BookmarkNode } from '#lib/bookmarks.js';
	import Seo from '#lib/components/Seo.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import IconBack from '~icons/mdi/arrow-left';
	import IconFolderPlus from '~icons/mdi/folder-plus-outline';
	import IconPencil from '~icons/mdi/pencil-outline';
	import IconDelete from '~icons/mdi/delete-outline';
	import IconLoading from '~icons/mdi/loading';
	import IconEmpty from '~icons/mdi/bookmark-outline';

	let bookmarks = $state<BookmarkNode[]>([]);
	let loading = $state(true);
	let failed = $state<string | null>(null);

	let editOpen = $state(false);
	let editing = $state<BookmarkNode | null>(null);
	let editTitle = $state('');
	let saving = $state(false);

	let deleteOpen = $state(false);
	let removing = $state<BookmarkNode | null>(null);
	let deleting = $state(false);

	let folderOpen = $state(false);
	let folderName = $state('');
	let creating = $state(false);

	async function load() {
		loading = true;
		failed = null;
		try {
			bookmarks = (await api<BookmarkNode[]>('/bookmark')) ?? [];
		} catch (e) {
			console.error('Failed to load bookmarks', e);
			failed = bookmarkError(e, 'memuat bookmark');
			ui.toast(failed, 'error');
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		if (!auth.isAuthenticated) {
			ui.toast('Anda harus login untuk mengakses halaman ini', 'error');
			goto('/lainnya', { replaceState: true });
			return;
		}
		load();
	});

	function openEdit(item: BookmarkNode) {
		editing = item;
		editTitle = item.title;
		editOpen = true;
	}
	async function saveEdit() {
		if (saving || !editing || !editTitle.trim()) return;
		saving = true;
		try {
			await api('/bookmark', { method: 'PUT', body: { id: editing.id, title: editTitle.trim() } });
			ui.toast('Bookmark berhasil diubah', 'success');
			editOpen = false;
			await load();
		} catch (e) {
			ui.toast(bookmarkError(e, 'mengubah bookmark'), 'error');
		} finally {
			saving = false;
		}
	}

	function openDelete(item: BookmarkNode) {
		removing = item;
		deleteOpen = true;
	}
	async function confirmDelete() {
		if (deleting || !removing) return;
		deleting = true;
		try {
			await api(`/bookmark/${removing.id}`, { method: 'DELETE' });
			ui.toast('Bookmark berhasil dihapus', 'success');
			deleteOpen = false;
			await load();
		} catch (e) {
			ui.toast(bookmarkError(e, 'menghapus bookmark'), 'error');
		} finally {
			deleting = false;
		}
	}

	function openFolder() {
		folderName = '';
		folderOpen = true;
	}
	async function createFolder() {
		if (creating || !folderName.trim()) return;
		creating = true;
		try {
			await api('/bookmark', { method: 'POST', body: { type: 0, title: folderName.trim() } });
			ui.toast('Folder berhasil dibuat', 'success');
			folderOpen = false;
			await load();
		} catch (e) {
			ui.toast(bookmarkError(e, 'membuat folder'), 'error');
		} finally {
			creating = false;
		}
	}

	const icon = 'h-6 w-6 shrink-0 text-[#bf9638] dark:text-yellow-400';
	const action = 'flex items-center rounded-md border border-[#bf9638] p-1 dark:border-yellow-400';
	const field =
		'w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-black focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-white';
</script>

<Seo title="Bookmark Manager" path="/bookmark-manager" noindex />

{#snippet row(item: BookmarkNode, cls: string)}
	{@const Icon = bookmarkIcon(item.type, 3)}
	<div class="flex items-center justify-between p-3 {cls}">
		<div class="flex min-w-0 flex-1 items-center gap-3">
			<Icon class={icon} />
			<span class="truncate text-lg text-black dark:text-white">{item.title}</span>
		</div>
		<div class="flex shrink-0 items-center gap-2">
			<button aria-label="Ubah {item.title}" onclick={() => openEdit(item)} class={action}><IconPencil class="h-6 w-6 text-[#bf9638] dark:text-yellow-400" /></button>
			<button aria-label="Hapus {item.title}" onclick={() => openDelete(item)} class={action}><IconDelete class="h-6 w-6 text-[#bf9638] dark:text-yellow-400" /></button>
		</div>
	</div>
{/snippet}

<div class="h-full overflow-y-auto">
	<div class="min-h-full bg-white dark:bg-gray-900">
		<div class="bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-3">
					<button aria-label="Kembali" onclick={() => goBack('/')} class="flex cursor-pointer items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
						<IconBack class="h-6 w-6 text-black dark:text-white" />
					</button>
					<h1 class="text-lg font-semibold text-black dark:text-white">Bookmark Manager</h1>
				</div>
				<button aria-label="Buat folder" onclick={openFolder} class="p-1"><IconFolderPlus class="inline-block h-6 w-6 align-baseline text-[#bf9638] dark:text-yellow-400" /></button>
			</div>
		</div>

		<div class="px-4 py-4">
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
				<div class="space-y-1">
					{#each bookmarks as item (item.id)}
						<div class="border-b border-gray-200 dark:border-gray-700">
							{@render row(item, 'rounded-lg bg-white dark:bg-gray-800')}
							{#if item.type === 0 && item.child?.length}
								<div class="ml-8 space-y-1">
									{#each item.child as child (child.id)}
										{@render row(child, '')}
									{/each}
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</div>

<Modal bind:open={editOpen} label="Edit Bookmark">
	<form class="bg-white p-6 dark:bg-gray-900" onsubmit={(e) => (e.preventDefault(), saveEdit())}>
		<h3 class="mb-4 text-lg font-semibold text-black dark:text-white">Edit Bookmark</h3>
		<div class="mb-6">
			<label for="edit-title" class="mb-2 block font-medium text-black dark:text-white">Title</label>
			<input id="edit-title" bind:value={editTitle} type="text" placeholder="Masukkan judul" class="{field} focus:border-[#bf9638]" />
		</div>
		<div class="flex justify-end gap-3">
			<button type="button" onclick={() => (editOpen = false)} class="{btn.base} {btn.outline}">Batal</button>
			<button type="submit" disabled={saving || !editTitle.trim()} class="{btn.base} bg-[#bf9638] text-black hover:bg-primary/90">
				{#if saving}<IconLoading class="h-5 w-5 animate-spin" />{/if}Simpan
			</button>
		</div>
	</form>
</Modal>

<Modal bind:open={deleteOpen} label="Hapus Bookmark">
	<div class="bg-white p-6 dark:bg-gray-900">
		<h3 class="mb-4 text-lg font-semibold text-black dark:text-white">Hapus Bookmark</h3>
		<p class="mb-6 text-gray-600 dark:text-gray-400">Apakah Anda yakin ingin menghapus "{removing?.title}"?</p>
		<div class="flex justify-end gap-3">
			<button onclick={() => (deleteOpen = false)} class="{btn.base} {btn.outline}">Batal</button>
			<button disabled={deleting} onclick={confirmDelete} class="{btn.base} {btn.solidError}">
				{#if deleting}<IconLoading class="h-5 w-5 animate-spin" />{/if}Hapus
			</button>
		</div>
	</div>
</Modal>

<Modal bind:open={folderOpen} label="Buat Folder Baru">
	<form class="bg-white p-6 dark:bg-gray-900" onsubmit={(e) => (e.preventDefault(), createFolder())}>
		<h3 class="mb-4 text-lg font-semibold text-black dark:text-white">Buat Folder Baru</h3>
		<div class="mb-6">
			<label for="folder-name" class="mb-2 block font-medium text-black dark:text-white">Nama Folder</label>
			<input id="folder-name" bind:value={folderName} type="text" placeholder="Masukkan nama folder" class="{field} focus:border-primary" />
		</div>
		<div class="flex justify-end gap-3">
			<button type="button" onclick={() => (folderOpen = false)} class="{btn.base} {btn.outline}">Batal</button>
			<button type="submit" disabled={creating || !folderName.trim()} class="{btn.base} bg-primary text-black hover:bg-primary/90">
				{#if creating}<IconLoading class="h-5 w-5 animate-spin" />{/if}Simpan
			</button>
		</div>
	</form>
</Modal>
