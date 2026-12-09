<script lang="ts">
	// Search box of the topic / chapter pages: typing filters the titles on the page; Enter or "Cari"
	// searches the text of every answer in the topic (`onsearch`). Clearing returns to the list.
	import IconSearch from '~icons/mdi/magnify';
	import IconClose from '~icons/mdi/close';

	let {
		query = $bindable(''),
		searched = $bindable(''),
		placeholder
	}: { query?: string; searched?: string; placeholder: string } = $props();

	const q = $derived(query.trim());

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (q) searched = q;
		(document.activeElement as HTMLElement | null)?.blur();
	}
	function clear() {
		query = '';
		searched = '';
	}
</script>

<form role="search" onsubmit={submit} class="flex min-h-11 items-center gap-2 rounded-full bg-gray-100 pl-4 dark:bg-gray-800">
	<IconSearch class="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
	<input
		bind:value={query}
		oninput={() => !query.trim() && (searched = '')}
		type="search"
		enterkeyhint="search"
		{placeholder}
		aria-label={placeholder}
		class="h-11 min-w-0 flex-1 bg-transparent text-black placeholder:text-gray-500 focus:outline-none dark:text-white [&::-webkit-search-cancel-button]:hidden"
	/>
	{#if query}
		<button type="button" aria-label="Hapus pencarian" onclick={clear} class="flex h-11 w-9 shrink-0 items-center justify-center">
			<IconClose class="h-5 w-5 text-gray-500" />
		</button>
	{/if}
	{#if q && q !== searched}
		<button type="submit" class="mr-1 min-h-9 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-black">Cari</button>
	{/if}
</form>
{#if q && q !== searched}
	<p class="mt-1.5 px-2 text-xs text-gray-500 dark:text-gray-400">Menyaring judul. Tekan Cari untuk mencari di isi.</p>
{/if}
