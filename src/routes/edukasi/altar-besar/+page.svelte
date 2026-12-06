<script lang="ts">
	// Port of Nuxt pages/edukasi/altar-besar.vue
	import { imgAttrs } from '#lib/img.js';
	import EdukasiPage from '#lib/components/edukasi/EdukasiPage.svelte';
	import Card from '#lib/components/edukasi/Card.svelte';
	import Accordion from '#lib/components/edukasi/Accordion.svelte';

	// FAQ Items
	const faqItems = [
	    {
	        label: 'Permohonan saat membakar Xiao Fang Zi dan pembacaan paritta, apakah masih tetap memohon kepada Guan Shi Yin Pu Sa?',
	        content: 'Tetap tidak berubah.'
	    },
	    {
	        label: 'Permohonan pada saat melepaskan makhluk hidup (setelah sampai di tempat pelepasan makhluk hidup, pertama-tama menghadap langit dan menyebut “Gan en Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa”, kemudian melafalkan paritta dan mengucapkan permohonan pelepasan makhluk hidup), dan juga berikrar (“Mohon Guan Shi Yin Pu Sa yang Maha Welas Asih berwelas asih memberkati, saya XXX berikrar ...”), semuanya memohon kepada Guan Shi Yin Pu Sa, apakah tetap sama tidak berubah?',
	        content: 'Tidak berubah'
	    },
	    {
	        label: 'Setelah melafalkan paritta dan pada saat akhir berterima kasih, apakah boleh mengatakan “Gan en Na Mo Shi Jia Mou Ni Fo, Gan en Guan Shi Yin Pu Sa” – (terima kasih kepada Buddha Sakyamuni, terima kasih kepada Guan Shi Yin Pu Sa)?',
	        content: 'Boleh.'
	    },
	    {
	        label: 'Setelah melafalkan paritta dan para saat akhir berikrar kita buat, apakah boleh mengucapkan "Gan En Na Mo Shi Jia Mo Ni Fo, Gan En Na Mo Da Ci Da Bei Jiu Ku Jiu Nan Guang Da Ling Gan Guan Shi Yin Pu Sa" – Hormat kasih kepada Buddha Sakyamuni, hormat kasih kepada Guan Shi Yin Pu Sa?',
	        content: 'Menurut tata urutan penempatan rupang (atau foto) Bodhisattva dalam altar Xin Ling Fa Men, sekarang seharusnya diletakkan di sebelah tangan kiri Guan Shi Yin Pu Sa (ketika kita menghadap altar, kedua rupang atau foto Bodhisattva berada di tengah, Guan Shi Yin Pu Sa di sebelah kiri, Sang Buddha di sebelah kanan). Jika memang keadaan tidak memungkinkan, boleh menempatkan rupang (atau foto) Sang Buddha di depan foto Guan Shi Yin Pu Sa, namun ukuran tidak boleh terlalu besar (tidak boleh menutupi rupang atau foto Guan Shi Yin Pu Sa terlalu banyak), juga tidak boleh terlalu kecil (tidak boleh terlalu kecil jika dibandingkan dengan rupang atau foto Bodhisattva lainnya).'
	    },
	    {
	        label: 'Pada saat hari besar, apakah kita memasang 3 batang dupa pada tempat dupa Buddha Sakyamuni dan Guan Shi Yin Pu Sa, kemudian 1 batang dupa di tempat dupa lainnya, atau seluruh tempat dupa dipasang 3 batang dupa?',
	        content: 'Ya.'
	    },
	    {
	        label: 'Jika untuk sementara ini tidak bisa melebarkan altar, apakah boleh tetap mempertahankan altar yang sekarang?',
	        content: 'Sebaiknya menambah satu rupang atau foto Buddha Sakyamuni, foto yang dipasang boleh berukuran kecil, akan tetapi tidak boleh lebih kecil dari rupang atau foto Nan Jing Pu Sa dan Bodhisattva lainnya.'
	    },
	    {
	        label: 'Apakah abu dupa Bodhisattva Xin Ling Fa Men lainnya boleh dimasukkan (digunakan) ke dalam tempat dupa Sang Buddha?',
	        content: 'Boleh'
	    },
	    {
	        label: 'Jika altar di rumah sudah menyembahyangi Buddha Sakyamuni, apakah boleh tidak menyembahyangi Guan Shi Yin Pu Sa?',
	        content: 'Tidak boleh, ini sudah bukan altar Xin Ling Fa Men.'
	    },
	    {
	        label: 'Ada sebagian teman se-Dharma yang karena tempat di altarnya terbatas, foto Guan Shi Yin Pu Sa yang disembahyangi sekarang sangat besar, ditempatkan di paling belakang, foto Bodhisattva lainnya lebih kecil, semuanya ditempatkan di depan foto Guan Shi Yin Pu Sa, dalam keadaan seperti ini, apakah boleh meletakkan foto Buddha Sakyamuni persis di depan foto Guan Shi Yin Pu Sa?',
	        content: 'Boleh. Foto Buddha Sakyamuni tidak boleh lebih kecil daripada foto Nan Jing Pu Sa dan Bodhisattva lainnya.'
	    },
	    {
	        label: 'Apakah ada ketentuan tentang ukuran besar kecilnya foto Buddha Sakyamuni?',
	        content: 'Jika memang tulus, sebaiknya foto Buddha Sakyamuni sama besarnya dengan foto Guan Shi Yin Pu Sa; jika memang keadaan yang tidak memungkinkan, foto Buddha Sakyamuni tetap tidak boleh lebih kecil daripada foto Nan Jing Pu Sa dan Bodhisattva lainnya.'
	    },
	    {
	        label: 'Ketika menyambung dupa di altar, sebelumnya boleh hanya memasang dupa pada tempat dupa Guan Shi Yin Pu Sa, sekarang bagaimana seharusnya kita menyambung dupa?',
	        content: 'Sekarang harus menyambung dupa pada kedua tempat dupa, yakni tempat dupa Buddha Sakyamuni dan tempat dupa Guan Shi Yin Pu Sa. Jika menyambung dupa di altar Guan Yin Tang, temanteman se-Dharma bisa menyambung dupa pada salah satu tempat dupa dari kedua tempat dupa ini, namun harus tetap dijaga ada dupa yang menyala di dalam kedua tempat dupa; bila menyambung dupa di altar rumah, maka perlu menyambung dupa di kedua tempat dupa pada saat yang sama.'
	    },
	]
