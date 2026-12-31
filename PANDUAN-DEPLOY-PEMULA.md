# Panduan Deploy Washflow (RS Laundry) ke GitHub, Vercel & Supabase

Semua file di dalam arsip ini **sudah disesuaikan** dengan nama tabel asli proyekmu (`employees`, `inventory_items`, `service_packages`, `service_package_recipes`, `orders`, `operational_expenses`) dan perbaikan bug utama agar data tersimpan ke **Supabase Cloud** serta terlihat di semua perangkat (Device 1 & Device 2).

## Yang Sudah Diperbaiki Otomatis
1. **`supabase-schema.sql` (dan `supabase-schema-final.sql`)**
   - Menambahkan tabel `public.profiles` untuk menyimpan role `admin` atau `kasir`.
   - Mengaktifkan trigger otomatis saat user baru daftar di Supabase Auth.
   - Mengaktifkan RLS: `admin` dan `kasir` bisa akses semua fitur operasional, **hanya `admin`** yang bisa akses `operational_expenses` (Laporan Keuangan).
2. **`src/lib/context.tsx`**
   - Menghapus ID string lokal (`emp-...`, `ord-...`, `inv-...`, dll) saat `insert` ke Supabase agar PostgreSQL otomatis membuat **UUID** yang valid.
   - Menghapus kolom `gross_profit` (generated column) saat `update` order agar Supabase tidak menolak update.
   - Menambahkan log error di Console jika penyimpanan ke Supabase gagal.

## Langkah Deploy (Urutan Paling Mudah untuk Pemula)
1. **Supabase**:
   - Buka proyek Supabase > **SQL Editor** > **New Query**.
   - Salin seluruh isi `washflow/supabase-schema-final.sql`, lalu klik **Run**.
2. **GitHub**:
   - Upload seluruh isi folder `washflow/` ke repository GitHub baru kamu.
3. **Vercel**:
   - Import repo GitHub tersebut di Vercel.
   - Di **Settings > Environment Variables**, tambahkan:
     - `NEXT_PUBLIC_SUPABASE_URL` (dari Supabase > Project Settings > API)
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (dari Supabase > Project Settings > API)
   - Klik **Deploy** (atau **Redeploy** jika sebelumnya sudah terdeploy).
4. **Ubah Akun Menjadi Admin / Owner**:
   - Buka website Vercel kamu, daftar/login dengan email admin (misalnya `admin@rslaundry.com`).
   - Di Supabase **SQL Editor**, jalankan:
     ```sql
     UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@rslaundry.com';
     ```
5. **Uji Device 1 → Device 2**:
   - Edit 1 data di Device 1, lalu buka dan **refresh** website di Device 2—data yang sudah diedit akan muncul dari Supabase Cloud.
