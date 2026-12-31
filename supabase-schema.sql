-- ==============================================================================
-- WASH FLOW RS - SKEMA DATABASE LENGKAP SUPABASE (POSTGRESQL)
-- ==============================================================================

-- 1. ENUM TIPE DATA
DO $$ BEGIN
    CREATE TYPE employee_role AS ENUM ('KASIR', 'OPERATOR_CUCI', 'OPERATOR_SETRIKA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM ('MENUNGGU_DIPROSES', 'SEDANG_DICUCI', 'SEDANG_DISETRIKA', 'SIAP_DIAMBIL', 'SELESAI', 'DIBATALKAN');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('TUNAI', 'QRIS', 'TRANSFER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('BELUM_LUNAS', 'LUNAS');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. TABEL KARYAWAN (CRUD Kategori Karyawan)
CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    role employee_role NOT NULL,
    salary NUMERIC(12, 2) NOT NULL DEFAULT 0,
    phone VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABEL INVENTARIS BAHAN LAUNDRY & LAINNYA (Plastik, Parfum, Pita Label, Deterjen)
CREATE TABLE IF NOT EXISTS inventory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'PARFUM', 'PLASTIK', 'PITA_LABEL', 'DETERJEN', 'LAINNYA'
    unit VARCHAR(20) NOT NULL,       -- 'ml', 'pcs', 'cm', 'gram'
    cost_per_unit NUMERIC(10, 2) NOT NULL DEFAULT 0, -- Modal / HPP per unit
    stock_qty NUMERIC(12, 2) NOT NULL DEFAULT 0,
    
    -- Khusus PITA_LABEL
    purchase_price_per_roll NUMERIC(10, 2), -- Harga beli pita (Rp/roll)
    roll_length_meter NUMERIC(8, 2),        -- Panjang roll (meter)
    usage_per_cut_cm NUMERIC(8, 2),         -- Pemakaian per potong (cm)
    
    -- Khusus PARFUM
    purchase_price_per_liter NUMERIC(10, 2),-- Harga beli parfum (Rp/liter)
    spray_dose_ml NUMERIC(8, 2),            -- Dosis semprot (ml)
    
    -- Khusus DETERJEN
    purchase_price_per_pcs NUMERIC(10, 2),  -- Harga beli deterjen (Rp/pcs)
    package_size VARCHAR(10),               -- Ukuran: 'B' (Besar) / 'S' (Sedang)
    
    -- Khusus PLASTIK
    plastic_size VARCHAR(20),               -- 'SEDANG' / 'BESAR'
    purchase_price_sedang NUMERIC(10, 2),   -- Harga beli plastik sedang (Rp)
    weight_sedang_kg NUMERIC(8, 2),         -- Berat plastik sedang (Kg)
    purchase_price_besar NUMERIC(10, 2),    -- Harga beli plastik besar (Rp)
    weight_besar_kg NUMERIC(8, 2),          -- Berat plastik besar (Kg)

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABEL PAKET LAYANAN TOKO (Daftar Harga & Layanan)
CREATE TABLE IF NOT EXISTS service_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_name VARCHAR(100) NOT NULL,
    description TEXT,
    base_price_per_kg NUMERIC(10, 2) NOT NULL,
    default_duration_hours INT NOT NULL DEFAULT 48,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABEL RESEP PENGGUNAAN BAHAN PER PAKET (Bill of Materials)
CREATE TABLE IF NOT EXISTS service_package_recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL REFERENCES service_packages(id) ON DELETE CASCADE,
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    usage_per_kg NUMERIC(8, 2) NOT NULL DEFAULT 0, -- misal: 15 ml parfum/kg, 20 cm pita/kg
    fixed_usage_per_order NUMERIC(8, 2) NOT NULL DEFAULT 0, -- misal: 1 plastik per order
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABEL TRANSAKSI ORDER LAUNDRY
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_code VARCHAR(30) UNIQUE NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(25) NOT NULL,
    package_id UUID REFERENCES service_packages(id) ON DELETE SET NULL,
    package_name_cached VARCHAR(100) NOT NULL,
    
    -- Berat & Pembulatan Ganjil (Ceil)
    raw_weight_kg NUMERIC(6, 2) NOT NULL,
    billed_weight_kg NUMERIC(6, 2) NOT NULL,
    
    -- Operasional
    label_color_code VARCHAR(50),
    fragrance_name VARCHAR(50),
    service_speed VARCHAR(50) DEFAULT 'REGULER',
    notes TEXT,
    
    -- Timeline
    created_at TIMESTAMPTZ DEFAULT NOW(),
    estimated_completion_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ,
    status order_status DEFAULT 'MENUNGGU_DIPROSES',
    
    -- Finansial & HPP
    price_per_kg_applied NUMERIC(10, 2) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    calculated_hpp NUMERIC(12, 2) NOT NULL DEFAULT 0,
    gross_profit NUMERIC(12, 2) GENERATED ALWAYS AS (total_amount - calculated_hpp) STORED,
    
    -- Pembayaran & Kembalian
    payment_method payment_method NOT NULL DEFAULT 'TUNAI',
    payment_status payment_status DEFAULT 'BELUM_LUNAS',
    amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0,
    change_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    
    cashier_id UUID REFERENCES employees(id) ON DELETE SET NULL
);

