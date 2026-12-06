<script lang="ts" generics="T">
	// Scroll-snap carousel standing in for Nuxt UI's UCarousel (Embla) on the Beranda tabs.
	// `loop` renders the slides three times and jumps back to the middle copy when a scroll ends
	// outside it, so the first slide has the last one peeking on its left (as Embla's loop does).
	import { onMount, type Snippet } from 'svelte';

	let {
		items,
		slide,
		basis = '100%',
		gap = 0,
		loop = false,
		autoplay = 0,
		index = $bindable(0),
		class: className = ''
	}: {
		items: T[];
		slide: Snippet<[T, number]>;
		/** Slide width, e.g. '80%'. */
		basis?: string;
		/** Space between slides in px. */
		gap?: number;
		loop?: boolean;
		/** Auto-advance every N ms (0 = off). Pauses while the user touches the carousel. */
		autoplay?: number;
		index?: number;
		class?: string;
	} = $props();

	let el = $state<HTMLDivElement>();
	const copies = $derived(loop && items.length > 1 ? 3 : 1);
	const rendered = $derived(Array.from({ length: copies }, () => items).flat());
	const offset = $derived(copies === 3 ? items.length : 0);

	const slides = () => (el ? (Array.from(el.children) as HTMLElement[]) : []);
	const leftOf = (s: HTMLElement) => s.offsetLeft - (el!.clientWidth - s.offsetWidth) / 2;

	/** Index of the slide nearest the centre, among the rendered copies. */
	function nearest() {
		if (!el) return 0;
		let best = 0;
		let dist = Infinity;
		slides().forEach((s, i) => {
			const d = Math.abs(leftOf(s) - el!.scrollLeft);
			if (d < dist) [best, dist] = [i, d];
		});
		return best;
	}

	function go(raw: number, smooth = true) {
		const s = slides()[raw];
		if (el && s) el.scrollTo({ left: leftOf(s), behavior: smooth ? 'smooth' : 'instant' });
	}

	export function scrollTo(i: number) {
		go(i + offset);
	}
	export function next() {
		const n = items.length;
		if (!n) return;
		const cur = nearest();
		if (copies === 3) go(cur + 1);
		else go(cur + 1 < n ? cur + 1 : loop ? 0 : cur);
	}
	export function prev() {
		const n = items.length;
		if (!n) return;
		const cur = nearest();
		if (copies === 3) go(cur - 1);
		else go(cur > 0 ? cur - 1 : loop ? n - 1 : cur);
	}

	let settle: ReturnType<typeof setTimeout> | undefined;
	function onscroll() {
		const n = items.length;
		if (!n) return;
		index = nearest() % n;
		clearTimeout(settle);
		settle = setTimeout(() => {
			const cur = nearest();
			if (copies === 3 && (cur < n || cur >= 2 * n)) go((cur % n) + n, false);
		}, 150);
	}

	let touching = false;
	onMount(() => {
		// Start on the first slide of the middle copy.
		requestAnimationFrame(() => go(offset + index, false));
		if (!autoplay) return;
		const timer = setInterval(() => {
			if (!touching && document.visibilityState === 'visible') next();
		}, autoplay);
		return () => {
			clearInterval(timer);
			clearTimeout(settle);
		};
	});
</script>

<div
	bind:this={el}
	role="group"
	aria-roledescription="carousel"
	{onscroll}
	onpointerdown={() => (touching = true)}
	onpointerup={() => (touching = false)}
	onpointercancel={() => (touching = false)}
	onpointerleave={() => (touching = false)}
	class="scrollbar-hide relative flex snap-x snap-mandatory overflow-x-auto {className}"
	style="gap: {gap}px;"
>
	{#each rendered as item, i (i)}
		<div class="shrink-0 snap-center" style="flex-basis: {basis}; width: {basis};">
			{@render slide(item, i % Math.max(items.length, 1))}
		</div>
	{/each}
</div>
