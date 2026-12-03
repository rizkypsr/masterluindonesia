<script lang="ts">
	import PageHeader from './PageHeader.svelte';
	let { title, back }: { title: string; back?: () => void } = $props();
</script>

<div class="flex h-full flex-col bg-gray-50 dark:bg-gray-900">
	<PageHeader {title} {back} />
	<div class="flex flex-1 items-center justify-center p-8 text-center">
		<p class="text-lg text-gray-500 dark:text-gray-400">{title} segera hadir di versi baru ini.</p>
	</div>
</div>
