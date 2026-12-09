<script lang="ts">
	// Port of the Nuxt BookmarkModal: bottom sheets "Tambah Bookmark" and "Buat Folder Baru".
	import { fade, fly } from 'svelte/transition';
	import { bookmarkError, bookmarks } from '#lib/stores/bookmark.svelte.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { focusTrap } from '#lib/actions.js';
	import IconFolderPlus from '~icons/mdi/folder-plus-outline';

	let folderOpen = $state(false);
	let newFolderName = $state('');
	let creating = $state(false);

	function openCreateFolder() {
		newFolderName = '';
		folderOpen = true;
	}

	async function createFolder() {
		if (creating || !newFolderName.trim()) return;
		creating = true;
		try {
			await bookmarks.createFolder(newFolderName);
			ui.toast('Folder berhasil dibuat', 'success');
			folderOpen = false;
		} catch (e) {
			console.error('Failed to create folder', e);
			ui.toast(bookmarkError(e, 'membuat folder'), 'error');
		} finally {
			creating = false;
		}
	}

	// Escape closes the top sheet: the folder sheet sits above the bookmark sheet.
	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		if (folderOpen) folderOpen = false;
		else if (bookmarks.isModalOpen) bookmarks.isModalOpen = false;
	}

	const input =
		'w-full border-b border-gray-300 bg-transparent px-4 py-3 text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:text-white';
	const saveBtn =
		'flex w-full items-center justify-center rounded-full bg-primary py-4 font-semibold text-black hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-75';
</script>

<svelte:window {onkeydown} />

{#snippet sheet(open: boolean, close: () => void, body: import('svelte').Snippet, label: string)}
	{#if open}
		<div class="fixed inset-0 z-50">
			<button aria-label="Tutup" class="absolute inset-0 bg-gray-900/75" transition:fade={{ duration: 200 }} onclick={close}></button>
			<div
				role="dialog"
				aria-modal="true"
				aria-label={label}
				tabindex="-1"
				use:focusTrap
				class="absolute inset-x-0 bottom-0 max-h-full overflow-y-auto bg-white shadow-lg dark:bg-gray-800"
				transition:fly={{ y: 300, duration: 250 }}
			>
				{@render body()}
			</div>
		</div>
	{/if}
{/snippet}

{#snippet bookmarkBody()}
	<div class="bg-white p-6 dark:bg-gray-800">
		<div class="mb-6 flex items-center justify-between border-b border-gray-200 pb-4 dark:border-gray-700">
			<h3 class="text-xl font-semibold text-black dark:text-white">Tambah Bookmark</h3>
			<button aria-label="Buat folder" onclick={openCreateFolder} class="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconFolderPlus class="h-7 w-7 text-primary" />
			</button>
		</div>
		<div class="mb-6">
			<label for="bm-title" class="mb-2 block font-medium text-black dark:text-white">Title</label>
			<input id="bm-title" bind:value={bookmarks.title} type="text" placeholder="Masukkan judul bookmark" class={input} />
		</div>
		<div class="mb-8">
			<label for="bm-folder" class="mb-2 block font-medium text-black dark:text-white">Folder</label>
			<select
				id="bm-folder"
				bind:value={bookmarks.folderId}
				class="w-full rounded-md bg-white px-2.5 py-1.5 text-sm text-black ring-1 ring-gray-300 focus:ring-2 focus:ring-primary focus:outline-none dark:bg-gray-900 dark:text-white dark:ring-gray-700"
			>
				<option value={null}>Tanpa folder</option>
				{#each bookmarks.folders as f (f.id)}
					<option value={f.id}>{f.title}</option>
				{/each}
			</select>
		</div>
		<button onclick={() => bookmarks.save()} disabled={!bookmarks.title.trim() || bookmarks.isLoading} class={saveBtn}>
			{bookmarks.isLoading ? 'Menyimpan…' : 'SIMPAN'}
		</button>
	</div>
{/snippet}

{#snippet folderBody()}
	<div class="bg-white p-6 dark:bg-gray-800">
		<div class="mb-6 flex items-center justify-between border-b border-gray-200 pb-4 dark:border-gray-700">
			<h3 class="text-xl font-semibold text-black dark:text-white">Buat Folder Baru</h3>
			<IconFolderPlus class="h-7 w-7 text-primary" />
		</div>
		<div class="mb-8">
			<label for="bm-folder-name" class="mb-2 block font-medium text-black dark:text-white">Nama Folder</label>
			<input id="bm-folder-name" bind:value={newFolderName} type="text" placeholder="Masukkan nama folder" class={input} />
		</div>
		<button onclick={createFolder} disabled={!newFolderName.trim() || creating} class={saveBtn}>
			{creating ? 'Menyimpan…' : 'SIMPAN'}
		</button>
	</div>
{/snippet}

{@render sheet(bookmarks.isModalOpen, () => (bookmarks.isModalOpen = false), bookmarkBody, 'Tambah Bookmark')}
{@render sheet(folderOpen, () => (folderOpen = false), folderBody, 'Buat Folder Baru')}
