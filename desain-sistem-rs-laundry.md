# DOKUMENTASI PERANCANGAN SISTEM & BASIS DATA
## SISTEM INFORMASI KASIR & MANAJEMEN OPERASIONAL "RS LAUNDRY"
**Alamat Toko:** Semangat Dalam, Handil Bakti, Kab Barito Kuala, 70582

---

## 1. DESAIN TABEL DATABASE (PHYSICAL DATA MODEL)

Desain basis data dirancang untuk platform **PostgreSQL (Supabase)** dengan normalisasi hingga Third Normal Form (3NF), mendukung integritas data referensial dan efisiensi query transaksi.

### 1.1. ENUM & DOMAIN TIPE DATA
```sql
CREATE TYPE employee_role AS ENUM ('KASIR', 'OPERATOR_CUCI', 'OPERATOR_SETRIKA');
CREATE TYPE order_status AS ENUM ('MENUNGGU_DIPROSES', 'SEDANG_DICUCI', 'SEDANG_DISETRIKA', 'SIAP_DIAMBIL', 'SELESAI', 'DIBATALKAN');
CREATE TYPE payment_method AS ENUM ('TUNAI', 'QRIS', 'TRANSFER');
CREATE TYPE payment_status AS ENUM ('BELUM_LUNAS', 'LUNAS');
CREATE TYPE inventory_category AS ENUM ('PARFUM', 'PLASTIK', 'PITA_LABEL', 'DETERJEN', 'LAINNYA');
```

---

### 1.2. SPESIFIKASI TABEL-TABEL

#### Tabel 1: `employees` (Data Master Karyawan & Gaji)
Menyimpan profil karyawan, peran tanggung jawab operasional, gaji bulanan, dan status keaktifan kerja.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan / Constraint |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `gen_random_uuid()` | **Primary Key** |
| `name` | VARCHAR(100) | No | - | Nama lengkap karyawan |
| `role` | employee_role | No | - | Peran ('KASIR', 'OPERATOR_CUCI', 'OPERATOR_SETRIKA') |
| `salary` | NUMERIC(12,2)| No | 0 | Gaji pokok bulanan karyawan (IDR) |
| `phone` | VARCHAR(25) | Yes | NULL | Nomor kontak / WhatsApp aktif |
| `is_active` | BOOLEAN | No | TRUE | Status karyawan (True: Masih Aktif, False: Non-Aktif) |
| `created_at` | TIMESTAMPTZ | Yes | `NOW()` | Timestamp pembuatan data |
| `updated_at` | TIMESTAMPTZ | Yes | `NOW()` | Timestamp pembaharuan data |

---

#### Tabel 2: `inventory_items` (Master Kebutuhan Tambahan & Bahan Baku)
Menyimpan stok bahan pembantu (Parfum Pewangi, Plastik Packing, Pita Label, Deterjen) beserta harga modal pokok (HPP per unit).

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan / Constraint |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `gen_random_uuid()` | **Primary Key** |
| `item_name` | VARCHAR(100) | No | - | Nama bahan (Contoh: "Parfum Sakura", "Plastik 35x50") |
| `category` | inventory_category | No | - | Klasifikasi jenis bahan |
| `unit` | VARCHAR(20) | No | - | Satuan takaran ('ml', 'pcs', 'cm', 'gram') |
| `cost_per_unit`| NUMERIC(10,2)| No | 0 | Harga modal/HPP per unit (IDR) |
| `stock_qty` | NUMERIC(12,2)| No | 0 | Jumlah stok fisik gudang yang tersedia |
| `created_at` | TIMESTAMPTZ | Yes | `NOW()` | Timestamp pencatatan awal |
| `updated_at` | TIMESTAMPTZ | Yes | `NOW()` | Timestamp pembaharuan stok/harga |

---

