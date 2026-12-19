<script lang="ts">
	// The pictures of a chapter above its text, in a carousel. The tabs that hide it are in the header
	// of ChapterReader.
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
	}
	let { images, title, ready }: Props = $props();

	let carousel = $state<{ next: () => void; prev: () => void } | null>(null);
	let index = $state(0);
	const at = $derived(Math.min(index, images.length - 1));

	// By URL; a picture that is not listed is still loading.
	let status = $state<Record<string, 'loaded' | 'error'>>({});

	const arrow =
		'absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/75 disabled:invisible';
</script>

{#snippet skeleton()}
	<div class="absolute inset-0 animate-pulse bg-gray-200 motion-reduce:animate-none dark:bg-gray-700"></div>
{/snippet}

<!-- Every picture fills the same 16:9 frame, its edges cropped when its shape differs. The width is capped,
     not the height, so that the frame stays 16:9 on a low screen.
     data-carousel: a swipe here moves the pictures, not the page of the chapter. -->
<div data-carousel class="relative mx-auto mb-5 grid aspect-video w-full max-w-[calc(40dvh*16/9)] overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800">
	{#if ready}
		<Carousel bind:this={carousel} bind:index items={images}>
			{#snippet slide(image, i)}
				<div class="relative h-full w-full">
					{#if status[image.url] === 'error'}
						<div class="flex h-full flex-col items-center justify-center gap-1 px-16 text-center text-gray-600 dark:text-gray-300">
							<IconBroken class="h-9 w-9 text-gray-400 dark:text-gray-500" />
							<p class="text-sm">Gambar gagal dimuat</p>
							<button onclick={() => delete status[image.url]} class="flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-black dark:text-white">
								<IconRetry class="h-5 w-5" />Coba lagi
							</button>
						</div>
					{:else}
						{#if status[image.url] !== 'loaded'}{@render skeleton()}{/if}
						<img
							src={image.url}
							alt="Gambar {i + 1} dari {images.length}: {title}"
							width={image.width}
							height={image.height}
							loading={i === 0 ? 'eager' : 'lazy'}
							decoding="async"
							onload={() => (status[image.url] = 'loaded')}
							onerror={() => (status[image.url] = 'error')}
							class="absolute inset-0 h-full w-full object-cover transition-opacity duration-200 {status[image.url] === 'loaded' ? '' : 'opacity-0'}"
						/>
					{/if}
				</div>
			{/snippet}
		</Carousel>
		{#if images.length > 1}
			<button aria-label="Gambar sebelumnya" disabled={at === 0} onclick={() => carousel?.prev()} class="{arrow} left-2"><IconPrev class="h-7 w-7" /></button>
			<button aria-label="Gambar berikutnya" disabled={at === images.length - 1} onclick={() => carousel?.next()} class="{arrow} right-2"><IconNext class="h-7 w-7" /></button>
			<span class="absolute right-2 bottom-2 rounded-full bg-black/60 px-2.5 py-0.5 text-sm text-white tabular-nums">{at + 1}/{images.length}</span>
		{/if}
	{:else}
		{@render skeleton()}
	{/if}
</div>
