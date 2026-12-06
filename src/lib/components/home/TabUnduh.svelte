<script lang="ts" module>
	import type { UnduhCategory } from '#lib/api/home.js';
	let cache: UnduhCategory[] | null = null;
</script>

<script lang="ts">
	// Nuxt TabUnduh: downloads by category and subcategory. A shared link `/?tab=unduh&subcategoryId=N`
	// scrolls to that subcategory.
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { fetchUnduh, type UnduhItem, type UnduhSub } from '#lib/api/home.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import IconSpinner from '~icons/svg-spinners/ring-resize';
	import IconShare from '~icons/mdi/share-variant';
	import IconExternal from '~icons/mdi/open-in-new';

	let categories = $state(cache);
	let failed = $state(false);

	async function load() {
		failed = false;
		try {
			categories = cache = await fetchUnduh();
		} catch {
			failed = true;
		}
	}

	async function scrollToShared() {
		const id = page.url.searchParams.get('subcategoryId');
		if (!id) return;
		await tick();
		const el = document.getElementById(`subcategory-${id}`);
		const box = el?.closest('.overflow-y-auto');
		if (!el || !box) return;
		const offset = el.getBoundingClientRect().top - box.getBoundingClientRect().top - 16;
		box.scrollTo({ top: box.scrollTop + offset, behavior: 'smooth' });
	}

	onMount(async () => {
		if (!categories) await load();
		scrollToShared();
	});

	function open(item: UnduhItem) {
		const url = item.link_url || item.url;
		if (url) window.open(url, '_blank', 'noopener');
	}

	async function share(sub: UnduhSub) {
		const url = `${location.origin}${location.pathname}?tab=unduh&subcategoryId=${sub.id}`;
		if (navigator.share) {
			try {
				await navigator.share({ title: sub.title, url });
				return;
			} catch (e) {
				if ((e as Error).name === 'AbortError') return;
			}
		}
		try {
			await navigator.clipboard.writeText(url);
			ui.toast('Link disalin ke clipboard', 'success');
		} catch {
			ui.toast('Gagal menyalin link', 'error');
		}
	}
</script>

<div class="px-4 pb-6">
	{#if failed}
		<div class="py-12 text-center">
			<p class="text-red-500 dark:text-red-400">Gagal memuat data</p>
			<button onclick={load} class="mt-4 rounded-lg border border-primary px-4 py-2 font-medium text-black dark:text-white">Coba lagi</button>
		</div>
	{:else if !categories}
		<div class="flex justify-center py-12"><IconSpinner class="h-8 w-8 text-primary" /></div>
	{:else}
		<div class="space-y-6">
			{#each categories as category (category.id)}
				<div>
					<h2 class="mb-4 border-b border-gray-300 pb-2 text-xl font-bold text-black dark:border-gray-600 dark:text-white">{category.title}</h2>
					<div class="space-y-6">
						{#each category.sub ?? [] as sub (sub.id)}
							<div id="subcategory-{sub.id}">
								<div class="mb-3 flex items-center justify-between">
									<h3 class="flex-1 text-lg font-semibold text-black italic dark:text-white">{sub.title}</h3>
									<button onclick={() => share(sub)} aria-label="Bagikan {sub.title}" class="rounded p-1 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700">
										<IconShare class="h-5 w-5 text-black dark:text-white" />
									</button>
								</div>
								<div class="mb-6 grid grid-cols-3 gap-3">
									{#each sub.unduh ?? [] as item (item.id)}
										<button onclick={() => open(item)} class="cursor-pointer text-left">
											<div class="relative">
												<img src={item.cover} alt={item.title} loading="lazy" decoding="async" width="200" height="267" class="aspect-3/4 w-full rounded-lg object-cover shadow-md" />
												{#if item.is_pdf}
													<div class="absolute top-1 right-1 rounded bg-red-600 px-1.5 py-0.5 text-xs text-white">PDF</div>
												{/if}
												{#if item.link_url && !item.url}
													<div class="absolute top-1 right-1 rounded bg-blue-600 px-1.5 py-0.5 text-xs text-white"><IconExternal class="h-3 w-3" /></div>
												{/if}
											</div>
											<p class="mt-2 line-clamp-4 text-center text-lg text-black dark:text-white">{item.title}</p>
										</button>
									{/each}
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
