<script lang="ts">
	// Nuxt TabTentang: static sections and the "Lima Pusaka XLFM" carousel.
	import { imgAttrs } from '#lib/img.js';
	import Carousel from './Carousel.svelte';
	import IconArrowRight from '~icons/mdi/arrow-right';

	const limaPusaka = [
		{
			title: 'Membaca paritta',
			description:
				'Membina diri tanpa membaca paritta, itu sama dengan tidak membina diri. Sembahyang kepada Buddha tanpa membaca paritta, itu sama dengan tidak sembahyang kepada Buddha.',
			image: `/img/tentang/image3.7817c57f.webp`,
			href: '/tentang/lima-pusaka/membaca-paritta'
		},
		{
			title: 'Berikrar',
			description:
				'Berikrar adalah memohon di dalam hati atau dengan pelan di depan Guan Shi Yin Pu Sa berwelas asih memberikati Anda dari membantu Anda menyelesaikan suatu masalah, kebingungan, depresi, menguraikan bencana besar dan kecil.',
			image: `/img/tentang/image4.973edfa4.webp`,
			href: '/tentang/lima-pusaka/berikrar'
		},
		{
			title: 'Melepaskan makhluk hidup',
			description:
				'Melepaskan makhluk hidup berarti membina dengan uang, berdana dengan Dharma, berdana dengan membebaskan makhluk lain dari ketakutan, berdana dalam tiga hal ini, adalah pahala yang tak terhingga.',
			image: `/img/tentang/image5.9c16f982.webp`,
			href: '/tentang/lima-pusaka/melepaskan-makhluk-hidup'
		},
		{
			title: 'Membaca Bai Hua Fo Fa',
			description:
				'BHFF adalah ajaran Buddhis mendalam yang disajikan dari bahasa sehari-hari agar semua makhluk yang berkarma bisa membina diri di zaman akhir Dharma ini untuk memahami kebenaran akan duniawi ini dan terbebas dari 6 alam reinkarnasi.',
			image: `/img/tentang/image6.7834a5ae.webp`,
			href: '/tentang/lima-pusaka/membaca-bai-hua-fo-fa'
		},
		{
			title: 'Pertobatan Agung',
			description:
				'Kehidupan manusia tidak bisa terlepas dari Pertobatan. Terlalu banyak kesalahan yang telah kita lakukan, hanya dengan bertobat setulus hati baru bisa menghilangkan karma buruk di dalam hati dan penyesalan.',
			image: `/img/tentang/image7.21d50849.webp`,
			href: '/tentang/lima-pusaka/pertobatan-agung'
		}
	];

	let carousel = $state<Carousel<(typeof limaPusaka)[number]>>();
	let active = $state(0);
	const btn =
		'inline-flex items-center rounded-md border border-yellow-600 px-4 py-2 text-sm font-medium text-gray-800 transition-colors dark:border-yellow-500 dark:text-yellow-400';
</script>

<div class="pb-6">
	<div class="relative bg-linear-to-b from-white via-yellow-50 to-yellow-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-800">
		<div class="px-4 pt-6 pb-4">
			<h2 class="mb-4 text-2xl font-bold text-gray-900 dark:text-white">Xin Ling Fa Men</h2>
			<p class="mb-1 text-base text-gray-700 dark:text-gray-300">Xin Ling adalah Gembok</p>
			<p class="mb-1 text-base text-gray-700 dark:text-gray-300">Fa Men adalah kuncinya</p>
			<p class="mb-4 text-base text-gray-700 dark:text-gray-300">Menggunakan Pintu Dharma untuk membuka jiwamu, maka itu adalah "Xin Ling Fa Men"</p>
			<a href="/tentang/xin-ling-fa-men?from=tentang" class="{btn} hover:bg-yellow-50 dark:hover:bg-gray-700">
				Selengkapnya <IconArrowRight class="ml-2 h-4 w-4" />
			</a>
		</div>
		<div class="relative flex justify-center overflow-hidden">
			<img {...imgAttrs('/img/tentang/image1.2f609c39.webp')} src="/img/tentang/image1.2f609c39.webp" alt="Xin Ling Fa Men" loading="eager" class="w-full" fetchpriority="high" />
		</div>
	</div>

	<div class="relative mb-6 bg-[#ffefce] dark:bg-gray-800">
		<div class="px-4 pt-6 pb-4">
			<h2 class="mb-4 text-2xl font-bold text-gray-900 dark:text-white">Master Lu Jun Hong</h2>
			<p class="mb-4 text-sm text-gray-800 dark:text-gray-300">
				Master Jun Hong Lu (Justice of the Peace) adalah Presiden, Direktur dan Pendiri stasiun TV dan Radio 2OR Australia Oriental yang sangat dihormati dan pemimpin terkemuka Komunitas Tionghoa di Australia.
			</p>
			<a href="/tentang/master-lu-jun-hong" class="{btn} hover:bg-yellow-200 dark:hover:bg-gray-700">
				Selengkapnya <IconArrowRight class="ml-2 h-4 w-4" />
			</a>
		</div>
		<div class="relative overflow-hidden">
			<img {...imgAttrs('/img/tentang/image2.44a79dfe.webp')} src="/img/tentang/image2.44a79dfe.webp" alt="Master Lu Jun Hong" loading="lazy" class="w-full" />
		</div>
	</div>

	<div class="relative">
		<Carousel bind:this={carousel} bind:index={active} items={limaPusaka} class="items-start">
			{#snippet slide(item)}
				<div class="px-4 pt-6 pb-4">
					<h2 class="mb-2 text-2xl font-bold text-gray-900 dark:text-white">Lima Pusaka XLFM</h2>
					<h3 class="mb-3 text-lg font-semibold text-gray-900 dark:text-white">{item.title}</h3>
					<p class="mb-4 text-sm text-gray-600 dark:text-gray-400">{item.description}</p>
					<a href={item.href} class="{btn} hover:bg-yellow-50 dark:hover:bg-gray-800">
						Selengkapnya <IconArrowRight class="ml-2 h-4 w-4" />
					</a>
				</div>
				<div class="relative overflow-hidden">
					<img {...imgAttrs(item.image)} src={item.image} alt={item.title} loading="lazy" class="w-full" />
				</div>
			{/snippet}
		</Carousel>

		<div class="mt-4 flex items-center justify-between px-4">
			<div class="flex items-center gap-2">
				{#each limaPusaka as item, i (item.href)}
					<button
						onclick={() => carousel?.scrollTo(i)}
						aria-label="Ke slide {i + 1}"
						class="rounded-full transition-all duration-300 {active === i ? 'h-2 w-8 bg-yellow-600 dark:bg-yellow-500' : 'h-2 w-2 bg-yellow-200 dark:bg-gray-600'}"
					></button>
				{/each}
			</div>
			<button onclick={() => carousel?.next()} class="p-2" aria-label="Slide berikutnya">
				<IconArrowRight class="inline-block h-6 w-6 align-baseline text-gray-800 dark:text-white" />
			</button>
		</div>
	</div>
</div>
