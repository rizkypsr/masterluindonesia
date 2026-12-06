<script lang="ts">
	// Port of Nuxt pages/tentang/lima-pusaka/melepaskan-makhluk-hidup.vue
	import { imgAttrs } from '#lib/img.js';
	import TentangPage from '#lib/components/tentang/TentangPage.svelte';
	import InfoCard from '#lib/components/tentang/InfoCard.svelte';
	import Card from '#lib/components/edukasi/Card.svelte';
	import Carousel from '#lib/components/home/Carousel.svelte';
	import IconArrowLeft from '~icons/mdi/arrow-left';
	import IconArrowRight from '~icons/mdi/arrow-right';

	// Sepanjang Jalan carousel
	let sepanjangJalanRef = $state<Carousel<any>>()
	let sepanjangJalanIndex = $state(0)
	
	function onSelectSepanjangJalan(index: number) {
	    sepanjangJalanIndex = index
	}
	
	function scrollPrevSepanjangJalan() {
	    sepanjangJalanRef?.prev()
	}
	
	function scrollNextSepanjangJalan() {
	    sepanjangJalanRef?.next()
	}
	
	const sepanjangJalanItems = [
	    {
	        title: 'Membaca Paritta',
	        image: '/img/melepaskan-mh/sepanjang-jalan-pelepasan.e9780d34.webp',
	        content: [
	            'Anda boleh mulai membaca paritta, paling baik membaca Da Bei Zhou.'
	        ]
	    },
	    {
	        title: 'Cara permohonan untuk diri sendiri',
	        image: '/img/melepaskan-mh/sepanjang-jalan-pelepasan.e9780d34.webp',
	        content: [
	            '"Mohon Guan Shi Yin Pu Sa yang maha welas asih memberikati saya XXX (nama panjang anda, saya berjanji akan melakukan lebih banyak kebajikan".'
	        ]
	    },
	    {
	        title: 'Untuk orang lain',
	        image: '/img/melepaskan-mh/sepanjang-jalan-pelepasan.e9780d34.webp',
	        content: [
	            '"Mohon Guan Shi Yin Pu Sa yang maha welas asih memberkati YYY (nama dia) terhindar dari malapetaka dan panjang umur."',
	            'Lalu mulai membaca Da Bei Zhou, semakin banyak semakin bagus.'
	        ]
	    },
	    {
	        title: 'Lalu mulai membaca Da Bei Zhou',
	        image: '/img/melepaskan-mh/sepanjang-jalan-pelepasan.e9780d34.webp',
	        content: [
	            'Lalu mulai membaca Da Bei Zhou, semakin banyak semakin bagus.'
	        ]
	    },
	]
	
	// Sesampainya Di Tempat Pelepasan carousel
	let sesampaiRef = $state<Carousel<any>>()
	let sesampaiIndex = $state(0)
	
	function onSelectSesampai(index: number) {
	    sesampaiIndex = index
	}
	
	function scrollPrevSesampai() {
	    sesampaiRef?.prev()
	}
	
	function scrollNextSesampai() {
	    sesampaiRef?.next()
	}
	
	const sesampaiItems = [
	    {
	        title: 'Berterima Kasih',
	        image: '/img/melepaskan-mh/berterimakasih.d6602af6.webp',
	        content: [
	            'Dengan tangan bersikap anjali, memandang langit dan mengucapkan "Gan En Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa" sebanyak 3 kali.'
	        ]
	    },
	    {
	        title: 'Catatan',
	        image: '/img/melepaskan-mh/berterimakasih.d6602af6.webp',
	        content: [
	            'Ikrar disesuaikan dengan tekad keinginan sendiri, kemampuan, dan keadaan masing-masing.',
	        ]
	    },
	    {
	        title: 'Catatan',
	        image: '/img/melepaskan-mh/berterimakasih.d6602af6.webp',
	        content: [
	            'Setiap orang memiliki tingkat kesadaran yang berbeda, maka berikrarlah sesuai dengan kemampuannya, jangan meminta semua orang harus berikrar tentang satu hal tertentu yang sama'
	        ]
	    },
	]
	
	// Mulai Melepaskan Makhluk Hidup carousel
	let mulaiMelepaskanRef = $state<Carousel<any>>()
	let mulaiMelepaskanIndex = $state(0)
	
	function onSelectMulaiMelepaskan(index: number) {
	    mulaiMelepaskanIndex = index
	}
	
	function scrollPrevMulaiMelepaskan() {
	    mulaiMelepaskanRef?.prev()
	}
	
	function scrollNextMulaiMelepaskan() {
	    mulaiMelepaskanRef?.next()
	}
	
	const mulaiMelepaskanItems = [
	    {
	        image: '/img/melepaskan-mh/mulai-melepaskan-ikan.d6fa35db.webp',
	        content: [
	            'Sebelum melepaskan makhluk hidup sebaiknya memohon pada Pu Sa'
	        ]
	    },
	    {
	        title: 'Membaca Paritta',
	        image: '/img/melepaskan-mh/sesampainya-di-tempat-pelepasan.6aa36f75.webp',
	        content: [
	            'Baca 1 kali Da Bei Zhou, 1 kali Xin Jing, 7 kali Qi Fo Mie Zui Zhen Yan',
	            'Bagi umat yang belum bisa membacanya, boleh terus mengucapkan nama Pu Sa: Na Mo Da Ci Da Bei Guan Shi Yin Pu Sa'
	        ]
	    },
	    {
	        title: 'Mengucapkan Permohonan',
	        image: '/img/melepaskan-mh/sesampainya-di-tempat-pelepasan.6aa36f75.webp',
	        content: [
	            'Untuk diri sendiri:',
	            'Guan Shi Yin Pu Sa yang maha welas asih, saya XXX hari ini melepas N ekor ikan, mohon Guan Shi Yin Pu Sa berwelas asih memberkati saya XXX terhindar dari malapetaka dan panjang umur atau mengurai hubungan karma buruk, menghapus karma buruk (atau memohon hal – hal lainnya), saya pasti akan melakukan lebih banyak kebajikan.'
	        ]
	    },
	    {
	        title: 'Mengucapkan Permohonan',
	        image: '/img/melepaskan-mh/sesampainya-di-tempat-pelepasan.6aa36f75.webp',
	        content: [
	            'Melepaskan makhluk hidup mewakili orang lain:',
	            'Guan Shi Yin Pu Sa yang maha welas asih, YY (nama orang yang diwakilkan) melepaskan N ekor ikan, mohon Guan Shi Yin Pu Sa memberkati YY terhindar dari mala petaka dan panjang umur (atau memberkati YY dengan permohonan lainnya).',
	            'Terakhir ditambahkan: ',
	            'Mohon Guan Shi Yin Pu Sa yang maha welas asih memberkati saya XXX, saya hari ini membantu YY melepaskan makhluk hidup, mohon Pu Sa memberkati agar hutang karma dari YY jangan dibebankan pada saya, semoga dengan YY melepaskan makhluk hidup bisa menghapuskan karma buruknya.'
	        ]
	    },
	    {
	        title: 'Mengucapkan Permohonan',
	        image: '/img/melepaskan-mh/sesampainya-di-tempat-pelepasan.6aa36f75.webp',
	        content: [
	            'Melepaskan makhluk hidup untuk Master',
	            'Guan Shi Yin Pu Sa yang maha welas asih, hari ini saya XXX melepaskan N ekor ikan untuk Master Lu, mohon Pu Sa memberkati Master dengan kesehatan, agar bisa menyelamatkan lebih banyak makhluk lainnya. Bersama juga menumbuhkan perasaan welas asih, semoga semua berbahagia dalam Dharma.'
	        ]
	    },
	    {
	        title: 'Mengucapkan Permohonan',
	        image: '/img/melepaskan-mh/sesampainya-di-tempat-pelepasan.6aa36f75.webp',
	        content: [
	            'Melepaskan makhluk hidup untuk orang yang sudah meninggal',
	            'Guan Shi Yin Pu Sa yang maha welas asih, saya XXX (nama sendiri) hari ini melepaskan N ekor ikan (atau udang atau binatang lainnya), mohon Guan Shi Yin Pu Sa berwelas asih memberkati ZZZ (nama orang yang sudah meninggal) dan menghapuskan karma buruknya.',
	            'Bisa melepaskan makhluk hidup bagi sanak keluarga yang sudah meninggal dalam kurun waktu 49 hari setelah orang tersebut wafat'
	        ]
	    },
	    {
	        title: 'Permohonan',
	        image: '/img/melepaskan-mh/berterimakasih.d6602af6.webp',
	        content: [
	            'Jika saat melepaskan ikan/binatang lain yang dilepaskan tertangkap dan ada masalah polusi lingkungan, mohon Guan Shi Yin Pu Sa yang maha welas asih dan maha penolong serta Dewa Pelindung Dharma memaafkan saya.',
	        ]
	    },
	    {
	        title: 'Mengucapkan Permohonan',
	        image: '/img/melepaskan-mh/berterimakasih.d6602af6.webp',
	        content: [
	            'Saat melepaskan makhluk hidup boleh',
	            'terus membaca Da Bei Zhou, Xin Jing, Wang Sheng Zhou jumlahnya tidak dibatasi, semakin banyak semakin bagus.'
	        ]
	    },
	    {
	        title: 'Mengucapkan Permohonan',
	        image: '/img/melepaskan-mh/berterimakasih.d6602af6.webp',
	        content: [
	            'Sebelum melepaskan ikan ke dalam air ucapkan sekali lagi: ',
	            '\“XXX melepaskan N ekor ikan (atau udang atau hewan lainnya), mohon Guan Shi Yin Pu Sa yang maha welas asih memberkati saya XXX (atau keluarga dari XXX) terhindarkan dari mala petaka dan panjang umur....\”'
	        ]
	    },
	    {
	        title: 'Mengucapkan Permohonan',
	        image: '/img/melepaskan-mh/berterimakasih.d6602af6.webp',
	        content: [
	            'Lalu secara perlahan melepaskan ikan ke dalam air, melepaskan ikan ke air secara pelan-pelan dan hati-hati, supaya tidak menyakiti ikannya. ',
	            'Jangan membaca paritta sambil memandangi air, sebaiknya memandangi langit.'
	        ]
	    },
	    {
	        title: 'Mengucapkan Permohonan',
	        image: '/img/melepaskan-mh/berterimakasih.d6602af6.webp',
	        content: [
	            'Jika saat Fang Sheng ada ikan, udang, kepiting dan binatang lainnya ada yang mati, harus membaca Wang Sheng Zhou untuk mendoakan arwah mereka ke alam yang lebih baik,',
	            'Biasanya 3x Wang Sheng Zhou untuk setiap ekor udang, 7x Wang Sheng Zhou untuk setiap ekor kepiting, 7x Wang Sheng Zhou untuk setiap ekor ikan.'
	        ]
	    },
	]
	
	// Berterima Kasih carousel
	let berterimaKasihRef = $state<Carousel<any>>()
	let berterimaKasihIndex = $state(0)
	
	function onSelectBerterimaKasih(index: number) {
	    berterimaKasihIndex = index
	}
	
	function scrollPrevBerterimaKasih() {
	    berterimaKasihRef?.prev()
	}
	
	function scrollNextBerterimaKasih() {
	    berterimaKasihRef?.next()
	}
	
	const berterimaKasihItems = [
	    {
	        title: 'Ucapkan:',
	        image: '/img/tentang/image33.6592c3e4.webp',
	        content: [
	            'Gan En Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa'
	        ]
	    }
	]
