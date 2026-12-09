<script lang="ts">
	// Failed load: what failed, why (offline, server, ...) and a retry.
	import IconAlert from '~icons/mdi/alert-circle-outline';

	let { title, hint = '', onretry }: { title: string; hint?: string; onretry?: () => void } = $props();
</script>

<div class="px-6 py-10 text-center" role="alert">
	<IconAlert class="mx-auto mb-2 h-10 w-10 text-gray-400 dark:text-gray-500" aria-hidden="true" />
	<p class="text-lg font-medium text-black dark:text-white">{title}</p>
	{#if hint}<p class="mx-auto mt-1 max-w-xs text-sm text-gray-500 dark:text-gray-400">{hint}</p>{/if}
	{#if onretry}
		<button onclick={onretry} class="mt-4 min-h-11 rounded-full bg-primary px-5 py-2 font-medium text-black">Coba lagi</button>
	{/if}
</div>