#### Tabel 3: `service_packages` (Daftar Harga Layanan Toko / Pricelist)
Menyimpan jenis paket pencucian, tarif dasar per kilogram, dan standar durasi pengerjaan.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan / Constraint |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `gen_random_uuid()` | **Primary Key** |
| `package_name`| VARCHAR(100) | No | - | Nama layanan (Contoh: "Cuci Komplit Reguler") |
| `description` | TEXT | Yes | NULL | Deskripsi layanan & kelengkapan proses |
| `base_price_per_kg` | NUMERIC(10,2)| No | - | Tarif dasar per kg (IDR) |
| `default_duration_hours`| INT | No | 48 | Standar durasi jam pengerjaan (6, 24, 48, 72 jam) |
| `is_active` | BOOLEAN | No | TRUE | Status ketersediaan layanan |
| `created_at` | TIMESTAMPTZ | Yes | `NOW()` | Timestamp pembuatan data |
| `updated_at` | TIMESTAMPTZ | Yes | `NOW()` | Timestamp pembaharuan data |

---

#### Tabel 4: `service_package_recipes` (Formula Konsumsi Bahan / Bill of Materials)
Menghubungkan paket layanan dengan kebutuhan bahan baku untuk mengalkulasi HPP otomatis dan pemotongan stok bahan.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan / Constraint |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `gen_random_uuid()` | **Primary Key** |
| `package_id` | UUID | No | - | **Foreign Key** `service_packages(id)` ON DELETE CASCADE |
| `inventory_item_id` | UUID | No | - | **Foreign Key** `inventory_items(id)` ON DELETE RESTRICT |
| `usage_per_kg` | NUMERIC(8,2) | No | 0 | Takaran konsumsi bahan per 1 kg cucian (misal ml parfum/kg) |
| `fixed_usage_per_order`| NUMERIC(8,2)| No | 0 | Pemakaian tetap per pesanan (misal 1 pcs plastik, 25 cm pita) |
| `created_at` | TIMESTAMPTZ | Yes | `NOW()` | Timestamp pembuatan formula |

---

#### Tabel 5: `orders` (Transaksi Pesanan Laundry)
Tabel transaksi utama yang mencakup identitas pelanggan, timbangan, perhitungan pembulatan ganjil, notes khusus, angsulan kasir, dan status pengerjaan.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan / Constraint |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `gen_random_uuid()` | **Primary Key** |
| `order_code` | VARCHAR(30) | No | - | **Unique Key** (Contoh: `WF-20261018-001`) |
| `customer_name` | VARCHAR(100) | No | - | Nama pelanggan |
| `customer_phone`| VARCHAR(25) | No | - | Nomor kontak WhatsApp pelanggan |
| `package_id` | UUID | Yes | NULL | **Foreign Key** `service_packages(id)` ON DELETE SET NULL |
| `package_name_cached` | VARCHAR(100)| No | - | Snapshot nama paket saat transaksi |
| `raw_weight_kg` | NUMERIC(6,2) | No | - | Berat timbangan riil mesin digital (misal 1.5 kg) |
| `billed_weight_kg` | NUMERIC(6,2) | No | - | Berat ditagih hasil pembulatan ke atas / ganjil (2.0 kg) |
| `label_color_code` | VARCHAR(50) | Yes | - | Kode warna pita pengenal tag pakaian |
| `fragrance_name` | VARCHAR(50) | Yes | - | Varian aroma parfum pilihan pelanggan |
| `service_speed` | VARCHAR(50) | Yes | 'REGULER' | Kecepatan penanganan (Reguler, Express, Kilat) |
| `notes` | TEXT | Yes | NULL | **Notes / Catatan / Pesan Khusus dari Pelanggan** |
| `created_at` | TIMESTAMPTZ | Yes | `NOW()` | Waktu masuknya pesanan laundry |
| `estimated_completion_at` | TIMESTAMPTZ | No | - | Estimasi waktu pesanan selesai |
| `completed_at` | TIMESTAMPTZ | Yes | NULL | Waktu aktual pesanan selesai pengerjaan |
| `status` | order_status | Yes | 'MENUNGGU_DIPROSES'| Status alur cucian |
| `price_per_kg_applied` | NUMERIC(10,2)| No | - | Tarif per kg yang diterapkan (Order Price Editor) |
| `total_amount` | NUMERIC(12,2)| No | - | Total tagihan (`billed_weight_kg * price_per_kg_applied`) |
| `calculated_hpp` | NUMERIC(12,2)| No | 0 | Total modal bahan (parfum + plastik + pita + deterjen) |
| `payment_method` | payment_method| No | 'TUNAI' | Metode ('TUNAI', 'QRIS', 'TRANSFER') |
| `payment_status` | payment_status| Yes | 'BELUM_LUNAS' | Status bayar ('LUNAS', 'BELUM_LUNAS') |
| `amount_paid` | NUMERIC(12,2)| No | 0 | Nominal uang yang diterima kasir (misal 200.000) |
| `change_amount` | NUMERIC(12,2)| No | 0 | **Nominal Angsulan (Kembalian)** (misal 75.000) |
| `cashier_id` | UUID | Yes | NULL | **Foreign Key** `employees(id)` ON DELETE SET NULL |

