<script lang="ts">
	// The pictures of a chapter above its text, in a carousel. The tabs that hide it are in the header
	// of ChapterReader.
	import type { ChapterImage } from '#lib/api/books.js';
	import Carousel from '#lib/components/home/Carousel.svelte';
	import IconNext from '~icons/mdi/chevron-right';
	import IconPrev from '~icons/mdi/chevron-left';

	interface Props {
		images: ChapterImage[];
		title: string;
		/** False keeps only the space: no picture is loaded yet. */
		ready: boolean;
		/** A picture could not be loaded: the parent leaves it out of `images`. */
		onfail: (url: string) => void;
	}
	let { images, title, ready, onfail }: Props = $props();

	let carousel = $state<{ next: () => void; prev: () => void } | null>(null);
	let index = $state(0);
	const at = $derived(Math.min(index, images.length - 1));

	// One height for all slides, so the text does not move while swiping: that of the tallest picture
	// at full width (4:3 for a picture of unknown size), up to the cap on the box.
	const ratio = $derived(Math.min(...images.map((i) => (i.width && i.height ? i.width / i.height : 4 / 3))));

	const arrow =
		'absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/75 disabled:invisible';
</script>

<!-- data-carousel: a swipe here moves the pictures, not the page of the chapter. -->
<div data-carousel class="relative mb-5 grid max-h-[40dvh] w-full overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800" style:aspect-ratio={ratio}>
	{#if ready}
		<Carousel bind:this={carousel} bind:index items={images}>
			{#snippet slide(image, i)}
				<div class="relative h-full w-full">
					<img
						src={image.url}
						alt="Gambar {i + 1} dari {images.length}: {title}"
						width={image.width}
						height={image.height}
						loading={i === 0 ? 'eager' : 'lazy'}
						decoding="async"
						onerror={() => onfail(image.url)}
						class="absolute inset-0 h-full w-full object-contain"
					/>
				</div>
			{/snippet}
		</Carousel>
		{#if images.length > 1}
			<button aria-label="Gambar sebelumnya" disabled={at === 0} onclick={() => carousel?.prev()} class="{arrow} left-2"><IconPrev class="h-7 w-7" /></button>
			<button aria-label="Gambar berikutnya" disabled={at === images.length - 1} onclick={() => carousel?.next()} class="{arrow} right-2"><IconNext class="h-7 w-7" /></button>
			<span class="absolute right-2 bottom-2 rounded-full bg-black/60 px-2.5 py-0.5 text-sm text-white tabular-nums">{at + 1}/{images.length}</span>
		{/if}
	{/if}
</div>
