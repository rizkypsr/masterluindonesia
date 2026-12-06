<script lang="ts">
	// Centred dialog (Nuxt UI UModal look); closes on the backdrop and Escape.
	import type { Snippet } from 'svelte';
	import { focusTrap } from '#lib/actions.js';
	let { open = $bindable(false), label, children }: { open?: boolean; label?: string; children: Snippet } = $props();
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && (open = false)} />

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<button class="absolute inset-0 bg-gray-200/75 dark:bg-gray-800/75" aria-label="Tutup" onclick={() => (open = false)}></button>
		<div class="relative w-[calc(100vw-2rem)] max-w-lg overflow-hidden rounded-lg shadow-lg ring ring-gray-200 dark:ring-gray-800" role="dialog" aria-modal="true" aria-label={label} tabindex="-1" use:focusTrap>
			{@render children()}
		</div>
	</div>
{/if}