---

#### Tabel 6: `operational_expenses` (Pengeluaran Operasional Toko)
Menyimpan biaya berkala operasional untuk pelaporan laba/rugi bersih (*Net Profit*).

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan / Constraint |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | No | `gen_random_uuid()` | **Primary Key** |
| `expense_name` | VARCHAR(150) | No | - | Deskripsi pengeluaran (Listrik PLN, Gas Elpiji, Sewa) |
| `category` | VARCHAR(50) | No | 'OPERASIONAL' | Kategori jenis pengeluaran |
| `amount` | NUMERIC(12,2)| No | - | Nominal biaya yang dikeluarkan (IDR) |
| `expense_date` | DATE | No | `CURRENT_DATE` | Tanggal terjadinya pengeluaran |
| `notes` | TEXT | Yes | NULL | Catatan tambahan |
| `created_at` | TIMESTAMPTZ | Yes | `NOW()` | Timestamp input sistem |

---

## 2. KAMUS DATA (DATA DICTIONARY) - DIURUTKAN A - Z

Kamus data mendeskripsikan secara menyeluruh setiap elemen data/atribut yang digunakan di dalam sistem RS LAUNDRY, diurutkan menurut abjad A ke Z:

| Nama Atribut (Elemen Data) | Tipe Data | Panjang / Format | Deskripsi / Definisi Semantik |
| :--- | :--- | :--- | :--- |
| **amount** | NUMERIC | (12,2) | Nilai nominal uang dalam satuan Rupiah (IDR) yang dikeluarkan untuk biaya operasional toko. |
| **amount_paid** | NUMERIC | (12,2) | Jumlah uang tunai fisik yang diserahkan pelanggan kepada kasir saat pembayaran. |
| **base_price_per_kg** | NUMERIC | (10,2) | Harga tarif dasar standar per kilogram pakaian yang berlaku di master katalog paket toko. |
| **billed_weight_kg** | NUMERIC | (6,2) | Bobot timbangan yang dikenakan biaya ke pelanggan, hasil dari pembulatan pecahan/ganjil ke atas (`ceil`). |
| **calculated_hpp** | NUMERIC | (12,2) | Total Harga Pokok Penjualan (HPP modal bahan) terakumulasi dari pemakaian parfum, pita, plastik, deterjen. |
| **cashier_id** | UUID | 36 char | Kode pengidentifikasi unik karyawan (role kasir) yang memproses order. |
| **category (expenses)** | VARCHAR | 50 char | Klasifikasi kelompok pengeluaran (misal: 'UTILITAS', 'GAS_BOILER', 'PERLENGKAPAN'). |
| **category (inventory)**| ENUM | - | Klasifikasi tipe bahan baku: `'PARFUM'`, `'PLASTIK'`, `'PITA_LABEL'`, `'DETERJEN'`, `'LAINNYA'`. |
| **change_amount** | NUMERIC | (12,2) | Nominal uang angsulan (kembalian) yang wajib dikembalikan kasir kepada pelanggan (`amount_paid - total_amount`). |
| **completed_at** | TIMESTAMPTZ | ISO 8601 | Waktu dan tanggal saat order laundry selesai dikerjakan secara aktual. |
| **cost_per_unit** | NUMERIC | (10,2) | Biaya modal pengadaan bahan per satu satuan takaran unit (misal Rp 45/ml parfum, Rp 350/lembar plastik). |
| **created_at** | TIMESTAMPTZ | ISO 8601 | Waktu dan tanggal saat rekaman data pertama kali dibuat/disimpan ke dalam database. |
| **customer_name** | VARCHAR | 100 char | Nama lengkap atau panggilan pelanggan pemilik pakaian. |
| **customer_phone** | VARCHAR | 25 char | Nomor telepon seluler atau WhatsApp pelanggan untuk notifikasi nota dan konfirmasi order. |
| **default_duration_hours**| INT | Integer | Standar durasi waktu kerja yang dibutuhkan untuk menyelesaikan paket layanan (misal: 6, 24, 48 jam). |
| **description** | TEXT | Bebas | Uraian penjelas rincian pengerjaan paket layanan pada daftar harga toko. |
| **employee_role** | ENUM | - | Penugasan kerja karyawan: `'KASIR'`, `'OPERATOR_CUCI'`, `'OPERATOR_SETRIKA'`. |
| **estimated_completion_at**| TIMESTAMPTZ | ISO 8601 | Estimasi waktu target pesanan selesai diambil (`created_at + default_duration_hours`). |
| **expense_date** | DATE | YYYY-MM-DD | Tanggal kalender saat transaksi pengeluaran operasional terjadi. |
| **expense_name** | VARCHAR | 150 char | Uraian nama belanja/beban toko (Contoh: "Token Listrik PLN", "Tabung Gas Melon 3kg"). |
| **fixed_usage_per_order**| NUMERIC | (8,2) | Jumlah kuantitas pemakaian bahan yang bersifat tetap pada setiap pesanan tanpa dipengaruhi berat cucian. |
| **fragrance_name** | VARCHAR | 50 char | Nama varian aroma pewangi yang dipilih pelanggan (Contoh: "Sakura Blossom", "Ocean Fresh"). |
| **id** | UUID | 36 char | Kunci identifikasi unik primer (*Primary Key*) berbasis UUID v4 pada setiap tabel. |
| **inventory_item_id** | UUID | 36 char | Kunci asing penunjuk ke item bahan baku tertentu di tabel `inventory_items`. |
| **is_active (employees)**| BOOLEAN | True/False | Menandakan status kerja karyawan (Aktif / Non-Aktif / Resign). |
| **is_active (packages)** | BOOLEAN | True/False | Menandakan apakah paket layanan masih ditawarkan ke pelanggan atau diarsipkan. |
| **item_name** | VARCHAR | 100 char | Nama spesifik bahan baku (Contoh: "Pita Label Pink #02", "Plastik Jinjing Jumbo 45x60"). |
| **label_color_code** | VARCHAR | 50 char | Kode warna atau nomor identifikasi fisik pita label penanda cucian pelanggan agar tidak tertukar. |
| **name** | VARCHAR | 100 char | Nama lengkap personil karyawan toko RS LAUNDRY. |
| **notes** | TEXT | Bebas | **Pesan, instruksi khusus, atau catatan dari pelanggan mengenai pakaian (misal: "Baju putih pisahkan, jangan kena suhu panas").** |
| **order_code** | VARCHAR | 30 char | Nomor nota unik transaksi kasir berformat `WF-YYYYMMDD-XXXX`. |
| **order_status** | ENUM | - | Tahapan cucian: `'MENUNGGU_DIPROSES'`, `'SEDANG_DICUCI'`, `'SEDANG_DISETRIKA'`, `'SIAP_DIAMBIL'`, `'SELESAI'`, `'DIBATALKAN'`. |
| **package_id** | UUID | 36 char | Kunci asing penunjuk ke jenis layanan yang dipilih di tabel `service_packages`. |
| **package_name** | VARCHAR | 100 char | Nama judul paket pencucian pada katalog master layanan toko. |
| **package_name_cached** | VARCHAR | 100 char | Salinan nama paket pada tabel order sebagai histori permanen jika nama paket master diubah. |
| **payment_method** | ENUM | - | Metode saluran pembayaran pelanggan: `'TUNAI'`, `'QRIS'`, `'TRANSFER'`. |
| **payment_status** | ENUM | - | Status pelunasan keuangan pesanan: `'BELUM_LUNAS'` atau `'LUNAS'`. |
| **phone** | VARCHAR | 25 char | Nomor telepon/kontak yang dapat dihubungi milik staf karyawan toko. |
| **price_per_kg_applied**| NUMERIC | (10,2) | Tarif per kg yang disepakati untuk pesanan tertentu (bisa memakai harga normal atau harga khusus diskon). |
| **raw_weight_kg** | NUMERIC | (6,2) | Angka berat timbangan asli riil dari mesin timbang sebelum proses kalkulasi pembulatan. |
| **role** | ENUM | - | Hak akses dan penugasan divisi karyawan dalam proses operasional toko. |
| **salary** | NUMERIC | (12,2) | Besaran nominal gaji pokok bulanan yang diterima karyawan. |
| **service_speed** | VARCHAR | 50 char | Kategori tempo pengerjaan yang disepakati (misal: 'Reguler (48 Jam)', 'Express (24 Jam)'). |
| **stock_qty** | NUMERIC | (12,2) | Sisa kuantitas persediaan fisik barang di gudang inventaris. |
| **total_amount** | NUMERIC | (12,2) | Total keseluruhan biaya yang harus dibayarkan pelanggan atas transaksinya. |
| **unit** | VARCHAR | 20 char | Satuan pengukuran matematis bahan ('ml' untuk parfum/deterjen, 'pcs' untuk plastik, 'cm' untuk pita). |
| **updated_at** | TIMESTAMPTZ | ISO 8601 | Waktu dan tanggal pencatatan saat terjadi perubahan data terakhir kali. |
| **usage_per_kg** | NUMERIC | (8,2) | Jumlah konsumsi kuantitas bahan baku yang dikalikan dengan bobot kilogram pakaian. |

