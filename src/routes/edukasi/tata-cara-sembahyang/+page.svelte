<script lang="ts">
	// Port of Nuxt pages/edukasi/tata-cara-sembahyang.vue
	import { imgAttrs } from '#lib/img.js';
	import EdukasiPage from '#lib/components/edukasi/EdukasiPage.svelte';
	import Card from '#lib/components/edukasi/Card.svelte';
	import Carousel from '#lib/components/home/Carousel.svelte';
	import IconArrowLeft from '~icons/mdi/arrow-left';
	import IconArrowRight from '~icons/mdi/arrow-right';

	// Langkah Keenam Carousel
	let langkahKeenamRef = $state<Carousel<any>>()
	let langkahKeenamIndex = $state(0)
	
	function onSelectLangkahKeenam(index: number) {
	    langkahKeenamIndex = index
	}
	
	function scrollPrevLangkahKeenam() {
	    langkahKeenamRef?.prev()
	}
	
	function scrollNextLangkahKeenam() {
	    langkahKeenamRef?.next()
	}
	
	const langkahKeenamItems = [
	    {
	        id: 1,
	        image: '/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp',
	        title: 'Mengucapkan Nama Buddha Bodhisattva',
	        description: '',
	        note: ''
	    },
	    {
	        id: 2,
	        image: '/img/tata-cara-sembahyang/sized-shijiamounifo-a2.ad25479f.webp',
	        title: 'Gan En Na Mo Shi Jia Mou Ni Fo',
	        description: 'Ucapkan 3x dilkuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 3,
	        image: '/img/tata-cara-sembahyang/guan-shi-yin-pu-sa.36d9c199.webp',
	        title: 'Gan En Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa',
	        description: 'Ucapkan 3x dilkuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 4,
	        image: '/img/tata-cara-sembahyang/nanjingps.b6581b0e.webp',
	        title: 'Gan En Na Mo Nan Jing Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 5,
	        image: '/img/sembayang/langkah-keenam-5.83c7be9d.webp',
	        title: 'Gan En Na Mo Tai Sui Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 6,
	        image: '/img/tata-cara-sembahyang/guandips.bd175bc9.webp',
	        title: 'Gan En Na Mo Guan Di Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 7,
	        image: '/img/sembayang/langkah-keenam-7.e0a3216e.webp',
	        title: 'Gan En Na Mo Zhou Cang Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 8,
	        image: '/img/sembayang/langkah-keenam-8.6b2c1313.webp',
	        title: 'Gan En Na Mo Guan Ping Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    }
	]
	
	// Langkah Ketujuh Carousel
	let langkahKetujuhRef = $state<Carousel<any>>()
	let langkahKetujuhIndex = $state(0)
	
	function onSelectLangkahKetujuh(index: number) {
	    langkahKetujuhIndex = index
	}
	
	function scrollPrevLangkahKetujuh() {
	    langkahKetujuhRef?.prev()
	}
	
	function scrollNextLangkahKetujuh() {
	    langkahKetujuhRef?.next()
	}
	
	const langkahKetujuhItems = [
	    {
	        id: 1,
	        image: '/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp',
	        title: 'Merapatkan kedua telapak tangan (Anjali)',
	        note: ''
	    },
	    {
	        id: 2,
	        image: '/img/sembayang/sujud.d299aee4.webp',
	        title: 'Bersujud membungkuk hingga dahi menyentuh alas sujud. Tidak perlu membalikkan telapak tangan ke atas',
	        note: ''
	    },
	    {
	        id: 3,
	        image: '/img/sembayang/langkah-ketujuh-2.be473c41.webp',
	        title: 'Bangkit dan luruskan punggung dengan bersikap Anjali',
	        note: 'Ini terhitung 1x sembah sujud dan tidak perlu berdiri setelah kali selesai sembah sujud'
	    }
	]
	
	// Langkah Kesembilan Carousel
	let langkahKesembilanRef = $state<Carousel<any>>()
	let langkahKesembilanIndex = $state(0)
	
	function onSelectLangkahKesembilan(index: number) {
	    langkahKesembilanIndex = index
	}
	
	function scrollPrevLangkahKesembilan() {
	    langkahKesembilanRef?.prev()
	}
	
	function scrollNextLangkahKesembilan() {
	    langkahKesembilanRef?.next()
	}
	
	const langkahKesembilanItems = [
	    {
	        id: 1,
	        image: '/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp',
	        title: 'Berdoa',
	        description: 'Mohon Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa memberkati dan melindungi saya XXX, memberikan saya kesehatan, keselamatan dan keberuntungan',
	        note: ''
	    },
	    {
	        id: 2,
	        image: '/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp',
	        title: 'Berikrar',
	        description: 'Saya XXX berikrar kepada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa untuk...',
	        note: 'Contohnya: bervegetarian penuh dan lainnya'
	    }
	]
	
	// Langkah Kesepuluh Carousel
	let langkahKesepuluhRef = $state<Carousel<any>>()
	let langkahKesepuluhIndex = $state(0)
	
	function onSelectLangkahKesepuluh(index: number) {
	    langkahKesepuluhIndex = index
	}
	
	function scrollPrevLangkahKesepuluh() {
	    langkahKesepuluhRef?.prev()
	}
	
	function scrollNextLangkahKesepuluh() {
	    langkahKesepuluhRef?.next()
	}
	
	const   langkahKesepuluhItems = [
	    {
	        id: 1,
	        image: '/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp',
	        title: 'Mengucapkan Nama Buddha Bodhisattva',
	        description: '',
	        note: ''
	    },
	    {
	        id: 2,
	        image: '/img/tata-cara-sembahyang/sized-shijiamounifo-a2.ad25479f.webp',
	        title: 'Gan En Na Mo Shi Jia Mou Ni Fo',
	        description: 'Ucapkan 3x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 3,
	        image: '/img/tata-cara-sembahyang/guan-shi-yin-pu-sa.36d9c199.webp',
	        title: 'Gan En Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa',
	        description: 'Ucapkan 3x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 4,
	        image: '/img/tata-cara-sembahyang/nanjingps.b6581b0e.webp',
	        title: 'Gan En Na Mo Nan Jing Pu. Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 5,
	        image: '/img/sembayang/langkah-keenam-5.83c7be9d.webp',
	        title: 'Gan En Na Mo Tai Sui Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 6,
	        image: '/img/tata-cara-sembahyang/guandips.bd175bc9.webp',
	        title: 'Gan En Na Mo Guan Di Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 7,
	        image: '/img/sembayang/langkah-keenam-7.e0a3216e.webp',
	        title: 'Gan En Na Mo Zhou Cang Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    },
	    {
	        id: 8,
	        image: '/img/sembayang/langkah-keenam-8.6b2c1313.webp',
	        title: 'Gan En Na Mo Guan Ping Pu Sa',
	        description: 'Ucapkan 1x diikuti dengan bersembah sujud 3x',
	        note: ''
	    }
	]
</script>

<EdukasiPage title="Tata Cara Sembahyang Setiap Hari" shareTitle="Tata Cara Sembahyang Setiap Hari - Master Lu Indonesia" menu={[
    { id: 'langkah-langkah', title: 'Langkah - Langkah Sembahyang' },
    { id: 'video-tutorial', title: 'Video Tutorial' },
    { id: 'unduh', title: 'Unduh' }
]}>
<h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Tata Cara Sembahyang</h1>
            <p class="text-gray-600 dark:text-gray-400 mb-6">Bagi Yang Memiliki Altar</p>

            <!-- Hero Image -->
            <div class="mb-6">
                <img {...imgAttrs('/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp')} src="/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp" alt="Tata Cara Sembahyang" class="w-full h-96 object-cover rounded-lg" loading="eager" fetchpriority="high" />
            </div>

            <!-- Section 1: Langkah Pertama -->
            <div id="langkah-langkah" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Pertama</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step-1cuci-tangan.c1f9139d.webp')} src="/img/tata-cara-sembahyang/step-1cuci-tangan.c1f9139d.webp" alt="Cuci Tangan" class="w-full h-96 object-fill rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white">Cuci Tangan</h3>
                    </div>
                </Card>
            </div>

            <!-- Section 2: Langkah Kedua -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Kedua</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step-2-nyalakan-dupa.9ec17841.webp')} src="/img/tata-cara-sembahyang/step-2-nyalakan-dupa.9ec17841.webp" alt="Nyalakan Dupa" class="w-full h-96 object-fill rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Nyalakan dupa dengan api lampu
                            minyak
                        </h3>
                    </div>
                </Card>
            </div>

            <!-- Section 3: Langkah Ketiga -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Ketiga</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step-3dan4.1a1c2b25.webp')} src="/img/tata-cara-sembahyang/step-3dan4.1a1c2b25.webp" alt="Pegang Dupa" class="w-full h-96 object-cover rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Pegang dupa dengan kedua
                            tangan dan
                            angkat
                            dupa
                            setinggi dahi</h3>
                    </div>
                </Card>
            </div>

            <!-- Section 4: Langkah Keempat -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Keempat</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step-3dan4.1a1c2b25.webp')} src="/img/tata-cara-sembahyang/step-3dan4.1a1c2b25.webp" alt="Ucapkan" class="w-full h-96 object-cover rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Ucapkan:</h3>
                        <p class="text-gray-700 dark:text-gray-300">Saya XXX memberi hormat kepada ... Pu Sa</p>
                    </div>
                </Card>
            </div>

            <!-- Section 5: Langkah Kelima -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Kelima</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step-5.48071358.webp')} src="/img/tata-cara-sembahyang/step-5.48071358.webp" alt="Tancap Dupa" class="w-full h-96 object-cover rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Tancap dupa dengan kedua tangan
                            ke
                            dalam tempat
                            dupa
                        </h3>
                        <p class="font-bold text-gray-900 dark:text-white mb-1">Catatan:</p>
                        <p class="text-gray-700 dark:text-gray-300 text-lg mb-3">Jika Anda memegang beberapa batang dupa
                            sekaligus, maka
                            Anda bisa
                            menancapkan dupa ke dalam tempat dupa dengan 1 tangan</p>
                        <p class="text-gray-700 dark:text-gray-300 text-lg">Jika menancapkan 3 batang dupa sekaligus,
                            tidak
                            perlu
                            menancapkan
                            secara terpisah</p>
                    </div>
                </Card>
            </div>

            <!-- Section 6: Langkah Keenam (Carousel) -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Langkah Keenam</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">Ucapkan</p>

                <!-- Navigation arrows -->
                <div class="flex justify-end gap-2 mb-4">
                    <button onclick={scrollPrevLangkahKeenam} class="p-1" aria-label="Previous slide">
                        <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <button onclick={scrollNextLangkahKeenam} class="p-1" aria-label="Next slide">
                        <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                </div>

                <Carousel bind:this={langkahKeenamRef} items={langkahKeenamItems} onselect={onSelectLangkahKeenam}>{#snippet slide(item)}
                    <div class="pr-4">
                        <div class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800 bg-white rounded-lg p-6 h-[750px] overflow-hidden">
                            <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full h-auto object-contain rounded-lg mb-4" loading="eager" />
                            <div class="px-2">
                                <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                                <p class="text-gray-700 dark:text-gray-300 text-lg mb-2">{item.description}</p>
                                <p class="text-gray-500 dark:text-gray-400 text-lg">{item.note}</p>
                            </div>
                        </div>
                    </div>
                {/snippet}</Carousel>
            </div>

            <!-- Section 7: Langkah Ketujuh (Carousel) -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Langkah Ketujuh</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">Cara Bersembah sujud</p>

                <!-- Navigation arrows -->
                <div class="flex justify-end gap-2 mb-4">
                    <button onclick={scrollPrevLangkahKetujuh} class="p-1" aria-label="Previous slide">
                        <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <button onclick={scrollNextLangkahKetujuh} class="p-1" aria-label="Next slide">
                        <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                </div>

                <Carousel bind:this={langkahKetujuhRef} items={langkahKetujuhItems} onselect={onSelectLangkahKetujuh}>{#snippet slide(item)}
                    <div class="pr-4">
                        <div class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800 bg-white rounded-lg p-6 h-[550px] overflow-hidden">
                            <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full h-auto object-contain rounded-lg mb-4" loading="lazy" />
                            <div class="px-2">
                                <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                                {#if item.note}<p class="text-gray-500 dark:text-gray-400 text-lg">{item.note}</p>{/if}</div>
                        </div>
                    </div>
                {/snippet}</Carousel>
            </div>

            <!-- Section 8: Langkah Kedelapan -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Kedelapan</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp')} src="/img/tata-cara-sembahyang/step678910-11.ef8c62b2.webp" alt="Langkah Kedelapan" class="w-full h-96 object-cover rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white">Baca 1x Da Bei Zhou dan 1x Xin Jing
                        </h3>
                    </div>
                </Card>
            </div>

            <!-- Section 9: Langkah Kesembilan (Carousel) -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Langkah Kesembilan</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">Berdoa atau berikrar</p>

                <!-- Navigation arrows -->
                <div class="flex justify-end gap-2 mb-4">
                    <button onclick={scrollPrevLangkahKesembilan} class="p-1" aria-label="Previous slide">
                        <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <button onclick={scrollNextLangkahKesembilan} class="p-1" aria-label="Next slide">
                        <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                </div>

                <Carousel bind:this={langkahKesembilanRef} items={langkahKesembilanItems} onselect={onSelectLangkahKesembilan}>{#snippet slide(item)}
                    <div class="pr-4">
                        <div class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800 bg-white rounded-lg p-6 h-[600px] overflow-hidden">
                            <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full h-auto object-contain rounded-lg mb-4" loading="lazy" />
                            <div class="px-2">
                                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                                <p class="text-gray-700 dark:text-gray-300 text-lg mb-2">{item.description}</p>
                                {#if item.note}<p class="text-gray-500 dark:text-gray-400 text-lg">{item.note}</p>{/if}</div>
                        </div>
                    </div>
                {/snippet}</Carousel>
            </div>

            <!-- Section 10: Langkah Kesepuluh (Carousel) -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Langkah Kesepuluh</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">Membaca Paritta</p>

                <!-- Navigation arrows -->
                <div class="flex justify-end gap-2 mb-4">
                    <button onclick={scrollPrevLangkahKesepuluh} class="p-1" aria-label="Previous slide">
                        <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <button onclick={scrollNextLangkahKesepuluh} class="p-1" aria-label="Next slide">
                        <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                </div>

                <Carousel bind:this={langkahKesepuluhRef} items={langkahKesepuluhItems} onselect={onSelectLangkahKesepuluh}>{#snippet slide(item)}
                    <div class="pr-4">
                        <div class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800 bg-white rounded-lg p-6 h-[750px] overflow-hidden">
                            <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full h-auto object-contain rounded-lg mb-4" loading="lazy" />
                            <div class="px-2">
                                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                                {#if item.description}<p class="text-gray-700 dark:text-gray-300 text-lg mb-2">{item.description}</p>{/if}{#if item.note}<p class="text-gray-500 dark:text-gray-400 text-lg">{item.note}</p>{/if}</div>
                        </div>
                    </div>
                {/snippet}</Carousel>
            </div>

            <!-- Section 11: Langkah Kesebelas -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Kesebelas</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step11-12.9e685351.webp')} src="/img/tata-cara-sembahyang/step11-12.9e685351.webp" alt="Langkah Kesebelas" class="w-full h-96 object-fill rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white">Baca 7x Qi Fo Mie Zui Zhen Yan</h3>
                    </div>
                </Card>
            </div>

            <!-- Section 12: Langkah Kedua Belas -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Kedua Belas</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step11-12.9e685351.webp')} src="/img/tata-cara-sembahyang/step11-12.9e685351.webp" alt="Langkah Kedua Belas" class="w-full h-96 object-fill rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white">Berdiri</h3>
                    </div>
                </Card>
            </div>

            <!-- Section 13: Langkah Ketiga Belas -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Ketiga Belas</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step11-12.9e685351.webp')} src="/img/tata-cara-sembahyang/step11-12.9e685351.webp" alt="Langkah Ketiga Belas" class="w-full h-96 object-fill rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white">Bersikap Anjali</h3>
                    </div>
                </Card>
            </div>

            <!-- Section 14: Langkah Keempat Belas -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Keempat Belas</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step14.b571e6dc.webp')} src="/img/tata-cara-sembahyang/step14.b571e6dc.webp" alt="Langkah Keempat Belas" class="w-full h-96 object-fill rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white">Memberikan hormat dengan
                            membungkukkan badan
                            sebanyak 1x atau 3x</h3>
                    </div>
                </Card>
            </div>

            <!-- Section 15: Langkah Kelima Belas -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Kelima Belas</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step15.709bbdba.webp')} src="/img/tata-cara-sembahyang/step15.709bbdba.webp" alt="Langkah Kelima Belas" class="w-full h-96 object-fill rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white">Mundur selangkah</h3>
                    </div>
                </Card>
            </div>

            <!-- Section 16: Langkah Enam Belas -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Enam Belas</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/step16.ba0c11cc.webp')} src="/img/tata-cara-sembahyang/step16.ba0c11cc.webp" alt="Langkah Enam Belas" class="w-full h-96 object-fill rounded-lg mb-4" loading="lazy" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white">Boleh pergi atau kembali melanjutkan
                            pembacaan paritta Anda.</h3>
                    </div>
                </Card>
            </div>
</EdukasiPage>
