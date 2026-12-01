# AlgoVis 3D — Studio Pembelajaran Algoritma

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r187-000000?logo=three.js&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5-6e9f18?logo=vitest&logoColor=white)

**AlgoVis 3D** adalah platform pembelajaran berbasis web yang mengajak pelajar **menyaksikan, menyentuh, dan mengubah** cara kerja komputer — bukan sekadar menghafal. Beranda berupa **dashboard studio** dengan panggung spesimen 3D dan kartu menuju setiap modul, dilengkapi halaman sinematik **“Kisah Algoritma”**, lalu empat laboratorium interaktif: **sorting**, **pathfinding**, **gerbang logika**, dan **kuis evaluasi**.

Cocok untuk siswa SMP/SMA (Informatika & Berpikir Komputasional) maupun mahasiswa tingkat awal. Seluruh aplikasi berjalan **client-side tanpa backend**.

> Dibuat untuk **Lomba Horizon** — kategori Informatika / Berpikir Komputasional.

---

## Daftar Isi

1. [Sekilas](#sekilas)
2. [Peta Halaman](#peta-halaman)
3. [Beranda & Kisah Algoritma](#beranda--kisah-algoritma)
4. [Laboratorium Interaktif](#laboratorium-interaktif)
5. [Aksesibilitas & Pengalaman Pengguna](#aksesibilitas--pengalaman-pengguna)
6. [Tech Stack](#tech-stack)
7. [Struktur Proyek](#struktur-proyek)
8. [Menjalankan Proyek](#menjalankan-proyek)
9. [Data & Penyimpanan Lokal](#data--penyimpanan-lokal)
10. [Pengujian](#pengujian)
11. [Build & Deploy](#build--deploy)
12. [Performa & Fallback](#performa--fallback)
13. [Menambah/Mengubah Konten](#menambahmengubah-konten)
14. [Kontributor](#kontributor)
15. [Lisensi](#lisensi)

---

## Sekilas

| Aspek | Keterangan |
|---|---|
| **Jenis** | Situs edukasi interaktif, single-page application (SPA) |
| **Navigasi** | Berbasis hash (`#sorting`, `#pathfinding`, dst.) — bisa di-bookmark & mendukung tombol Back/Forward |
| **Visual** | Dunia marmer 3D (Three.js) + panel kaca, palet tinta/merah/emas |
| **Audio** | Suasana generatif via Web Audio API (tanpa berkas audio) |
| **Font** | Di-host sendiri lewat `@fontsource` (tanpa permintaan ke Google Fonts) |
| **Backend** | Tidak ada — semua perhitungan algoritma berjalan di browser |
| **Pengujian** | 20 test (Vitest + Testing Library) |

Fitur unggulan:

- 🏠 **Dashboard beranda** — panggung spesimen 3D yang berganti saat kartu disorot, dengan akses cepat ke setiap lab.
- 🌍 **Kisah Algoritma (`#kisah`)** — perjalanan scroll-driven; kamera menyusuri pulau-pulau marmer mengikuti guliran.
- 🧪 **Empat lab** dengan langkah algoritma yang bisa dimainkan maju–mundur.
- 💎 **Konfigurator permata** — 6 bentuk, 7 material, 4 warna, tersimpan otomatis.
- 🔊 **Suasana suara generatif** — pad lembut, denting tiap babak, dan efek “pecah” saat judul dibuka.
- ♿ **Ramah aksesibilitas** — mode gelap, teks besar, kontras tinggi, navigasi keyboard, `prefers-reduced-motion`.
- 🧩 **Fallback 2D** — bila WebGL2 tidak tersedia, lab menampilkan diagram 2D dan tetap bisa dipakai.

---

## Peta Halaman

| Hash | Halaman | Isi |
|---|---|---|
| `#home` (atau kosong) | **Beranda** | Dashboard studio: panggung spesimen 3D + kartu menuju lab & kuis |
| `#kisah` | **Kisah Algoritma** | Cerita scroll-driven di dunia marmer 3D, konfigurator permata, indeks lab |
| `#sorting` | **Lab sorting** | Arena 3D + pseudocode + pengukuran perbandingan/pertukaran |
| `#pathfinding` | **Lab pathfinding** | Peta 10 × 16 interaktif, BFS/Dijkstra/A* |
| `#logic` | **Lab logika** | Sirkuit AND/OR/NOT/XOR/NAND/Half-Adder + tabel kebenaran |
| `#quiz` | **Kuis** | Enam soal, penilaian otomatis, pembahasan instan |

Judul tab dokumen otomatis berubah mengikuti halaman aktif (`Beranda · AlgoVis 3D`, `Sorting · AlgoVis 3D`, …).

---

## Beranda & Kisah Algoritma

### Dashboard (`#home`)

Beranda adalah **dashboard gaya studio** dengan latar biru lembut (mode gelap: grafit) dan panggung **spesimen 3D** dari zendroi yang berputar pelan. Saat kartu disorot atau difokuskan, spesimen berganti mengikuti modulnya:

| Kartu | Spesimen | Tujuan |
|---|---|---|
| Arena Sorting 3D | Susunan batang | `#sorting` |
| Labirin Pathfinding 3D | Jaringan rute | `#pathfinding` |
| PCB Gerbang Logika 3D | Chip sirkuit | `#logic` |
| Kuis Evaluasi | Simpul torus | `#quiz` |

Tombol utama **Mulai simulasi** membuka lab sorting, **Buka Kisah Algoritma** membuka halaman cerita, dan **Kuis evaluasi** langsung menuju kuis. Dashboard sengaja ringan: spesimen digambar di kanvas 2D ber-DPR terbatas, sehingga tidak memuat WebGL maupun dunia marmer penuh saat halaman pertama dibuka.

### Kisah Algoritma (`#kisah`)

Halaman ini adalah **satu perjalanan gulir** yang menggerakkan kamera dan dunia 3D. Tujuh babak tersedia (enam di rel navigasi):

| Babak | Adegan |
|---|---|
| **Pembuka** | Judul “Kisah Algoritma” — huruf **O** menjadi gerbang menuju dunia 3D |
| **I · Asal-usul** | Astrolab berputar; kisah al-Khwarizmi (825 M), asal kata “algoritma” |
| **II · Pengurutan** | Pilar marmer mengurutkan dirinya sendiri (bubble sort) |
| **III · Pencarian rute** | Labirin menyala mengikuti BFS, lalu rute terpendek berpendar; kisah Dijkstra (1956) |
| **IV · Logika** | Gerbang AND bercahaya; kisah George Boole (1854) |
| **Kumpul** | Serpihan emas berkumpul membentuk permata |
| **Rancang** | Konfigurator permata + pintu masuk ke laboratorium |

Detail pengalaman:

- **Dunia marmer 3D** — air reflektif, kabut, pilar, astrolab, labirin, dan gerbang logika dibangun prosedural di `storyWorld.ts`; kamera mengikuti *keyframe* sepanjang progres gulir.
- **Hujan karakter terenkripsi** — untaian glif (`glyphRain.ts`) jatuh di latar, ikut bergeser mengikuti kursor & scroll.
- **Parallax & tilt** — kartu/panel sedikit miring mengikuti kursor (dimatikan pada perangkat sentuh & reduced motion).
- **Permata yang bisa dirancang** — pilih **bentuk** (Kristal, Oktahedron, Bola faset, Kubus bit, Prisma, Simpul), **material** (Kuarsa merah, Mutiara, Marmer, Emas, Kaca, Rubi, Obsidian), dan **warna** (Asli, Tinta, Merah, Emas). Konfigurasi disimpan di `localStorage` dan dapat diputar dengan seret.
- **Audio generatif** — tombol *Suara nyala/mati* mengaktifkan pad D mayor add9, denting saat babak berganti, dan efek pecah kaca saat kamera “masuk” ke huruf O.
- **Preloader bermakna** — progres dihitung dari font + kesiapan dunia 3D (event `algovis:ready`), dengan batas aman 8 detik; tirai terbuka melalui lubang oval menyerupai huruf O.
- **Indeks laboratorium** — empat kartu besar berisi ringkasan tiap lab dan tautan langsung.

---

## Laboratorium Interaktif

Semua lab memakai komponen bersama `LabWorkbench.tsx`:

- Kontrol pemutaran: **Reset, Langkah sebelumnya, Putar/Jeda, Langkah berikutnya**.
- **Slider langkah** dan **slider kecepatan** (rentang berbeda per lab).
- Pesan langkah `aria-live` yang menjelaskan apa yang sedang terjadi.
- Pilihan algoritma/sirkuit berbentuk *segmented control* dengan `aria-pressed`.
- Panel pengukuran, legenda warna, serta catatan “cara kerja” dengan analogi sehari-hari.
- **Tombol beralih 3D ↔ 2D** (`Lihat diagram 2D` / `Buka ruang 3D`).

### 1. Lab Sorting — `src/components/SortingLab.tsx`

- Algoritma: **Bubble Sort, Selection Sort, Insertion Sort, Quick Sort**.
- Visualisasi batang 3D dengan status *idle / dibandingkan / ditukar / posisi akhir*.
- **Jejak pseudocode** yang menyorot baris aktif, sinkron dengan animasi.
- Penghitung **perbandingan** dan **pertukaran** secara langsung, plus kompleksitas waktu (best/average/worst) dan memori.
- Input data kustom: **3–14 angka bulat 1–100** (dipisah koma) dengan validasi, serta tombol **Acak data**.
- Default: `42, 17, 65, 9, 31, 54, 23, 38`.

### 2. Lab Pathfinding — `src/components/PathfindingLab.tsx`

- Algoritma: **BFS**, **Dijkstra**, **A\*** (A-Star, heuristik *Manhattan*).
- Peta **10 × 16** yang bisa diedit langsung di scene 3D: alat **Tembok**, **Titik awal**, **Tujuan**.
- Preset peta: **Kosong**, **Koridor**, **Zigzag**.
- Visualisasi **antrean (frontier)**, **sel yang diperiksa**, **tembok**, dan **rute** yang ditemukan.
- Pengukuran: jumlah sel diperiksa, isi antrean, jumlah tembok, panjang rute, dan status heuristik.
- Jika tujuan tidak tercapai, panel menampilkan **“Buntu”**.

### 3. Lab Logika — `src/components/LogicGateLab.tsx`

- Sirkuit: **AND, OR, NOT, XOR, NAND,** dan **Half-Adder** (Sum + Carry).
- Scene PCB 3D interaktif: sakelar input bisa diklik dari panggung maupun panel sinyal.
- **Tabel kebenaran** yang menyorot baris sesuai kombinasi aktif; baris bisa diklik untuk menerapkan kombinasi.
- Menampilkan **ekspresi logika**, deskripsi gerbang, dan analogi nyata (sakelar seri/paralel, sakelar tangga, dll.).

### 4. Kuis Evaluasi — `src/components/QuizChallenge.tsx`

- **6 soal** lintas topik: Sorting, Pathfinding, Gerbang Logika.
- Umpan balik instan: jawaban benar/salah + **pembahasan**.
- **Skor otomatis**, rekap per topik, dan tautan “Buka lab” dari hasil.
- Bisa meninjau jawaban, mengulang kuis, dan melompat antar soal lewat peta soal.
- Progres disimpan per tab browser (`sessionStorage`).
- Panggung 3D (`QuizStage.tsx`) bereaksi terhadap jawaban (denyut untuk benar, getar untuk salah) dan menerima data melalui `CustomEvent` (`algovis:quiz`, `algovis:quiz-request`).

---

## Aksesibilitas & Pengalaman Pengguna

- **Pengaturan tampilan** di header:
  - 🌙 **Mode gelap**
  - 🔠 **Teks besar** (menaikkan ukuran dasar dokumen)
  - ◐ **Kontras tinggi**
  - Preferensi disimpan di `localStorage` dan dipulihkan saat halaman dibuka kembali.
- **Skip link** “Langsung ke konten” dan manajemen fokus saat berpindah halaman/babak.
- Struktur semantik: `header`, `nav`, `main`, `footer`, heading berurutan, `aria-current`, `role="status"`, `aria-live`, tabel kebenaran dengan `caption`/`scope`.
- Babak cerita yang tidak aktif memakai `inert` agar tidak mengganggu pembaca layar.
- Menghormati **`prefers-reduced-motion`**: animasi kamera, parallax, audio, dan transisi dipercepat/dimatikan.
- **Responsif**: navigasi berubah menjadi menu di layar kecil; layout lab menyesuaikan satu kolom.
- `noscript` menampilkan penjelasan singkat bila JavaScript dinonaktifkan.

---

## Tech Stack

| Lapisan | Teknologi | Versi |
|---|---|---|
| UI | React + React DOM | 19.3 |
| Bahasa | TypeScript | ~7.0 |
| Build | Vite | 8.4 |
| 3D | Three.js (+ OrbitControls, Reflector, RoomEnvironment) | 0.187 |
| Styling | Tailwind CSS v4 + CSS kustom | 4.3 |
| Ikon | Lucide React | 1.84 |
| Font | `@fontsource` (DM Sans Variable, Oswald, Instrument Serif, Italiana, Pinyon Script) | 5.3 |
| Testing | Vitest + React Testing Library + JSDOM | 5.1 / 16.3 / 31 |
| Linting | oxlint | 1.94 |

---

## Struktur Proyek

```text
.
├─ index.html                 # Meta, favicon, noscript
├─ vite.config.ts             # React + Tailwind + konfigurasi Vitest
├─ public/
│  └─ favicon.svg             # Logo permata
├─ src/
│  ├─ main.tsx                # Entry: CSS global + font + App
│  ├─ App.tsx                 # Shell, routing hash, header, pengaturan tampilan
│  ├─ App.test.tsx            # Test render, navigasi, lab, kuis
│  ├─ algorithms/             # Logika murni (tanpa React)
│  │  ├─ sorting.ts           # Generator langkah + metadata pseudocode/kompleksitas
│  │  ├─ pathfinding.ts       # BFS, Dijkstra, A*, preset labirin
│  │  ├─ logicGates.ts        # Evaluasi gerbang + tabel kebenaran
│  │  └─ algorithms.test.ts   # Unit test algoritma
│  ├─ components/
│  │  ├─ Preloader.tsx        # Preloader progres nyata
│  │  ├─ LabWorkbench.tsx     # Komponen bersama lab (heading, playback, legenda)
│  │  ├─ usePlayback.ts       # Hook play/pause/step/speed
│  │  ├─ SortingLab.tsx
│  │  ├─ PathfindingLab.tsx
│  │  ├─ LogicGateLab.tsx
│  │  ├─ QuizChallenge.tsx
│  │  ├─ DashboardHome.tsx    # Dashboard beranda + tipe DashboardTab
│  │  ├─ DashboardHome.css    # Tema studio biru, kartu kaca, panggung spesimen
│  │  ├─ story/
│  │  │  ├─ StoryHome.tsx     # Halaman Kisah scroll-driven, konfigurator permata
│  │  │  ├─ chapters.ts       # Data babak, bentuk/material/warna permata
│  │  │  ├─ storyWorld.ts     # Dunia marmer 3D & kamera
│  │  │  └─ storyAudio.ts     # Audio generatif Web Audio
│  │  └─ three/
│  │     ├─ LabScenes.tsx     # Pembungkus 3D ↔ diagram 2D
│  │     ├─ SortingScene3D.tsx
│  │     ├─ PathfindingScene3D.tsx
│  │     ├─ LogicScene3D.tsx
│  │     ├─ QuizStage.tsx
│  │     ├─ HeroScene3D.tsx
│  │     ├─ AmbientField.tsx  # Latar hujan glif
│  │     ├─ glyphRain.ts      # Instanced glyph rain
│  │     ├─ marble.ts         # Tekstur marmer, material poles, RNG
│  │     ├─ specimens.ts      # Objek spesimen 3D
│  │     ├─ webglSupport.ts   # Renderer, loop hemat daya, resize
│  │     └─ gridPalette.ts    # Palet grid/pathfinding (light & dark)
│  ├─ assets/                 # Aset gambar
│  ├─ test/setup.ts           # Setup JSDOM
│  ├─ index.css               # Token desain, base, komponen global
│  ├─ labs.css                # Gaya halaman lab & kuis
│  ├─ story.css               # Tema marmer & tata letak cerita
│  ├─ space.css               # Panel kaca, aksen, panggung
│  └─ finish.css              # Palet tiga warna & penyelesaian visual
└─ dist/                      # Hasil build (git-ignored)
```

---

## Menjalankan Proyek

**Prasyarat:** Node.js **20.19+** atau **22.12+** dan npm 10+ (dibutuhkan Vite 8).

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan (http://localhost:5173)
npm run dev

# 3. Jalankan test
npm test

# 4. Build produksi
npm run build

# 5. Pratinjau hasil build
npm run preview
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan Vite dengan HMR |
| `npm run build` | Type-check (`tsc -b`) lalu build ke `dist/` |
| `npm run preview` | Menyajikan hasil build secara lokal |
| `npm test` | Menjalankan seluruh unit & component test |
| `npm run lint` | Analisis statis dengan oxlint |

---

## Data & Penyimpanan Lokal

Tidak ada data yang dikirim ke server. Semua preferensi disimpan di browser:

| Kunci | Media | Isi |
|---|---|---|
| `algovis.display.dark` | `localStorage` | Mode gelap aktif/tidak |
| `algovis.display.large` | `localStorage` | Teks besar aktif/tidak |
| `algovis.display.contrast` | `localStorage` | Kontras tinggi aktif/tidak |
| `algovis.gem` | `localStorage` | Bentuk, material, dan warna permata pilihan |
| `algovis.quiz.v1` | `sessionStorage` | Jawaban kuis pada tab tersebut |

Semua akses penyimpanan dibungkus `try/catch`, jadi aplikasi tetap berjalan bila penyimpanan browser dibatasi (mis. mode privat ketat).

---

## Pengujian

```bash
npm test
```

- `src/algorithms/algorithms.test.ts` — menguji keempat algoritma sorting (hasil terurut, duplikat, input yang sudah terurut), pathfinding (jarak terpendek BFS/Dijkstra/A*, efisiensi A*, kondisi buntu, preset tidak menimpa titik awal/tujuan), serta seluruh baris tabel kebenaran gerbang logika dan Half-Adder.
- `src/App.test.tsx` — render beranda, navigasi ke setiap modul, interaksi gerbang logika, dan skor kuis.

Total **20 test** pada 2 berkas. Folder `.agents/skills/**` dikecualikan dari pemindaian Vitest melalui `vite.config.ts`.

---

## Build & Deploy

```bash
npm run build
```

Hasil build berupa berkas statis di `dist/` dan bisa diunggah ke GitHub Pages, Netlify, Vercel, Cloudflare Pages, atau server statis apa pun.

- Navigasi memakai **hash**, sehingga **tidak perlu** aturan rewrite/fallback `index.html` di server.
- Jika di-hosting pada sub-path (mis. `https://user.github.io/HorizonWeb/`), tambahkan `base` di `vite.config.ts`:

```ts
export default defineConfig({
  base: '/HorizonWeb/',
  // ...
})
```

---

## Performa & Fallback

- **Lazy loading**: scene 3D lab (`React.lazy`), `AmbientField`, `QuizStage`, dan dunia cerita (`import('./storyWorld')`) dimuat terpisah agar halaman awal tetap ringan.
- **Loop hemat daya** (`webglSupport.ts`): render hanya saat ada perubahan/settling, berhenti ketika kanvas di luar layar atau tab tidak aktif.
- **Frame pacing adaptif**: halaman Kisah berhenti menggambar saat tab tersembunyi atau cerita sudah lewat layar; jika ritme frame melemah, laju turun otomatis ke ~30 fps. Refleksi air, DPR, hujan glif, dan jumlah pilar dikurangi pada perangkat lemah (`hardwareConcurrency`/`deviceMemory` rendah). Dashboard beranda hanya memakai kanvas spesimen ringan.
- **Deteksi perangkat lemah**: `storyWorld` memakai mode `lowPower` bila layar < 760 px atau jumlah core ≤ 4; pixel ratio dibatasi.
- **Fallback WebGL2**: bila tidak tersedia, dashboard tetap tampil dengan latar CSS + kanvas spesimen 2D, dan lab menampilkan diagram 2D (tombol 3D disembunyikan).
- **Reduced motion**: animasi kamera, parallax, dan rotasi otomatis dimatikan.
- **Catatan ukuran bundle**: chunk `marble` ± 570 kB (≈ 142 kB gzip) memicu peringatan Vite; masih dapat dipecah lebih lanjut bila perlu.

---

## Menambah/Mengubah Konten

| Ingin mengubah | Berkas |
|---|---|
| Soal & pembahasan kuis | `src/components/QuizChallenge.tsx` (`QUESTIONS`) |
| Pseudocode/analogi/kompleksitas sorting | `src/algorithms/sorting.ts` (`SORTING_METADATA`) |
| Deskripsi BFS/Dijkstra/A* & preset peta | `src/algorithms/pathfinding.ts` |
| Ekspresi, tabel kebenaran, analogi gerbang | `src/algorithms/logicGates.ts` (`GATE_METADATA`) |
| Babak cerita, teks narasi, anchor gulir | `src/components/story/chapters.ts` (`CHAPTERS`, `CHAPTER_ANCHORS`) |
| Bentuk/material/warna permata | `src/components/story/chapters.ts` (`GEM_SHAPES`, `GEM_MATERIALS`, `GEM_TINTS`) |
| Adegan & kamera dunia 3D | `src/components/story/storyWorld.ts` (`KEYS`, `ISLANDS`) |
| Warna & token desain | `src/index.css`, `src/story.css`, `src/finish.css` |

Algoritma di `src/algorithms/` sengaja bebas dari React agar mudah diuji dan dipakai ulang.

---

## Kontributor

| Kontributor | Peran |
|---|---|
| [@kevinnsetiawan](https://github.com/kevinnsetiawan) | Inisiatif proyek, platform awal, pengujian |
| [@zendroi](https://github.com/zendroi) | Redesign “Kisah Algoritma”, dunia marmer 3D, UI kaca |
| [@ladocalvin-crypto](https://github.com/ladocalvin-crypto) | Tema dashboard & palet pathfinding |

---

## Lisensi

Belum ada lisensi eksplisit pada repositori ini. Tambahkan berkas `LICENSE` bila proyek akan didistribusikan atau digunakan ulang.
