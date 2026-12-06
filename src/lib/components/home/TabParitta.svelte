<script lang="ts">
	import { parittas } from '#lib/data/paritta.js';
	import IconChevron from '~icons/mdi/chevron-right';
</script>

<div class="divide-y divide-gray-200 dark:divide-gray-700">
	{#each parittas as p (p.href)}
		<a href={p.href} class="flex items-center justify-between px-4 py-5 hover:bg-gray-50 dark:hover:bg-gray-800">
			<span class="text-xl font-bold text-black dark:text-white">{p.title}</span>
			<IconChevron class="h-6 w-6 text-gray-400" />
		</a>
	{/each}
</div>
