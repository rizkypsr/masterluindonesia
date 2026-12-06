<script lang="ts">
	// Paritta reader, as the Nuxt pages/paritta/[slug].vue: Chinese text with pinyin above and the
	// alternative romanisation below, zoom, a looping audio player and a recitation counter.
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { goBack } from '#lib/stores/nav.svelte.js';
	import { ui } from '#lib/stores/ui.svelte.js';
	import texts from '#lib/data/paritta-texts.json';
	import IconBack from '~icons/mdi/arrow-left';
	import IconZoomOut from '~icons/mdi/magnify-minus-outline';
	import IconZoomIn from '~icons/mdi/magnify-plus-outline';
	import IconRefresh from '~icons/mdi/refresh';
	import IconMinus from '~icons/mdi/minus';
	import IconPlus from '~icons/mdi/plus';
	import IconChevronUp from '~icons/mdi/chevron-up';
	import IconShare from '~icons/mdi/share-variant';
	import IconSlower from '~icons/mdi/minus-circle-outline';
	import IconFaster from '~icons/mdi/plus-circle-outline';
	import IconRewind from '~icons/mdi/rewind';
	import IconForward from '~icons/mdi/fast-forward';
	import IconPlay from '~icons/mdi/play';
	import IconPause from '~icons/mdi/pause';

	const paritta = $derived(texts.find((p) => p.slug === page.params.slug));

	// One syllable of pinyin per character of the title.
	const titleChars = $derived.by(() => {
		if (!paritta) return [];
		const pinyin = paritta.pinyinTitle.split(' ');
		const alt = paritta.pinyinTitleAlt.split(' ');
		return paritta.chineseTitle.split('').map((chinese, i) => ({ chinese, pinyin: pinyin[i] || '', pinyinAlt: alt[i] || '' }));
	});

	// Punctuation takes no pinyin syllable.
	const dharaniChars = $derived.by(() => {
		if (!paritta) return [];
		const pinyin = paritta.dharani.pinyin.split(' ');
		const alt = paritta.dharani.pinyinAlt.split(' ');
		let n = 0;
		return paritta.dharani.chinese.split('').map((chinese) => {
			if (/[。，、；：！？「」『』（）\s]/.test(chinese)) return { chinese, pinyin: '', pinyinAlt: '', isPunctuation: true };
			const c = { chinese, pinyin: pinyin[n] || '', pinyinAlt: alt[n] || '', isPunctuation: false };
			n++;
			return c;
		});
	});

	const audioUrl = $derived(
		paritta?.audio
			? `https://firebasestorage.googleapis.com/v0/b/master-lu-indonesia.appspot.com/o/images%2Fparitta%2Faudio${paritta.audio}.mp3?alt=media&token=e45fc412-ac8e-4c4f-8853-fa7f936678bf`
			: ''
	);

	let audio = $state<HTMLAudioElement>();
	let content = $state<HTMLDivElement>();
	let playing = $state(false);
	let currentTime = $state(0);
	let duration = $state(0);
	let rate = $state(1);
	let count = $state(0);
	let expanded = $state(true);
	let fontSize = $state(20);
	const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];

	// A new paritta (same component, other slug): start over.
	$effect(() => {
		void paritta;
		count = 0;
		currentTime = duration = 0;
		playing = false;
	});

	const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

	function togglePlay() {
		if (!audio) return;
		if (playing) return audio.pause();
		// After a failed load (offline, file missing) try the file again instead of failing at once.
		if (audio.error) audio.load();
		audio.play().catch((e: Error) => {
			// A load failure is already reported by onAudioError.
			if (e.name !== 'AbortError' && !audio?.error) ui.toast('Gagal memutar audio', 'error');
		});
	}

	function setRate(r: number) {
		rate = r;
		if (audio) audio.playbackRate = r;
	}
	const cycleRate = () => setRate(rates[(rates.indexOf(rate) + 1) % rates.length] ?? 1);
	const slower = () => rate > 0.5 && setRate(Math.round((rate - 0.1) * 10) / 10);
	const faster = () => rate < 2 && setRate(Math.round((rate + 0.1) * 10) / 10);

	const skip = (s: number) => audio && (audio.currentTime = Math.min(Math.max(0, audio.currentTime + s), duration || 0));

	/** One recitation done: count it, start the audio over and scroll back to the top. */
	function recite() {
		count++;
		if (audio) {
			audio.currentTime = 0;
			audio.play().catch(() => {});
		}
		content?.scrollTo({ top: 0, behavior: 'smooth' });
	}

	function onAudioError() {
		const err = audio?.error;
		if (err && err.code !== MediaError.MEDIA_ERR_ABORTED) ui.toast('Gagal memutar audio', 'error');
	}

	async function share() {
		if (!paritta) return;
		const url = `${location.origin}${location.pathname}`;
		const title = `${paritta.title} - ${paritta.englishTitle}`;
		if (navigator.share) {
			try {
				await navigator.share({ title, text: title, url });
			} catch {
				// cancelled
			}
			return;
		}
		try {
			await navigator.clipboard.writeText(`${title}\n${url}`);
			ui.toast('Link disalin ke clipboard', 'success');
		} catch {
			ui.toast('Gagal menyalin link', 'error');
		}
	}

	const back = () => goBack('/?tab=paritta');
