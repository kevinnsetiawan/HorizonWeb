# AlgoVis — Platform Pembelajaran Digital Interaktif melalui Visualisasi & Simulasi

**AlgoVis** adalah platform pembelajaran berbasis web yang dirancang untuk membantu pelajar (siswa SMP/SMA mapel Informatika dan mahasiswa tingkat awal) memahami konsep abstrak ilmu komputer melalui simulasi interaktif, visualisasi langkah demi langkah, dan kuis evaluasi.

---

## 1. Latar Belakang
Banyak konsep fundamental dalam Informatika dan Berpikir Komputasional—seperti algoritma pengurutan (*sorting*), pencarian rute terpendek (*pathfinding*), dan sirkuit logika biner—sering kali diajarkan hanya menggunakan teks, rumus, atau slide statis. Akibatnya, pelajar kesulitan membayangkan apa yang sebenarnya terjadi di dalam memori atau prosesor komputer, sehingga cenderung menghafal tanpa memahami logikanya.

## 2. Tujuan
* **Menjembatani Konsep Abstrak:** Mengubah cara kerja algoritma dan logika digital menjadi simulasi visual yang dapat dikendalikan secara langsung (*play, pause, step forward/backward*).
* **Mendorong Eksperimen Aktif:** Memungkinkan pengguna mengubah data input, menggambar rintangan labirin, dan menekan sakelar sinyal biner untuk mengamati dampak perubahan secara *real-time*.
* **Mengukur Pemahaman:** Menyediakan kuis evaluasi dengan pembahasan langsung untuk memastikan konsep benar-benar dipahami.

## 3. Fitur Utama
1. **Arena Visualisasi Sorting**
   * Mendukung 4 algoritma: **Bubble Sort**, **Selection Sort**, **Insertion Sort**, dan **Quick Sort**.
   * Kontrol pemutaran lengkap (*Play/Pause, Next Step, Prev Step, Reset*, pengatur kecepatan).
   * Sorotan baris *pseudocode* yang sinkron dengan animasi batang dan penghitung perbandingan/pertukaran secara *live*.
   * Input data kustom maupun generator data acak, disertai analogi dunia nyata.
2. **Lab Pencarian Rute (*Pathfinding*)**
   * Mendukung 3 algoritma: **BFS**, **Dijkstra**, dan **A\* (A-Star)**.
   * Grid interaktif `10×16`: pengguna dapat menggambar/menghapus tembok rintangan, memindahkan titik *Start* dan *Target*, serta memilih preset labirin.
   * Visualisasi sel *frontier* (antrean), sel yang sudah diperiksa, hingga jalur terpendek optimal.
3. **Sandbox Gerbang Logika Digital**
   * Mendukung gerbang **AND, OR, NOT, XOR, NAND**, serta sirkuit penjumlah **Half-Adder (Sum & Carry)**.
   * Diagram sirkuit SVG interaktif dengan aliran kabel menyala (`1` = hijau, `0` = abu-abu).
   * Tabel kebenaran (*Truth Table*) dinamis yang menyorot baris sesuai kondisi sakelar input saat ini.
4. **Kuis Evaluasi Pemahaman**
   * 6 soal konseptual mencakup seluruh modul dengan penilaian skor otomatis dan pembahasan instan.
5. **Fitur Aksesibilitas & Desain Responsif**
   * Mendukung **Mode Gelap/Terang**, **Perbesar Ukuran Teks**, **Mode Kontras Tinggi**, serta label ARIA untuk pembaca layar (*screen reader*).

## 4. Tech Stack
* **Frontend Framework:** React 19 + TypeScript
* **Build Tool:** Vite 8
* **Styling:** Tailwind CSS v4
* **Ikon:** Lucide React
* **Pengujian (Testing):** Vitest + React Testing Library + JSDOM

## 5. Cara Menjalankan & Pengujian
```bash
# 1. Instal dependensi
npm install

# 2. Jalankan server pengembangan
npm run dev

# 3. Jalankan unit & component testing
npm test

# 4. Build untuk produksi
npm run build
```
