<script lang="ts">
	// Port of Nuxt pages/tentang/lima-pusaka/berikrar.vue
	import { imgAttrs } from '#lib/img.js';
	import TentangPage from '#lib/components/tentang/TentangPage.svelte';
	import Card from '#lib/components/edukasi/Card.svelte';
	import Carousel from '#lib/components/home/Carousel.svelte';
	import IconArrowLeft from '~icons/mdi/arrow-left';
	import IconArrowRight from '~icons/mdi/arrow-right';

	// Tanpa Altar carousel
	let tanpaAltarRef = $state<Carousel<any>>()
	let tanpaAltarIndex = $state(0)
	
	function onSelectTanpaAltar(index: number) {
	  tanpaAltarIndex = index
	}
	
	function scrollPrevTanpaAltar() {
	  tanpaAltarRef?.prev()
	}
	
	function scrollNextTanpaAltar() {
	  tanpaAltarRef?.next()
	}
	
	// Dengan Altar carousel
	let denganAltarRef = $state<Carousel<any>>()
	let denganAltarIndex = $state(0)
	
	function onSelectDenganAltar(index: number) {
	  denganAltarIndex = index
	}
	
	function scrollPrevDenganAltar() {
	  denganAltarRef?.prev()
	}
	
	function scrollNextDenganAltar() {
	  denganAltarRef?.next()
	}
	
	const tanpaAltarItems = [
	  {
	    step: 1,
	    title: 'Ucapkan',
	    image: '/img/berikrar/berikrar01.d18998fb.webp',
	    content: [
	      'Gan En Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa',
	      'Gan En Na Mo Nan Jing Pu Sa',
	      'Gan En Na Mo Tai Sui Pu Sa',
	      'Gan En Na Mo Guan Di Pu Sa, Zhou Cang Pu Sa, Guan Ping Pu Sa'
	    ]
	  },
	  {
	    step: 2,
	    title: 'Berikrar',
	    image: '/img/berikrar/berikrar01.d18998fb.webp',
	    content: [
	      'Saya XXX (Nama sendiri) di sini ingin berikrar kepada Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa...'
	    ]
	  },
	  {
	    step: 3,
	    title: 'Catatan',
	    image: '/img/berikrar/berikrar01.d18998fb.webp',
	    content: [
	      'Boleh berikrar tidak membunuh. Bervegetarian Sembahyang pagi dan malam. Menyebarkan ajaran Buddha Dharma pada orang lain. Memperbanyak CD/DVD dan lainnya.',
	      'Ikrar disesuaikan dengan tekad keinginan sendiri, kemampuan, dan keadaan masing-masing.',
	      'Setiap orang memiliki tingkat kesadaran yang berbeda, maka berikrarlah sesuai dengan kemampuannya, jangan meminta semua orang harus berikrar tentang satu hal tertentu yang sama.'
	    ]
	  },
	  {
	    step: 4,
	    title: 'Setelah Berikrar Bisa Memohon',
	    image: '/img/berikrar/berikrar01.d18998fb.webp',
	    content: [
	      'Seperti memperoleh tubuh yang sehat, kelancaran dalam karir, keluarga yang harmonis dan lainnya.',
	      'Paling cepat bisa memohon 2-3 hal, tidak bisa hanya memohon kesehatan untuk satu keluarga, perlu mengajukan permohonan yang mendetail tentang seseorang atau suatu hal.',
	      'Biasanya semakin besar tekad Anda, maka permohonannya akan semakin cepat terwujud.'
	    ]
	  },
	  {
	    step: 5,
	    title: 'Ucapkan',
	    image: '/img/berikrar/berikrar01.d18998fb.webp',
	    content: [
	      'Gan En Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa',
	      'Gan En Na Mo Nan Jing Pu Sa',
	      'Gan En Na Mo Tai Sui Pu Sa',
	      'Gan En Na Mo Guan Di Pu Sa, Zhou Cang Pu Sa, Guan Ping Pu Sa'
	    ]
	  },
	  {
	    step: 6,
	    title: 'Menyembah 7 Kali',
	    image: '/img/berikrar/berikrar01.d18998fb.webp',
	    content: [
	
	    ]
	  },
	  {
	    step: 7,
	    title: 'Setelah bangkit berdiri, bersikap anjali, lalu membungkuk hormat kepada Guan Shi Yin Pu Sa dan para Pu Sa',
	    image: '/img/berikrar/berikrar-ke-7.2ecd2cc2.webp',
	    content: []
	  }
	]
	
	const denganAltarItems = [
	  {
	    type: 'Tanpa Altar',
	    image: '/img/berikrar/berikrar-ta1-7.2ed10238.webp'
	  },
	  {
	    type: 'Altar Kecil',
	    image: '/img/berikrar/berikrar-ak1-7.a0c92c64.webp'
	  },
	  {
	    type: 'Altar Besar',
	    image: '/img/berikrar/berikrar01.d18998fb.webp'
	  }
	]