---

## 3. DIAGRAM RELASI DATABASE (ENTITY RELATIONSHIP DIAGRAM)

Diagram relasi menggambarkan keterhubungan kardinalitas antar tabel (One-to-Many / 1:N) dalam basis data RS LAUNDRY:

```mermaid
erDiagram
    employees ||--o{ orders : "memproses transaksi (kasir)"
    service_packages ||--o{ orders : "dipilih dalam transaksi"
    service_packages ||--|{ service_package_recipes : "memiliki formula pemakaian"
    inventory_items ||--o{ service_package_recipes : "menjadi komponen formula"

    employees {
        uuid id PK
        varchar name
        employee_role role
        numeric salary
        varchar phone
        boolean is_active
        timestamptz created_at
    }

    inventory_items {
        uuid id PK
        varchar item_name
        varchar category
        varchar unit
        numeric cost_per_unit
        numeric stock_qty
        timestamptz created_at
    }

    service_packages {
        uuid id PK
        varchar package_name
        text description
        numeric base_price_per_kg
        int default_duration_hours
        boolean is_active
        timestamptz created_at
    }

    service_package_recipes {
        uuid id PK
        uuid package_id FK
        uuid inventory_item_id FK
        numeric usage_per_kg
        numeric fixed_usage_per_order
    }

    orders {
        uuid id PK
        varchar order_code UK
        varchar customer_name
        varchar customer_phone
        uuid package_id FK
        varchar package_name_cached
        numeric raw_weight_kg
        numeric billed_weight_kg
        varchar label_color_code
        varchar fragrance_name
        varchar service_speed
        text notes "Notes Khusus Pelanggan"
        timestamptz created_at
        timestamptz estimated_completion_at
        timestamptz completed_at
        order_status status
        numeric price_per_kg_applied
        numeric total_amount
        numeric calculated_hpp
        payment_method payment_method
        payment_status payment_status
        numeric amount_paid
        numeric change_amount
        uuid cashier_id FK
    }

    operational_expenses {
        uuid id PK
        varchar expense_name
        varchar category
        numeric amount
        date expense_date
        text notes
        timestamptz created_at
    }
```

