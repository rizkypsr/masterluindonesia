<script lang="ts">
	// Nuxt components/InfoCard.vue: picture on a tinted band, then a title and paragraphs.
	import { imgAttrs } from '#lib/img.js';
	let {
		image,
		title,
		content,
		gradientColor = 'blue'
	}: {
		image: string;
		/** One Nuxt slide has none (the card then has an empty heading). */
		title?: string;
		content: string[];
		gradientColor?: 'blue' | 'orange' | 'yellow' | 'green' | 'purple' | 'red';
	} = $props();

	const gradients = {
		blue: 'bg-linear-to-b from-blue-100 to-blue-50 dark:from-gray-700 dark:to-gray-800',
		orange: 'bg-linear-to-b from-orange-100 to-orange-50 dark:from-gray-700 dark:to-gray-800',
		yellow: 'bg-linear-to-b from-yellow-100 to-yellow-50 dark:from-gray-700 dark:to-gray-800',
		green: 'bg-linear-to-b from-green-100 to-green-50 dark:from-gray-700 dark:to-gray-800',
		purple: 'bg-linear-to-b from-purple-100 to-purple-50 dark:from-gray-700 dark:to-gray-800',
		red: 'bg-linear-to-b from-red-100 to-red-50 dark:from-gray-700 dark:to-gray-800'
	};
</script>

<div class="flex flex-col rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
	<div class="h-72 shrink-0 {gradients[gradientColor]}">
		<img {...imgAttrs(image)} src={image} alt={title ?? ""} class="h-full w-full object-contain" />
	</div>
	<div class="p-4">
		<h3 class="mb-2 font-bold text-gray-900 dark:text-white">{title}</h3>
		{#each content as text, idx (idx)}
			<p class="mb-2 text-sm text-gray-700 dark:text-gray-300">{text}</p>
		{/each}
	</div>
</div>