</script>

<TentangPage title="2. Berikrar" shareTitle="Berikrar - Master Lu Indonesia" menu="lima-pusaka">
<!-- Header -->
    

    <!-- Hero Image -->
    <div class="relative bg-gradient-to-b from-yellow-100 to-yellow-50 dark:from-gray-800 dark:to-gray-900">
      <img {...imgAttrs('/img/tentang/image4.973edfa4.webp')} src="/img/tentang/image4.973edfa4.webp" alt="Berikrar" class="w-full" loading="eager" fetchpriority="high" />
    </div>

    <!-- Content -->
    <div class="px-4 py-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Berikrar</h1>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Berikrar adalah memohon di dalam hati atau dengan pelan di depan Guan Shi Yin Pu Sa berwelas asih memberikati
        Anda dan membantu Anda menyelesaikan suatu masalah, kebingungan, depresi, menguraikan bencana besar dan kecil.
      </p>

      <!-- Section 1 -->
      <div class="mb-6">
        <h2 class="text-lg font-bold text-gray-900 dark:text-white mb-3">Anda bisa berjanji akan:</h2>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-2">
          Dimulai dari hari ini akan bervegetarian setiap tanggal 1 dan 15 kalender lunar.
        </p>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-2">
          Dari detik ini tidak akan makan dewan laut segar.
        </p>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-2">
          Dari detik ini tidak akan membunuh makhluk hidup.
        </p>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-2">
          Berjanji akan melakukan beberapa kebaikan setiap hari.
        </p>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-2">
          Melapisi patung Buddha dengan emas.
        </p>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
          Dalam jangka waktu tertentu membabarkan Ajaran Buddha Dharma pada berapa orang, membantu mereka terbebas dari
          penderitaan.
        </p>
      </div>

      <!-- Section 2 -->
      <div class="mb-6">
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
          Melakukan jasa kebaikan, berdana untuk mencetak buku-buku Buddhis dan lain-lain. Memberikan atau membagikan
          buku-buku atau CD Dharma.
        </p>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
          Ada orang yang berikrar untuk bervegetarian setiap tanggal 1 dan 15 kalender lunar, lalu lupa, atau ada
          halangan tertentu tidak bisa menjalankannya, boleh mengatakannya sebelumnya pada Guan Shi Yin Pu Sa, bisa
          bervegetarian lebih awal atau lebih telat, boleh juga saat berikrar tidak mengatakan bervegetarian setiap
          tanggal 1 dan 15 kalender lunar, tetapi mengatakan bervegetarian 2 hari setiap bulan, dengan demikian akan
          lebih fleksibel.
        </p>
      </div>

      <!-- Section 3 -->
      <div class="mb-6">
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
          Jika sudah berikrar harus dijalankan, jika karena alasan pribadi tidak bisa menjalankan ikrar pasti akan
          mendapatkan hukuman.
        </p>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
          Mewujudkan janji adalah hal yang dilakukan setelah Bodhisattva atau Pu Sa mengabulkan permohonan Anda. Anda
          harus kembali ke kuil atau tempat di mana Anda memohon, lalu memasang dupa, bersembah sujud, berdana,
          dan melakukan kebajikan.
        </p>
      </div>

      <!-- Section 4 -->
      <div class="mb-6">
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
          Besar dan banyaknya Anda berdana dan melakukan kebaikan tergantung dari kemampuan masing-masing, yang
          terpenting Anda sudah berniat dan dilakukan.
        </p>
        <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
          Jika sebelumnya Anda berikrar untuk bervegetarian atau menyebarkan Dharma kepada orang lain dan lain-lainnya,
          harus terus dijalankan, ini berarti Anda sudah mewujudkan janji Anda.
        </p>
      </div>
    </div>

    <!-- Tata Cara Berikrar - Tanpa Altar -->
    <div class="bg-white dark:bg-gray-900 px-4 py-6">
      <h2 class="text-xl font-bold text-gray-900 dark:text-white mb-1">Tata Cara Berikrar</h2>
      <p class="text-gray-500 dark:text-gray-400 text-sm mb-4">Tanpa Altar</p>

      <Carousel bind:this={tanpaAltarRef} items={tanpaAltarItems} onselect={onSelectTanpaAltar}>{#snippet slide(item)}
        <div class="pr-4">
          <!-- Step indicator -->
          <div class="flex items-center justify-between mb-3">
            <p class="text-gray-900 dark:text-white text-sm">Langkah {item.step} <span class="text-gray-400 dark:text-gray-500">dari 7</span></p>
            <div class="flex gap-2">
              <button onclick={scrollPrevTanpaAltar} class="p-1">
                <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-400 dark:text-gray-500" />
              </button>
              <button onclick={scrollNextTanpaAltar} class="p-1">
                <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-900 dark:text-white" />
              </button>
            </div>
          </div>

          <!-- Card -->
          <Card class="overflow-hidden">
            <!-- Image -->
            <div class="bg-linear-to-b from-yellow-100 to-yellow-50 dark:from-gray-700 dark:to-gray-800 mb-2">
              <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full" />
            </div>

            <!-- Content -->
            <div>
              <h3 class="font-bold text-gray-900 dark:text-white mb-2 text-xl">{item.title}</h3>
              {#each item.content as text, idx (idx)}<p class="text-gray-700 dark:text-gray-300 text-sm mb-2">{text}</p>{/each}
            </div>
          </Card>
        </div>
      {/snippet}</Carousel>
    </div>

    <!-- Tata Cara Berikrar - Dengan Altar -->
    <div class="bg-white dark:bg-gray-900 px-4 py-6">
      <h2 class="text-xl font-bold text-gray-900 dark:text-white mb-1">Tata Cara Berikrar</h2>

      <Carousel bind:this={denganAltarRef} items={denganAltarItems} onselect={onSelectDenganAltar}>{#snippet slide(item)}
        <div class="pr-4">
          <!-- Type label -->
          <p class="text-gray-500 dark:text-gray-400 text-sm mb-2">{item.type}</p>

          <!-- Step indicator -->
          <div class="flex items-center justify-between mb-3">
            <p class="text-gray-900 dark:text-white text-sm">Langkah {denganAltarIndex + 1} <span class="text-gray-400 dark:text-gray-500">dari
                3</span></p>
            <div class="flex gap-2">
              <button onclick={scrollPrevDenganAltar} class="p-1">
                <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-400 dark:text-gray-500" />
              </button>
              <button onclick={scrollNextDenganAltar} class="p-1">
                <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-900 dark:text-white" />
              </button>
            </div>
          </div>

          <!-- Card -->
          <Card class="overflow-hidden">
            <div class="bg-linear-to-b from-yellow-100 to-yellow-50 dark:from-gray-700 dark:to-gray-800 -m-4 mb-0">
              <img {...imgAttrs(item.image)} src={item.image} alt={item.type} class="w-full" />
            </div>
          </Card>
        </div>
      {/snippet}</Carousel>
    </div>
</TentangPage>
