# PRODUCT REQUIREMENT DOCUMENT (PRD)
## SISTEM INFORMASI KASIR & MANAJEMEN OPERASIONAL LAUNDRY
### NAMA USAHA: **RS LAUNDRY**
**Lokasi / Alamat:** Semangat Dalam, Handil Bakti, Kab Barito Kuala, Kalimantan Selatan (Kode Pos: 70582)

---

| Dokumen | Informasi |
| :--- | :--- |
| **Versi Dokumen** | 1.1.0 (Updated Release) |
| **Status** | Approved / Production-Ready |
| **Target Rilis** | Q4 2026 |
| **Tech Stack** | Next.js (App Router, React 19/18, TypeScript), Supabase (PostgreSQL), shadcn/ui, Tailwind CSS |
| **Filosofi Desain** | Minimalis Modern, Elegan, Monokromatik Beraksen Bersih, Highly Responsive (Mobile, Tablet, Desktop) |

---

## 1. PENDAHULUAN & LATAR BELAKANG (EXECUTIVE SUMMARY)

### 1.1. Latar Belakang
Operasional usaha binatu/laundry konvensional skala UMKM kerap menghadapi kendala administratif seperti:
- Penghitungan manual berat pakaian pecahan (misal: 1,5 kg) yang memicu perdebatan perhitungan tarif cucian.
- Kesalahan perhitungan kembalian (angsulan) saat transaksi pembayaran tunai yang ramai.
- Ketidakjelasan formula konsumsi bahan baku pendukung (parfum pewangi, kantong plastik jinjing, pita label identifikasi pakaian, deterjen), sehingga sulit menghitung Harga Pokok Penjualan (HPP modal bahan) riil per pesanan.
- Tertukarnya pakaian pelanggan karena minimnya pencatatan kode pita label dan terabaikannya pesan/catatan khusus (notes) pelanggan (misal: "baju putih pisahkan", "noda kopi di kerah").
- Sulitnya memantau performa keuangan toko (keuntungan kotor vs keuntungan bersih setelah dipotong biaya operasional seperti listrik PLN dan gas boiler setrika uap).

### 1.2. Visi Produk
Menciptakan aplikasi **Point of Sale (POS) dan Sistem Operasional Laundry Terintegrasi** yang cepat, akurat, elegan, dan intuitif. Membantu kasir menyelesaikan transaksi dalam hitungan detik, memudahkan operator mesin melacak instruksi pakaian, serta menyajikan analisis laba-rugi transparan bagi pemilik usaha (owner).

---

## 2. PENGGUNA SISTEM (USER PERSONA & ROLE DEFINITION)

| Persona / Peran | Tanggung Jawab Utama | Kebutuhan Utama pada Sistem |
| :--- | :--- | :--- |
| **Kasir & Front Office** | Melayani pelanggan masuk, menimbang pakaian, memilih aroma parfum & pita label, mencatat pesan khusus, menerima pembayaran, menghitung angsulan, mencetak struk nota, dan mengirimkan bukti transaksi via WhatsApp. | - Antarmuka POS cepat & ringkas satu layar.<br>- Pembulatan ganjil otomatis.<br>- Kalkulator angsulan instan.<br>- Quick tags catatan pakaian pelanggan.<br>- Pencetakan struk thermal & tombol share WA. |
| **Operator Cuci Mesin** | Memilah pakaian kotor, mengecek instruksi khusus pada label, mencuci dengan takaran sabun sesuai timbangan, dan memperbarui status pengerjaan. | - Antrean pesanan masuk (*live feed*).<br>- Tampilan jelas catatan/notes pakaian.<br>- Warna pita penanda fisik. |
| **Operator Setrika Lipat** | Menyetrika dengan uap boiler bertekanan, menyemprotkan parfum sesuai pilihan aroma pelanggan, melipat rapih, membungkus plastik packing, dan menempatkan pada rak siap ambil. | - Pilihan aroma pewangi yang tertera jelas.<br>- Tombol update status: `SEDANG_DISETRIKA` ➔ `SIAP_DIAMBIL`. |
| **Pemilik Usaha (Owner)** | Mengawasi kesehatan finansial toko, memonitor stok bahan baku gudang, mengelola katalog tarif toko, dan mengatur penggajian karyawan. | - Dashboard metrik omzet & laba bersih.<br>- Pricelist editor & formula resep bahan.<br>- Pencatatan pengeluaran operasional.<br>- Manajemen karyawan & gaji. |

---

## 3. SPESIFIKASI ARSITEKTUR TEKNOLOGI (TECH STACK SPECIFICATION)

Aplikasi dibangun menggunakan kombinasi arsitektur modern berkinerja tinggi:

```
[ Frontend Client ] 
  Next.js 16 (App Router, Server & Client Components, TypeScript)
       │
[ UI Design System ]
  shadcn/ui (Radix UI Primitives, Lucide Icons, Tailwind CSS v4)
       │
[ State & Persistence Engine ]
  Hybrid Realtime Engine (Realtime LocalStorage Sync & Event Cross-Tab)
       │
[ Cloud Backend & Database ]
  Supabase Cloud (PostgreSQL 15+, Row Level Security, pg_stat_statements)
```

