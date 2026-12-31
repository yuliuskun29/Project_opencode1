-- ==============================================================================
-- RS LAUNDRY - SKEMA DATABASE BAHASA INDONESIA + RLS (SUPABASE / POSTGRESQL)
-- 100% sesuai nama tabel & kolom di src/lib/dbMapper.ts dan src/lib/context.tsx
-- ==============================================================================

-- 1. ENUM TIPE DATA
DO $$ BEGIN
    CREATE TYPE peran_karyawan AS ENUM ('KASIR', 'OPERATOR_CUCI', 'OPERATOR_SETRIKA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE status_pesanan_enum AS ENUM (
        'MENUNGGU_DIPROSES',
        'SEDANG_DICUCI',
        'SEDANG_DISETRIKA',
        'SIAP_DIAMBIL',
        'SELESAI',
        'DIBATALKAN'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE metode_pembayaran_enum AS ENUM ('TUNAI', 'QRIS', 'TRANSFER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE status_pembayaran_enum AS ENUM ('BELUM_LUNAS', 'LUNAS');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. TABEL KARYAWAN
CREATE TABLE IF NOT EXISTS public.karyawan (
    id_karyawan UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_karyawan VARCHAR(100) NOT NULL,
    peran peran_karyawan NOT NULL,
    gaji NUMERIC(12, 2) NOT NULL DEFAULT 0,
    no_telepon VARCHAR(20),
    status_aktif_karyawan BOOLEAN NOT NULL DEFAULT true,
    dibuat_pada TIMESTAMPTZ DEFAULT NOW(),
    diperbarui_pada TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABEL BAHAN LAUNDRY
CREATE TABLE IF NOT EXISTS public.bahan_laundry (
    id_bahan UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_bahan VARCHAR(100) NOT NULL,
    kategori_bahan VARCHAR(50) NOT NULL, -- 'PARFUM', 'PLASTIK', 'PITA_LABEL', 'DETERJEN', 'LAINNYA'
    satuan VARCHAR(20) NOT NULL,         -- 'ml', 'pcs', 'cm', 'gram'
    harga_modal_per_satuan NUMERIC(10, 2) NOT NULL DEFAULT 0,
    jumlah_stok NUMERIC(12, 2) NOT NULL DEFAULT 0,
    harga_beli_pita_per_roll NUMERIC(10, 2),
    panjang_roll_meter NUMERIC(8, 2),
    pemakaian_per_potong_cm NUMERIC(8, 2),
    harga_beli_parfum_per_liter NUMERIC(10, 2),
    takaran_semprot_ml NUMERIC(8, 2),
    harga_beli_per_kemasan NUMERIC(10, 2),
    ukuran_kemasan VARCHAR(10),          -- 'B' / 'S'
    ukuran_plastik VARCHAR(20),          -- 'SEDANG' / 'BESAR'
    harga_beli_plastik_sedang NUMERIC(10, 2),
    kapasitas_berat_sedang_kg NUMERIC(8, 2),
    harga_beli_plastik_besar NUMERIC(10, 2),
    kapasitas_berat_besar_kg NUMERIC(8, 2),
    dibuat_pada TIMESTAMPTZ DEFAULT NOW(),
    diperbarui_pada TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABEL PAKET LAYANAN
CREATE TABLE IF NOT EXISTS public.paket_layanan (
    id_paket UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_paket VARCHAR(100) NOT NULL,
    deskripsi_layanan TEXT,
    tarif_dasar_per_kg NUMERIC(10, 2) NOT NULL,
    perkiraan_durasi_jam INT NOT NULL DEFAULT 48,
    status_aktif_paket BOOLEAN NOT NULL DEFAULT true,
    dibuat_pada TIMESTAMPTZ DEFAULT NOW(),
    diperbarui_pada TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABEL RESEP PAKET LAYANAN
CREATE TABLE IF NOT EXISTS public.resep_paket_layanan (
    id_resep UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_paket UUID NOT NULL REFERENCES public.paket_layanan(id_paket) ON DELETE CASCADE,
    id_bahan UUID NOT NULL REFERENCES public.bahan_laundry(id_bahan) ON DELETE CASCADE,
    takaran_per_kg NUMERIC(8, 2) NOT NULL DEFAULT 0,
    pemakaian_tetap_per_pesanan NUMERIC(8, 2) NOT NULL DEFAULT 0,
    dibuat_pada TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABEL PESANAN
CREATE TABLE IF NOT EXISTS public.pesanan (
    id_pesanan UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_pesanan VARCHAR(30) UNIQUE NOT NULL,
    nama_pelanggan VARCHAR(100) NOT NULL,
    no_hp_pelanggan VARCHAR(25) NOT NULL,
    id_paket UUID REFERENCES public.paket_layanan(id_paket) ON DELETE SET NULL,
    nama_paket_tercatat VARCHAR(100) NOT NULL,
    berat_asli_kg NUMERIC(6, 2) NOT NULL,
    berat_tagih_kg NUMERIC(6, 2) NOT NULL,
    kode_warna_pita VARCHAR(50),
    nama_aroma_parfum VARCHAR(50),
    kecepatan_layanan VARCHAR(50) DEFAULT 'REGULER',
    catatan TEXT,
    dibuat_pada TIMESTAMPTZ DEFAULT NOW(),
    perkiraan_selesai_pada TIMESTAMPTZ NOT NULL,
    selesai_pada TIMESTAMPTZ,
    status_pesanan status_pesanan_enum DEFAULT 'MENUNGGU_DIPROSES',
    tarif_per_kg_diterapkan NUMERIC(10, 2) NOT NULL,
    total_tagihan NUMERIC(12, 2) NOT NULL,
    total_modal_hpp NUMERIC(12, 2) NOT NULL DEFAULT 0,
    laba_kotor NUMERIC(12, 2) GENERATED ALWAYS AS (total_tagihan - total_modal_hpp) STORED,
    metode_pembayaran metode_pembayaran_enum NOT NULL DEFAULT 'TUNAI',
    status_pembayaran status_pembayaran_enum DEFAULT 'BELUM_LUNAS',
    jumlah_bayar NUMERIC(12, 2) NOT NULL DEFAULT 0,
    uang_kembalian NUMERIC(12, 2) NOT NULL DEFAULT 0,
    id_kasir UUID REFERENCES public.karyawan(id_karyawan) ON DELETE SET NULL
);

-- 7. TABEL BIAYA OPERASIONAL
CREATE TABLE IF NOT EXISTS public.biaya_operasional (
    id_pengeluaran UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_pengeluaran VARCHAR(150) NOT NULL,
    kategori_pengeluaran VARCHAR(50) NOT NULL DEFAULT 'OPERASIONAL',
    nominal_pengeluaran NUMERIC(12, 2) NOT NULL,
    tanggal_pengeluaran DATE NOT NULL DEFAULT CURRENT_DATE,
    catatan TEXT,
    dibuat_pada TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 8. PROFIL USER & FUNGSI ROLE (ADMIN vs KASIR)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'kasir' CHECK (role IN ('admin', 'kasir')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(
        (SELECT role FROM public.profiles WHERE id = auth.uid()),
        NULLIF(LOWER(auth.jwt()->'user_metadata'->>'role'), ''),
        'kasir'
    );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        CASE WHEN LOWER(NEW.email) = 'yuliuskun29@gmail.com' THEN 'admin' ELSE 'kasir' END
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 9. ROW LEVEL SECURITY (RLS)
--    - Operasional (karyawan, bahan_laundry, paket_layanan, resep_paket_layanan, pesanan):
--      kasir & admin
--    - Keuangan/Laporan (biaya_operasional):
--      HANYA admin
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.karyawan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bahan_laundry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paket_layanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resep_paket_layanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pesanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biaya_operasional ENABLE ROW LEVEL SECURITY;

-- PROFILES
DROP POLICY IF EXISTS "profiles_read_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_read_own_or_admin" ON public.profiles
    FOR SELECT USING (id = auth.uid() OR public.current_user_role() = 'admin');

-- FITUR OPERASIONAL (kasir & admin)
DROP POLICY IF EXISTS "karyawan_auth_all" ON public.karyawan;
CREATE POLICY "karyawan_auth_all" ON public.karyawan
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "bahan_laundry_auth_all" ON public.bahan_laundry;
CREATE POLICY "bahan_laundry_auth_all" ON public.bahan_laundry
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "paket_layanan_auth_all" ON public.paket_layanan;
CREATE POLICY "paket_layanan_auth_all" ON public.paket_layanan
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "resep_paket_layanan_auth_all" ON public.resep_paket_layanan;
CREATE POLICY "resep_paket_layanan_auth_all" ON public.resep_paket_layanan
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "pesanan_auth_all" ON public.pesanan;
CREATE POLICY "pesanan_auth_all" ON public.pesanan
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

-- KEUANGAN / LAPORAN (HANYA admin)
DROP POLICY IF EXISTS "biaya_operasional_admin_only" ON public.biaya_operasional;
CREATE POLICY "biaya_operasional_admin_only" ON public.biaya_operasional
    FOR ALL USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

-- ==============================================================================
-- 10. SET ROLE 'admin' UNTUK yuliuskun29@gmail.com
-- ==============================================================================
UPDATE auth.users
SET raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE LOWER(email) = 'yuliuskun29@gmail.com';

INSERT INTO public.profiles (id, email, full_name, role)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', 'Admin'), 'admin'
FROM auth.users
WHERE LOWER(email) = 'yuliuskun29@gmail.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin', updated_at = NOW();

-- ==============================================================================
-- 11. RELOAD SCHEMA CACHE POSTGREST
-- ==============================================================================
NOTIFY pgrst, 'reload schema';
