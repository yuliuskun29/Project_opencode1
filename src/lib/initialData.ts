import { Employee, InventoryItem, ServicePackage, ServicePackageRecipe, Order, OperationalExpense } from '@/types';
// Catatan perf: SEED_ORDERS_OKT_DES_2026 (492 order) sengaja TIDAK diimpor di sini.
// Dimuat lazy via dynamic import() di context.tsx agar tidak masuk bundle awal.

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    name: 'Siti Rahmawati',
    role: 'KASIR',
    salary: 2800000,
    phone: '0812-3456-7890',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'emp-2',
    name: 'Budi Santoso',
    role: 'OPERATOR_CUCI',
    salary: 2600000,
    phone: '0812-9876-5432',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'emp-3',
    name: 'Dewi Lestari',
    role: 'OPERATOR_SETRIKA',
    salary: 2650000,
    phone: '0813-7788-9900',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'emp-4',
    name: 'Agus Hendra',
    role: 'OPERATOR_CUCI',
    salary: 2600000,
    phone: '0852-1122-3344',
    is_active: false,
    created_at: new Date().toISOString(),
  },
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-1',
    item_name: 'Parfum Sakura Blossom',
    category: 'PARFUM',
    unit: 'ml',
    cost_per_unit: 45, // Rp 45 / ml
    stock_qty: 4500,
  },
  {
    id: 'inv-2',
    item_name: 'Parfum Ocean Fresh',
    category: 'PARFUM',
    unit: 'ml',
    cost_per_unit: 50, // Rp 50 / ml
    stock_qty: 3800,
  },
  {
    id: 'inv-3',
    item_name: 'Parfum Sweet Vanilla Gold',
    category: 'PARFUM',
    unit: 'ml',
    cost_per_unit: 55, // Rp 55 / ml
    stock_qty: 2900,
  },
  {
    id: 'inv-4',
    item_name: 'Plastik Jinjing HD Sedang (35x50)',
    category: 'PLASTIK',
    unit: 'pcs',
    cost_per_unit: 350, // Rp 350 / lembar
    stock_qty: 450,
    plastic_size: 'SEDANG',
    purchase_price_sedang: 35000,
    weight_sedang_kg: 1.0,
  },
  {
    id: 'inv-5',
    item_name: 'Plastik Jinjing Jumbo (45x60)',
    category: 'PLASTIK',
    unit: 'pcs',
    cost_per_unit: 600, // Rp 600 / lembar
    stock_qty: 280,
    plastic_size: 'BESAR',
    purchase_price_besar: 55000,
    weight_besar_kg: 1.5,
  },
  {
    id: 'inv-6',
    item_name: 'Pita Label Warna Biru Cerah',
    category: 'PITA_LABEL',
    unit: 'cm',
    cost_per_unit: 12, // Rp 12 / cm
    stock_qty: 9500,
  },
  {
    id: 'inv-7',
    item_name: 'Pita Label Warna Merah Muda',
    category: 'PITA_LABEL',
    unit: 'cm',
    cost_per_unit: 12, // Rp 12 / cm
    stock_qty: 9000,
  },
  {
    id: 'inv-8',
    item_name: 'Pita Label Warna Hijau Lime',
    category: 'PITA_LABEL',
    unit: 'cm',
    cost_per_unit: 12, // Rp 12 / cm
    stock_qty: 8500,
  },
  {
    id: 'inv-9',
    item_name: 'Deterjen Konsentrat Antibakteri',
    category: 'DETERJEN',
    unit: 'ml',
    cost_per_unit: 25, // Rp 25 / ml
    stock_qty: 18000,
  },
];