1. **Framework:** Next.js (App Router) dengan TypeScript ketat (*strict mode*).
2. **Database Engine:** Supabase PostgreSQL (dilengkapi fungsi `gen_random_uuid()`, enum khusus, dan skema data normal 3NF).
3. **UI Library & Components:** **shadcn/ui** (dibangun di atas Radix UI yang dapat diakses secara penuh (*accessible*), tanpa dependensi berat yang membengkak).
4. **Styling & Theming:** Tailwind CSS dengan gaya desain **Minimalis Modern** — menggunakan palet warna Slate, Cyan, dan Emerald dengan sudut membulat (*rounded-2xl*), kontras tinggi, tipografi jernih (Geist Sans / Geist Mono), dan bayangan lembut (*soft elevation shadows*).
5. **Responsiveness:** *Mobile-first responsive design*, adaptif pada layar *Smartphone* (360px+), *Tablet/iPad* (768px+), hingga *Desktop/POS Terminal Display* (1080p/2K/4K).

---

## 4. KEBUTUHAN FUNGSIONAL PRODUK (FUNCTIONAL REQUIREMENTS)

### 4.1. Modul Kasir & Transaksi POS Komprehensif (POS Engine)
- **FR-POS-01 (Identitas Pelanggan):** Input nama pelanggan dan nomor telepon/WhatsApp aktif.
- **FR-POS-02 (Timbangan & Pembulatan Ganjil/Pecahan Otomatis):**
  - Kasir memasukkan berat asli digital (misal `1.5 kg` atau `2.1 kg`).
  - Sistem mengeksekusi logika pembulatan ke atas secara matematis:
    $$\text{Billed Weight} = \lceil \text{Raw Weight} \rceil$$
  - Contoh: `1.5 kg` langsung dibulatkan otomatis menjadi `2.0 kg`, `2.1 kg` menjadi `3.0 kg`.
- **FR-POS-03 (Pilihan Kebutuhan Tambahan):**
  - Dropdown dinamis varian Aroma Pewangi / Parfum (mengambil stok gudang).
  - Pilihan kode warna Pita Label identifikasi penanda tag baju.
  - Pilihan ukuran Kantong Plastik Packing (sedang, jumbo).
  - Pilihan Kecepatan Pengerjaan (Super Kilat 6 Jam, Express 24 Jam, Reguler 48 Jam, Santai 72 Jam).
- **FR-POS-04 (Fitur Notes / Catatan / Pesan Khusus Pelanggan):**
  - Formulir textarea khusus untuk pesan pelanggan terkait perlakuan pakaian.
  - Dilengkapi tombol *Quick Tag Templates* (misal: "Baju putih mohon pisahkan", "Ada pakaian luntur", "Noda kopi/minyak minta spotting khusus", "Bahan sutra/batik halus").
- **FR-POS-05 (Perhitungan Angsulan / Kembalian Otomatis):**
  - Input nominal uang yang diserahkan pelanggan (misal: total tagihan Rp 125.000, pelanggan bayar Rp 200.000).
  - Sistem langsung mengkalkulasi dan menampilkan nominal angsulan sebesar **Rp 75.000** secara instan.
  - Dilengkapi tombol shortcut uang pecahan umum (Uang Pas, 20rb, 50rb, 100rb, 200rb).
- **FR-POS-06 (Metode Pembayaran):** Dukungan kanal transaksi: Tunai, QRIS, dan Transfer Bank; beserta status `LUNAS` atau `BELUM_LUNAS` (bayar saat cucian diambil).
- **FR-POS-07 (Cetak Struk & Kirim WhatsApp):**
  - Komponen dialog modal struk siap cetak ke printer thermal 58mm/80mm atau printer biasa.
  - Tombol integrasi API tautan WhatsApp (`wa.me`) dengan format pesan nota rapi dan sopan.

---

### 4.2. Modul Pricelist Editor & Order Price Editor
- **FR-PRC-01 (Pricelist Editor Toko):** CRUD paket pencucian master (nama paket, deskripsi, tarif dasar per kg, standar durasi jam pengerjaan).
- **FR-PRC-02 (Order Price Editor):** Kasir dapat menyesuaikan atau memberi diskon harga satuan khusus per kg pada pesanan tertentu secara langsung tanpa merusak tarif dasar paket toko.

---

### 4.3. Modul Formula Resep Konsumsi Bahan (Bill of Materials - BOM)
- **FR-BOM-01 (Resep Per Paket):** Menghubungkan paket layanan dengan bahan baku inventaris:
  - Takaran konsumsi parfum per kilogram cucian (misal: 15 ml / kg).
  - Takaran pemakaian pita label per pesanan (misal: 25 cm per pesanan).
  - Pemakaian kantong plastik packing per pesanan (misal: 1 pcs / pesanan).
  - Takaran deterjen per kilogram.
- **FR-BOM-02 (Kalkulasi Otomatis HPP & Pengurangan Stok):** Setiap order disimpan, sistem secara otomatis:
  1. Menghitung akumulasi modal HPP bahan baku yang terpakai.
  2. Memotong kuantitas stok fisik bahan di gudang secara real-time.

