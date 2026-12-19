<script lang="ts">
	// The pictures of a chapter, edge to edge and never cropped: they are mostly tall and full of text.
	// The tabs that show or hide them are in the header of ChapterReader.
	import type { ChapterImage } from '#lib/api/books.js';
	import Carousel from '#lib/components/home/Carousel.svelte';
	import IconBroken from '~icons/mdi/image-off-outline';
	import IconNext from '~icons/mdi/chevron-right';
	import IconPrev from '~icons/mdi/chevron-left';
	import IconRetry from '~icons/mdi/refresh';

	interface Props {
		images: ChapterImage[];
		title: string;
		/** False keeps only the space: no picture is loaded yet. */
		ready: boolean;
		/** Only the pictures: they fill the reading area, and one taller than it scrolls by itself. */
		fill: boolean;
		index?: number;
	}
	let { images, title, ready, fill, index = $bindable(0) }: Props = $props();

	let carousel = $state<{ next: () => void; prev: () => void } | null>(null);
	export const next = () => carousel?.next();
	export const prev = () => carousel?.prev();

	// Above the text, all slides are as tall as the tallest picture at full width (3:4 for a picture of
	// unknown size), so the text does not move while swiping.
	const ratio = $derived(Math.min(...images.map((i) => (i.width && i.height ? i.width / i.height : 3 / 4))));

	// By URL; a picture that is not listed is still loading.
	let status = $state<Record<string, 'loaded' | 'error'>>({});

	const arrow = 'flex h-11 w-11 items-center justify-center text-black disabled:opacity-30 dark:text-white';
</script>

{#snippet skeleton()}
	<div class="absolute inset-0 animate-pulse bg-gray-200 motion-reduce:animate-none dark:bg-gray-700"></div>
{/snippet}

<!-- data-carousel: a swipe here moves the pictures, not the page of the chapter. -->
<div data-carousel class={fill ? 'h-full' : '-mx-4 -mt-6 mb-5'}>
	{#if !fill && images.length > 1}
		<!-- Above the pictures, not on them, where they would cover the text. -->
		<div class="flex items-center justify-between px-2">
			<button aria-label="Gambar sebelumnya" disabled={index === 0} onclick={prev} class={arrow}><IconPrev class="h-7 w-7" /></button>
			<span class="text-sm text-gray-600 tabular-nums dark:text-gray-300">Gambar {index + 1}/{images.length}</span>
			<button aria-label="Gambar berikutnya" disabled={index === images.length - 1} onclick={next} class={arrow}><IconNext class="h-7 w-7" /></button>
		</div>
	{/if}
	<div
		class="relative grid w-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden bg-gray-100 dark:bg-gray-800 {fill ? 'h-full' : ''}"
		style:aspect-ratio={fill ? undefined : ratio}
	>
		{#if ready}
			<Carousel bind:this={carousel} bind:index items={images}>
				{#snippet slide(image, i)}
					<div class="relative h-full w-full {fill ? 'overflow-y-auto' : ''}">
						{#if status[image.url] === 'error'}
							<div class="flex h-full flex-col items-center justify-center gap-1 px-4 text-center text-gray-600 dark:text-gray-300">
								<IconBroken class="h-9 w-9 text-gray-400 dark:text-gray-500" />
								<p class="text-sm">Gambar gagal dimuat</p>
								<button onclick={() => delete status[image.url]} class="flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-black dark:text-white">
									<IconRetry class="h-5 w-5" />Coba lagi
								</button>
							</div>
						{:else}
							{#if status[image.url] !== 'loaded'}{@render skeleton()}{/if}
							<div class="flex items-center {fill ? 'min-h-full' : 'h-full'}">
								<img
									src={image.url}
									alt="Gambar {i + 1} dari {images.length}: {title}"
									width={image.width}
									height={image.height}
									loading={i === 0 ? 'eager' : 'lazy'}
									decoding="async"
									onload={() => (status[image.url] = 'loaded')}
									onerror={() => (status[image.url] = 'error')}
									class="w-full transition-opacity duration-200 {fill ? 'h-auto' : 'h-full object-contain'} {status[image.url] === 'loaded' ? '' : 'opacity-0'}"
								/>
							</div>
						{/if}
					</div>
				{/snippet}
			</Carousel>
		{:else}
			{@render skeleton()}
		{/if}
	</div>
</div>
