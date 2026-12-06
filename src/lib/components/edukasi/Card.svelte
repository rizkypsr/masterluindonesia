<script lang="ts">
	// Nuxt UI UCard look (ring, rounded, p-4 / sm:p-6 body) with the Edukasi pages' gold border.
	import type { Snippet } from 'svelte';
	let { class: className = '', children }: { class?: string; children: Snippet } = $props();
</script>

<div class="overflow-hidden rounded-lg bg-white ring ring-gray-200 dark:bg-gray-900 dark:ring-gray-800 {className}">
	<div class="p-4 sm:p-6">{@render children()}</div>
</div>