---

### 4.4. Modul Kebutuhan Tambahan & Inventaris Bahan Baku
- **FR-INV-01 (Kategori Lengkap):** Menampung kategori: Aroma Pewangi, Plastik Packing, Pita Label Baju, Deterjen & Kimia, serta Perlengkapan Lainnya.
- **FR-INV-02 (CRUD Bahan):** Menambah, mengubah nama, satuan takaran (`ml`, `pcs`, `cm`, `gram`), harga modal per unit, dan stok fisik.
- **FR-INV-03 (Indikator Stok Menipis):** Badge peringatan otomatis jika stok berada di bawah batas ambang aman.

---

### 4.5. Modul Karyawan, Peran & Gaji (Payroll)
- **FR-EMP-01 (Kategori & Role Karyawan):** Pembagian peran karyawan:
  - `KASIR` (Front Office & Pembayaran)
  - `OPERATOR_CUCI` (Mesin Cuci & Pemilahan)
  - `OPERATOR_SETRIKA` (Setrika Uap Boiller & Packing)
- **FR-EMP-02 (Penggajian & Status):** Pencatatan nominal gaji pokok bulanan dan switch status kerja (`Masih Aktif` / `Non-Aktif`).
- **FR-EMP-03 (Beban Gaji Bulanan):** Akumulasi otomatis beban gaji seluruh karyawan aktif untuk dimasukkan dalam pertimbangan proyeksi keuangan.

---

### 4.6. Modul Pelacakan Pesanan & Status Pengerjaan
- **FR-ORD-01 (Jadwal & Estimasi Selesai):** Otomatis mencatat waktu order masuk (`created_at`) dan target selesai (`estimated_completion_at`). Menampilkan badge "Terlambat" jika melewati batas waktu estimasi.
- **FR-ORD-02 (Visibilitas Notes):** Catatan/pesan khusus pelanggan ditampilkan secara menonjol pada baris tabel pesanan agar terbaca langsung oleh staf produksi.
- **FR-ORD-03 (Siklus Status):** Dropdown transisi status: `MENUNGGU_DIPROSES` ➔ `SEDANG_DICUCI` ➔ `SEDANG_DISETRIKA` ➔ `SIAP_DIAMBIL` ➔ `SELESAI` (atau `DIBATALKAN`).

---

### 4.7. Modul Laporan Keuangan Toko (Laba Bersih & Laba Kotor)
- **FR-FIN-01 (Filter Periode Waktu):** Tersedia opsi periode: **Per Hari (24 Jam)**, **Per Minggu (7 Hari)**, **Per Bulan (30 Hari)**, dan **Semua Periode**.
- **FR-FIN-02 (Metrik Finansial Transparan):**
  - **Omzet Kotor (Gross Revenue):** Total tagihan seluruh pesanan pada periode terpilih.
  - **HPP Bahan Baku:** Akumulasi biaya modal parfum, plastik, pita, deterjen yang terpakai.
  - **Untung Kotor (Gross Profit):** $\text{Omzet Kotor} - \text{HPP Bahan Baku}$.
  - **Biaya Operasional Toko:** Pengeluaran rutin (token listrik PLN, gas elpiji boiler, biaya sewa, perawatan mesin).
  - **Untung Bersih (Net Profit):** $\text{Untung Kotor} - \text{Biaya Operasional Toko}$.
  - **Indikator Rugi:** Alert visual jika hasil akhir bernilai negatif (toko mengalami defisit/rugi).

---

### 4.8. Fitur Realtime LocalStorage Auto-Save & Sync
- **FR-STR-01 (Simpan Realtime):** Setiap perubahan data otomatis ditulis ke `localStorage` browser tanpa perlu tombol simpan terpisah.
- **FR-STR-02 (Auto-Save Draft Kasir):** Form ketikan kasir otomatis tersimpan realtime (`wf_pos_draft`), mencegah data hilang bila browser ditutup mendadak.
- **FR-STR-03 (Cross-Tab Synchronization):** Mendengarkan `storage` event sehingga perubahan di satu tab langsung ter-update di tab browser lainnya.

---

## 5. KEBUTUHAN NON-FUNGSIONAL (NON-FUNCTIONAL REQUIREMENTS)

| Kategori | Spesifikasi & Standar yang Diterapkan |
| :--- | :--- |
| **Kinerja (Performance)** | - Waktu muat awal (*First Contentful Paint*): $< 1.0$ detik.<br>- Waktu hitung pembulatan & angsulan: instan ($< 16$ ms).<br>- Build teroptimasi penuh dengan Turbopack. |
| **Desain Antarmuka (UI/UX)** | - Mengikuti pedoman **shadcn/ui** dengan prinsip monokromatik modern, clean, dan profesional.<br>- Hirarki tipografi jelas dengan keterbacaan tinggi.<br>- Animasi interaktif mikro (confetti saat transaksi selesai, hover states yang halus). |
| **Aksesibilitas & Responsivitas** | - Responsive pada seluruh ukuran layar (Mobile 360px+, Tablet 768px+, Desktop 1280px+).<br>- Kontras warna memenuhi standar WCAG AA.<br>- Komponen form ramah layar sentuh (*touch-friendly hit area* min 44x44px). |
| **Keandalan & Ketahanan Data** | - *Zero Data Loss*: data tetap tersimpan aman di browser (*Offline First*) jika koneksi internet terputus.<br>- Siap tersambung langsung ke cloud database Supabase PostgreSQL dengan konfigurasi `.env.local`. |
| **Keamanan (Security)** | - Validasi data tipe ketat dengan TypeScript interfaces.<br>- Sanitasi input teks bebas untuk mencegah serangan Cross-Site Scripting (XSS). |