---

## 4. DATA FLOW DIAGRAM (DFD)

### 4.1. DFD LEVEL 0 (CONTEXT DIAGRAM)
Menggambarkan batasan sistem (*system boundary*) RS LAUNDRY terhadap seluruh entitas eksternal (Pelanggan, Kasir, Operator Cuci/Setrika, dan Pemilik Toko):

```mermaid
flowchart TD
    subgraph ExternalEntities ["Entitas Eksternal"]
        CUST["Pelanggan"]
        CASHIER["Kasir"]
        OPERATOR["Operator Cuci & Setrika"]
        OWNER["Pemilik Toko (Owner)"]
    end

    SYS(("Sistem Kasir & Operasional RS LAUNDRY"))

    %% Aliran Data Pelanggan
    CUST -->|"Pakaian kotor, Nama, No. HP/WA, Pilihan pewangi, Notes/Pesan khusus"| SYS
    SYS -->|"Struk Nota Pembayaran fisik & Notifikasi WA rincian pesanan"| CUST
    SYS -->|"Pakaian bersih rapih siap pakai"| CUST

    %% Aliran Data Kasir
    CASHIER -->|"Input data timbangan asli, metode bayar, uang diterima, edit harga"| SYS
    SYS -->|"Informasi pembulatan kg, nominal angsulan kembalian, cetak struk"| CASHIER

    %% Aliran Data Operator
    SYS -->|"Daftar antrean cuci, kode pita label, instruksi khusus notes pelanggan"| OPERATOR
    OPERATOR -->|"Update status pengerjaan (Sedang Dicuci, Disetrika, Siap Diambil, Selesai)"| SYS

    %% Aliran Data Owner
    OWNER -->|"Kelola master pricelist paket, data gaji karyawan, stok bahan baku, biaya operasional"| SYS
    SYS -->|"Laporan keuangan laba kotor & bersih per hari/minggu/bulan, peringatan stok bahan"| OWNER
```

