<script lang="ts">
	// Port of Nuxt pages/tentang/master-lu-jun-hong.vue
	import { imgAttrs } from '#lib/img.js';
	import TentangPage from '#lib/components/tentang/TentangPage.svelte';
	import Carousel from '#lib/components/home/Carousel.svelte';
	import IconArrowLeft from '~icons/mdi/arrow-left';
	import IconArrowRight from '~icons/mdi/arrow-right';

	let carouselRef = $state<Carousel<any>>()
	let activeIndex = $state(0)
	
	function onSelect(index: number) {
	  activeIndex = index
	}
	
	function scrollTo(index: number) {
	  carouselRef?.scrollTo(index)
	}
	
	function scrollPrev() {
	  carouselRef?.prev()
	}
	
	function scrollNext() {
	  carouselRef?.next()
	}
	
	const penghargaanItems = [
	  {
	    id: 1,
	    title: 'Penghargaan Perdamaian Dunia (Buddha)',
	    image: '/img/tentang/image9.b8d02504.webp',
	    content: [
	      '8 Juli 2012 Master Jun Hong Lu diundang ke London untuk berpartisipasi dalam "Kongres Agama Sedunia", salah satu perayaan ulang tahun ke-60 Ratu Inggris dan Keluarga Kerajaan Inggris.',
	      'Master Jun Hong Lu dianugerahi "Penghargaan Perdamaian Dunia (Buddhisme)" dan gelar "Duta Besar untuk Perdamaian Dunia" tahun ini.',
	      'Ini sebagai pembuktian atas kontribusinya terhadap penyebaran kemanusiaan, budaya tradisional Tiongkok, dan agama Buddha selama beberapa dekade terakhir.',
	      'Penghargaan tersebut diserahkan oleh Wakil Walikota London dan anggota parlemen.'
	    ]
	  },
	  {
	    id: 2,
	    title: 'Penghargaan untuk Kontribusi Luar Biasa dan Advokasi Perdamaian kepada Komunitas Global',
	    image: '/img/tentang/image10.613dfee1.webp',
	    content: [
	      '18 Desember 2013 – Jun Hong Lu JP menerima Penghargaan untuk Kontribusi Luar Biasa dan Advokasi Perdamaian kepada Komunitas Global di Berlin, Jerman.',
	      'Institusi untuk Diplomasi Budaya mengakui dengan kontribusi yang luar biasa kepada Master Jun Hong Lu yang telah melampaui tugasnya.',
	      'Master Lu memiliki pengaruh besar pada komunitas global dan telah melayani sebagai penganjur perdamaian terkemuka.',
	      'Dia telah diakui atas komitmennya dalam memberikan bimbingan spiritual dan memperkuat komunitas melalui karyanya.',
	      'Usahanya dalam mempromosikan prinsip-prinsip Diplomasi Budaya sangat diapresiasi.'
	    ]
	  },
	  {
	    id: 3,
	    title: 'Konferensi Tahunan Tentang Diplomasi Budaya 2013',
	    image: '/img/tentang/image11.bf75612c.webp',
	    content: [
	      '18 Desember 2013, Master Jun Hong Lu menghadiri Konferensi Tahunan tentang Diplomasi Budaya, "Diplomasi Budaya & Kerjasama Lintas Benua: Membangun Jembatan untuk Komunitas Global Bersatu" (17-21 Desember 2013), bersama dengan para pemimpin politik dan agama dari seluruh dunia di Berlin, Jerman.',
	      'Konferensi Tahunan tentang Diplomasi Budaya adalah acara terkemuka dunia di bidang diplomasi budaya yang diselenggarakan bersama dan diselenggarakan oleh Institute for Cultural Diplomacy dan The IMAN Foundation.',
	      'Hon. Simon Crean (Mantan Menteri Pembangunan Daerah Australia)',
	      'Presiden Emil Constantinescu (Mantan Presiden Rumania)',
	      'The Hon. Halldór Ásgrímsson (Mantan Perdana Menteri Islandia)',
	      'The Hon. Bertie Ahern (Mantan Perdana Menteri Irlandia)',
	      'Amb. Katalin Bogyay (Presiden Konferensi Umum UNESCO 2011-3) dan banyak pemimpin politik dan agama lainnya telah menghadiri pertemuan tersebut.',
	      '(ref: http://www.culturaldiplomacy.org/academy/index.php?en_accd-2013)'
	    ]
	  },
	  {
	    id: 4,
	    title: 'Honorary Visiting Professorship - Universitas Siena',
	    image: '/img/tentang/image12.ccfdf324.webp',
	    content: [
	      'Pada tanggal 1 April 2014, Master Jun Hong Lu, Duta Besar untuk Perdamaian Dunia dan seorang guru Buddhis yang terkenal di dunia, dianugerahi "Guest Professor" dari Universitas Siena.',
	      'Profesor turut datang di bawah Program Magister Tata Kelola Global dan Diplomasi Budaya Universitas Siena, bekerja sama dengan Institute for Cultural Diplomacy (ICD).',
	      'Acara berkesan ini diadakan di Aula Hotel di Roma, Italia.'
	    ]
	  },
	  {
	    id: 5,
	    title: 'Duta Perdamaian Dunia - Kongres AS',
	    image: '/img/tentang/image13.23e5abce.webp',
	    content: [
	      '24 Maret 2014, Master Lu diundang untuk menghadiri KTT yang didukung PBB tentang perdamaian global markas besar PBB di New York. KTT ini bertujuan untuk memberikan peta jalan bagi budaya perdamaian sebagai pencegahan dan mediasi konflik.',
	      'Sebagai penghargaan atas dedikasi Master Lu, kepemimpinan yang luar biasa dan layanan untuk promosi pendidikan, budaya dan perdamaian, KTT yang didukung PBB menganugerahi Master Lu dengan gelar "Duta Pendidikan Perdamaian."',
	      'Penghargaan tersebut diberikan oleh Bapak Emil Constantinescu, mantan menteri Rumania, dan Bu Joanna, direktur eksekutif Komite Aliansi Strategis Internasional.'
	    ]
	  },
	  {
	    id: 6,
	    title: 'Menghadiri KTT Budaya Perdamaian yang diadakan di Markas Besar PBB',
	    image: '/img/tentang/image14.1a320e5a.webp',
	    content: [
	      '24 Maret 2014 – Jun Hong Lu JP diundang untuk menghadiri dan berbicara pada KTT Budaya Perdamaian yang diadakan di Markas Besar PBB di New York.',
	      'Sebagai pembicara kunci, Jun Hong Lu JP membawakan pidato tentang "Bagaimana Meneruskan Buddhisme dan Budaya Tradisional China Untuk Mempromosikan Perdamaian Dunia".',
	      'Politisi terkemuka dan pemimpin agama dari 23 negara, perwakilan dari Universitas Yale dan PBB telah menghadiri pertemuan puncak tersebut.'
	    ]
	  },
	  {
	    id: 7,
	    title: 'Konferensi Buddhis Internasional 2015',
	    image: '/img/tentang/image15.3d2f39dd.webp',
	    content: [
	      '28-30 Mei 2015 – Master Jun Hong Lu telah menghadiri "Konferensi Buddhis Internasional 2015" pada Hari Raya Waisak PBB dengan para pemimpin agama dari seluruh dunia di Bangkok, Thailand. (Foto: Baris Pertama, Kesepuluh dari Kiri).',
	      'Ia diundang oleh PBB untuk menghadiri konferensi tersebut sebagai tamu istimewa di United Nations Conference Centre, Thailand.',
	      'Master Lu bertemu dengan Somdet Phra Maharatchamongkhalachan, Patriark Tertinggi Thailand, dan politisi terkemuka selama "Konferensi Buddhis Internasional 2015".',
	      'Ribuan pemimpin politik dan agama dari 80 negara telah menghadiri konferensi 3 hari ini.'
	    ]
	  },
	  {
	    id: 8,
	    title: 'Menghadiri Forum Tingkat Tinggi PBB tentang Budaya Perdamaian',
	    image: '/img/tentang/image16.b9a4abda.webp',
	    content: [
	      'September 2015, Jun Hong Lu JP diundang untuk menghadiri "Forum Tingkat Tinggi PBB tentang Budaya Perdamaian" di Trusteeship Council Chamber, Markas Besar PBB di New York, bersama dengan para pemimpin dari seluruh dunia.',
	      'Forum tersebut diselenggarakan oleh Presiden Sidang Umum ke-69 Yang Mulia Bapak Sam K. Kutesa bekerja sama dengan Gerakan Global untuk Perdamaian Budaya (GMCoP).',
	      'Jun Hong Lu JP juga diundang untuk menghadiri dan berbicara pada KTT Budaya Perdamaian di Markas Besar PBB pada September 2015.'
	    ]
	  },
	  {
	    id: 9,
	    title: 'Undangan oleh Presiden Sri Lanka untuk mengunjungi Sri Lanka',
	    image: '/img/tentang/image17.5331421b.webp',
	    content: [
	      '17 Maret 2017 – Presiden Sri Lanka, Maithripala Sirisena telah mengundang Master Jun Hong Lu untuk berdiskusi tentang perkembangan dan kontribusi agama Buddha di Sri Lanka.',
	      'Presiden telah memberikan penghargaan sebagai penghargaan atas kontribusi luar biasa Master Lu pada pertukaran ekonomi dan budaya antara Sri Lanka dan Asosiasi Amal Buddha Media Oriental Australia.'
	    ]
	  },
	  {
	    id: 10,
	    title: 'Festival Waisak PBB',
	    image: '/img/tentang/image18.f0ec196e.webp',
	    content: [
	      '24 Mei 2018, UNESCO mengadakan "Festival Waisak Perserikatan Bangsa-Bangsa 2018" di kantor pusatnya di Paris, Prancis. Tema tahun ini adalah "Promosi Perdamaian dan Non-Kekerasan: Cara Hidup Buddha".',
	      'Sesi diadakan untuk mempromosikan dialog antar budaya dan antar agama untuk perdamaian yang berkelanjutan.',
	      'Profesor Jun Hong Lu JP, guru spiritual terkenal dunia dan Ketua dari Yayasan Parlemen Agama Dunia dan Asosiasi Amal Buddha Media Oriental Australia, diundang untuk memberikan pidato utama.'
	    ]
	  }
	]