</script>

<Seo
	title={paritta ? `${paritta.title} – ${paritta.englishTitle}` : 'Paritta tidak ditemukan'}
	description={paritta ? `${paritta.title} (${paritta.chineseTitle}), ${paritta.englishTitle}: teks Mandarin dengan pinyin dan audio.` : undefined}
	path={page.url.pathname}
	noindex={!paritta}
/>

{#snippet counter()}
	<div class="flex items-center justify-center gap-4">
		<button onclick={() => count > 0 && count--} aria-label="Kurangi hitungan" class="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-300 dark:bg-gray-700">
			<IconMinus class="h-6 w-6 text-black dark:text-white" />
		</button>
		<span class="w-16 text-center text-2xl font-bold text-black dark:text-white" aria-live="polite">{count}</span>
		<button onclick={recite} aria-label="Tambah hitungan" class="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
			<IconPlus class="h-6 w-6 text-black" />
		</button>
	</div>
{/snippet}

<div class="flex h-full flex-col overflow-hidden bg-white dark:bg-gray-900">
	<div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-4 dark:border-gray-700">
		<div class="flex min-w-0 items-center gap-3">
			<button aria-label="Kembali" onclick={back} class="flex items-center justify-center rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
				<IconBack class="h-6 w-6 text-black dark:text-white" />
			</button>
			<h1 class="max-w-50 truncate text-lg font-semibold text-black dark:text-white">{paritta?.title ?? 'Paritta'}</h1>
		</div>
		{#if paritta}
			<div class="flex items-center gap-2">
				<button class="p-2" aria-label="Perkecil teks" onclick={() => fontSize > 20 && (fontSize -= 2)}>
					<IconZoomOut class="h-6 w-6 text-black dark:text-white" />
				</button>
				<button class="p-2" aria-label="Perbesar teks" onclick={() => fontSize < 32 && (fontSize += 2)}>
					<IconZoomIn class="h-6 w-6 text-black dark:text-white" />
				</button>
				<button class="p-2" aria-label="Reset hitungan" onclick={() => (count = 0)}>
					<IconRefresh class="h-6 w-6 text-black dark:text-white" />
				</button>
			</div>
		{/if}
	</div>

	{#if !paritta}
		<div class="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
			<p class="text-lg text-gray-500 dark:text-gray-400">Paritta tidak ditemukan.</p>
			<a href="/?tab=paritta" class="rounded-full bg-primary px-4 py-2 font-medium text-black">Daftar paritta</a>
		</div>
	{:else}
		<div bind:this={content} class="flex-1 overflow-y-auto px-4 py-6" style="font-size: {fontSize}px;">
			<h2 class="mb-8 text-center font-bold text-black dark:text-white" style="font-size: 1.25em;">{paritta.englishTitle}</h2>

			<div class="mb-8 flex flex-wrap justify-center gap-x-4 gap-y-2" lang="zh-Hant">
				{#each titleChars as c, i (i)}
					<div class="flex flex-col items-center">
						<span class="text-gray-500 dark:text-gray-400" style="font-size: 0.75em;">{c.pinyin}</span>
						<span class="text-black dark:text-white" style="font-size: 1.5em;">{c.chinese}</span>
						<span class="text-gray-500 dark:text-gray-400" style="font-size: 0.75em;">{c.pinyinAlt}</span>
					</div>
				{/each}
			</div>

			<div class="flex flex-wrap justify-center gap-x-2 gap-y-4" lang="zh-Hant">
				{#each dharaniChars as c, i (i)}
					{#if c.isPunctuation}
						<span class="self-center text-black dark:text-white" style="font-size: 1.25em;">{c.chinese}</span>
					{:else}
						<div class="flex min-w-[1.5em] flex-col items-center">
							<span class="h-4 text-gray-500 dark:text-gray-400" style="font-size: 0.75em;">{c.pinyin}</span>
							<span class="text-black dark:text-white" style="font-size: 1.25em;">{c.chinese}</span>
							<span class="h-4 text-gray-500 dark:text-gray-400" style="font-size: 0.75em;">{c.pinyinAlt}</span>
						</div>
					{/if}
				{/each}
			</div>
		</div>

		{#if audioUrl}
			<div class="shrink-0 bg-amber-100 dark:bg-amber-900">
				<button class="flex w-full justify-center py-1" onclick={() => (expanded = !expanded)} aria-label={expanded ? 'Kecilkan pemutar' : 'Buka pemutar'} aria-expanded={expanded}>
					{#if expanded}<IconMinus class="h-6 w-6 text-black dark:text-white" />{:else}<IconChevronUp class="h-6 w-6 text-black dark:text-white" />{/if}
				</button>

				{#if expanded}
					<div class="px-4 pb-4">
						<div class="mb-2 flex items-center justify-between">
							<p class="flex-1 text-lg font-semibold text-black dark:text-white">{paritta.title}</p>
							<button onclick={share} aria-label="Bagikan" class="rounded p-1 transition-colors hover:bg-amber-200 dark:hover:bg-amber-800">
								<IconShare class="h-6 w-6 text-black dark:text-white" />
							</button>
						</div>

						<div class="mb-1 flex items-center gap-2">
							<span class="w-12 text-lg text-black dark:text-white">{fmt(currentTime)}</span>
							<input
								type="range"
								min="0"
								step="any"
								value={currentTime}
								max={duration || 100}
								aria-label="Posisi audio"
								oninput={(e) => audio && (audio.currentTime = parseFloat(e.currentTarget.value))}
								class="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-300 accent-primary"
							/>
							<span class="w-12 text-right text-lg text-black dark:text-white">{fmt(duration)}</span>
						</div>

						<div class="mb-1 flex justify-center">
							<button class="px-3 py-1 text-lg text-black dark:text-white" onclick={cycleRate} aria-label="Ganti kecepatan">{rate}x</button>
						</div>

						<div class="mb-1 flex items-center justify-center gap-4">
							<button class="p-2" onclick={slower} aria-label="Lebih lambat"><IconSlower class="h-8 w-8 text-black dark:text-white" /></button>
							<button class="p-2" onclick={() => skip(-10)} aria-label="Mundur 10 detik"><IconRewind class="h-8 w-8 text-black dark:text-white" /></button>
							<button class="flex h-14 w-14 items-center justify-center rounded-full bg-primary" onclick={togglePlay} aria-label={playing ? 'Jeda' : 'Putar'}>
								{#if playing}<IconPause class="h-8 w-8 text-black" />{:else}<IconPlay class="h-8 w-8 text-black" />{/if}
							</button>
							<button class="p-2" onclick={() => skip(10)} aria-label="Maju 10 detik"><IconForward class="h-8 w-8 text-black dark:text-white" /></button>
							<button class="p-2" onclick={faster} aria-label="Lebih cepat"><IconFaster class="h-8 w-8 text-black dark:text-white" /></button>
						</div>

						{@render counter()}
					</div>
				{/if}
			</div>
			<audio
				bind:this={audio}
				src={audioUrl}
				preload="metadata"
				ontimeupdate={() => (currentTime = audio?.currentTime ?? 0)}
				onloadedmetadata={() => {
					duration = audio?.duration ?? 0;
					if (audio) audio.playbackRate = rate;
				}}
				onplay={() => (playing = true)}
				onpause={() => (playing = false)}
				onended={recite}
				onerror={onAudioError}
			></audio>
		{:else}
			<div class="shrink-0 bg-amber-100 px-4 py-4 dark:bg-amber-900">{@render counter()}</div>
		{/if}
	{/if}
</div>

<style>
	input[type='range']::-webkit-slider-thumb {
		appearance: none;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #f59e0b;
		cursor: pointer;
	}
	input[type='range']::-moz-range-thumb {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #f59e0b;
		cursor: pointer;
		border: none;
	}
</style>
