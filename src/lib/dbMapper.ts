import {
  Employee,
  InventoryItem,
  ServicePackage,
  ServicePackageRecipe,
  Order,
  OperationalExpense,
} from '@/types';

// ==============================================================================
// Mapper antara skema Supabase Bahasa Indonesia (Tabel 3.2 - 3.7)
// dan tipe data internal aplikasi RS Laundry.
// ==============================================================================

export const TABLE_MAP = {
  karyawan: 'karyawan',
  bahan_laundry: 'bahan_laundry',
  paket_layanan: 'paket_layanan',
  resep_paket_layanan: 'resep_paket_layanan',
  pesanan: 'pesanan',
  biaya_operasional: 'biaya_operasional',
} as const;

// 1. KARYAWAN
export const fromDbKaryawan = (row: Record<string, unknown>): Employee => ({
  id: String(row.id_karyawan ?? row.id ?? ''),
  name: String(row.nama_karyawan ?? row.name ?? ''),
  role: (row.peran ?? row.role) as Employee['role'],
  salary: Number(row.gaji ?? row.salary ?? 0),
  phone: row.no_telepon != null ? String(row.no_telepon) : row.phone != null ? String(row.phone) : undefined,
  is_active: Boolean(row.status_aktif_karyawan ?? row.is_active ?? true),
  created_at: row.dibuat_pada != null ? String(row.dibuat_pada) : row.created_at != null ? String(row.created_at) : undefined,
});

export const toDbKaryawan = (emp: Partial<Employee>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  if (emp.name !== undefined) out.nama_karyawan = emp.name;
  if (emp.role !== undefined) out.peran = emp.role;
  if (emp.salary !== undefined) out.gaji = emp.salary;
  if (emp.phone !== undefined) out.no_telepon = emp.phone;
  if (emp.is_active !== undefined) out.status_aktif_karyawan = emp.is_active;
  return out;
};

// 2. BAHAN LAUNDRY
export const fromDbBahan = (row: Record<string, unknown>): InventoryItem => ({
  id: String(row.id_bahan ?? row.id ?? ''),
  item_name: String(row.nama_bahan ?? row.item_name ?? ''),
  category: (row.kategori_bahan ?? row.category) as InventoryItem['category'],
  unit: String(row.satuan ?? row.unit ?? ''),
  cost_per_unit: Number(row.harga_modal_per_satuan ?? row.cost_per_unit ?? 0),
  stock_qty: Number(row.jumlah_stok ?? row.stock_qty ?? 0),
  created_at: row.dibuat_pada != null ? String(row.dibuat_pada) : undefined,
  purchase_price_per_roll: row.harga_beli_pita_per_roll != null ? Number(row.harga_beli_pita_per_roll) : undefined,
  roll_length_meter: row.panjang_roll_meter != null ? Number(row.panjang_roll_meter) : undefined,
  usage_per_cut_cm: row.pemakaian_per_potong_cm != null ? Number(row.pemakaian_per_potong_cm) : undefined,
  purchase_price_per_liter: row.harga_beli_parfum_per_liter != null ? Number(row.harga_beli_parfum_per_liter) : undefined,
  spray_dose_ml: row.takaran_semprot_ml != null ? Number(row.takaran_semprot_ml) : undefined,
  purchase_price_per_pcs: row.harga_beli_per_kemasan != null ? Number(row.harga_beli_per_kemasan) : undefined,
  package_size: row.ukuran_kemasan as InventoryItem['package_size'],
  plastic_size: row.ukuran_plastik as InventoryItem['plastic_size'],
  purchase_price_sedang: row.harga_beli_plastik_sedang != null ? Number(row.harga_beli_plastik_sedang) : undefined,
  weight_sedang_kg: row.kapasitas_berat_sedang_kg != null ? Number(row.kapasitas_berat_sedang_kg) : undefined,
  purchase_price_besar: row.harga_beli_plastik_besar != null ? Number(row.harga_beli_plastik_besar) : undefined,
  weight_besar_kg: row.kapasitas_berat_besar_kg != null ? Number(row.kapasitas_berat_besar_kg) : undefined,
});

