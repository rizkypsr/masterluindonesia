<script lang="ts">
	// Port of the Nuxt FabZoom: a menu button that opens zoom out / zoom in / scroll-to-top.
	import { fly } from 'svelte/transition';
	import IconMinus from '~icons/mdi/magnify-minus';
	import IconPlus from '~icons/mdi/magnify-plus';
	import IconUp from '~icons/mdi/arrow-up';
	import IconMenu from '~icons/mdi/menu';
	import IconClose from '~icons/mdi/close';

	let {
		isOpen = $bindable(false),
		onzoomin,
		onzoomout,
		onscrolltop,
		class: klass = ''
	}: { isOpen?: boolean; onzoomin: () => void; onzoomout: () => void; onscrolltop: () => void; class?: string } = $props();

	const sub = 'flex h-12 w-12 items-center justify-center rounded-full bg-[#fff3be] shadow-lg dark:bg-gray-700';
</script>

<div class="flex justify-end pr-4 pb-4 {klass}">
	<div class="flex items-center gap-2">
		{#if isOpen}
			<div class="flex items-center gap-2" transition:fly={{ x: 50, y: 20, duration: 250 }}>
				<button aria-label="Perkecil teks" onclick={onzoomout} class={sub}><IconMinus class="h-6 w-6 text-black dark:text-white" /></button>
				<button aria-label="Perbesar teks" onclick={onzoomin} class={sub}><IconPlus class="h-6 w-6 text-black dark:text-white" /></button>
				<button aria-label="Ke atas" onclick={onscrolltop} class={sub}><IconUp class="h-6 w-6 text-black dark:text-white" /></button>
			</div>
		{/if}
		<button aria-label={isOpen ? 'Tutup menu' : 'Buka menu'} onclick={() => (isOpen = !isOpen)} class="flex h-12 w-12 items-center justify-center rounded-full bg-primary shadow-lg">
			{#if isOpen}<IconClose class="h-6 w-6 text-black" />{:else}<IconMenu class="h-6 w-6 text-black" />{/if}
		</button>
	</div>
</div>