export const INITIAL_PACKAGES: ServicePackage[] = [
  {
    id: 'pkg-1',
    package_name: 'Cuci Komplit Reguler (Cuci + Kering + Setrika Lipat)',
    description: 'Pengerjaan santai higienis, estimasi selesai 48 Jam (2 Hari)',
    base_price_per_kg: 8000,
    default_duration_hours: 48,
    is_active: true,
  },
  {
    id: 'pkg-2',
    package_name: 'Cuci Komplit Kilat / Express (1 Hari)',
    description: 'Selesai cepat dalam 24 Jam dengan wangi tahan lama',
    base_price_per_kg: 12000,
    default_duration_hours: 24,
    is_active: true,
  },
  {
    id: 'pkg-3',
    package_name: 'Cuci Komplit Super Express (6 Jam)',
    description: 'Prioritas mesin nomor 1, selesai di hari yang sama',
    base_price_per_kg: 18000,
    default_duration_hours: 6,
    is_active: true,
  },
  {
    id: 'pkg-4',
    package_name: 'Cuci Kering Lipat (Tanpa Setrika)',
    description: 'Layanan hemat cuci bersih dan lipat rapih (24 Jam)',
    base_price_per_kg: 6000,
    default_duration_hours: 24,
    is_active: true,
  },
  {
    id: 'pkg-5',
    package_name: 'Setrika Uap & Lipat Saja',
    description: 'Pakaian dari rumah disetrika uap licin dan harum (24 Jam)',
    base_price_per_kg: 6000,
    default_duration_hours: 24,
    is_active: true,
  },
];