---

## 6. ROADMAP PENGEMBANGAN (DEVELOPMENT PHASES)

```mermaid
gantt
    title Roadmap Pengembangan Aplikasi RS LAUNDRY
    dateFormat  YYYY-MM-DD
    section Fase 1 (MVP Rilis)
    Scaffolding Next.js & Tailwind CSS        :done, 2026-10-01, 2d
    Skema Database Supabase & Initial Data   :done, 2026-10-03, 3d
    Modul Kasir POS & Angsulan Otomatis      :done, 2026-10-06, 4d
    Pricelist Editor & Formula Resep Bahan   :done, 2026-10-10, 3d
    Kamus Data, ERD, DFD, & Activity Diagram :done, 2026-10-13, 2d
    Realtime Auto-Save Local Storage Engine  :done, 2026-10-15, 2d
    Fitur Notes Pelanggan & Alamat Toko      :done, 2026-10-18, 1d
    section Fase 2 (Enhancement)
    Integrasi WhatsApp Cloud API Gateway     :active, 2026-10-25, 7d
    Barcode / QR Code Scanner Label Fisik    :2026-11-01, 7d
    Integrasi Payment Gateway Otomatis (Midtrans/Xendit) :2026-11-10, 10d
    section Fase 3 (Scale Up)
    Multi-Cabang Toko Laundry                :2026-12-01, 14d
    Portal Tracking Cucian Khusus Pelanggan   :2026-12-15, 10d
```

---

## 7. KRITERIA PENERIMAAN PRODUK (ACCEPTANCE CRITERIA)

Produk dinyatakan siap rilis (*Production-Ready MVP*) apabila memenuhi seluruh pengujian berikut:
1. ✅ Input timbangan `1.5 kg` langsung otomatis ditagih `2.0 kg`, dan `2.1 kg` otomatis menjadi `3.0 kg`.
2. ✅ Input tagihan Rp 125.000 dengan pembayaran tunai Rp 200.000 otomatis memunculkan angsulan Rp 75.000 tanpa galat.
3. ✅ Pesan khusus/notes yang diinput pada formulir kasir tersimpan dan terlihat jelas pada tabel antrean "Daftar Pesanan & Status", struk fisik, serta template pesan WhatsApp.
4. ✅ Nama toko tampil sebagai **RS LAUNDRY** dengan alamat **Semangat Dalam, Handil Bakti, Kab Barito Kuala, 70582** pada seluruh komponen aplikasi.
5. ✅ Seluruh data transaksi, bahan baku, karyawan, dan pricelist tersimpan realtime di LocalStorage dan bertahan saat browser direfresh.
6. ✅ Laporan keuangan mampu menyajikan kalkulasi Untung Kotor dan Untung Bersih secara akurat berdasarkan filter **Custom Date** (`DD-MM-YYYY`) maupun **Semua Periode**.

---

## 8. PEMBARUAN FITUR & SKEMA DATABASE (VERSI 1.1.0)

### 8.1. Migrasi Skema Database Bahasa Indonesia
Seluruh tabel dan kolom Supabase telah dimigrasikan ke Bahasa Indonesia sesuai dokumen spesifikasi (`supabase-schema-indonesia.sql`) dengan lapisan mapper (`src/lib/dbMapper.ts`) di `src/lib/context.tsx`:
- `karyawan` (`id_karyawan`, `nama_karyawan`, `peran`, `gaji`, `no_telepon`, `status_aktif_karyawan`, `dibuat_pada`, `diperbarui_pada`)
- `bahan_laundry` (`id_bahan`, `nama_bahan`, `kategori_bahan`, `satuan`, `harga_modal_per_satuan`, `jumlah_stok`, dan atribut spesifik pita/parfum/deterjen/plastik)
- `paket_layanan` (`id_paket`, `nama_paket`, `deskripsi_layanan`, `tarif_dasar_per_kg`, `perkiraan_durasi_jam`, `status_aktif_paket`, `dibuat_pada`, `diperbarui_pada`)
- `resep_paket_layanan` (`id_resep`, `id_paket`, `id_bahan`, `takaran_per_kg`, `pemakaian_tetap_per_pesanan`, `dibuat_pada`)
- `pesanan` (`id_pesanan`, `kode_pesanan`, `nama_pelanggan`, `no_hp_pelanggan`, `id_paket`, `nama_paket_tercatat`, `berat_asli_kg`, `berat_tagih_kg`, `kode_warna_pita`, `nama_aroma_parfum`, `kecepatan_layanan`, `catatan`, `dibuat_pada`, `perkiraan_selesai_pada`, `selesai_pada`, `status_pesanan`, `tarif_per_kg_diterapkan`, `total_tagihan`, `total_modal_hpp`, `laba_kotor`, `metode_pembayaran`, `status_pembayaran`, `jumlah_bayar`, `uang_kembalian`, `id_kasir`)
- `biaya_operasional` (`id_pengeluaran`, `nama_pengeluaran`, `kategori_pengeluaran`, `nominal_pengeluaran`, `tanggal_pengeluaran`, `catatan`, `dibuat_pada`)

