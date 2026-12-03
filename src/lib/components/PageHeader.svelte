<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconBack from '~icons/mdi/arrow-left';

	let { title, back, actions }: { title: string; back?: () => void; actions?: Snippet } = $props();
</script>

<header class="relative z-20 flex shrink-0 items-center gap-3 bg-white px-4 py-4 shadow-sm dark:bg-gray-800">
	{#if back}
		<button aria-label="Kembali" onclick={back} class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
			<IconBack class="h-6 w-6 text-black dark:text-white" />
		</button>
	{/if}
	<h1 class="line-clamp-1 flex-1 text-lg font-semibold text-black dark:text-white">{title}</h1>
	{@render actions?.()}
</header>
