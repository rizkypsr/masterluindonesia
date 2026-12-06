<script lang="ts" module>
	import type { ContactCountry } from '#lib/api/home.js';
	let cache: ContactCountry[] | null = null;
</script>

<script lang="ts">
	// Nuxt TabContact: centres by country and city, searchable.
	import { onMount, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { fetchContacts, type ContactDetail } from '#lib/api/home.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	// Heroicons, as in the Nuxt page (UIcon i-heroicons-*).
	import IconSpinner from '~icons/heroicons/arrow-path';
	import IconSearch from '~icons/heroicons/magnifying-glass';
	import IconChevron from '~icons/heroicons/chevron-down';
	import IconPin from '~icons/heroicons/map-pin';
	import IconPhone from '~icons/heroicons/phone';
	import IconMail from '~icons/heroicons/envelope';
	import IconWeb from '~icons/heroicons/globe-alt';
	import IconShare from '~icons/heroicons/share';

	let countries = $state(cache);
	let failed = $state(false);
	let query = $state('');
	const openCountries = new SvelteSet<string>();
	const openCities = new SvelteSet<string>();

	async function load() {
		failed = false;
		try {
			countries = cache = await fetchContacts();
		} catch {
			failed = true;
		}
	}
	onMount(() => {
		if (!countries) load();
	});

	const filtered = $derived.by(() => {
		const all = countries ?? [];
		const q = query.toLowerCase();
		if (!q) return all;
		return all
			.map((country) => {
				const contact = (country.contact ?? [])
					.map((city) => {
						const detail = (city.detail ?? []).filter(
							(d) =>
								(d.name ?? '').toLowerCase().includes(q) ||
								(d.address ?? '').toLowerCase().includes(q) ||
								city.city.toLowerCase().includes(q) ||
								country.country.toLowerCase().includes(q)
						);
						return detail.length ? { ...city, detail } : null;
					})
					.filter((c) => c !== null);
				return contact.length ? { ...country, contact } : null;
			})
			.filter((c) => c !== null);
	});

	// The Nuxt page unmounts a country/city the search hides, so it comes back closed: forget
	// the open state of everything not in the current result.
	$effect(() => {
		const countryKeys = new Set(filtered.map((c) => c.country));
		const cityKeys = new Set(filtered.flatMap((c) => c.contact.map((city) => `${c.country}/${city.city}`)));
		untrack(() => {
			for (const k of [...openCountries]) if (!countryKeys.has(k)) openCountries.delete(k);
			for (const k of [...openCities]) if (!cityKeys.has(k)) openCities.delete(k);
		});
	});

	const toggle = (set: SvelteSet<string>, key: string) => (set.has(key) ? set.delete(key) : set.add(key));

	function call(phone: string) {
		// First number of "604-285-5029 / 604-500-1829" (the Nuxt page stripped the "/" before
		// splitting, dialling both numbers as one).
		const clean = (phone.split('/')[0] ?? '').replace(/[^\d+]/g, '');
		window.open(`tel:${clean}`, '_self');
	}
	const email = (address: string) => window.open(`mailto:${address}`, '_self');
	const website = (site: string) => window.open(site.startsWith('http') ? site : `https://${site}`, '_blank', 'noopener');
	const maps = (url: string) => window.open(url, '_blank', 'noopener');

	async function share(d: ContactDetail) {
		const text = `${d.name}\n${d.address}\nTelp: ${d.telp}\nEmail: ${d.email}\nWebsite: ${d.website}`;
		if (navigator.share) {
			try {
				await navigator.share({ title: d.name, text });
			} catch {
				// cancelled
			}
			return;
		}
		try {
			await navigator.clipboard.writeText(text);
			ui.toast('Kontak disalin ke clipboard', 'success');
		} catch {
			ui.toast('Gagal menyalin kontak', 'error');
		}
	}

	const action = 'flex h-10 w-10 items-center justify-center rounded-full bg-[#f8d177] dark:bg-yellow-500';
</script>

<div class="px-4 pb-2">
	<h1 class="text-2xl font-bold text-black dark:text-white">Hubungi Xin Ling Fa Men</h1>
	<p class="mb-4 text-2xl font-bold text-black dark:text-white">心灵法门</p>

	<label class="mb-6 flex w-full items-center gap-2 rounded-md bg-white px-3 py-2 ring-1 ring-gray-300 focus-within:ring-2 focus-within:ring-primary dark:bg-gray-800 dark:ring-gray-600">
		<IconSearch class="h-6 w-6 shrink-0 text-gray-400" />
		<input bind:value={query} type="search" placeholder="Cari Kontak" aria-label="Cari Kontak" class="flex-1 bg-transparent text-base text-black outline-none placeholder:text-gray-400 dark:text-white" />
	</label>

	{#if failed}
		<div class="py-12 text-center">
			<p class="text-red-500 dark:text-red-400">Gagal memuat data</p>
			<button onclick={load} class="mt-4 inline-flex items-center rounded-md px-2.5 py-1.5 text-sm font-medium text-primary ring ring-primary/50 ring-inset hover:bg-primary/10">Coba Lagi</button>
		</div>
	{:else if !countries}
		<div class="flex justify-center py-12"><IconSpinner class="h-8 w-8 animate-spin text-primary" /></div>
	{:else}
		<div class="space-y-3">
			{#each filtered as country (country.flag + country.country)}
				{@const countryOpen = openCountries.has(country.country)}
				<div class="rounded-xl bg-white shadow-sm dark:bg-gray-800">
					<button onclick={() => toggle(openCountries, country.country)} aria-expanded={countryOpen} class="flex w-full items-center justify-between px-4 py-5">
						<span class="flex items-center gap-3">
							<img src="https://flagsapi.com/{country.flag}/flat/64.png" alt={country.country} loading="lazy" width="32" height="24" class="h-6 w-8 object-cover" />
							<span class="text-left text-lg font-medium text-black dark:text-white">{country.country}</span>
						</span>
						<IconChevron class="h-5 w-5 text-gray-500 transition-transform dark:text-gray-400 {countryOpen ? 'rotate-180' : ''}" />
					</button>
					{#if countryOpen}
						<div class="space-y-2 px-4 pb-4">
							{#each country.contact as city (city.city)}
								{@const key = `${country.country}/${city.city}`}
								{@const cityOpen = openCities.has(key)}
								<div class="rounded-xl border border-gray-100 bg-[#fffbeb] shadow-sm dark:border-gray-600 dark:bg-gray-700">
									<button onclick={() => toggle(openCities, key)} aria-expanded={cityOpen} class="flex w-full items-center justify-between px-4 py-3">
										<span class="text-left text-lg font-medium text-black dark:text-white">{city.city}</span>
										<span class="flex items-center gap-2">
											<span class="rounded-full bg-[#f8cb45] px-2.5 py-0.5 text-lg font-semibold text-black dark:bg-yellow-500">{city.detail.length}</span>
											<IconChevron class="h-5 w-5 text-gray-500 transition-transform dark:text-gray-400 {cityOpen ? 'rotate-180' : ''}" />
										</span>
									</button>
									{#if cityOpen}
										<div class="space-y-4 px-4 pb-4">
											{#each city.detail as d (d.id)}
												<div class="rounded-xl bg-amber-50 p-4 dark:bg-gray-600">
													<h3 class="mb-3 font-bold whitespace-pre-line text-black dark:text-white">{d.name}</h3>
													{#if d.address}
														<div class="mb-2 flex gap-2">
															<IconPin class="mt-0.5 h-5 w-5 shrink-0 text-black dark:text-white" />
															<p class="text-lg whitespace-pre-line text-gray-700 dark:text-gray-300">{d.address}</p>
														</div>
													{/if}
													{#if d.telp}
														<div class="mb-2 flex gap-2">
															<IconPhone class="h-5 w-5 shrink-0 text-black dark:text-white" />
															<p class="text-lg text-gray-700 dark:text-gray-300">{d.telp}</p>
														</div>
													{/if}
													{#if d.email}
														<div class="mb-2 flex gap-2">
															<IconMail class="h-5 w-5 shrink-0 text-black dark:text-white" />
															<p class="text-lg text-gray-700 dark:text-gray-300">{d.email}</p>
														</div>
													{/if}
													{#if d.website}
														<div class="mb-4 flex gap-2">
															<IconWeb class="h-5 w-5 shrink-0 text-black dark:text-white" />
															<p class="text-lg break-all text-gray-700 dark:text-gray-300">{d.website}</p>
														</div>
													{/if}
													<div class="mt-4 flex justify-center gap-4">
														{#if d.telp}<button onclick={() => call(d.telp)} class={action} aria-label="Telepon"><IconPhone class="h-5 w-5 text-white" /></button>{/if}
														{#if d.email}<button onclick={() => email(d.email)} class={action} aria-label="Email"><IconMail class="h-5 w-5 text-white" /></button>{/if}
														{#if d.website}<button onclick={() => website(d.website)} class={action} aria-label="Website"><IconWeb class="h-5 w-5 text-white" /></button>{/if}
														{#if d.maps}<button onclick={() => maps(d.maps)} class={action} aria-label="Peta"><IconPin class="h-5 w-5 text-white" /></button>{/if}
														<button onclick={() => share(d)} class={action} aria-label="Bagikan"><IconShare class="h-5 w-5 text-white" /></button>
													</div>
												</div>
											{/each}
										</div>
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/each}
			{#if filtered.length === 0 && query}
				<p class="py-8 text-center text-gray-500 dark:text-gray-400">Tidak ada hasil untuk "{query}"</p>
			{/if}
		</div>
	{/if}
</div>