export const toDbBahan = (item: Partial<InventoryItem>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  if (item.item_name !== undefined) out.nama_bahan = item.item_name;
  if (item.category !== undefined) out.kategori_bahan = item.category;
  if (item.unit !== undefined) out.satuan = item.unit;
  if (item.cost_per_unit !== undefined) out.harga_modal_per_satuan = item.cost_per_unit;
  if (item.stock_qty !== undefined) out.jumlah_stok = item.stock_qty;
  if (item.purchase_price_per_roll !== undefined) out.harga_beli_pita_per_roll = item.purchase_price_per_roll;
  if (item.roll_length_meter !== undefined) out.panjang_roll_meter = item.roll_length_meter;
  if (item.usage_per_cut_cm !== undefined) out.pemakaian_per_potong_cm = item.usage_per_cut_cm;
  if (item.purchase_price_per_liter !== undefined) out.harga_beli_parfum_per_liter = item.purchase_price_per_liter;
  if (item.spray_dose_ml !== undefined) out.takaran_semprot_ml = item.spray_dose_ml;
  if (item.purchase_price_per_pcs !== undefined) out.harga_beli_per_kemasan = item.purchase_price_per_pcs;
  if (item.package_size !== undefined) out.ukuran_kemasan = item.package_size;
  if (item.plastic_size !== undefined) out.ukuran_plastik = item.plastic_size;
  if (item.purchase_price_sedang !== undefined) out.harga_beli_plastik_sedang = item.purchase_price_sedang;
  if (item.weight_sedang_kg !== undefined) out.kapasitas_berat_sedang_kg = item.weight_sedang_kg;
  if (item.purchase_price_besar !== undefined) out.harga_beli_plastik_besar = item.purchase_price_besar;
  if (item.weight_besar_kg !== undefined) out.kapasitas_berat_besar_kg = item.weight_besar_kg;
  return out;
};

// 3. PAKET LAYANAN
export const fromDbPaket = (row: Record<string, unknown>): ServicePackage => ({
  id: String(row.id_paket ?? row.id ?? ''),
  package_name: String(row.nama_paket ?? row.package_name ?? ''),
  description: row.deskripsi_layanan != null ? String(row.deskripsi_layanan) : undefined,
  base_price_per_kg: Number(row.tarif_dasar_per_kg ?? row.base_price_per_kg ?? 0),
  default_duration_hours: Number(row.perkiraan_durasi_jam ?? row.default_duration_hours ?? 48),
  is_active: Boolean(row.status_aktif_paket ?? row.is_active ?? true),
  created_at: row.dibuat_pada != null ? String(row.dibuat_pada) : undefined,
});

export const toDbPaket = (pkg: Partial<ServicePackage>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  if (pkg.package_name !== undefined) out.nama_paket = pkg.package_name;
  if (pkg.description !== undefined) out.deskripsi_layanan = pkg.description;
  if (pkg.base_price_per_kg !== undefined) out.tarif_dasar_per_kg = pkg.base_price_per_kg;
  if (pkg.default_duration_hours !== undefined) out.perkiraan_durasi_jam = pkg.default_duration_hours;
  if (pkg.is_active !== undefined) out.status_aktif_paket = pkg.is_active;
  return out;
};

// 4. RESEP PAKET LAYANAN
export const fromDbResep = (row: Record<string, unknown>): ServicePackageRecipe => ({
  id: String(row.id_resep ?? row.id ?? ''),
  package_id: String(row.id_paket ?? row.package_id ?? ''),
  inventory_item_id: String(row.id_bahan ?? row.inventory_item_id ?? ''),
  usage_per_kg: Number(row.takaran_per_kg ?? row.usage_per_kg ?? 0),
  fixed_usage_per_order: Number(row.pemakaian_tetap_per_pesanan ?? row.fixed_usage_per_order ?? 0),
});

export const toDbResep = (rcp: Partial<ServicePackageRecipe>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  if (rcp.package_id !== undefined) out.id_paket = rcp.package_id;
  if (rcp.inventory_item_id !== undefined) out.id_bahan = rcp.inventory_item_id;
  if (rcp.usage_per_kg !== undefined) out.takaran_per_kg = rcp.usage_per_kg;
  if (rcp.fixed_usage_per_order !== undefined) out.pemakaian_tetap_per_pesanan = rcp.fixed_usage_per_order;
  return out;
};

