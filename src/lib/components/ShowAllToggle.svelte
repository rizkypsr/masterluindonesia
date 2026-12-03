<script lang="ts">
	import IconEye from '~icons/mdi/eye';
	import IconEyeOff from '~icons/mdi/eye-off';

	let { value = $bindable() }: { value: boolean } = $props();
</script>

<button
	type="button"
	aria-pressed={value}
	aria-label={value ? 'Sembunyikan audio yang belum ada transkrip' : 'Tampilkan semua audio, termasuk yang belum ada transkrip'}
	class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors {value
		? 'border-primary bg-primary dark:border-yellow-500 dark:bg-yellow-500'
		: 'border-gold bg-white dark:border-yellow-500 dark:bg-gray-800'}"
	onclick={() => (value = !value)}
>
	{#if value}
		<IconEye class="h-5 w-5 text-black" />
	{:else}
		<IconEyeOff class="h-5 w-5 text-gold-ink dark:text-yellow-400" />
	{/if}
</button>