---

### 4.2. DFD LEVEL 1 (DEKOMPOSISI PROSES)
Menggambarkan rincian modul proses dan penyimpanan data (*Data Store* D1 s.d D5):

```mermaid
flowchart TD
    %% Entitas
    CUST["Pelanggan"]
    CASH["Kasir"]
    OPR["Operator"]
    OWN["Pemilik (Owner)"]

    %% Data Stores
    D1[("D1: Data Karyawan")]
    D2[("D2: Master Pricelist & Resep")]
    D3[("D3: Stok Bahan Baku")]
    D4[("D4: Transaksi Orders")]
    D5[("D5: Biaya Operasional Toko")]

    %% Proses-Proses
    P1["1.0 Manajemen Master Data & Karyawan"]
    P2["2.0 Penerimaan Pesanan & Kasir POS"]
    P3["3.0 Pengelolaan Alur Cucian & Status"]
    P4["4.0 Pembayaran & Kalkulasi Angsulan"]
    P5["5.0 Pembuatan Laporan Keuangan"]

    %% Hubungan P1
    OWN -->|"Input tarif layanan, formula resep bahan, data karyawan & gaji"| P1
    P1 -->|"Simpan karyawan"| D1
    P1 -->|"Simpan paket & resep"| D2
    P1 -->|"Simpan stok bahan awal"| D3

    %% Hubungan P2
    CUST -->|"Bawa pakaian, no WA, pilih aroma & sampaikan notes khusus"| P2
    CASH -->|"Input timbangan riil, pilihan pita label & notes"| P2
    D2 -->|"Baca tarif & formula bahan"| P2
    P2 -->|"Kalkulasi ceil berat ganjil, HPP bahan & estimasi selesai"| P4
    P2 -->|"Simpan data order baru"| D4
    P2 -->|"Otomatis kurangi stok parfum, plastik, pita"| D3

    %% Hubungan P4
    CASH -->|"Input nominal uang diterima pelanggan"| P4
    P4 -->|"Hitung angsulan (kembalian) otomatis & status lunas"| P4
    P4 -->|"Update data bayar & angsulan"| D4
    P4 -->|"Cetak Struk Nota & Kirim rincian WA"| CUST
    P4 -->|"Tampilkan angsulan ke kasir"| CASH

    %% Hubungan P3
    D4 -->|"Ambil antrean order, label pita & catatan khusus pelanggan"| P3
    P3 -->|"Tampilkan detail instruksi cucian"| OPR
    OPR -->|"Update status (Dicuci -> Disetrika -> Siap Diambil -> Selesai)"| P3
    P3 -->|"Perbarui status cucian"| D4

    %% Hubungan P5
    OWN -->|"Pilih filter periode (Hari / Minggu / Bulan) & catat biaya toko"| P5
    P5 -->|"Catat beban operasional"| D5
    D4 -->|"Data omzet, timbangan kg & HPP bahan"| P5
    D5 -->|"Data pengeluaran toko"| P5
    P5 -->|"Sajikan Laporan Laba Kotor, Laba Bersih & Analisis Rugi"| OWN
```