// 5. PESANAN
export const fromDbPesanan = (row: Record<string, unknown>): Order => ({
  id: String(row.id_pesanan ?? row.id ?? ''),
  order_code: String(row.kode_pesanan ?? row.order_code ?? ''),
  customer_name: String(row.nama_pelanggan ?? row.customer_name ?? ''),
  customer_phone: String(row.no_hp_pelanggan ?? row.customer_phone ?? ''),
  package_id: row.id_paket != null ? String(row.id_paket) : undefined,
  package_name_cached: String(row.nama_paket_tercatat ?? row.package_name_cached ?? ''),
  raw_weight_kg: Number(row.berat_asli_kg ?? row.raw_weight_kg ?? 0),
  billed_weight_kg: Number(row.berat_tagih_kg ?? row.billed_weight_kg ?? 0),
  label_color_code: String(row.kode_warna_pita ?? row.label_color_code ?? ''),
  fragrance_name: String(row.nama_aroma_parfum ?? row.fragrance_name ?? ''),
  service_speed: String(row.kecepatan_layanan ?? row.service_speed ?? 'REGULER'),
  notes: row.catatan != null ? String(row.catatan) : row.notes != null ? String(row.notes) : undefined,
  created_at: String(row.dibuat_pada ?? row.created_at ?? new Date().toISOString()),
  estimated_completion_at: String(row.perkiraan_selesai_pada ?? row.estimated_completion_at ?? new Date().toISOString()),
  completed_at: row.selesai_pada != null ? String(row.selesai_pada) : row.completed_at != null ? String(row.completed_at) : null,
  status: (row.status_pesanan ?? row.status) as Order['status'],
  price_per_kg_applied: Number(row.tarif_per_kg_diterapkan ?? row.price_per_kg_applied ?? 0),
  total_amount: Number(row.total_tagihan ?? row.total_amount ?? 0),
  calculated_hpp: Number(row.total_modal_hpp ?? row.calculated_hpp ?? 0),
  gross_profit: row.laba_kotor != null ? Number(row.laba_kotor) : undefined,
  payment_method: (row.metode_pembayaran ?? row.payment_method) as Order['payment_method'],
  payment_status: (row.status_pembayaran ?? row.payment_status) as Order['payment_status'],
  amount_paid: Number(row.jumlah_bayar ?? row.amount_paid ?? 0),
  change_amount: Number(row.uang_kembalian ?? row.change_amount ?? 0),
  cashier_id: row.id_kasir != null ? String(row.id_kasir) : undefined,
});

export const toDbPesanan = (ord: Partial<Order>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  if (ord.order_code !== undefined) out.kode_pesanan = ord.order_code;
  if (ord.customer_name !== undefined) out.nama_pelanggan = ord.customer_name;
  if (ord.customer_phone !== undefined) out.no_hp_pelanggan = ord.customer_phone;
  if (ord.package_id !== undefined) out.id_paket = ord.package_id;
  if (ord.package_name_cached !== undefined) out.nama_paket_tercatat = ord.package_name_cached;
  if (ord.raw_weight_kg !== undefined) out.berat_asli_kg = ord.raw_weight_kg;
  if (ord.billed_weight_kg !== undefined) out.berat_tagih_kg = ord.billed_weight_kg;
  if (ord.label_color_code !== undefined) out.kode_warna_pita = ord.label_color_code;
  if (ord.fragrance_name !== undefined) out.nama_aroma_parfum = ord.fragrance_name;
  if (ord.service_speed !== undefined) out.kecepatan_layanan = ord.service_speed;
  if (ord.notes !== undefined) out.catatan = ord.notes;
  if (ord.created_at !== undefined) out.dibuat_pada = ord.created_at;
  if (ord.estimated_completion_at !== undefined) out.perkiraan_selesai_pada = ord.estimated_completion_at;
  if (ord.completed_at !== undefined) out.selesai_pada = ord.completed_at;
  if (ord.status !== undefined) out.status_pesanan = ord.status;
  if (ord.price_per_kg_applied !== undefined) out.tarif_per_kg_diterapkan = ord.price_per_kg_applied;
  if (ord.total_amount !== undefined) out.total_tagihan = ord.total_amount;
  if (ord.calculated_hpp !== undefined) out.total_modal_hpp = ord.calculated_hpp;
  if (ord.payment_method !== undefined) out.metode_pembayaran = ord.payment_method;
  if (ord.payment_status !== undefined) out.status_pembayaran = ord.payment_status;
  if (ord.amount_paid !== undefined) out.jumlah_bayar = ord.amount_paid;
  if (ord.change_amount !== undefined) out.uang_kembalian = ord.change_amount;
  if (ord.cashier_id !== undefined) out.id_kasir = ord.cashier_id;
  return out;
};

// 6. BIAYA OPERASIONAL
export const fromDbBiaya = (row: Record<string, unknown>): OperationalExpense => ({
  id: String(row.id_pengeluaran ?? row.id ?? ''),
  expense_name: String(row.nama_pengeluaran ?? row.expense_name ?? ''),
  category: String(row.kategori_pengeluaran ?? row.category ?? 'OPERASIONAL'),
  amount: Number(row.nominal_pengeluaran ?? row.amount ?? 0),
  expense_date: String(row.tanggal_pengeluaran ?? row.expense_date ?? ''),
  notes: row.catatan != null ? String(row.catatan) : undefined,
});

export const toDbBiaya = (exp: Partial<OperationalExpense>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  if (exp.expense_name !== undefined) out.nama_pengeluaran = exp.expense_name;
  if (exp.category !== undefined) out.kategori_pengeluaran = exp.category;
  if (exp.amount !== undefined) out.nominal_pengeluaran = exp.amount;
  if (exp.expense_date !== undefined) out.tanggal_pengeluaran = exp.expense_date;
  if (exp.notes !== undefined) out.catatan = exp.notes;
  return out;
};