### 8.2. Kontrol Akses Berbasis Role (ADMIN vs KASIR)
Role dibaca dari Supabase Auth (`user.user_metadata.role` / `user.app_metadata.role`):
- **Sidebar:** Menampilkan label `ADMIN ONLY` untuk `ADMIN` dan `KASIR` untuk role lainnya.
- **Dashboard (`DashboardView.tsx`):** Kartu **Total Pendapatan** dan **Total Kilogram** hanya tampil untuk `ADMIN`. Panel *Fitur Pintar Kasir* disembunyikan.
- **Laporan Keuangan (`FinancialReports.tsx`):** Akses halaman dibatasi khusus untuk role `ADMIN`.
- **Karyawan & Gaji (`EmployeeManager.tsx`):** Hanya `ADMIN` yang dapat menambah, mengedit, menghapus, dan mengubah status karyawan. Untuk non-admin, nominal gaji pokok, estimasi beban gaji bulanan, kontak/no. HP, dan tombol tambah karyawan dimasking (`**********` / `*******`).

### 8.3. Filter Custom Date & Pagination
- **Laporan Keuangan:** Filter periode diubah dari Per Hari/Minggu/Bulan menjadi **Custom Date** (format `DD-MM-YYYY`) dan **Semua Periode**.
- **Daftar Pesanan (`OrdersManager.tsx`):** Ditambahkan filter **Custom Date** (`DD-MM-YYYY`) di bawah search bar serta pagination maksimal **10 pesanan per halaman**.

### 8.4. Struk Masuk & Struk Keluar Termal 58mm
- Tombol simpan kasir diubah menjadi **"Simpan Transaksi & Struk Masuk Laundry"**.
- `ReceiptModal.tsx` otomatis menampilkan:
  - **Struk Masuk Laundry (Tanda Terima)** untuk semua status selain `SELESAI`.
  - **Struk Keluar Laundry (Bukti Pengambilan)** khusus saat status `SELESAI`.
- Dicetak melalui jendela khusus (`window.open` + `@media print`) dengan ukuran kertas **58mm** (`54mm` lebar konten) dan preview modal yang ringkas (`max-w-sm`).

### 8.5. Modal Print & Modal Export (Laporan Keuangan)
- **Modal Print:** Pilihan 4 kategori laporan (Rekapitulasi Keuangan, Laba Bersih & Kotor, Keuntungan Selisih Cucian, Rekap Transaksi Laundry) dengan filter rentang tanggal sebelum mencetak.
- **Modal Export:** Satu tombol **Export** di sebelah **Print** dengan 4 opsi radio button (Data Transaksi `.csv`/`.json` dengan masking kontak/nama, Skema Database `.sql`, Paket Kode & Konfigurasi `.md`, dan Ringkasan Progres & Log `.md`/`.txt`).

### 8.6. Data Seed Pelanggan & Catatan Khusus
- Ditambahkan 492 transaksi pelanggan acak (Oktober–Desember 2026) di `src/lib/seedOrdersOktDes2026.ts` dan `supabase-seed-orders-okt-des-2026.sql`.
- Sebanyak 350 transaksi (**71,1%**) dilengkapi catatan khusus pelanggan.

### 8.7. Penyesuaian UI Tambahan
- Panel status *Local Storage / Realtime Auto-Save* di sidebar disembunyikan dari tampilan.

---

## 9. STRUKTUR DATABASE & RELASI ANTAR TABEL

### 9.1. Daftar Tabel Database
Basis data **RS LAUNDRY** (PostgreSQL / Supabase) terdiri dari **6 tabel utama**:
1. `karyawan` — Data identitas, peran operasional, gaji pokok, dan status keaktifan karyawan.
2. `bahan_laundry` — Stok bahan operasional (parfum, plastik, pita label, deterjen, lainnya) beserta harga modal.
3. `paket_layanan` — Katalog paket layanan cuci, tarif dasar per kg, dan estimasi durasi pengerjaan.
4. `resep_paket_layanan` — Tabel perantara (*junction table*) penghubung paket layanan dan bahan baku untuk perhitungan HPP otomatis.
5. `pesanan` — Tabel transaksi utama kasir (data pelanggan, timbangan asli & tagih, parfum, pita, pembayaran, HPP, laba kotor, dan status cucian).
6. `biaya_operasional` — Pencatatan pengeluaran operasional toko untuk perhitungan laba bersih.

### 9.2. Kamus Data (Nama Field, Tipe Data, Keterangan)

