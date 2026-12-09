<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconBack from '~icons/mdi/arrow-left';

	let { title, back, actions }: { title: string; back?: () => void; actions?: Snippet } = $props();
</script>

<header class="relative z-20 flex min-h-16 shrink-0 items-center gap-1 bg-white py-2 pr-2 pl-2 shadow-sm dark:bg-gray-800">
	{#if back}
		<button aria-label="Kembali" onclick={back} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
			<IconBack class="h-6 w-6 text-black dark:text-white" />
		</button>
	{/if}
	<h1 class="line-clamp-2 flex-1 px-1 text-lg leading-snug font-semibold text-black {back ? '' : 'pl-3'} dark:text-white">{title}</h1>
	{@render actions?.()}
</header>