</script>

<TentangPage title="3. Melepaskan Makhluk Hidup" shareTitle="Melepaskan Makhluk Hidup - Master Lu Indonesia" menu="lima-pusaka">
<!-- Header -->
        

        <!-- Hero Image -->
        <div class="relative bg-linear-to-b from-yellow-100 to-yellow-50 dark:from-gray-800 dark:to-gray-900">
            <img {...imgAttrs('/img/tentang/image5.9c16f982.webp')} src="/img/tentang/image5.9c16f982.webp" alt="Melepaskan Makhluk Hidup" class="w-full" loading="eager" fetchpriority="high" />
        </div>

        <!-- Content -->
        <div class="px-4 py-6">
            <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Melepaskan Makhluk Hidup</h1>
            <p class="text-gray-500 dark:text-gray-400 text-sm italic mb-6">Siapa saja yang perlu melakukan melepaskan
                makhluk hidup?</p>

            <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
                Umat Buddha atau pun praktisi Buddhis, orang-orang setengah baya dan lanjut usia, para lansia (orang
                lanjut usia) yang sering sakit-sakitan, orang yang berbakti pada orang tua. Juga orang-orang yang
                memiliki pekerjaan berikut: pekerja dapur, koki, dokter bedah, dokter aborsi, petugas keamanan, petugas
                pembasmi hama, pejagal ayam atau babi, polisi reserse kriminal, dokter forensik, dokter otopsi dan
                lain-lain, mereka harus sering melakukannya untuk menghindari bencana atau malapetaka, tentu saja akan
                lebih baik kalau mereka bisa berganti profesi.
            </p>

            <!-- Section: Waktu untuk melepaskan makhluk hidup -->
            <div class="mb-6">
                <h2 class="text-lg font-bold text-gray-900 dark:text-white mb-3">Waktu untuk melepaskan makhluk hidup
                </h2>
                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Satu tahun empat musim boleh melakukannya, tapi bagi orang yang memohon untuk perpanjangan umur,
                    maka sebaiknya dilakukan di hari ulang tahunnya, atau saat pergantian tahun, atau tanggal 1 dan 15
                    kalender lunar, hari kelahiran Buddha, atau sebelum diopname di rumah sakit, sebelum operasi,
                    divonis menderita penyakit serius, baru mengalami kecelakaan atau hari-hari lainnya yang kurang baik
                    atau ada halangan.
                </p>
                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Dan sebaiknya dilakukan di pagi atau siang hari saat cuaca cerah, saat energi yang paling kuat akan
                    mendapatkan hasil yang terbaik, hindari pergi pelepasan pada malam hari. Sewaktu hujan juga boleh
                    melakukan pelepasan.
                </p>
            </div>

            <!-- Section: Jenis Makhluk yang Dilepaskan -->
            <div class="mb-6">
                <h2 class="text-lg font-bold text-gray-900 dark:text-white mb-3">Jenis binatang yang dilepaskan</h2>
                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Sebaiknya memilih binatang-binatang yang sering dikonsumsi, seperti ikan, udang, kepiting, kodok dan
                    lain-lain, boleh juga binatang lain yang sering dibunuh atau dibasmi atau dimakan oleh manusia.
                </p>
            </div>

            <!-- Section: Akibat dari melakukan pembunuhan -->
            <div class="bg-yellow-50 dark:bg-gray-800 rounded-lg p-4 mb-6">
                <h2 class="text-lg font-bold text-gray-900 dark:text-white mb-3">Akibat dari melakukan pembunuhan</h2>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3 italic">
                    "Di antara semua dosa, perbuatan membunuh adalah yang paling berat; Di antara semua kebajikan,
                    menahan diri dari pembunuhan adalah yang paling utama."
                </p>
                <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
                    ——《大智度论》Treatise on the Great Perfection of Wisdom
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Antonim dari pembebasan hidup adalah tindakan membunuh, pembalasannya sangat berat. Saat melakukan
                    tindakan pembunuhan, hewan akan sangat menentang untuk dibunuh.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Hal ini kemudian akan mempengaruhi medan energi orang yang melakukan perbuatan tersebut, sehingga
                    menimbulkan dampak negatif.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Padahal bukan kita yang membunuh hewan saat kita mengkonsumsi makanan laut hidup, mereka mati karena
                    kita.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Oleh karena itu, ini juga dianggap sebagai tindakan pembunuhan.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Tindakan pembunuhan yang umum termasuk: aborsi, keguguran, makan makanan laut hidup, memancing, dll.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Keguguran sering menyebabkan pernikahan yang tidak bahagia, masalah ginekologi, dan kemandulan.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Mengonsumsi makanan laut hidup dan membunuh banyak roh kecil dapat menyebabkan gangguan kulit,
                    penyakit terkait darah, penyakit pernapasan, nyeri sendi, dan insomnia.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Beberapa contoh serius dari tindakan pembunuhan meliputi: berburu, peternakan, dan mengalami banyak
                    keguguran.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Ini dapat menyebabkan penyakit parah, menghalangi karir, kemandulan, umur pendek, dll.
                </p>

                <p class="text-gray-700 dark:text-gray-300 text-sm mb-3">
                    Oleh karena itu, praktisi Buddhis menasati sila untuk menghindari pembunuhan dan juga menghapus
                    utang karma dari masa lalu melalui pembacaan Paritta dan melepaskan makhluk hidup.
                </p>
            </div>
        </div>

        <!-- Tata Cara Melepaskan Makhluk Hidup -->
        <div class="px-4 py-6">
            <h2 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Tata Cara Melepaskan Makhluk Hidup</h2>
            <p class="text-gray-700 dark:text-gray-300 italic mb-4">Sebelum Pergi Ke Tempat Pelepasan</p>

            <Card class="overflow-hidden dark:bg-gray-800 dark:border-gray-700">
                <div class="bg-linear-to-b from-yellow-100 to-yellow-50 dark:from-gray-700 dark:to-gray-800 mb-2">
                    <img {...imgAttrs('/img/melepaskan-mh/step1.f411854b.webp')} src="/img/melepaskan-mh/step1.f411854b.webp" alt="Ucapkan" class="w-full" loading="lazy" />
                </div>

                <div>
                    <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Ucapkan</h3>
                    <p class="text-gray-700 dark:text-gray-300 text-sm">
                        Jika mewakili orang lain untuk melepaskan ikan, lebih baik menggunakan uangnya.
                    </p>
                </div>
            </Card>
        </div>

        <!-- Sepanjang Jalan Pergi Ke Tempat Pelepasan Carousel -->
        <div class="px-4 py-6">
            <h2 class="text-xl font-bold text-gray-900 dark:text-white mb-1">Sepanjang Jalan Pergi Ke Tempat Pelepasan
            </h2>

            <Carousel bind:this={sepanjangJalanRef} items={sepanjangJalanItems} onselect={onSelectSepanjangJalan}>{#snippet slide(item)}
                <div class="pr-4">
                    <!-- Step indicator -->
                    <div class="flex items-center justify-between mb-3">
                        <p class="text-gray-900 dark:text-white text-sm">Langkah {sepanjangJalanIndex + 1} <span class="text-gray-400">dari
                                {sepanjangJalanItems.length}</span></p>
                        <div class="flex gap-2">
                            <button onclick={scrollPrevSepanjangJalan} class="p-1">
                                <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-400" />
                            </button>
                            <button onclick={scrollNextSepanjangJalan} class="p-1">
                                <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-900 dark:text-white" />
                            </button>
                        </div>
                    </div>

                    <!-- Card -->
                    <InfoCard image={item.image} title={item.title} content={item.content} gradientColor="blue" />
                </div>
            {/snippet}</Carousel>
        </div>

        <!-- Sesampainya Di Tempat Pelepasan -->
        <div class="bg-white dark:bg-gray-900 px-4 py-6">
            <h2 class="text-xl font-bold text-gray-900 dark:text-white mb-1">Sesampainya Di Tempat Pelepasan</h2>

            <Carousel bind:this={sesampaiRef} items={sesampaiItems} onselect={onSelectSesampai}>{#snippet slide(item)}
                <div class="pr-4">
                    <!-- Step indicator -->
                    <div class="flex items-center justify-between mb-3">
                        <p class="text-gray-900 dark:text-white text-sm">Langkah {sesampaiIndex + 1} <span class="text-gray-400">dari
                                {sesampaiItems.length}</span></p>
                        <div class="flex gap-2">
                            <button onclick={scrollPrevSesampai} class="p-1">
                                <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-400" />
                            </button>
                            <button onclick={scrollNextSesampai} class="p-1">
                                <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-900 dark:text-white" />
                            </button>
                        </div>
                    </div>

                    <!-- Card -->
                    <InfoCard image={item.image} title={item.title} content={item.content} gradientColor="orange" />
                </div>
            {/snippet}</Carousel>
        </div>

        <!-- Mulai Melepaskan Makhluk Hidup -->
        <div class="bg-yellow-50 dark:bg-gray-800 px-4 py-6">
            <h2 class="text-xl font-bold text-gray-900 dark:text-white mb-1">Mulai Melepaskan Makhluk Hidup</h2>

            <Carousel bind:this={mulaiMelepaskanRef} items={mulaiMelepaskanItems} onselect={onSelectMulaiMelepaskan}>{#snippet slide(item)}
                <div class="pr-4">
                    <!-- Step indicator -->
                    <div class="flex items-center justify-between mb-3">
                        <p class="text-gray-900 dark:text-white text-sm">Langkah {mulaiMelepaskanIndex + 1} <span class="text-gray-400">dari
                                {mulaiMelepaskanItems.length}</span></p>
                        <div class="flex gap-2">
                            <button onclick={scrollPrevMulaiMelepaskan} class="p-1">
                                <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-400" />
                            </button>
                            <button onclick={scrollNextMulaiMelepaskan} class="p-1">
                                <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-900 dark:text-white" />
                            </button>
                        </div>
                    </div>

                    <!-- Card -->
                    <InfoCard image={item.image} title={item.title} content={item.content} gradientColor="yellow" />
                </div>
            {/snippet}</Carousel>
        </div>

        <!-- Berterima Kasih -->
        <div class="px-4 py-6">
            <h2 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Berterima Kasih</h2>

            <Carousel bind:this={berterimaKasihRef} items={berterimaKasihItems} onselect={onSelectBerterimaKasih}>{#snippet slide(item)}
                <div class="pr-4">
                    <!-- Step indicator -->
                    <div class="flex items-center justify-between mb-3">
                        <p class="text-gray-900 dark:text-white text-sm">Langkah {berterimaKasihIndex + 1} <span class="text-gray-400">dari
                                {berterimaKasihItems.length}</span></p>
                        <div class="flex gap-2">
                            <button onclick={scrollPrevBerterimaKasih} class="p-1">
                                <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-400" />
                            </button>
                            <button onclick={scrollNextBerterimaKasih} class="p-1">
                                <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-900 dark:text-white" />
                            </button>
                        </div>
                    </div>

                    <!-- Card -->
                    <InfoCard image={item.image} title={item.title} content={item.content} gradientColor="orange" />
                </div>
            {/snippet}</Carousel>
        </div>

        <!-- Contoh Gambar -->
        <div class="px-4 py-6">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Contoh Gambar</h2>
            <p class="text-gray-500 dark:text-gray-400 text-sm mb-4">*Download gambar di tab Beranda Unduh</p>

            <Card class="border-2 border-yellow-400 dark:border-yellow-600 dark:bg-gray-800">
                <div class="space-y-4">
                    <h3 class="font-bold text-gray-900 dark:text-white">XIN LING FA MEN: Tata Cara Melepaskan Makhluk
                        Hidup – <span class="italic">Fang Sheng</span></h3>

                    <p class="text-gray-700 dark:text-gray-300 text-sm">
                        Dengan melepaskan makhluk hidup atau <span class="italic">Fang Sheng</span> berarti berdana
                        dengan uang,
                        berdana dengan Dharma, berdana dengan membebaskan makhluk lain dari rasa takut, berdana dalam
                        ketiga hal
                        ini, adalah kebajikan yang tak terhingga besarnya. Kebaikan terbesar yang diperoleh dengan
                        melakukan
                        <span class="italic">Fang Sheng</span> adalah terhindar dari segala malapetaka dan memperpanjang
                        umur.
                        Sedangkan, melafalkan paritta bisa melindungi diri kita, sebaiknya keduanya dilakukan bersama
                        untuk
                        memperoleh hasil yang lebih baik.
                    </p>

                    <p class="text-gray-700 dark:text-gray-300 text-sm">
                        Sepanjang jalan pergi <span class="italic">Fang Sheng</span>, anda boleh mulai melafalkan
                        paritta,
                        paling bagus melafalkan (Da Bei Zhou), sebelum melafal sebutkan nama anda sendiri: "<span class="underline">Mohon Guan Shi Yin Pu Sa yang maha welas asih memberikati saya XXX (nama
                            sendiri)
                            terhindar dari malapetaka dan panjang umur, saya berjanji akan melakukan lebih banyak
                            kebajikan</span>.", lalu mulai melafalkan (Da Bei Zhou), semakin banyak semakin bagus.
                    </p>

                    <p class="text-gray-700 dark:text-gray-300 text-sm">
                        Sampai di tempat tujuan: (1. Berterima kasih, 2. Melafalkan paritta, 3. Mengucapkan permohonan,
                        4. Mulai
                        melepaskan makhluk hidup, 5. Berterima kasih)
                    </p>

                    <div>
                        <h4 class="font-bold text-gray-900 dark:text-white mb-1">1. Berterima kasih</h4>
                        <p class="text-gray-700 dark:text-gray-300 text-sm">
                            Dengan tangan bersikap anjali, memandang langit dan mengucap 3x: "<span class="underline">Terima
                                Kasih Guan Shi Yin Pu Sa yang maha welas asih, maha penolong, dan maha tahu</span>".
                            (Gan En Na
                            Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa Mo He Sa)
                        </p>
                    </div>

                    <div>
                        <h4 class="font-bold text-gray-900 dark:text-white mb-1">2. Melafalkan Paritta</h4>
                        <p class="text-gray-700 dark:text-gray-300 text-sm mb-2">
                            1x (Da Bei Zhou), 1x (Xin Jing), 7x (Qi Fo Mie Zui Zhen Yan).
                        </p>
                        <p class="text-gray-700 dark:text-gray-300 text-sm">
                            Bagi umat yang belum bisa melafalkan paritta, boleh terus mengucapkan nama Pu Sa: <span class="underline">Na Mo Da Ci Da Bei Guan Shi Yin Pu Sa</span>
                        </p>
                    </div>

                    <div>
                        <h4 class="font-bold text-gray-900 dark:text-white mb-1">3. Mengucapkan Permohonan</h4>

                        <div class="ml-4 mb-3">
                            <p class="text-gray-700 dark:text-gray-300 text-sm font-semibold">1) Melepaskan makhluk
                                hidup untuk diri
                                sendiri</p>
                            <p class="text-gray-700 dark:text-gray-300 text-sm">
                                <span class="underline">Permohonan</span>: Guan Shi Yin Pu Sa yang maha welas asih, saya
                                XXX
                                hari ini melepas N ekor ikan, mohon Guan Shi Yin Pu Sa berwelas asih memberikati saya
                                XXX
                                terhindar dari malapetaka dan panjang umur atau mengurai hubungan karma buruk, menghapus
                                karma
                                buruk (atau memohon hal – hal lainnya), saya pasti akan melakukan lebih banyak jasa
                                kebajikan.
                            </p>
                        </div>

                        <div class="ml-4">
                            <p class="text-gray-700 dark:text-gray-300 text-sm font-semibold">2) Melepaskan makhluk
                                hidup mewakili orang
                                lain <span class="font-normal">(sebaiknya menggunakan uang dari orang yang
                                    diwakilkan):</span></p>
                            <p class="text-gray-700 dark:text-gray-300 text-sm mb-2">
                                <span class="underline">Permohonan</span>: Guan Shi Yin Pu Sa yang maha welas asih, YY
                                (nama
                                orang yang diwakilkan) melepaskan N ekor ikan, mohon Guan Shi Yin Pu Sa memberikati YY
                                terhindar
                                dari mala petaka dan panjang umur (atau memberikati YY dengan permohonan lainnya).
                            </p>
                            <p class="text-gray-700 dark:text-gray-300 text-sm mb-2">
                                (baik menggunakan uang dari orang yang diwakilit, maupun menggunakan uang kita sendiri
                                mewakilkan orang lain, sebaiknya jangan menyebutkan jumlah uangnya.)
                            </p>
                            <p class="text-gray-700 dark:text-gray-300 text-sm">
                                <span class="underline">Terakhir ditambahkan</span>: Mohon Guan Shi Yin Pu Sa yang maha
                                welas
                                asih memberikati saya XXX, saya hari ini membantu YY melepaskan makhluk hidup, mohon Pu
                                Sa
                                memberikati agar hutang karma dari YY jangan dibebankan pada saya, semoga dengan YY
                                melepaskan
                                makhluk hidup bisa menghapuskan karma buruknya.
                            </p>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
</TentangPage>
