<script lang="ts">
	// Nuxt TabEdukasi: section cards and the "Xiao Fang Zi" carousel with its equipment picture.
	import Carousel from './Carousel.svelte';
	import IconArrowRight from '~icons/mdi/arrow-right';
	import IconArrowLeft from '~icons/mdi/arrow-left';
	import IconPlus from '~icons/mdi/plus';
	import IconClose from '~icons/mdi/close';

	const FB = 'https://firebasestorage.googleapis.com/v0/b/master-lu-indonesia.appspot.com/o/images%2F';
	const X = `${FB}xfz%2F`;
	const img = {
		xfz: `${X}xfz_full.png?alt=media&token=a3ecb219-8552-4f51-acc0-9c4688c48a93`,
		counter: `${X}counter.png?alt=media&token=b5437729-203e-4107-a12a-b06cd45a9c1f`,
		kain: `${X}kain.png?alt=media&token=77715de1-05ab-4e7a-ab7e-90e8df7461bf`,
		penaMerah: `${X}pen_full.png?alt=media&token=2bf2ef24-256a-4921-a2a1-223b7237394e`,
		penaHitam: `${X}black_pen.png?alt=media&token=596786cf-9bd4-4ad2-af2f-52e5093a82a9`,
		amplop: `${X}amplop.png?alt=media&token=c1698c89-0335-483b-ae36-28825a315908`,
		buku: `${X}book.png?alt=media&token=c0b11515-be28-4df3-8f11-0edd6bc21222`
	};

	const perlengkapan: Record<string, { title: string; image: string; description: string }> = {
		xfz: {
			title: 'Kertas Xiao Fang Zi Kosong',
			image: img.xfz,
			description: 'Kertas kuning khusus untuk mencatat bacaan paritta. Terdiri dari 4 kolom untuk Da Bei Zhou, Xin Jing, Wang Sheng Zhou, dan Qi Fo Mie Zui Zhen Yan.'
		},
		counter: { title: 'Alat Penghitung', image: img.counter, description: 'Alat penghitung untuk membantu menghitung jumlah bacaan paritta yang telah dibaca.' },
		kain: { title: 'Kain Merah', image: img.kain, description: 'Kain merah digunakan sebagai alas saat membakar Xiao Fang Zi untuk menunjukkan rasa hormat.' },
		'pena-merah': {
			title: 'Pena Merah',
			image: img.penaMerah,
			description: 'Pena merah digunakan untuk memberi titik pada Xiao Fang Zi setiap kali selesai membaca satu kali paritta.'
		},
		'pena-hitam': { title: 'Pena Hitam', image: img.penaHitam, description: 'Pena hitam digunakan untuk menulis nama penerima dan tanggal pada Xiao Fang Zi.' },
		amplop: { title: 'Amplop Merah', image: img.amplop, description: 'Amplop merah digunakan untuk menyimpan Xiao Fang Zi yang sudah selesai sebelum dibakar.' },
		buku: {
			title: 'Buku Paritta',
			image: img.buku,
			description: 'Buku kumpulan paritta Buddha yang berisi bacaan Da Bei Zhou, Xin Jing, Wang Sheng Zhou, dan Qi Fo Mie Zui Zhen Yan.'
		}
	};

	interface XfzItem {
		id: number;
		title: string;
		height: string;
		images: string[];
		contentTitle?: string;
		content?: string;
	}
	const xfzItems: XfzItem[] = [
		{ id: 1, title: 'Xiao Fang Zi', height: 'h-auto', images: [`${X}xfz-2.png?alt=media&token=882e2ea1-1778-4d65-8a18-b71fb8deea82`] },
		{ id: 2, title: 'Perlengkapan Wajib Xiao Fang Zi', height: 'h-32', images: [] },
		{ id: 3, title: 'Bagian Bacaan di Xiao Fang Zi', height: 'h-auto', images: [`${X}bagian_baca_xfz.png?alt=media&token=35da47a8-2795-428c-9f93-47ec8faa9db4`] },
		{
			id: 4,
			title: 'Cara Penulisan Nama Penerima',
			height: 'h-96',
			images: [`${X}write_name.png?alt=media&token=466f754a-c696-4cac-b2d1-6c4a3683f76a`],
			contentTitle: 'Keterangan',
			content: '1. Untuk Diri Sendiri\nUntuk Almarhum\nUntuk Arwah Anak Keguguran\nUntuk Arwah Penunggu Rumah\nUntuk Menguraikan Ikatan Karma Buruk'
		},
		{
			id: 5,
			title: 'Memberi Titik Pada Xiao Fang Zi',
			height: 'h-96',
			images: [img.xfz],
			contentTitle: 'Beri Titik',
			content: 'Memberi titik dengan pena merah diawali dari sisi bawah terlebih dahulu'
		},
		{
			id: 6,
			title: 'Permohonan Setelah Membakar XFZ',
			height: 'h-auto',
			images: [`${X}animasi_permohonan.png?alt=media&token=a108f19b-2919-4a16-aad6-6fc16ade839d`],
			content:
				'Memohon kepada Na Mo Da Ci Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Telah membantu saya memberikan berapa lembar Xiao Fang Zi untuk YYY'
		}
	];

	// Picture pieces of slide 2, each with a "+" button opening its description.
	const pieces = [
		{ key: 'xfz', src: img.xfz, alt: 'Xiao Fang Zi', box: 'left-0 top-0 w-36', plus: 'bottom-4 right-0' },
		{ key: 'counter', src: img.counter, alt: 'Counter', box: 'right-8 top-0 w-16', plus: '-bottom-2 left-1/2 -translate-x-1/2' },
		{ key: 'kain', src: img.kain, alt: 'Kain Merah', box: 'right-4 top-24 w-24', plus: '-bottom-2 left-1/2 -translate-x-1/2' },
		{ key: 'pena-merah', src: img.penaMerah, alt: 'Pena Merah', box: 'left-10 top-[48%] w-28', plus: 'top-4 right-0' },
		{ key: 'pena-hitam', src: img.penaHitam, alt: 'Pena Hitam', box: 'right-8 top-[50%] w-24', plus: '-bottom-2 left-1/2 -translate-x-1/2' },
		{ key: 'amplop', src: img.amplop, alt: 'Amplop', box: 'left-4 top-[76%] w-24', plus: '-bottom-2 right-0' },
		{ key: 'buku', src: img.buku, alt: 'Buku Paritta', box: 'right-4 top-[80%] w-24', plus: 'top-0 right-0' }
	];

	const sections = [
		{ lines: ['Tata Cara', 'Sembahyang'], href: '/edukasi/tata-cara-sembahyang', alt: 'Tata Cara Sembahyang', tint: true, src: `${FB}WhatsApp%20Image%202026-04-15%20at%2014.41.46.jpeg?alt=media&token=1c2c293b-3678-44a9-b2dd-08aa831e127b` },
		{ lines: ['Altar Besar'], href: '/edukasi/altar-besar', alt: 'Altar Besar', tint: false, src: `${FB}altarbesar%2Fimage_1.png?alt=media&token=4c54233e-4de3-4982-ba38-cd3f80e78b97` },
		{ lines: ['Altar Kecil'], href: '/edukasi/altar-kecil', alt: 'Altar Kecil', tint: true, src: `${FB}altarkecil%2Faltar_kecil.png?alt=media&token=339fefa9-d2be-4124-9d98-98cca6501f41` },
		{ lines: ['Permohonan', 'Bimbingan Spiritual'], href: '/edukasi/permohonan-bimbingan-spiritual', alt: 'Permohonan Bimbingan Spiritual', tint: false, src: `${FB}bimbingansp.jpeg?alt=media&token=80a558f8-43b3-440e-ac37-2bb0c898424e` },
		{ lines: ['Permohonan', 'Penggantian Nama'], href: '/edukasi/permohonan-penggantian-nama', alt: 'Permohonan Penggantian Nama', tint: true, src: `${FB}WhatsApp%20Image%202026-04-15%20at%2014.41.34.jpeg?alt=media&token=fbba3e42-b482-460a-8ff3-dc5deed2a82d` }
	];

	let carousel = $state<Carousel<XfzItem>>();
	let active = $state(0);
	let selected = $state<(typeof perlengkapan)[string] | null>(null);

	const btn =
		'inline-flex items-center rounded-md border border-yellow-600 px-4 py-2 text-sm font-medium text-gray-800 transition-colors dark:border-yellow-500 dark:text-yellow-400';
	const btnHover = (tint: boolean) => (tint ? 'hover:bg-yellow-200 dark:hover:bg-gray-700' : 'hover:bg-yellow-50 dark:hover:bg-gray-800');
	const bg = (tint: boolean) => (tint ? 'bg-[#ffefce] dark:bg-gray-800' : 'bg-white dark:bg-gray-900');
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (selected = null)} />

