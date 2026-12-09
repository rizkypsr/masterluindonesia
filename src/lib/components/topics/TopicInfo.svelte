<script lang="ts" module>
	// Fetched once per session per type.
	const cache = new Map<string, string>();
</script>

<script lang="ts">
	// The (i) button of the Ensiklopedia pages and its "Informasi Ensiklopedia" dialog.
	import Modal from '#lib/components/Modal.svelte';
	import RichText from '#lib/components/RichText.svelte';
	import { fetchInformation } from '#lib/api/topics.js';
	import { audio2ErrorHint } from '#lib/utils/audio2.js';
	import IconInfo from '~icons/mdi/information';
	import IconClose from '~icons/mdi/close';
	import IconSpinner from '~icons/svg-spinners/ring-resize';

	let { type = 'topik1', title = 'Informasi Ensiklopedia' }: { type?: string; title?: string } = $props();

	let open = $state(false);
	let html = $state<string | null>(null);
	let error = $state('');

	async function show() {
		open = true;
		if (cache.has(type)) {
			html = cache.get(type)!;
			return;
		}
		html = null;
		error = '';
		try {
			html = await fetchInformation(type);
			cache.set(type, html);
		} catch (e) {
			console.error('Failed to load information', e);
			error = audio2ErrorHint(e);
		}
	}
</script>

<button aria-label={title} onclick={show} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
	<IconInfo class="h-6 w-6 text-[#8f6d1e] dark:text-yellow-400" />
</button>

<Modal bind:open label={title}>
	<div class="bg-white dark:bg-gray-800">
		<div class="flex items-center justify-between border-b border-gray-200 py-2 pr-2 pl-4 dark:border-gray-700">
			<h2 class="font-semibold text-black dark:text-white">{title}</h2>
			<button aria-label="Tutup" onclick={() => (open = false)} class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconClose class="h-5 w-5 text-gray-600 dark:text-gray-300" />
			</button>
		</div>
		<div class="max-h-[70vh] overflow-y-auto p-4 text-black dark:text-white">
			{#if error}
				<p class="font-medium">Gagal memuat informasi</p>
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">{error}</p>
				<button onclick={show} class="mt-3 min-h-11 rounded-full bg-primary px-5 py-2 font-medium text-black">Coba lagi</button>
			{:else if html === null}
				<div class="flex justify-center py-8"><IconSpinner class="h-8 w-8 text-primary dark:text-yellow-500" /></div>
			{:else if html}
				<div class="leading-relaxed"><RichText {html} /></div>
			{:else}
				<p class="py-6 text-center text-gray-500 dark:text-gray-400">Tidak ada informasi tersedia</p>
			{/if}
		</div>
	</div>
</Modal>
