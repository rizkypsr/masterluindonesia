<script lang="ts">
	import { ui } from '#lib/stores/ui.svelte.js';
	import IconCheck from '~icons/mdi/check-circle';
	import IconAlert from '~icons/mdi/alert-circle';
	import IconInfo from '~icons/mdi/information';
</script>

<div class="pointer-events-none fixed inset-x-0 top-3 z-50 mx-auto flex max-w-md flex-col items-center gap-2 px-4" aria-live="polite">
	{#each ui.toasts as t (t.id)}
		<div class="pointer-events-auto flex w-full items-center gap-2 rounded-xl bg-white px-4 py-3 text-black shadow-lg ring-1 ring-black/5 dark:bg-gray-800 dark:text-white dark:ring-white/10">
			{#if t.kind === 'success'}
				<IconCheck class="h-5 w-5 shrink-0 text-green-600 dark:text-green-400" />
			{:else if t.kind === 'error'}
				<IconAlert class="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
			{:else}
				<IconInfo class="h-5 w-5 shrink-0 text-gold-ink dark:text-yellow-400" />
			{/if}
			{#if t.description}
				<div class="min-w-0">
					<p class="text-base">{t.title}</p>
					<p class="mt-0.5 text-sm text-gray-600 dark:text-gray-400">{t.description}</p>
				</div>
			{:else}
				<span class="text-base">{t.title}</span>
			{/if}
		</div>
	{/each}
</div>