#### 1. Tabel `karyawan`
| No | Nama Field | Tipe Data | Keterangan |
| :--- | :--- | :--- | :--- |
| 1 | `id_karyawan` | UUID (36) | ID unik karyawan (Primary Key) |
| 2 | `nama_karyawan` | Varchar (100) | Nama lengkap karyawan |
| 3 | `peran` | Enum | Peran kerja (`KASIR`, `OPERATOR_CUCI`, `OPERATOR_SETRIKA`) |
| 4 | `gaji` | Numeric (12,2) | Gaji pokok bulanan karyawan (Rp) |
| 5 | `no_telepon` | Varchar (20) | Nomor telepon atau WhatsApp karyawan |
| 6 | `status_aktif_karyawan` | Boolean | Status keaktifan kerja karyawan (Aktif / Tidak Aktif) |
| 7 | `dibuat_pada` | Timestamptz | Waktu data karyawan pertama kali dicatat |
| 8 | `diperbarui_pada` | Timestamptz | Waktu perubahan data terakhir |

#### 2. Tabel `bahan_laundry`
| No | Nama Field | Tipe Data | Keterangan |
| :--- | :--- | :--- | :--- |
| 1 | `id_bahan` | UUID (36) | ID unik bahan baku (Primary Key) |
| 2 | `nama_bahan` | Varchar (100) | Nama bahan baku (misal: Parfum Aroma Sakura) |
| 3 | `kategori_bahan` | Varchar (50) | Kelompok bahan (`PARFUM`, `PLASTIK`, `PITA_LABEL`, `DETERJEN`, `LAINNYA`) |
| 4 | `satuan` | Varchar (20) | Satuan ukuran bahan (`ml`, `pcs`, `cm`, `gram`) |
| 5 | `harga_modal_per_satuan` | Numeric (10,2) | Harga modal bahan per satuan (Rp) |
| 6 | `jumlah_stok` | Numeric (12,2) | Jumlah sisa stok bahan di toko |
| 7 | `harga_beli_pita_per_roll` | Numeric (10,2) | Harga beli pita per roll (Rp) |
| 8 | `panjang_roll_meter` | Numeric (8,2) | Panjang gulungan pita dalam satu roll (meter) |
| 9 | `pemakaian_per_potong_cm` | Numeric (8,2) | Panjang pemakaian pita per potong label baju (cm) |
| 10 | `harga_beli_parfum_per_liter` | Numeric (10,2) | Harga beli parfum per liter (Rp) |
| 11 | `takaran_semprot_ml` | Numeric (8,2) | Takaran semprot parfum per pakaian (ml) |
| 12 | `harga_beli_per_kemasan` | Numeric (10,2) | Harga beli deterjen per kemasan (Rp) |
| 13 | `ukuran_kemasan` | Varchar (10) | Ukuran kemasan deterjen (`B` / Besar atau `S` / Sedang) |
| 14 | `ukuran_plastik` | Varchar (20) | Ukuran plastik kemasan (`SEDANG` atau `BESAR`) |
| 15 | `harga_beli_plastik_sedang` | Numeric (10,2) | Harga beli plastik ukuran sedang (Rp) |
| 16 | `kapasitas_berat_sedang_kg` | Numeric (8,2) | Kapasitas berat plastik ukuran sedang (kg) |
| 17 | `harga_beli_plastik_besar` | Numeric (10,2) | Harga beli plastik ukuran besar (Rp) |
| 18 | `kapasitas_berat_besar_kg` | Numeric (8,2) | Kapasitas berat plastik ukuran besar (kg) |
| 19 | `dibuat_pada` | Timestamptz | Waktu data bahan pertama kali dibuat |
| 20 | `diperbarui_pada` | Timestamptz | Waktu pembaruan stok atau harga terakhir |

#### 3. Tabel `paket_layanan`
| No | Nama Field | Tipe Data | Keterangan |
| :--- | :--- | :--- | :--- |
| 1 | `id_paket` | UUID (36) | ID unik paket layanan (Primary Key) |
| 2 | `nama_paket` | Varchar (100) | Nama paket layanan cuci (misal: Cuci Komplit Reguler) |
| 3 | `deskripsi_layanan` | Text | Penjelasan singkat tentang layanan dan lama pengerjaan |
| 4 | `tarif_dasar_per_kg` | Numeric (10,2) | Tarif dasar layanan per kilogram (Rp) |
| 5 | `perkiraan_durasi_jam` | Int | Perkiraan lama pengerjaan dalam jam (6, 24, atau 48 jam) |
| 6 | `status_aktif_paket` | Boolean | Status aktif atau tidaknya paket layanan |
| 7 | `dibuat_pada` | Timestamptz | Waktu data paket layanan dibuat |
| 8 | `diperbarui_pada` | Timestamptz | Waktu perubahan data paket terakhir |

#### 4. Tabel `resep_paket_layanan`
| No | Nama Field | Tipe Data | Keterangan |
| :--- | :--- | :--- | :--- |
| 1 | `id_resep` | UUID (36) | ID unik formula bahan (Primary Key) |
| 2 | `id_paket` | UUID (36) | Penghubung ke data `paket_layanan` (Foreign Key) |
| 3 | `id_bahan` | UUID (36) | Penghubung ke data `bahan_laundry` (Foreign Key) |
| 4 | `takaran_per_kg` | Numeric (8,2) | Takaran pemakaian bahan per 1 kg cucian |
| 5 | `pemakaian_tetap_per_pesanan` | Numeric (8,2) | Pemakaian bahan tetap per pesanan (misal: 1 plastik) |
| 6 | `dibuat_pada` | Timestamptz | Waktu formula pemakaian bahan dibuat |