</script>

<TentangPage title="Pengenalan profil XLFM" shareTitle="Master Jun Hong Lu - Master Lu Indonesia" menu="tentang-main">
<!-- Header -->
    

    <!-- Hero Image -->
    <div class="relative">
      <img {...imgAttrs('/img/tentang/image8.fa0e41f6.webp')} src="/img/tentang/image8.fa0e41f6.webp" alt="Master Lu Jun Hong" class="w-full" loading="eager" fetchpriority="high" />
    </div>

    <!-- Content -->
    <div class="px-4 py-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Master Jun Hong Lu</h1>

      <!-- Decorative element -->
      <div class="flex justify-center mb-4">
        <img src="https://masterluindonesia.com/assets/assets/images/tentang/ornament.png" alt="" class="w-12 h-auto opacity-50" onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
      </div>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Master Lu terkenal secara internasional atas upayanya dalam mempromosikan Budaya tradisional Tiongkok,
        Perdamaian Dunia, dan membantu orang melalui Ajaran Buddha.
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Hanya dalam beberapa tahun, ada lebih dari 10 juta orang yang mengikuti ajaran Master Lu dengan semangat dan
        welas asih aliran Buddha Mahayana.
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Dengan misi untuk mempromosikan budaya tradisional Tiongkok, Master Jun Hong Lu memberikan ajaran "Cinta kasih
        dan welas asih", serta inti dari filosofi Buddhis.
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Master Jun Hong Lu mendorong orang untuk menahan diri dari perbuatan salah dan melakukan perbuatan baik.
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Selain itu, Master Lu adalah ketua dan direktur Asosiasi Amal Buddha Media Oriental Australia (AOMB).
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        AOMB terdaftar di Australian Charities and Non profit Commission-ACNC.Charity ABN: 96169422664.
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Setahun kemudian, terdaftar di United Nations Global Compact sebagai NGO-Non Government Organization sejak Juli
        2015.
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Master Jun Hong Lu juga menjabat sebagai Anggota Kehormatan Dewan Penasihat Federasi Dunia untuk Perdamaian dan
        Cinta (WFPL).
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Beliau telah menerima berbagai penghargaan internasional atas kontribusinya dalam mempromosikan perdamaian dunia
        dan harmoni antar agama.
      </p>

      <p class="text-gray-700 dark:text-gray-300 text-sm mb-4">
        Melalui ceramah Dharma dan acara amal di seluruh dunia, Master Lu telah menginspirasi jutaan orang untuk
        menjalani kehidupan yang lebih bermakna dan penuh welas asih.
      </p>
    </div>

    <!-- Penghargaan Dunia Section -->
    <div class="bg-white dark:bg-gray-900 px-4 py-6">
      <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Penghargaan Dunia</h2>

      <Carousel bind:this={carouselRef} items={penghargaanItems} onselect={onSelect}>{#snippet slide(item)}
        <div class="pr-4 h-[700px] overflow-y-auto">
          <!-- Title -->
          <h3 class="text-gray-900 dark:text-white font-semibold mb-3">{item.title}</h3>

          <!-- Navigation Arrows -->
          <div class="flex justify-end gap-2 mb-3">
            <button onclick={scrollPrev} class="p-1">
              <IconArrowLeft class="inline-block align-baseline w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <button onclick={scrollNext} class="p-1">
              <IconArrowRight class="inline-block align-baseline w-5 h-5 text-gray-900 dark:text-white" />
            </button>
          </div>

          <!-- Image -->
          <div class="mb-4">
            <img {...imgAttrs(item.image)} src={item.image} alt={item.title} class="w-full rounded-lg" />
          </div>

          <!-- Content -->
          <div class="text-gray-700 dark:text-gray-300 text-sm space-y-3">
            {#each item.content as paragraph, idx (idx)}<p>{paragraph}</p>{/each}
          </div>
        </div>
      {/snippet}</Carousel>

      <!-- Dots -->
      <div class="flex justify-center gap-2 mt-4">
        {#each penghargaanItems as item, index (item.id)}<button onclick={() => scrollTo(index)} aria-label="Ke slide {index + 1}" class={[
          'w-2 h-2 rounded-full transition-all',
          activeIndex === index ? 'bg-gray-900 dark:bg-white' : 'bg-gray-300 dark:bg-gray-600'
        ]}></button>{/each}
      </div>
    </div>
</TentangPage>
