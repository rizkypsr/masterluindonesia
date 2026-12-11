<script lang="ts" module>
	import type { CollectionGroup, MenuSetting, Topic } from '#lib/api/topics.js';

	// Fetched once per session, like the rest of the home tab.
	let cache: { menus: MenuSetting[]; topics: Topic[]; topics2: CollectionGroup[]; topics3: CollectionGroup[] } | null = null;
</script>

<script lang="ts">
	// The Ensiklopedia, Topik and Kumpulan Tanya Jawab sections of the Nuxt home tab (TabTerbaru,
	// Topics2Section, Topics3Section), each shown only when switched on in the menu settings. A section
	// whose data fails to load is left out, so the rest of the home tab is unaffected.
	import { onMount } from 'svelte';
	import TopicInfo from '#lib/components/topics/TopicInfo.svelte';
	import { fetchCollection, fetchMenuSettings, fetchTopics } from '#lib/api/topics.js';
	import IconChevron from '~icons/mdi/chevron-right';
	import IconDown from '~icons/mdi/chevron-down';

	let data = $state(cache);
	let open = $state(new Set<string>());

	const on = (code: string) => !!data?.menus.find((m) => m.code === code)?.status;

	async function load() {
		const value = <T,>(r: PromiseSettledResult<T>, fallback: T) => (r.status === 'fulfilled' ? r.value : fallback);
		const [menus, topics, topics2, topics3] = await Promise.allSettled([fetchMenuSettings(), fetchTopics(3), fetchCollection('topics2', 5), fetchCollection('topics3', 5)]);
		if (menus.status === 'rejected') console.error('Failed to load menu settings', menus.reason);
		data = cache = { menus: value(menus, []), topics: value(topics, []), topics2: value(topics2, []), topics3: value(topics3, []) };
	}

	onMount(() => {
		if (!data) load();
	});

	function toggle(key: string) {
		const next = new Set(open);
		if (next.has(key)) next.delete(key);
		else next.add(key);
		open = next;
	}

	const row = 'flex min-h-12 items-center gap-3 py-2.5 text-xl text-black hover:text-[#8f6d1e] active:text-[#8f6d1e] dark:text-white dark:hover:text-yellow-400';
	const link = 'flex min-h-11 shrink-0 items-center font-medium whitespace-nowrap text-[#8f6d1e] dark:text-yellow-400';
</script>

{#snippet collection(key: 'topics2' | 'topics3', heading: string, groups: CollectionGroup[])}
	{#if groups.some((g) => g.children?.length)}
		<section class="mt-6 px-4" aria-labelledby="home-{key}">
			<div class="mb-2 flex items-center justify-between">
				<h2 id="home-{key}" class="text-[21px] font-semibold text-black dark:text-white">{heading}</h2>
				<a href="/{key}" class={link}>Lihat semua</a>
			</div>
			<ul class="divide-y divide-gray-200 dark:divide-gray-800">
				{#each groups as g (g.id)}
					{#if g.children?.length}
						{@const k = `${key}-${g.id}`}
						<li>
							<button onclick={() => toggle(k)} aria-expanded={open.has(k)} class="{row} w-full text-left">
								<span class="flex-1">{g.title}</span>
								{#if open.has(k)}<IconDown class="h-5 w-5 shrink-0 text-gray-400" />{:else}<IconChevron class="h-5 w-5 shrink-0 text-gray-400" />{/if}
							</button>
							{#if open.has(k)}
								<ul class="pb-2 pl-4">
									{#each g.children as t (t.id)}
										<li>
											<a href="/{key}/{t.id}?title={encodeURIComponent(t.title)}" class="{row} text-lg">{t.title}</a>
										</li>
									{/each}
								</ul>
							{/if}
						</li>
					{/if}
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

{#if data}
	{#if on('topic') && data.topics.length}
		<section class="mt-6 px-4" aria-labelledby="home-topics">
			<div class="mb-2 flex items-center justify-between">
				<div class="flex items-center gap-1">
					<h2 id="home-topics" class="text-[21px] font-semibold text-black dark:text-white">Ensiklopedia</h2>
					<TopicInfo />
				</div>
				<a href="/topics" class={link}>Lihat semua</a>
			</div>
			<ul class="divide-y divide-gray-200 dark:divide-gray-800">
				{#each data.topics as t (t.id)}
					<li>
						<a href="/topics/{t.id}?title={encodeURIComponent(t.title)}" class={row}>
							<span class="flex-1">{t.title}</span>
							<IconChevron class="h-5 w-5 shrink-0 text-gray-400" />
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	{#if on('topic2')}{@render collection('topics2', 'Topik', data.topics2)}{/if}
	{#if on('topic3')}{@render collection('topics3', 'Kumpulan Tanya Jawab', data.topics3)}{/if}
{/if}