#### 5. Tabel `pesanan`
| No | Nama Field | Tipe Data | Keterangan |
| :--- | :--- | :--- | :--- |
| 1 | `id_pesanan` | UUID (36) | ID unik pesanan (Primary Key) |
| 2 | `kode_pesanan` | Varchar (30) | Nomor nota unik transaksi pesanan (Unique) |
| 3 | `nama_pelanggan` | Varchar (100) | Nama lengkap pelanggan |
| 4 | `no_hp_pelanggan` | Varchar (25) | Nomor telepon atau WhatsApp pelanggan |
| 5 | `id_paket` | UUID (36) | Penghubung ke `paket_layanan` yang dipilih (Foreign Key) |
| 6 | `nama_paket_tercatat` | Varchar (100) | Nama paket yang tercatat permanen di nota |
| 7 | `berat_asli_kg` | Numeric (6,2) | Berat asli cucian hasil timbangan (kg) |
| 8 | `berat_tagih_kg` | Numeric (6,2) | Berat tagihan setelah dibulatkan ke atas (kg) |
| 9 | `kode_warna_pita` | Varchar (50) | Kode warna pita penanda pakaian |
| 10 | `nama_aroma_parfum` | Varchar (50) | Pilihan aroma pewangi pakaian |
| 11 | `kecepatan_layanan` | Varchar (50) | Kecepatan pengerjaan (Reguler, Express, atau Kilat) |
| 12 | `catatan` | Text | Catatan atau pesan khusus dari pelanggan |
| 13 | `dibuat_pada` | Timestamptz | Waktu pesanan dibuat |
| 14 | `perkiraan_selesai_pada` | Timestamptz | Perkiraan waktu cucian selesai |
| 15 | `selesai_pada` | Timestamptz | Waktu cucian benar-benar selesai dikerjakan |
| 16 | `status_pesanan` | Enum | Tahap pengerjaan (`MENUNGGU_DIPROSES`, `SEDANG_DICUCI`, `SEDANG_DISETRIKA`, `SIAP_DIAMBIL`, `SELESAI`, `DIBATALKAN`) |
| 17 | `tarif_per_kg_diterapkan` | Numeric (10,2) | Tarif per kg yang dipakai pada pesanan ini (Rp) |
| 18 | `total_tagihan` | Numeric (12,2) | Total biaya yang harus dibayar pelanggan (Rp) |
| 19 | `total_modal_hpp` | Numeric (12,2) | Total modal bahan yang terpakai untuk pesanan (Rp) |
| 20 | `laba_kotor` | Numeric (12,2) | Keuntungan kotor otomatis (`total_tagihan - total_modal_hpp`) |
| 21 | `metode_pembayaran` | Enum | Cara pembayaran (`TUNAI`, `QRIS`, atau `TRANSFER`) |
| 22 | `status_pembayaran` | Enum | Status pembayaran (`BELUM_LUNAS` atau `LUNAS`) |
| 23 | `jumlah_bayar` | Numeric (12,2) | Jumlah uang yang dibayarkan pelanggan (Rp) |
| 24 | `uang_kembalian` | Numeric (12,2) | Uang kembalian atau angsulan untuk pelanggan (Rp) |
| 25 | `id_kasir` | UUID (36) | Penghubung ke data `karyawan` yang melayani (Foreign Key) |

#### 6. Tabel `biaya_operasional`
| No | Nama Field | Tipe Data | Keterangan |
| :--- | :--- | :--- | :--- |
| 1 | `id_pengeluaran` | UUID (36) | ID unik pengeluaran toko (Primary Key) |
| 2 | `nama_pengeluaran` | Varchar (150) | Nama pengeluaran toko (misal: Listrik, Gas, Sewa) |
| 3 | `kategori_pengeluaran` | Varchar (50) | Kelompok jenis pengeluaran |
| 4 | `nominal_pengeluaran` | Numeric (12,2) | Nominal biaya pengeluaran (Rp) |
| 5 | `tanggal_pengeluaran` | Date | Tanggal terjadinya pengeluaran |
| 6 | `catatan` | Text | Catatan tambahan mengenai pengeluaran |
| 7 | `dibuat_pada` | Timestamptz | Waktu data pengeluaran dicatat |

### 9.3. Relasi Antar Tabel

1. **`paket_layanan` (1) → (N) `resep_paket_layanan`**  
   Satu paket layanan dapat memiliki banyak baris formula bahan baku (`resep_paket_layanan.id_paket` → `paket_layanan.id_paket`, `ON DELETE CASCADE`).
2. **`bahan_laundry` (1) → (N) `resep_paket_layanan`**  
   Satu bahan baku dapat digunakan di banyak resep paket layanan (`resep_paket_layanan.id_bahan` → `bahan_laundry.id_bahan`, `ON DELETE CASCADE`).