---

## 5. ACTIVITY DIAGRAM

### 5.1. ACTIVITY DIAGRAM: PROSES TRANSAKSI KASIR BARU & ANGSULAN
Menggambarkan alur interaksi terpadu antara Pelanggan, Kasir, dan Sistem RS LAUNDRY:

```mermaid
sequenceDiagram
    autonumber
    actor Pelanggan
    actor Kasir
    participant Sistem as Sistem RS LAUNDRY
    participant Database as Database (LocalStorage/Supabase)

    Pelanggan->>Kasir: Menyerahkan pakaian kotor, no. WA, preferensi aroma & notes/pesan khusus
    Kasir->>Sistem: Mengisi form identitas pelanggan (Nama & No. WhatsApp)
    Kasir->>Sistem: Menimbang pakaian & memasukkan angka riil (contoh: 1.5 kg)
    
    activate Sistem
    Sistem->>Sistem: Menjalankan Logika Pembulatan Ganjil/Pecahan (1.5 kg -> 2.0 kg)
    Sistem->>Sistem: Mengambil tarif paket & menghitung Total Tagihan (contoh: Rp 125.000)
    Sistem->>Sistem: Menghitung estimasi HPP bahan (parfum + pita + plastik)
    Sistem->>Sistem: Menentukan estimasi waktu selesai pesanan
    deactivate Sistem
    
    Kasir->>Sistem: Memilih aroma pewangi, warna pita label, dan menginput Notes khusus pelanggan
    Kasir->>Pelanggan: Menyampaikan total tagihan yang harus dibayar
    Pelanggan->>Kasir: Menyerahkan uang pembayaran tunai (contoh: Rp 200.000)
    
    Kasir->>Sistem: Mengetik nominal uang diterima (Rp 200.000)
    activate Sistem
    Sistem->>Sistem: Perhitungan Angsulan Otomatis (Rp 200.000 - Rp 125.000 = Rp 75.000)
    Sistem-->>Kasir: Menampilkan nominal Angsulan Kembalian Rp 75.000
    deactivate Sistem

    Kasir->>Pelanggan: Menyerahkan uang kembalian Rp 75.000
    Kasir->>Sistem: Klik tombol "Simpan Transaksi & Cetak Struk"
    
    activate Sistem
    Sistem->>Database: Menyimpan Order, mencatat Notes, dan memotong stok bahan baku
    Database-->>Sistem: Konfirmasi transaksi tersimpan sukses
    Sistem-->>Kasir: Menampilkan modal dialog Struk Nota RS LAUNDRY
    deactivate Sistem

    Kasir->>Pelanggan: Menyerahkan cetakan struk fisik atau klik "Kirim WhatsApp"
```

