<script lang="ts">
	// Port of the Nuxt /ai-voice-guide page: text-to-speech phone settings, step by step (signed-in users).
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { auth } from '#lib/stores/auth.svelte.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { imgAttrs } from '#lib/img.js';
	import Seo from '#lib/components/Seo.svelte';
	import IconBack from '~icons/mdi/arrow-left';
	import IconNext from '~icons/mdi/arrow-right';

	const sections = [
		{
			title: 'Pengaturan Handphone Samsung',
			alt: 'Pengaturan Samsung',
			images: [
				'/img/pengaturan-samsung-1.0ddb418f.webp',
				'/img/pengaturan-samsung-2.42cc641b.webp',
				'/img/pengaturan-samsung-3.4edea2f3.webp',
				'/img/pengaturan-samsung-4.d3c94dad.webp'
			]
		},
		{
			title: 'Pengaturan Handphone Xiaomi',
			alt: 'Pengaturan Xiaomi',
			images: [
				'/img/pengaturan-xiaomi-1.ed69a48e.webp',
				'/img/pengaturan-xiaomi-2.cf6d41b7.webp',
				'/img/pengaturan-xiaomi-3.57825508.webp',
				'/img/pengaturan-xiaomi-4.b85bebdd.webp'
			]
		}
	];
	let index = $state(sections.map(() => 0));

	// Once a step is shown, fetch the next one, so "next" shows it at once (the lazy Xiaomi
	// section fetches nothing until it is scrolled to).
	function preloadNext(i: number) {
		const next = sections[i].images[index[i] + 1];
		if (next) new Image().src = next;
	}

	onMount(() => {
		if (!auth.isAuthenticated) {
			ui.toast('Anda harus login untuk mengakses halaman ini', 'error');
			goto('/lainnya', { replaceState: true });
		}
	});
</script>

<Seo title="Panduan Text To Speech" path="/ai-voice-guide" noindex />

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<div class="flex shrink-0 items-center gap-3 bg-white px-4 py-4 shadow-md dark:bg-gray-800">
		<button aria-label="Kembali" onclick={() => goBack('/')} class="flex cursor-pointer items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
			<IconBack class="h-6 w-6 text-black dark:text-white" />
		</button>
		<h1 class="text-black dark:text-white">Panduan Text To Speech</h1>
	</div>

	{#if auth.isAuthenticated}
		<div class="flex-1 space-y-8 overflow-y-auto px-6 py-6">
			{#each sections as section, i (section.title)}
				{@const src = section.images[index[i]]}
				<div>
					<h2 class="mb-2 text-center text-lg font-semibold text-black dark:text-white">{section.title}</h2>
					<div class="mb-2 flex justify-end gap-2">
						<button aria-label="Sebelumnya" onclick={() => index[i]--} disabled={index[i] === 0} class="p-1 disabled:opacity-30">
							<IconBack class="inline-block h-6 w-6 align-baseline text-gray-400 dark:text-gray-500" />
						</button>
						<button aria-label="Berikutnya" onclick={() => index[i]++} disabled={index[i] === section.images.length - 1} class="p-1 disabled:opacity-30">
							<IconNext class="inline-block h-6 w-6 align-baseline text-black dark:text-white" />
						</button>
					</div>
					<div class="flex justify-center">
						<img
							{...imgAttrs(src)}
							{src}
							alt={section.alt}
							width="600"
							height="500"
							loading={i === 0 ? 'eager' : 'lazy'}
							onload={() => preloadNext(i)}
							class="max-h-125 rounded-lg object-contain"
						/>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