-- 7. TABEL BIAYA OPERASIONAL LAINNYA (Listrik, Sewa, Maintenance, dll)
CREATE TABLE IF NOT EXISTS operational_expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_name VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'OPERASIONAL',
    amount NUMERIC(12, 2) NOT NULL,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. DATA SEEDING AWAL (Default Mocking Data)
INSERT INTO inventory_items (item_name, category, unit, cost_per_unit, stock_qty)
VALUES 
('Parfum Aroma Sakura Fresh', 'PARFUM', 'ml', 45, 5000),
('Parfum Aroma Ocean Breeze', 'PARFUM', 'ml', 50, 4500),
('Parfum Aroma Vanilla Sweet', 'PARFUM', 'ml', 55, 3000),
('Plastik Jinjing HD 35x50', 'PLASTIK', 'pcs', 350, 500),
('Plastik Jinjing Jumbo 45x60', 'PLASTIK', 'pcs', 550, 300),
('Pita Label Identifikasi Biru', 'PITA_LABEL', 'cm', 12, 10000),
('Pita Label Identifikasi Merah', 'PITA_LABEL', 'cm', 12, 10000),
('Pita Label Identifikasi Kuning', 'PITA_LABEL', 'cm', 12, 10000),
('Deterjen Cair Higienis', 'DETERJEN', 'ml', 25, 20000)
ON CONFLICT DO NOTHING;

INSERT INTO service_packages (package_name, description, base_price_per_kg, default_duration_hours)
VALUES
('Cuci Komplit Reguler (Cuci + Kering + Setrika Lipat)', 'Selesai dalam 48 Jam (2 Hari)', 8000, 48),
('Cuci Komplit Kilat / Express (1 Hari)', 'Selesai dalam 24 Jam', 12000, 24),
('Cuci Komplit Super Kilat (6 Jam)', 'Layanan prioritas cepat selesai hari yang sama', 18000, 6),
('Cuci Kering Saja (Tanpa Setrika)', 'Selesai dalam 24 Jam', 6000, 24),
('Setrika Uap & Lipat Rapih Saja', 'Selesai dalam 24 Jam', 6000, 24)
ON CONFLICT DO NOTHING;

INSERT INTO employees (name, role, salary, phone, is_active)
VALUES
('Siti Rahmawati', 'KASIR', 2800000, '081234567890', true),
('Budi Santoso', 'OPERATOR_CUCI', 2600000, '081298765432', true),
('Dewi Lestari', 'OPERATOR_SETRIKA', 2650000, '081377889900', true),
('Agus Hendra', 'OPERATOR_CUCI', 2600000, '085211223344', false)
ON CONFLICT DO NOTHING;


-- ==============================================================================
-- 9. PROFIL USER & HAK AKSES ROLE (ADMIN/OWNER vs KASIR)
-- Rules:
--   - admin & kasir: dapat mengakses SEMUA fitur operasional
--   - HANYA admin (Admin/Owner): dapat mengakses operational_expenses (Laporan Keuangan)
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
        'kasir'
    );
$$;

-- Trigger otomatis membuat baris profile saat ada user baru daftar di Supabase Auth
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
        'kasir'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 10. AKTIFKAN ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_package_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operational_expenses ENABLE ROW LEVEL SECURITY;

-- PROFILES: baca profil sendiri / admin baca semua
DROP POLICY IF EXISTS "profiles_read_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_read_own_or_admin" ON public.profiles
    FOR SELECT USING (id = auth.uid() OR public.current_user_role() = 'admin');

-- FITUR OPERASIONAL: admin & kasir punya akses penuh
DROP POLICY IF EXISTS "employees_auth_all" ON public.employees;
CREATE POLICY "employees_auth_all" ON public.employees
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "inventory_auth_all" ON public.inventory_items;
CREATE POLICY "inventory_auth_all" ON public.inventory_items
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "packages_auth_all" ON public.service_packages;
CREATE POLICY "packages_auth_all" ON public.service_packages
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "recipes_auth_all" ON public.service_package_recipes;
CREATE POLICY "recipes_auth_all" ON public.service_package_recipes
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "orders_auth_all" ON public.orders;
CREATE POLICY "orders_auth_all" ON public.orders
    FOR ALL USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

-- LAPORAN KEUANGAN (operational_expenses): HANYA admin / owner
DROP POLICY IF EXISTS "expenses_admin_only" ON public.operational_expenses;
CREATE POLICY "expenses_admin_only" ON public.operational_expenses
    FOR ALL USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

-- 11. CONTOH CARA MENJADIKAN AKUN SEBAGAI ADMIN / OWNER
-- Setelah daftar/login lewat website, jalankan query ini di SQL Editor:
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@rslaundry.com';