{#snippet more(href: string, tint: boolean)}
	<a {href} class="{btn} {btnHover(tint)}">Selengkapnya <IconArrowRight class="ml-2 h-4 w-4" /></a>
{/snippet}

<div class="pb-6">
	<div class="relative {bg(false)}">
		<div class="px-4 pt-6 pb-4">
			<h2 class="mb-4 text-4xl font-semibold text-gray-900 dark:text-white">Baca PR</h2>
			{@render more('/edukasi/baca-pr', false)}
		</div>
		<div class="relative overflow-hidden">
			<img src="{FB}image_1.png?alt=media&token=1b87c221-01cd-4b24-a4a2-0f2f22288c10" alt="Baca PR" width="768" height="400" class="w-full" />
		</div>
	</div>

	<div class="relative {bg(true)}">
		<Carousel bind:this={carousel} bind:index={active} items={xfzItems} class="items-start">
			{#snippet slide(item)}
				<div class="px-4 pt-6">
					<p class="mb-1 text-sm text-gray-600 dark:text-gray-400">Xiao Fang Zi</p>
					<h2 class="mb-4 text-4xl font-semibold text-gray-900 dark:text-white">{item.title}</h2>
					{@render more('/edukasi/xiao-fang-zi', true)}
					{#if item.content}
						<div class="mt-4">
							{#if item.contentTitle}<h3 class="mb-2 font-bold text-gray-900 dark:text-white">{item.contentTitle}</h3>{/if}
							<p class="text-sm whitespace-pre-line text-gray-700 dark:text-gray-300">{item.content}</p>
						</div>
					{/if}
				</div>
				<div class="mt-4 px-4">
					{#if item.id === 2}
						<div class="relative min-h-125">
							{#each pieces as p (p.key)}
								<div class="absolute {p.box}">
									<img src={p.src} alt={p.alt} loading="lazy" class="w-full object-contain" />
									<button
										onclick={() => (selected = perlengkapan[p.key])}
										aria-label="Info {perlengkapan[p.key].title}"
										class="absolute {p.plus} flex h-8 w-8 items-center justify-center rounded-full bg-black shadow-lg"
									>
										<IconPlus class="h-5 w-5 text-white" />
									</button>
								</div>
							{/each}
						</div>
					{:else if item.images.length === 1}
						<img src={item.images[0]} alt={item.title} loading="lazy" class="w-full rounded-lg object-contain {item.height}" />
					{:else if item.images.length === 2}
						<div class="grid grid-cols-2 items-end gap-4">
							{#each item.images as src (src)}<img {src} alt={item.title} loading="lazy" class="max-h-72 w-full rounded-lg object-contain" />{/each}
						</div>
					{:else}
						<div class="grid grid-cols-2 items-end gap-2">
							{#each item.images as src (src)}<img {src} alt={item.title} loading="lazy" class="w-full rounded-lg object-contain {item.height}" />{/each}
						</div>
					{/if}
				</div>
			{/snippet}
		</Carousel>

		<div class="flex items-center justify-between px-4 py-4">
			<button onclick={() => carousel?.prev()} class="p-2" aria-label="Slide sebelumnya">
				<IconArrowLeft class="h-6 w-6 text-gray-800 dark:text-white" />
			</button>
			<div class="flex items-center gap-2">
				{#each xfzItems as item, i (item.id)}
					<button
						onclick={() => carousel?.scrollTo(i)}
						aria-label="Ke slide {i + 1}"
						class="rounded-full transition-all duration-300 {active === i ? 'h-2 w-8 bg-yellow-600 dark:bg-yellow-500' : 'h-2 w-2 bg-yellow-300 dark:bg-gray-600'}"
					></button>
				{/each}
			</div>
			<button onclick={() => carousel?.next()} class="p-2" aria-label="Slide berikutnya">
				<IconArrowRight class="h-6 w-6 text-gray-800 dark:text-white" />
			</button>
		</div>
	</div>

	{#each sections as s (s.href)}
		<div class="relative {bg(s.tint)}">
			<div class="px-4 pt-6 pb-4">
				{#each s.lines as line, i (line)}
					<h2 class="text-4xl font-semibold text-gray-900 dark:text-white {i === s.lines.length - 1 ? 'mb-4' : 'mb-1'}">{line}</h2>
				{/each}
				{@render more(s.href, s.tint)}
			</div>
			<div class="relative overflow-hidden">
				<img src={s.src} alt={s.alt} loading="lazy" width="768" height="400" class="w-full" />
			</div>
		</div>
	{/each}
</div>

{#if selected}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onclick={() => (selected = null)}>
		<div
			class="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800"
			role="dialog"
			aria-modal="true"
			aria-label={selected.title}
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.key === 'Escape' && (selected = null)}
		>
			<div class="mb-4 flex items-start justify-between">
				<h3 class="text-xl font-bold text-gray-900 dark:text-white">{selected.title}</h3>
				<button onclick={() => (selected = null)} class="p-1" aria-label="Tutup"><IconClose class="h-6 w-6 text-gray-500" /></button>
			</div>
			<img src={selected.image} alt={selected.title} class="mx-auto mb-4 h-32 w-32 object-contain" />
			<p class="text-center text-gray-700 dark:text-gray-300">{selected.description}</p>
		</div>
	</div>
{/if}