---

### 5.2. ACTIVITY DIAGRAM: SIKLUS OPERASIONAL & PERUBAHAN STATUS CUCIAN
Menggambarkan alur kerja pakaian kotor hingga selesai diambil:

```mermaid
stateDiagram-v2
    [*] --> MENUNGGU_DIPROSES : Transaksi Baru Disimpan Kasir (Input Notes & Kode Pita)
    
    MENUNGGU_DIPROSES --> SEDANG_DICUCI : Operator Cuci Membaca Notes Khusus & Masukkan Mesin
    note right of SEDANG_DICUCI
      Operator memperhatikan instruksi notes pelanggan
      (misal: pisahkan pakaian putih / noda khusus)
    end note

    SEDANG_DICUCI --> SEDANG_DISETRIKA : Pakaian Selesai Dicuci & Masuk Proses Setrika Uap
    note right of SEDANG_DISETRIKA
      Penyetrikaan uap boiller,
      penyemprotan parfum aroma pilihan,
      dan pemasangan pita identifikasi
    end note

    SEDANG_DISETRIKA --> SIAP_DIAMBIL : Packing Plastik Rapih & Pakaian Diletakkan di Rak Ambil
    note right of SIAP_DIAMBIL
      Sistem memvalidasi status siap diambil
      Pelanggan dapat dihubungi via WA
    end note

    SIAP_DIAMBIL --> SELESAI : Pelanggan Datang Membawa Struk & Mengambil Pakaian
    SELESAI --> [*]

    MENUNGGU_DIPROSES --> DIBATALKAN : Pembatalan Atas Permintaan Pelanggan
    DIBATALKAN --> [*]
```

---

### 5.3. ACTIVITY DIAGRAM: PEMBUATAN LAPORAN KEUANGAN TOKO
Menggambarkan logika pengolahan data omzet vs beban operasional untuk menghasilkan laba bersih:

```mermaid
flowchart TD
    Start([Mulai]) --> SelectPeriod[/Owner Memilih Periode: Hari / Minggu / Bulan / Semua/]
    SelectPeriod --> FetchOrders[(Mengambil Data Orders pada Periode Terpilih)]
    SelectPeriod --> FetchExpenses[(Mengambil Data Biaya Operasional pada Periode Terpilih)]
    
    FetchOrders --> CalcOmzet[Hitung Total Omzet Kotor: SUM Total Amount Order]
    FetchOrders --> CalcHPP[Hitung Total Modal Bahan Baku: SUM Calculated HPP Order]
    
    CalcOmzet & CalcHPP --> CalcGrossProfit[Hitung Untung Kotor: Omzet Kotor - HPP Bahan Baku]
    
    FetchExpenses --> CalcTotalExpenses[Hitung Total Biaya Operasional Toko: Listrik, Gas, Sewa, dll]
    
    CalcGrossProfit & CalcTotalExpenses --> CalcNetProfit[Hitung Untung Bersih: Untung Kotor - Biaya Operasional]
    
    CalcNetProfit --> ConditionIsLoss{Apakah Untung Bersih < 0?}
    ConditionIsLoss -- Ya --> RenderLoss[Tampilkan Peringatan: Toko Mengalami Rugi Operasional]
    ConditionIsLoss -- Tidak --> RenderProfit[Tampilkan Status: Toko Menghasilkan Laba Bersih Positif]
    
    RenderLoss --> DisplayReport[/Sajikan Tabel Rincian Margin per Pesanan & Rekapitulasi/]
    RenderProfit --> DisplayReport
    DisplayReport --> End([Selesai])
```
