<script lang="ts">
	// Port of Nuxt pages/edukasi/baca-pr.vue
	import { imgAttrs } from '#lib/img.js';
	import EdukasiPage from '#lib/components/edukasi/EdukasiPage.svelte';
	import Card from '#lib/components/edukasi/Card.svelte';
	import Carousel from '#lib/components/home/Carousel.svelte';
	import IconArrowLeft from '~icons/mdi/arrow-left';
	import IconArrowRight from '~icons/mdi/arrow-right';

	let activeTooltip = $state<number | null>(null)
	
	function showTooltip(index: number) {
	    if (activeTooltip === index) {
	        activeTooltip = null
	    } else {
	        activeTooltip = index
	    }
	}
	
	// Langkah Kedua Carousel
	let langkahKeduaRef = $state<Carousel<any>>()
	let langkahKeduaIndex = $state(0)
	
	function onSelectLangkahKedua(index: number) {
	    langkahKeduaIndex = index
	}
	
	function scrollPrevLangkahKedua() {
	    langkahKeduaRef?.prev()
	}
	
	function scrollNextLangkahKedua() {
	    langkahKeduaRef?.next()
	}
	
	const langkahKeduaItems = [
	    {
	        id: 1,
	        image: '/img/pr/langkah-kedua-1.0f6cf65c.webp',
	        title: 'Jika memiliki Altar, Pasang dupa di Altar'
	    },
	    {
	        id: 2,
	        image: '/img/pr/langkah-kedua-2.6d07156c.webp',
	        title: 'Jika tidak memiliki altar, lakukan dupa hati'
	    },
	    {
	        id: 3,
	        image: '/img/pr/langkah-kedua-3.ebd14634.webp',
	        title: 'Jika tidak memiliki altar, sembahyang di altar kecil'
	    }
	]
	
	// Langkah Keempat Carousel (3 Paritta Utama)
	let langkahKeempatRef = $state<Carousel<any>>()
	let langkahKeempatIndex = $state(0)
	
	function onSelectLangkahKeempat(index: number) {
	    langkahKeempatIndex = index
	}
	
	function scrollPrevLangkahKeempat() {
	    langkahKeempatRef?.prev()
	}
	
	function scrollNextLangkahKeempat() {
	    langkahKeempatRef?.next()
	}
	
	const langkahKeempatItems = [
	    {
	        id: 1,
	        image: '/img/pr/langkah-keempat-1-1.3effa794.webp',
	        title: 'Qian Shou Qian Yan Wu Ai Da Bei Xin Tuo Luo Ni / Da Bei Zhou',
	        description: 'Dengan hormat memohon pada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa memberkati saya XXX (nama sendiri) dengan kesehatan dan kekuatan.',
	        count: 'Sebanyak 3 - 7x'
	    },
	    {
	        id: 2,
	        image: '/img/pr/langkah-keempat-1-2.6e3b572f.webp',
	        title: 'Bo Re Buo Luo Mi Duo Xin Jing',
	        description: 'Dengan hormat memohon pada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa memberkati saya XXX (nama sendiri) dengan kebijaksanaan, ketenangan pikiran, dan menghilangkan kekhawatiran yang berlebihan.',
	        count: 'Sebanyak 3 - 7x'
	    },
	    {
	        id: 3,
	        image: '/img/pr/langkah-keempat-1-3.d7a1b5f5.webp',
	        title: 'Li Fo Da Chan Hui Wen',
	        description: 'Dengan hormat memohon pada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa memberkati saya XXX (nama sendiri), membantu saya untuk bertobat dan menghilangkan karma buruk yang ada di tubuh saya (bisa menyebutkan bagian tertentu), memberkati saya dengan kesehatan dan kebijaksanaan.',
	        count: 'Sebanyak 1 - 7x'
	    }
	]
	
	// Langkah Keempat Carousel 2 (Paritta Pendek)
	let langkahKeempat2Ref = $state<Carousel<any>>()
	let langkahKeempat2Index = $state(0)
	
	function onSelectLangkahKeempat2(index: number) {
	    langkahKeempat2Index = index
	}
	
	function scrollPrevLangkahKeempat2() {
	    langkahKeempat2Ref?.prev()
	}
	
	function scrollNextLangkahKeempat2() {
	    langkahKeempat2Ref?.next()
	}
	
	const langkahKeempat2Items = [
	    {
	        id: 1,
	        image: '/img/pr/langkah-ketiga-1.dd093d81.webp',
	        title: 'Catatan',
	        description: 'Membaca Paritta Pendek disesuaikan dengan keadaan atau permasalahan yang dihadapi sebanyak 21x, 27x atau 49x. Bagi para pemula perlu membaca paritta Wang Sheng Jing Tu Shen Zhou',
	        count: 'Sebanyak 21, 27 atau 49x'
	    },
	    {
	        id: 2,
	        image: '/img/pr/langkah-keempat-2-2.e8552391.webp',
	        title: 'Wang Sheng Jing Tu Shen Zhou',
	        description: 'Dengan hormat memohon pada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa memberkati saya XXX (nama sendiri), mendoakan arwah kecil (binatang) yang mati karena saya agar bisa pergi ke alam yang lebih baik, membantu saya menghapus karma buruk saya.',
	        count: 'Sebanyak 21, 27 atau 49x'
	    },
	    {
	        id: 3,
	        image: '/img/pr/langkah-keempat-2-3.cada8030.webp',
	        title: 'Jie Jie Zhou',
	        description: 'Dengan hormat memohon pada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa mengurai hubungan buruk antara saya XXX (nama sendiri) dengan YYY (nama anggota keluarga / nama teman / nama rekan kerja).',
	        count: 'Sebanyak 21, 27 atau 49x'
	    },
	    {
	        id: 4,
	        image: '/img/pr/langkah-keempat-2-4.032dd371.webp',
	        title: 'Xiao Zai Ji Xiang Shen Zhou',
	        description: 'Dengan hormat memohon pada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa membantu saya XXX (nama sendiri) agar terhindar dari bencana, memberkati saya dengan kesehatan dan kebijaksanaan.',
	        count: 'Sebanyak 21, 27 atau 49x'
	    },
	    {
	        id: 5,
	        image: '/img/pr/chundi.510b9bbd.webp',
	        title: 'Zhun Ti Shen Zhou',
	        description: 'Dengan hormat memohon pada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa memberkati saya XXX (nama sendiri), agar apa yang diharapkan tercapai (boleh dalam pekerjaan / keluarga yang bahagia dan harmonis, berprestasi dalam pendidikan).',
	        count: 'Sebanyak 21, 27 atau 49x'
	    }
	]