3. **`paket_layanan` (1) → (N) `pesanan`**  
   Satu paket layanan dapat dipilih pada banyak transaksi pesanan (`pesanan.id_paket` → `paket_layanan.id_paket`, `ON DELETE SET NULL`).
4. **`karyawan` (1) → (N) `pesanan`**  
   Satu karyawan (kasir) dapat melayani banyak transaksi pesanan (`pesanan.id_kasir` → `karyawan.id_karyawan`, `ON DELETE SET NULL`).
5. **`biaya_operasional` (Independen)**  
   Berdiri sendiri untuk pencatatan pengeluaran toko dan diagregasikan bersama tabel `pesanan` pada modul Laporan Keuangan guna menghitung Laba Bersih (*Net Profit*).

### 9.4. Gambar Relasi Antar Tabel (ERD)

```mermaid
erDiagram
    karyawan ||--o{ pesanan : "memproses (1:N)"
    paket_layanan ||--o{ pesanan : "dipilih (1:N)"
    paket_layanan ||--o{ resep_paket_layanan : "komposisi (1:N)"
    bahan_laundry ||--o{ resep_paket_layanan : "dipakai di resep (1:N)"

    karyawan {
        uuid id_karyawan PK
        varchar_100 nama_karyawan
        enum peran
        numeric_12_2 gaji
        varchar_20 no_telepon
        boolean status_aktif_karyawan
        timestamptz dibuat_pada
        timestamptz diperbarui_pada
    }

    paket_layanan {
        uuid id_paket PK
        varchar_100 nama_paket
        text deskripsi_layanan
        numeric_10_2 tarif_dasar_per_kg
        int perkiraan_durasi_jam
        boolean status_aktif_paket
        timestamptz dibuat_pada
        timestamptz diperbarui_pada
    }

    biaya_operasional {
        uuid id_pengeluaran PK
        varchar_150 nama_pengeluaran
        varchar_50 kategori_pengeluaran
        numeric_12_2 nominal_pengeluaran
        date tanggal_pengeluaran
        text catatan
        timestamptz dibuat_pada
    }

    pesanan {
        uuid id_pesanan PK
        varchar_30 kode_pesanan UK
        varchar_100 nama_pelanggan
        varchar_25 no_hp_pelanggan
        uuid id_paket FK
        varchar_100 nama_paket_tercatat
        numeric_6_2 berat_asli_kg
        numeric_6_2 berat_tagih_kg
        varchar_50 kode_warna_pita
        varchar_50 nama_aroma_parfum
        varchar_50 kecepatan_layanan
        text catatan
        timestamptz dibuat_pada
        timestamptz perkiraan_selesai_pada
        timestamptz selesai_pada
        enum status_pesanan
        numeric_10_2 tarif_per_kg_diterapkan
        numeric_12_2 total_tagihan
        numeric_12_2 total_modal_hpp
        numeric_12_2 laba_kotor
        enum metode_pembayaran
        enum status_pembayaran
        numeric_12_2 jumlah_bayar
        numeric_12_2 uang_kembalian
        uuid id_kasir FK
    }

    resep_paket_layanan {
        uuid id_resep PK
        uuid id_paket FK
        uuid id_bahan FK
        numeric_8_2 takaran_per_kg
        numeric_8_2 pemakaian_tetap_per_pesanan
        timestamptz dibuat_pada
    }

    bahan_laundry {
        uuid id_bahan PK
        varchar_100 nama_bahan
        varchar_50 kategori_bahan
        varchar_20 satuan
        numeric_10_2 harga_modal_per_satuan
        numeric_12_2 jumlah_stok
        numeric_10_2 harga_beli_pita_per_roll
        numeric_8_2 panjang_roll_meter
        numeric_8_2 pemakaian_per_potong_cm
        numeric_10_2 harga_beli_parfum_per_liter
        numeric_8_2 takaran_semprot_ml
        numeric_10_2 harga_beli_per_kemasan
        varchar_10 ukuran_kemasan
        varchar_20 ukuran_plastik
        numeric_10_2 harga_beli_plastik_sedang
        numeric_8_2 kapasitas_berat_sedang_kg
        numeric_10_2 harga_beli_plastik_besar
        numeric_8_2 kapasitas_berat_besar_kg
        timestamptz dibuat_pada
        timestamptz diperbarui_pada
    }
```

#### Keterangan & Legenda Simbol ERD
| Simbol | Keterangan |
| :--- | :--- |
| **PK** | Primary Key (Kunci Utama Unik Tabel) |
| **FK** | Foreign Key (Kunci Penghubung Antar Tabel) |
| **UK** | Unique Key (Kode Nota Unik Transaksi) |
| **1 : N** | Relasi Kardinalitas 1 : N (*One-to-Many*) |

> **Catatan Entitas Mandiri (`biaya_operasional`):** Tabel `biaya_operasional` berdiri sendiri karena mencatat beban umum toko (listrik, air, gas, sewa) yang tidak terikat pada satu nota pesanan tertentu, dan digabung berdasarkan periode tanggal saat menghitung laba bersih laporan keuangan.