</script>

<EdukasiPage title="Altar Besar" shareTitle="Altar Besar - Master Lu Indonesia" menu={[
    { id: 'makna-altar', title: 'Makna Altar Buddha' },
    { id: 'keuntungan-altar', title: 'Apa Keuntungan Memiliki Altar?' },
    { id: 'pengenalan-bodhisattva', title: 'Pengenalan Para Bodhisattva' },
    { id: 'penempatan-altar', title: 'Hal-hal Penting dalam Penempatan Altar' },
    { id: 'penataan-altar', title: 'Penataan Meja Altar' },
    { id: 'unduh', title: 'Unduh' },
    { id: 'faq', title: 'FAQ' }
]}>
<!-- Hero Image -->
            <div class="mb-6">
                <img {...imgAttrs('/img/altarbesar/image-1.6388fe6b.webp')} src="/img/altarbesar/image-1.6388fe6b.webp" alt="Altar Besar" class="w-full h-96 object-fill rounded-lg" loading="eager" fetchpriority="high" />
            </div>

            <!-- Section 1: Makna Altar Buddha -->
            <div id="makna-altar" class="mb-14">
                <h2 class="text-2xl font-semibold text-black dark:text-white mb-4">Makna Altar Buddha</h2>

                <div class="space-y-4 text-black dark:text-gray-300">
                    <p>Kita sendiri tinggal di rumah yang sebegitu luasnya, apakah kita tidak bisa menyediakan sedikit
                        ruang
                        untuk memasang altar bagi para Buddha dan Bodhisattva (Pu Sa)?</p>

                    <p>Apakah ini buktinya bahwa Anda sedang membina pikiran dengan baik? Hasil pembacaan paritta Anda
                        tentu
                        tidak akan bagus!</p>

                    <p>Bila Anda memiliki altar di rumah, bahkan Pu Sa sendiri mengatakan</p>

                    <p class="italic">"Cahaya dari puluhan ribu rumah".</p>

                    <p>Pu Sa mendatangi rumah Anda, namun Anda malah tidak bisa menyediakan tempat untuknya, padahal Pu
                        Sa
                        datang untuk memberkati Anda!</p>

                    <p>Sudah berapa banyak bantuan yang diberikan Pu Sa kepada Anda! Memasang altar Pu Sa itu untuk
                        kebaikan
                        Anda sendiri!</p>
                </div>
            </div>

            <!-- Section 2: Apa Keuntungan Memiliki Altar? -->
            <div id="keuntungan-altar" class="mb-12 text-black dark:text-gray-300">
                <h2 class="text-4xl font-semibold mb-4 dark:text-white">Apa Keuntungan Memiliki Altar?</h2>

                <div class="space-y-3">
                    <p class="font-semibold text-xl border-b pb-8 text-gray-800 dark:text-gray-300 dark:border-gray-700">
                        Hasil
                        Pembacaan Paritta dan Berikrar
                        Menjadi
                        Jauh Lebih Baik</p>

                    <p class="font-semibold text-xl border-b pb-8 text-gray-800 dark:text-gray-300 dark:border-gray-700">
                        Terasa
                        Berbeda Juga Sewaktu Bersembah
                        Sujud</p>

                    <p class="font-semibold text-xl border-b pb-8 text-gray-800 dark:text-gray-300 dark:border-gray-700">
                        Daripada Memasang Dupa Hati
                        (Bervisualisasi),
                        Lebih Baik Memasang Dupa Asli.</p>

                    <p class="font-semibold text-xl border-b pb-8 text-gray-800 dark:text-gray-300 dark:border-gray-700">
                        Boleh
                        Memasang Dupa Pertama Serta
                        Melafalkan
                        Paritta Semalaman pada Hari Raya Besar Tertentu</p>

                    <p class="font-semibold text-xl border-b pb-8 text-gray-800 dark:text-gray-300 dark:border-gray-700">
                        Hasil
                        Dari Membakar Paritta Cadangan
                        dan Xiao
                        Fang Zi Akan Jauh Berkurang.</p>

                    <p class="font-semibold text-xl border-b pb-8 text-gray-800 dark:text-gray-300 dark:border-gray-700">
                        Memasang Altar di Rumah dan Membantu
                        Orang Lain
                        Memasang Altar, Merupakan Pahala yang Sangat Besar</p>
                </div>
            </div>

            <!-- Section 3: Pengenalan Para Bodhisattva -->
            <div id="pengenalan-bodhisattva" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Pengenalan Para Bodhisattva</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">di dalam Xin Ling Fa Men</p>

                <!-- Buddha Sakyamuni -->
                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl mb-4">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/sized-shijiamounifo-a2.ad25479f.webp')} src="/img/tata-cara-sembahyang/sized-shijiamounifo-a2.ad25479f.webp" alt="Buddha Sakyamuni" class="w-full rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Buddha Sakyamuni</h3>
                        <p class="text-gray-700 dark:text-gray-300 text-lg mb-2">Kita sendiri tinggal di dunia yang
                            sebegitu
                            luasnya,
                            apakah kita
                            tidak bisa menyediakan sedikit ruang untuk memasang altar bagi para Buddha dan Bodhisattva
                            (Pu Sa)?
                        </p>
                        <p class="text-gray-700 dark:text-gray-300 text-lg">Master Berwelas asih memberikan petunjuk,
                            bahwa
                            altar Xin Ling Fa Men mulai saat ini perlu menyembahyangi Buddha Sakyamuni.</p>
                    </div>
                </Card>

                <!-- Guan Shi Yin Pu Sa -->
                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl mb-4">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/guan-shi-yin-pu-sa.36d9c199.webp')} src="/img/tata-cara-sembahyang/guan-shi-yin-pu-sa.36d9c199.webp" alt="Guan Shi Yin Pu Sa" class="w-full rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Guan Shi Yin Pu Sa</h3>
                        <p class="text-gray-700 dark:text-gray-300 text-lg mb-2">Guan Shi Yin Pu Sa Menolong Semua
                            Makhluk,
                            Mewujudkan Segala Permohonan Bila Anda Berada di Dalam Kesulitan, Memohonlah Kepada Guan Shi
                            Yin Pu
                            Sa</p>
                    </div>
                </Card>

                <!-- Nan Jing Pu Sa -->
                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl mb-4">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/nanjingps.b6581b0e.webp')} src="/img/tata-cara-sembahyang/nanjingps.b6581b0e.webp" alt="Nan Jing Pu Sa" class="w-full rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Nan Jing Pu Sa</h3>
                        <p class="text-gray-700 dark:text-gray-300 text-lg">Nan Jing Pu Sa Memiliki Kekuatan yang Luar
                            Biasa
                            Adalah Seorang Bodhisattva yang Berkedudukan Tinggi di Alam Langit, yang Bisa Membantumu
                            Menyelesaikan Banyak Permasalahan Hidup.</p>
                    </div>
                </Card>

                <!-- Tai Sui Pu Sa -->
                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl mb-4">
                    <img {...imgAttrs('/img/altarbesar/image-5.68db7918.webp')} src="/img/altarbesar/image-5.68db7918.webp" alt="Tai Sui Pu Sa" class="w-full rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Tai Sui Pu Sa</h3>
                        <p class="text-gray-700 dark:text-gray-300 text-lg">Tai Sui Pu Sa Adalah Bodhisattva yang
                            Bertugas
                            Selama Setahun Untuk Mengatur Dunia Manusia, Juga Merupakan Dewa di Alam Langit
                        </p>
                    </div>
                </Card>

                <!-- Guan Di Pu Sa, Zhou Cang Pu Sa, Guan Ping Pu Sa -->
                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl">
                    <img {...imgAttrs('/img/tata-cara-sembahyang/guandips.bd175bc9.webp')} src="/img/tata-cara-sembahyang/guandips.bd175bc9.webp" alt="Guan Di Pu Sa" class="w-full rounded-lg mb-4" />
                    <div class="px-2">
                        <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Guan Di Pu Sa, Zhou Cang Pu Sa,
                            Guan
                            Ping Pu Sa
                        </h3>
                        <p class="text-gray-700 dark:text-gray-300 text-lg">Guan Di Pu Sa Adalah Pelindung Dharma
                            Berkedudukan
                            Tinggi Yang Bisa Menangkal Energi Negatif Mengusir Setan dan Iblis, Apabila Rumah Berenergi
                            Positif,
                            Maka Hal-hal yang Baik Akan Datang.
                        </p>
                    </div>
                </Card>
            </div>

            <!-- Section 4: Hal-hal Penting dalam Penempatan Altar -->
            <div id="penempatan-altar" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Hal-hal Penting dalam</h2>
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Penempatan Altar</h2>

                <img {...imgAttrs('/img/01686323437660e7671ed6727847406af6a6b766.40823c2b.webp')} src="/img/01686323437660e7671ed6727847406af6a6b766.40823c2b.webp" alt="Penempatan Altar" class="w-full rounded-lg mb-4" />

                <div class="space-y-3 text-gray-700 dark:text-gray-300 text-lg">
                    <p><span class="font-bold">1.</span> Tidak boleh ditempatkan di dalam kamar tidur suami – istri</p>
                    <p><span class="font-bold">2.</span> Tidak boleh ditempatkan tepat di atas TV, kulkas dan lainnya,
                        atau
                        tepat di bawah AC.</p>
                    <p><span class="font-bold">3.</span> Tidak boleh berada dalam posisi menggantung</p>
                    <p><span class="font-bold">4.</span> Tidak boleh membelakangi jendela, altar harus bersandar pada
                        tembok</p>
                    <p><span class="font-bold">5.</span> Tidak boleh ditempatkan di balkon rumah yang menjorok keluar
                        dan tidak
                        berpijak ke tanah.</p>
                    <p><span class="font-bold">6.</span> Altar tidak boleh terlalu rendah juga tidak boleh terlalu
                        tinggi</p>
                    <p><span class="font-bold">7.</span> Bagian belakang altar tidak boleh dapur dan kamar mandi; altar
                        juga
                        tidak boleh menghadap ke dapur dan kamar mandi, paling bagus dijauhkan dari kedua tempat ini.
                    </p>
                    <p><span class="font-bold">8.</span> Jangan ditempatkan di pinggir tangga, juga jangan ditempatkan
                        di loteng
                        rumah (bagian miring di bawah atap yang dijadikan ruangan)</p>
                    <p><span class="font-bold">9.</span> Kamar tidur suami – istri tidak boleh berada di bagian
                        belakang, atas,
                        bawah altar.</p>
                    <p><span class="font-bold">10.</span> Di sekitar altar tidak boleh ada cermin.</p>
                    <p><span class="font-bold">11.</span> Jangan menempatkan altar di dalam garasi mobil.</p>
                    <p><span class="font-bold">12.</span> Bagian kepala dan kaki pengguna ranjang tidak boleh langsung
                        berhadapan dengan altar.</p>
                    <p><span class="font-bold">13.</span> Tidak boleh menempatkan rupang atau gambar Pu Sa di dalam rak
                        bertingkat.</p>
                    <p><span class="font-bold">14.</span> Di atas altar tidak boleh ada saluran pembuangan air kotor,
                        tulang
                        utama atap rumah, dan juga kamar mandi.</p>
                </div>
            </div>

            <!-- Section 5: Penataan Meja Altar -->
            <div id="penataan-altar" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Penataan Meja Altar</h2>

                <img {...imgAttrs('/img/altarbesar/image-8.4e84bc56.webp')} src="/img/altarbesar/image-8.4e84bc56.webp" alt="Penataan Meja Altar" class="w-full rounded-lg mb-6" />

                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Gambar Pemandangan Altar</h3>
                <p class="text-gray-600 dark:text-gray-400 mb-4">Pilihan 1</p>
                <img {...imgAttrs('/img/altarbesar/image-9.2f73f34d.webp')} src="/img/altarbesar/image-9.2f73f34d.webp" alt="Gambar Pemandangan Altar Pilihan 1" class="w-full rounded-lg mb-6" />

                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">Gambar Pemandangan Altar</h3>
                <p class="text-gray-600 dark:text-gray-400 mb-4">Pilihan 2</p>
                <img {...imgAttrs('/img/altarbesar/image-10.ca517418.webp')} src="/img/altarbesar/image-10.ca517418.webp" alt="Gambar Pemandangan Altar Pilihan 2" class="w-full rounded-lg mb-6" />

                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Peralatan Altar</h3>
                <img {...imgAttrs('/img/altarbesar/image-11.b71e9301.webp')} src="/img/altarbesar/image-11.b71e9301.webp" alt="Peralatan Altar" class="w-full rounded-lg mb-6" />

                <!-- Tempat Dupa 1 -->
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Tempat Dupa</h3>
                <img {...imgAttrs('/img/altarbesar/image-12.faf3c843.webp')} src="/img/altarbesar/image-12.faf3c843.webp" alt="Tempat Dupa" class="w-full rounded-lg mb-4" />
                <div class="space-y-3 text-gray-700 dark:text-gray-300 text-lg mb-6">
                    <p>Harus ada tempat dupa di atas Altar. Jika tidak ada tempat dupa, Pu Sa tidak akan datang dan
                        tidak bisa
                        disebut sebagai Altar.</p>
                    <p>Tempat dupa dari keramik lebih bagus untuk membakar dupa.</p>
                    <p>Tempat dupa tidak boleh bertuliskan paritta Xin Jing atau bergambar hewan langit, pilihan terbaik
                        adalah
                        tempat dupa tanpa tulisan</p>
                    <p>Jika bertuliskan "福 (fú) – keberuntungan" dan "寿(shòu) – panjang umur" maka itu bukan masalah
                        besar,
                        tulisan juga tidak masalah.</p>
                    <p>Jika kondisi tidak memungkinkan dan hanya bisa ada 1 tempat dupa, maka itu tidak mengapa.</p>
                    <p>Jika kondisinya memungkinkan, lebih baik jumlah tempat dupa disesuaikan dengan jumlah Pu Sa
                        sebagai tanda
                        penghormatan.</p>
                </div>

                <!-- Tempat Dupa 2 -->
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Tempat Dupa</h3>
                <img {...imgAttrs('/img/altarbesar/image-13.545c94e6.webp')} src="/img/altarbesar/image-13.545c94e6.webp" alt="Tempat Dupa" class="w-full rounded-lg mb-4" />
                <div class="space-y-3 text-gray-700 dark:text-gray-300 text-lg mb-6">
                    <p>Harus menyembahyangi Altar dengan dupa, jika tidak Pu Sa tidak akan datang.</p>
                    <p>Jika tidak menyembahyangi Altar untuk waktu yang cukup lama, tidak hanya tidak hormat tapi juga
                        bisa
                        mengundang Arwah.</p>
                    <p>Gunakan dupa tanpa asap sebagai pilihan terbaik. Dupa cendana adalah untuk mengundang Guan Shi
                        Yin Pu Sa
                    </p>
                    <p>Jangan menggunakan dupa melingkar, atau jenis lainnya, karena beda jenis dupa, maka Pu Sa yang
                        datang
                        juga akan berbeda</p>
                    <p>Boleh sembahyang dengan 1 batang dupa atau 3 bareng dupa</p>
                    <p>3 batang dupa lebih hormat</p>
                    <p>Jangan menggunakan dupa yang sudah patah.</p>
                </div>

                <!-- Gelas Persembahan -->
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Gelas Persembahan</h3>
                <img {...imgAttrs('/img/altarbesar/image-14.fb414d86.webp')} src="/img/altarbesar/image-14.fb414d86.webp" alt="Gelas Persembahan" class="w-fullrounded-lg mb-4" />
                <div class="space-y-3 text-gray-700 dark:text-gray-300 text-lg mb-6">
                    <p><span class="font-bold">Mempersembahkan air kepada Pu Sa, membuat pikiran kita bersih dan
                            tenang</span>
                    </p>
                    <p>Gelas persembahan paritta pada gelas tidak boleh menggunakan gelas kaca (tembus pandang)</p>
                    <p>Jangan ada tulisan paritta pada gelas persembahan tutupnya.</p>
                    <p>Tidak disarankan untuk memanaskan air Da Bei Shui dengan menggunakan microwave</p>
                </div>

                <!-- Lampu Minyak -->
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Lampu Minyak</h3>
                <img {...imgAttrs('/img/altarbesar/image-15.a49f5c3e.webp')} src="/img/altarbesar/image-15.a49f5c3e.webp" alt="Lampu Minyak" class="w-full rounded-lg mb-4" />
                <div class="space-y-3 text-gray-700 dark:text-gray-300 text-lg mb-6">
                    <p><span class="font-bold">Mempersembahkan minyak kepada Pu Sa, membuat pendengaran dan penglihatan
                            menjadi
                            tajam, menumbuhkan kebijaksanaan</span></p>
                    <p>Minyak mentega yak tidak boleh dipersembahkan kepada Bodhisattva (Pu Sa)</p>
                    <p>Minyak untuk lampu minyak paling bagus menggunakan minyak sayur.</p>
                    <p>Minyak untuk lampu minyak paling bagus menggunakan yang encer.</p>
                    <p>Tidak disarankan untuk menyalakan lilin.</p>
                    <p>Minyak yang sudah dipersembahkan boleh digunakan untuk memasak makanan vegetarian.</p>
                </div>

                <!-- Buah Persembahan -->
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Buah Persembahan</h3>
                <img {...imgAttrs('/img/altarbesar/image-16.dfe646cd.webp')} src="/img/altarbesar/image-16.dfe646cd.webp" alt="Buah Persembahan" class="w-full rounded-lg mb-4" />
                <div class="space-y-3 text-gray-700 dark:text-gray-300 text-lg mb-6">
                    <p><span class="font-bold">Sering mempersembahkan buah-buahan pada Bodhisattva (Pu Sa), bisa membuat
                            permohonan yang diinginkan segera terwujud.</span></p>
                    <p>Hindari mempersembahkan buah pir</p>
                    <p>Tidak boleh mempersembahkan buah-buahan kering pada Bodhisattva (Pu Sa)</p>
                    <p>Makanan vegetarian dan nasi tidak cocok untuk dipersembahkan kepada Buddha</p>
                    <p>Tidak boleh mempersembahkan buah-buahan palsu di altar.</p>
                    <p>Buah persembahan untuk leluhur tidak boleh dimakan.</p>
                    <p>Buah persembahan bila terjatuh ke lantai tidak boleh dipersembahkan lagi.</p>
                </div>

                <!-- Bunga Persembahan -->
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Bunga Persembahan</h3>
                <img {...imgAttrs('/img/altarbesar/image-17.5d32e25d.webp')} src="/img/altarbesar/image-17.5d32e25d.webp" alt="Bunga Persembahan" class="w-full rounded-lg mb-4" />
                <div class="space-y-3 text-gray-700 dark:text-gray-300 text-lg">
                    <p><span class="font-bold">Orang yang memiliki wajah yang baik berarti pernah membina dirinya di
                            kehidupan
                            sebelumnya, mempersembahkan bunga kepada Buddha, akan memiliki rupa yang baik.</span></p>
                    <p>Seringlah mempersembahkan bunga, akan membuat kultmu semakin lama semakin bersih, wajahmu akan
                        semakin
                        cantik.</p>
                    <p>Bambu keberuntungan atau bambu rejeki (dracaena sanderiana Sander) sangat bagus diletakkan di
                        meja altar.
                    </p>
                    <p>Bunga krisan, lili, anggrek dan daffodil boleh dipersembahkan di meja altar. Bunga mawar tidak
                        boleh
                        dipersembahkan di meja altar.</p>
                    <p>Bunga yang boleh dipersembahkan di altar bisa dilihat dari namanya, seperti bunga peach blossom
                        atau
                        morning gory tidak cocok untuk dipersembahkan di altar.</p>
                    <p>Selain itu, pot tanaman yang berisi tanah tidak boleh diletakkan di meja altar.</p>
                    <p>Bunga mahatari tidak boleh dipersembahkan untuk Bodhisattva (Pu Sa).</p>
                </div>
            </div>

            <!-- Section 6: Unduh -->
            <div id="unduh" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-1">Contoh Gambar</h2>
                <p class="text-gray-600 dark:text-gray-400 mb-4">*Download gambar di tab Beranda Unduh</p>

                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4">Tata Cara Mengundang Buddha Bodhisattva
                </h3>

                <Card class="border-2 border-[#eedcb4] dark:border-gray-700 shadow-xl">
                    <img {...imgAttrs('/img/altarbesar/image-19.4d832100.webp')} src="/img/altarbesar/image-19.4d832100.webp" alt="Tata Cara Mengundang Buddha Bodhisattva" class="w-full rounded-lg" />
                </Card>
            </div>

            <!-- Section 7: FAQ -->
            <div id="faq" class="mb-6">
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">Frequently Asked Question</h2>

                <Accordion items={faqItems} triggerClass="text-black dark:text-white text-lg" bodyClass="">{#snippet body(item)}
                        <p class="text-black dark:text-gray-200 bg-[#edd9af] dark:bg-gray-700 px-4 py-3 rounded-2xl shadow-md text-lg">
                            {item.content}
                        </p>
                    {/snippet}</Accordion>
            </div>
</EdukasiPage>