export const INITIAL_RECIPES: ServicePackageRecipe[] = [
  // Resep untuk Cuci Komplit Reguler
  {
    id: 'rcp-1',
    package_id: 'pkg-1',
    inventory_item_id: 'inv-1', // Sakura Blossom: 15ml / kg
    usage_per_kg: 15,
    fixed_usage_per_order: 0,
  },
  {
    id: 'rcp-2',
    package_id: 'pkg-1',
    inventory_item_id: 'inv-4', // Plastik sedang: 1 pcs per order
    usage_per_kg: 0,
    fixed_usage_per_order: 1,
  },
  {
    id: 'rcp-3',
    package_id: 'pkg-1',
    inventory_item_id: 'inv-6', // Pita Label Biru: 25 cm per order
    usage_per_kg: 0,
    fixed_usage_per_order: 25,
  },
  {
    id: 'rcp-4',
    package_id: 'pkg-1',
    inventory_item_id: 'inv-9', // Deterjen: 20ml / kg
    usage_per_kg: 20,
    fixed_usage_per_order: 0,
  },
  // Resep Express
  {
    id: 'rcp-5',
    package_id: 'pkg-2',
    inventory_item_id: 'inv-2', // Ocean Fresh
    usage_per_kg: 20,
    fixed_usage_per_order: 0,
  },
  {
    id: 'rcp-6',
    package_id: 'pkg-2',
    inventory_item_id: 'inv-4',
    usage_per_kg: 0,
    fixed_usage_per_order: 1,
  },
  {
    id: 'rcp-7',
    package_id: 'pkg-2',
    inventory_item_id: 'inv-7', // Pita Merah
    usage_per_kg: 0,
    fixed_usage_per_order: 25,
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-101',
    order_code: 'WF-20261018-001',
    customer_name: 'Ibu Ratna Sari',
    customer_phone: '081234567891',
    package_id: 'pkg-1',
    package_name_cached: 'Cuci Komplit Reguler (Cuci + Kering + Setrika Lipat)',
    raw_weight_kg: 1.5,
    billed_weight_kg: 2.0, // Pembulatan ganjil/pecahan ke atas
    label_color_code: 'Pita Kuning #01',
    fragrance_name: 'Parfum Sakura Blossom',
    service_speed: 'Reguler (48 Jam)',
    notes: 'Kemeja putih mohon jangan dicampur baju luntur',
    created_at: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    estimated_completion_at: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
    status: 'SEDANG_DISETRIKA',
    price_per_kg_applied: 8000,
    total_amount: 16000,
    calculated_hpp: 2650, // Parfum + plastik + pita + deterjen
    payment_method: 'TUNAI',
    payment_status: 'LUNAS',
    amount_paid: 20000,
    change_amount: 4000,
    cashier_id: 'emp-1',
    cashier_name: 'Siti Rahmawati',
  },
  {
    id: 'ord-102',
    order_code: 'WF-20261018-002',
    customer_name: 'Pak Hendra Gunawan',
    customer_phone: '085712349988',
    package_id: 'pkg-2',
    package_name_cached: 'Cuci Komplit Kilat / Express (1 Hari)',
    raw_weight_kg: 3.2,
    billed_weight_kg: 4.0, // Bulat ke atas
    label_color_code: 'Pita Merah Muda #05',
    fragrance_name: 'Parfum Ocean Fresh',
    service_speed: 'Express (24 Jam)',
    notes: 'Celana jeans 2 potong',
    created_at: new Date(Date.now() - 10 * 3600 * 1000).toISOString(),
    estimated_completion_at: new Date(Date.now() + 14 * 3600 * 1000).toISOString(),
    status: 'SEDANG_DICUCI',
    price_per_kg_applied: 12000,
    total_amount: 48000,
    calculated_hpp: 5400,
    payment_method: 'QRIS',
    payment_status: 'LUNAS',
    amount_paid: 48000,
    change_amount: 0,
    cashier_id: 'emp-1',
    cashier_name: 'Siti Rahmawati',
  },
  {
    id: 'ord-103',
    order_code: 'WF-20261018-003',
    customer_name: 'Mbak Cindy Claudia',
    customer_phone: '087899881122',
    package_id: 'pkg-1',
    package_name_cached: 'Cuci Komplit Reguler (Cuci + Kering + Setrika Lipat)',
    raw_weight_kg: 2.1,
    billed_weight_kg: 3.0,
    label_color_code: 'Pita Biru #12',
    fragrance_name: 'Parfum Sweet Vanilla Gold',
    service_speed: 'Reguler (48 Jam)',
    notes: 'Sprei king size dan selimut tipis',
    created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    estimated_completion_at: new Date(Date.now() + 46 * 3600 * 1000).toISOString(),
    status: 'MENUNGGU_DIPROSES',
    price_per_kg_applied: 8000,
    total_amount: 24000,
    calculated_hpp: 3800,
    payment_method: 'TUNAI',
    payment_status: 'BELUM_LUNAS',
    amount_paid: 0,
    change_amount: 0,
    cashier_id: 'emp-1',
    cashier_name: 'Siti Rahmawati',
  },
  {
    id: 'ord-104',
    order_code: 'WF-20261018-004',
    customer_name: 'Mas Rian Pratama',
    customer_phone: '081900112233',
    package_id: 'pkg-3',
    package_name_cached: 'Cuci Komplit Super Express (6 Jam)',
    raw_weight_kg: 1.2,
    billed_weight_kg: 2.0,
    label_color_code: 'Pita Merah Kilat #99',
    fragrance_name: 'Parfum Sakura Blossom',
    service_speed: 'Super Kilat (6 Jam)',
    notes: 'Mau dipakai malam ini untuk acara kantor',
    created_at: new Date(Date.now() - 50 * 3600 * 1000).toISOString(),
    estimated_completion_at: new Date(Date.now() - 44 * 3600 * 1000).toISOString(),
    completed_at: new Date(Date.now() - 43 * 3600 * 1000).toISOString(),
    status: 'SELESAI',
    price_per_kg_applied: 18000,
    total_amount: 36000,
    calculated_hpp: 3100,
    payment_method: 'TRANSFER',
    payment_status: 'LUNAS',
    amount_paid: 36000,
    change_amount: 0,
    cashier_id: 'emp-1',
    cashier_name: 'Siti Rahmawati',
  },
];

export const INITIAL_EXPENSES: OperationalExpense[] = [
  {
    id: 'exp-1',
    expense_name: 'Token Listrik Utama & Pompa Air',
    category: 'UTILITAS',
    amount: 350000,
    expense_date: new Date().toISOString().split('T')[0],
    notes: 'Pembelian token PLN 350.000',
  },
  {
    id: 'exp-2',
    expense_name: 'Gas Elpiji 3kg (Setrika Uap Boiller)',
    category: 'GAS_BOILER',
    amount: 44000,
    expense_date: new Date().toISOString().split('T')[0],
    notes: '2 Tabung Melon @ Rp 22.000',
  },
  {
    id: 'exp-3',
    expense_name: 'Beli Hanger Kawat Grosir',
    category: 'PERLENGKAPAN',
    amount: 75000,
    expense_date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
    notes: 'Hanger kawat isi 100 pcs',
  }
];