</script>

<EdukasiPage title="Pekerjaan Rumah Setiap Hari" shareTitle="Pekerjaan Rumah Setiap Hari - Master Lu Indonesia" menu={[
    { id: 'mengapa-membaca-paritta', title: 'Mengapa Perlu Membaca Paritta?' },
    { id: 'perlengkapan', title: 'Perlengkapan Untuk Membaca PR' },
    { id: 'manfaat', title: 'Manfaat Membaca Paritta' },
    { id: 'langkah-langkah', title: 'Langkah - Langkah Membaca PR' },
    { id: 'video-tutorial', title: 'Video Tutorial' },
    { id: 'unduh', title: 'Unduh' }
]}>
<h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Pembacaan PR Setiap</h1>
            <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-6">Hari Untuk Pemula</h1>

            <!-- Hero Image -->
            <div class="mb-6">
                <img {...imgAttrs('/img/pr/image-1.7e2ebbd2.webp')} src="/img/pr/image-1.7e2ebbd2.webp" alt="Baca PR" class="w-full h-96 object-cover rounded-lg" loading="eager" fetchpriority="high" />
            </div>

            <!-- Section: Mengapa membaca paritta -->
            <div id="mengapa-membaca-paritta" class="mb-6">
                <h2 class="text-4xl font-bold text-gray-900 dark:text-white mb-1">Mengapa</h2>
                <h2 class="text-4xl font-bold text-gray-900 dark:text-white mb-4">membaca paritta?</h2>

                <p class="text-gray-700 dark:text-gray-300 text-lg mb-4">
                    Membaca paritta sangatlah penting bagi kita, karena dengan membaca paritta setiap hari bisa
                    menghubungkan aura kita dengan aura Bodhisattva,
                </p>
                <hr class="border-black dark:border-gray-600 mb-4" />

                <p class="text-gray-700 dark:text-gray-300 text-lg mb-4">
                    menerima berkat dari Bodhisattva dan dengan kekuatan yang diterima,
                </p>
                <hr class="border-black dark:border-gray-600 mb-4" />

                <p class="text-gray-700 dark:text-gray-300 text-lg mb-4">
                    kita pun mampu bersikap lebih bijaksana dalam menyelesaikan permasalahan yang dihadapi,
                </p>
                <hr class="border-black dark:border-gray-600 mb-4" />

                <p class="text-gray-700 dark:text-gray-300 text-lg mb-4">
                    serta membawa kedamaian dan ketenangan dalam hati kita.
                </p>
                <hr class="border-black dark:border-gray-600 mb-4" />

                <p class="text-gray-700 dark:text-gray-300 text-lg mb-4">
                    Di dalam Kitab Suci Buddhis tertulis : "Pahala dan kebajikan yang diperoleh dari membaca paritta
                    luar biasa besarnya",
                </p>
                <hr class="border-blue-400 dark:border-blue-600 mb-4" />

                <p class="text-gray-700 dark:text-gray-300 text-lg">
                    Membaca paritta juga merupakan salah satu bentuk kebajikan, yang dapat digunakan untuk menghapus
                    karma buruk dari kehidupan sebelumnya dan sekarang.
                </p>
            </div>

            <!-- Section 2: Perlengkapan Untuk Membaca PR -->
            <div id="perlengkapan" class="bg-gray-100 dark:bg-gray-800 -mx-4 px-4 py-6 mb-6">
                <h2 class="text-4xl font-bold text-gray-900 dark:text-white mb-1">Perlengkapan Untuk</h2>
                <h2 class="text-4xl font-bold text-gray-900 dark:text-white mb-6">Membaca PR</h2>

                <div class="relative">
                    <img {...imgAttrs('/img/pr/image-2.1b512863.webp')} src="/img/pr/image-2.1b512863.webp" alt="Perlengkapan Membaca PR" class="w-full h-96 object-cover rounded-lg" />

                    <!-- Plus button 1: PR Sheet -->
                    <button onclick={() => showTooltip(0)} class="absolute w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-xl font-bold hover:bg-gray-800 transition-colors" style="left: 60%; top: 5%;">+</button>
                    {#if activeTooltip === 0}<div class="absolute bg-black text-white text-xs rounded-lg px-3 py-2 w-40 text-center z-10" style="left: 45%; top: 14%;">
                        Kertas Panduan PR
                    </div>{/if}<!-- Plus button 2: Counter -->
                    <button onclick={() => showTooltip(1)} class="absolute w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-xl font-bold hover:bg-gray-800 transition-colors" style="left: 87%; top: 2%;">+</button>
                    {#if activeTooltip === 1}<div class="absolute bg-black text-white text-xs rounded-lg px-3 py-2 w-40 text-center z-10" style="left: 55%; top: 11%;">
                        Tally Counter
                    </div>{/if}<!-- Plus button 3: Book -->
                    <button onclick={() => showTooltip(2)} class="absolute w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-xl font-bold hover:bg-gray-800 transition-colors" style="left: 70%; top: 35%;">+</button>
                    {#if activeTooltip === 2}<div class="absolute bg-black text-white text-xs rounded-lg px-3 py-2 w-40 text-center z-10" style="left: 55%; top: 44%;">
                        Buku Paritta
                    </div>{/if}</div>
            </div>

            <!-- Section 3: Manfaat Membaca Paritta -->
            <div id="manfaat" class="bg-gradient-to-br from-[#f5eada] to-[#f6f2ef] dark:from-gray-800 dark:to-gray-900 -mx-4 px-4 py-6 mb-6">
                <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-6 text-center">Manfaat Membaca
                    Paritta</h2>

                <!-- Da Bei Zhou -->
                <div class="mb-4">
                    <h3 class="font-bold text-gray-900 dark:text-white mb-2">Da Bei Zhou</h3>
                    <div class="bg-gradient-to-r from-[#e6d0a9] to-[#efdfc2] dark:from-gray-700 dark:to-gray-800 rounded-lg p-4">
                        <p class="font-semibold text-[#353026] dark:text-gray-200">
                            Mewujudkan segala permohonan, dan juga mengobati segala macam penyakit, dilindungi oleh para
                            Naga Langit dan Dewa Pelindung Dharma.
                        </p>
                    </div>
                </div>

                <!-- Xin Jing -->
                <div class="mb-4">
                    <h3 class="font-bold text-gray-900 dark:text-white mb-2">Xin Jing</h3>
                    <div class="bg-gradient-to-r from-[#e6d0a9] to-[#efdfc2] dark:from-gray-700 dark:to-gray-800 rounded-lg p-4">
                        <p class="font-semibold text-[#353026] dark:text-gray-200">
                            Anak kecil yang tidak menurut, orang dewasa yang tidak percaya Ajaran Buddha Dharma, orang
                            tua terlalu keras kepala, perasaan tidak stabil, kurang pintar atau tidak terbuka
                            pikirannya, Depresi.
                        </p>
                    </div>
                </div>

                <!-- Li Fo Da Chan Hui Wen -->
                <div class="mb-4">
                    <h3 class="font-bold text-gray-900 dark:text-white mb-2">Li Fo Da Chan Hui Wen</h3>
                    <div class="bg-gradient-to-r from-[#e6d0a9] to-[#efdfc2] dark:from-gray-700 dark:to-gray-800 rounded-lg p-4">
                        <p class="font-semibold text-[#353026] dark:text-gray-200 mb-1">
                            Untuk bertobat atau menyesali semua karma buruk yang pernah dilakukan
                        </p>
                        <p class="font-bold text-gray-900 dark:text-white mb-1">Contohnya:</p>
                        <p class="text-[#353026] dark:text-gray-300 mb-3">
                            pernah menyakiti perasaan orang lain
                        </p>
                        <p class="text-[#353026] dark:text-gray-300 mb-3">
                            Dendam permusuhan yang sudah berlangsung selama puluhan tahun
                        </p>
                        <p class="text-[#353026] dark:text-gray-300 mb-3">
                            Karma buruk masa lalu
                        </p>
                        <p class="text-[#353026] dark:text-gray-300">
                            Pernah bersikap tidak hormat pada Bodhisattva, merusak gambar atau rupang Bodhisattva dan
                            lain-lain.
                        </p>
                    </div>
                </div>

                <!-- Wang Sheng Zhou -->
                <div class="mb-4">
                    <h3 class="font-bold text-gray-900 dark:text-white mb-2">Wang Sheng Zhou</h3>
                    <div class="bg-gradient-to-r from-[#e6d0a9] to-[#efdfc2] dark:from-gray-700 dark:to-gray-800 rounded-lg p-4">
                        <p class="font-semibold text-[#353026] dark:text-gray-200 mb-1">
                            Memohon berkat dari Guan Shi Yin Pu Sa, agar bisa mendapatkan kebahagiaan
                            dan kedamaian duniawi Bisa mendapatkan kebahagiaan dan kedamaian di surga, Mendoakan arwah
                            binatang kecil, unggas, hewan laut, serangga, dan lain-lain yang pernah dibunuh agar bisa
                            terlahir ke alam yang lebih baik
                        </p>
                    </div>
                </div>

                <!-- Jie Jie Zhou -->
                <div class="mb-4">
                    <h3 class="font-bold text-gray-900 dark:text-white mb-2">Jie Jie Zhou</h3>
                    <div class="bg-gradient-to-r from-[#e6d0a9] to-[#efdfc2] dark:from-gray-700 dark:to-gray-800 rounded-lg p-4">
                        <p class="font-semibold text-[#353026] dark:text-gray-200 mb-1">
                            Kesalahpahaman antara pasangan Ketidakharmonisan suami istri <br /> Ketidakakuran
                            orang tua dan anak <br /> Pertikaian dengan rekan kerja Hubungan buruk bos dengan karyawan <br /> Utang
                            karma di kehidupan lalu. </p>
                    </div>
                </div>

                <!-- Zhan Ti Shen Zhou -->
                <div class="mb-4">
                    <h3 class="font-bold text-gray-900 dark:text-white mb-2">Zhan Ti Shen Zhou</h3>
                    <div class="bg-gradient-to-r from-[#e6d0a9] to-[#efdfc2] dark:from-gray-700 dark:to-gray-800 rounded-lg p-4">
                        <p class="font-semibold text-[#353026] dark:text-gray-200 mb-2">
                            Keberhasilan dalam pekerjaan, Pernikahan yang harmonis, Hasil akademis yang bagus.
                        </p>
                        <p class="font-semibold text-[#353026] dark:text-gray-200">
                            sangat membantu bagi anak muda yang sedang mencari pekerjaan, mencari jodoh, sekolah dan
                            karir, namun harus dilakukan untuk memohon sesuatu hal yang sesuai dengan aturan dan hukum
                            serta masih dalam batas kewajaran.
                        </p>
                    </div>
                </div>

                <!-- Xiao Zai Ji Xiang Shen Zhou -->
                <div class="mb-4">
                    <h3 class="font-bold text-gray-900 dark:text-white mb-2">Xiao Zai Ji Xiang Shen Zhou</h3>
                    <div class="bg-gradient-to-r from-[#e6d0a9] to-[#efdfc2] dark:from-gray-700 dark:to-gray-800 rounded-lg p-4">
                        <p class="font-semibold text-[#353026] dark:text-gray-200">
                            Terbebas dari sengketa hukum
                        </p>
                        <p class="font-semibold text-[#353026] dark:text-gray-200">
                            Kerugian harta benda
                        </p>
                        <p class="font-semibold text-[#353026] dark:text-gray-200">
                            Perkelahian, denda, sakit mendadak
                        </p>
                        <p class="font-semibold text-[#353026] dark:text-gray-200">
                            Terhindar dari bencana yang akan datang Bermimpi buruk, dan lain-lain.
                        </p>
                    </div>
                </div>

                <!-- Hal Yang Perlu Diperhatikan -->
                <div class="mb-4">
                    <h3 class="font-bold text-gray-900 dark:text-white mb-6">Hal Yang Perlu Diperhatikan</h3>
                    <ol class="text-[#353026] dark:text-gray-300 font-semibold list-decimal list-outside space-y-2 px-4">
                        <li>Setiap kali membaca paritta harus membaca judul paritanya</li>
                        <li>Waktu Membaca paritta dari jam 5 pagi sampai jam 12 malam</li>
                        <li>Saat membaca paritta lalu terhenti karena ada gangguan, sebaiknya ulang paritta dari
                            awal</li>
                        <li>Xin Jing dan Wang Sheng Zhou boleh dibaca di pagi atau siang tapi hingga jam 10 malam
                            walaupun cuaca mendung</li>
                        <li>Setelah jam 10 malam, hindari membaca Xin Jing, Li Fo Da Chan Hui Wen, dan Wang Sheng
                            Zhou</li>
                        <li>Sebaiknya jangan membaca ketiga paritta tersebut saat cuaca buruk, mendung dan langit sangat
                            gelap,
                            hujan badai, atau banyak petir</li>
                        <li>Jika kondisi fisik lemah atau meraasa tidak nyaman saat membaca Xin Jing dan Wang Sheng
                            Zhou, maka
                            usahakan untuk membacanya di pagi atau siang hari</li>
                        <li>Sebaiknya jangan membaca paritta apapun dari jam 2 sampai jam 5 pagi</li>
                    </ol>
                </div>
            </div>

            <!-- Section 4: Langkah Pertama -->
            <div id="langkah-langkah" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Pertama</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/pr/langkah-pertama-1.7f564b87.webp')} src="/img/pr/langkah-pertama-1.7f564b87.webp" alt="Jing Kou Ye Zhen Yan" class="w-full h-96 object-cover rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Membaca Jing</h3>
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Kou Ye Zhen Yan</h3>
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white">sebanyak 7x</h3>
                    </div>
                </Card>
            </div>

            <!-- Section 5: Langkah Kedua (Carousel) -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Kedua</h2>

                <!-- Navigation arrows -->
                <div class="flex justify-end gap-2 mb-4">
                    <button onclick={scrollPrevLangkahKedua} class="p-1" aria-label="Previous slide">
                        <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <button onclick={scrollNextLangkahKedua} class="p-1" aria-label="Next slide">
                        <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                </div>

                <Carousel bind:this={langkahKeduaRef} items={langkahKeduaItems} onselect={onSelectLangkahKedua}>{#snippet slide(item)}
                    <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                        <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full h-96 object-cover rounded-lg mb-4" />
                        <div class="px-2">
                            <h3 class="text-2xl font-bold text-gray-900 dark:text-white">{item.title}</h3>
                        </div>
                    </Card>
                {/snippet}</Carousel>
            </div>

            <!-- Section 6: Langkah Ketiga -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Ketiga</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/pr/langkah-ketiga-1.dd093d81.webp')} src="/img/pr/langkah-ketiga-1.dd093d81.webp" alt="Langkah Ketiga" class="w-full h-96 object-cover rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Ucapkan</h3>
                        <p class="text-gray-700 dark:text-gray-300">"Terima kasih Na Mo Da Ci Da Bei Jiu Ku Jiu Nan
                            Guang Da
                            Ling Gan Guan Shi Yin Pu Sa Mo He Sa"</p>
                    </div>
                </Card>
            </div>

            <!-- Section 7: Langkah Keempat (Carousel) -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Langkah Keempat</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">Membaca 3 Paritta Utama</p>

                <!-- Navigation arrows -->
                <div class="flex justify-end gap-2 mb-4">
                    <button onclick={scrollPrevLangkahKeempat} class="p-1" aria-label="Previous slide">
                        <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <button onclick={scrollNextLangkahKeempat} class="p-1" aria-label="Next slide">
                        <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                </div>

                <Carousel bind:this={langkahKeempatRef} items={langkahKeempatItems} onselect={onSelectLangkahKeempat}>{#snippet slide(item)}
                    <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                        <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full h-96 object-cover rounded-lg mb-4" />
                        <div class="px-2">
                            <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                            <p class="text-gray-700 dark:text-gray-300 text-lg mb-2">"{item.description}"</p>
                            <p class="text-gray-500 dark:text-gray-400 text-lg">{item.count}</p>
                        </div>
                    </Card>
                {/snippet}</Carousel>
            </div>

            <!-- Section 8: Langkah Kelima - Membaca Paritta Pendek (Carousel) -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Langkah Kelima</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">Membaca Paritta Pendek</p>

                <!-- Navigation arrows -->
                <div class="flex justify-end gap-2 mb-4">
                    <button onclick={scrollPrevLangkahKeempat2} class="p-1" aria-label="Previous slide">
                        <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <button onclick={scrollNextLangkahKeempat2} class="p-1" aria-label="Next slide">
                        <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                </div>

                <Carousel bind:this={langkahKeempat2Ref} items={langkahKeempat2Items} onselect={onSelectLangkahKeempat2}>{#snippet slide(item)}
                    <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                        <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full h-96 object-cover rounded-lg mb-4" />
                        <div class="px-2">
                            <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
                            <p class="text-gray-700 dark:text-gray-300 text-lg mb-2">"{item.description}"</p>
                            <p class="text-gray-500 dark:text-gray-400 text-lg">{item.count}</p>
                        </div>
                    </Card>
                {/snippet}</Carousel>
            </div>

            <!-- Section 9: Langkah Keenam -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Keenam</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/pr/langkah-kelima-1.e765eccc.webp')} src="/img/pr/langkah-kelima-1.e765eccc.webp" alt="Bu Que Zhen Yan" class="w-full h-96 object-cover rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Bu Que Zhen Yan</h3>
                        <p class="text-gray-700 dark:text-gray-300">sebanyak 3x atau 7x setelah selesai membaca PR
                            harian</p>
                    </div>
                </Card>
            </div>

            <!-- Section 10: Langkah Ketujuh -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Ketujuh</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/pr/langkah-keenam-1.7ce9b3ce.webp')} src="/img/pr/langkah-keenam-1.7ce9b3ce.webp" alt="Qi Fo Mie Zui Zhen Yan" class="w-full h-96 object-cover rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Qi Fo Mie Zui Zhen Yan</h3>
                        <p class="text-gray-700 dark:text-gray-300">Sebanyak 3x</p>
                    </div>
                </Card>
            </div>

            <!-- Section 11: Langkah Kedelapan -->
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Langkah Kedelapan</h2>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/pr/langkah-ketiga-1.dd093d81.webp')} src="/img/pr/langkah-ketiga-1.dd093d81.webp" alt="Langkah Ketujuh" class="w-full h-96 object-cover rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Setelah selesai</h3>
                        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Ucapkan</h3>
                        <p class="text-gray-700 dark:text-gray-300">"Terima kasih Na Mo Da Ci Da Bei Jiu Ku Jiu Nan
                            Guang Da
                            Ling Gan Guan Shi Yin Pu Sa Mo He Sa telah memberkati dan melindungi saya XXX (nama
                            sendiri)."</p>
                    </div>
                </Card>
            </div>

            <!-- Section 12: Video Tutorial -->
            <div id="video-tutorial" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Video Tutorial</h2>

                <div class="aspect-video rounded-lg overflow-hidden">
                    <iframe src="https://www.youtube.com/embed/YO9nN8nkF5E" title="Video Tutorial Baca PR" class="w-full h-full" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
                </div>
            </div>

            <!-- Section 13: Contoh Gambar -->
            <div id="unduh" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Contoh Gambar</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">*Download gambar di tab Beranda Unduh</p>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl dark:bg-gray-800">
                    <img {...imgAttrs('/img/pr/pedoman-pr.d3601c18.webp')} src="/img/pr/pedoman-pr.d3601c18.webp" alt="Pedoman PR" class="w-full object-cover rounded-lg" />
                </Card>
            </div>
</EdukasiPage>
