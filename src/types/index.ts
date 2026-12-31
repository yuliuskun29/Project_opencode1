export type EmployeeRole = 'KASIR' | 'OPERATOR_CUCI' | 'OPERATOR_SETRIKA';
export type OrderStatus = 'MENUNGGU_DIPROSES' | 'SEDANG_DICUCI' | 'SEDANG_DISETRIKA' | 'SIAP_DIAMBIL' | 'SELESAI' | 'DIBATALKAN';
export type PaymentMethod = 'TUNAI' | 'QRIS' | 'TRANSFER';
export type PaymentStatus = 'BELUM_LUNAS' | 'LUNAS';

export interface Employee {
  id: string;
  name: string;
  role: EmployeeRole;
  salary: number;
  phone?: string;
  is_active: boolean;
  created_at?: string;
}

export interface InventoryItem {
  id: string;
  item_name: string;
  category: 'PARFUM' | 'PLASTIK' | 'PITA_LABEL' | 'DETERJEN' | 'LAINNYA';
  unit: string; // 'ml' | 'pcs' | 'cm' | 'gram'
  cost_per_unit: number; // Biaya modal / HPP
  stock_qty: number;
  created_at?: string;

  // === PITA_LABEL specific ===
  purchase_price_per_roll?: number;  // Harga beli pita (Rp/roll)
  roll_length_meter?: number;        // Panjang roll (meter)
  usage_per_cut_cm?: number;         // Pemakaian per potong (cm)

  // === PARFUM specific ===
  purchase_price_per_liter?: number; // Harga beli parfum (Rp/liter)
  spray_dose_ml?: number;            // Dosis semprot (ml per pakaian)

  // === DETERJEN specific ===
  purchase_price_per_pcs?: number;   // Harga beli deterjen (Rp/pcs)
  package_size?: 'B' | 'S';         // Ukuran: B=Besar, S=Sedang

  // === PLASTIK specific ===
  plastic_size?: 'SEDANG' | 'BESAR'; // Ukuran: Sedang atau Besar
  purchase_price_sedang?: number;    // Harga beli plastik sedang (Rp)
  weight_sedang_kg?: number;         // Berat plastik sedang (Kg)
  purchase_price_besar?: number;     // Harga beli plastik besar (Rp)
  weight_besar_kg?: number;          // Berat plastik besar (Kg)
}

export interface ServicePackage {
  id: string;
  package_name: string;
  description?: string;
  base_price_per_kg: number;
  default_duration_hours: number;
  is_active: boolean;
  created_at?: string;
}

export interface ServicePackageRecipe {
  id: string;
  package_id: string;
  inventory_item_id: string;
  usage_per_kg: number; // misal: 15 ml parfum per kg
  fixed_usage_per_order: number; // misal: 1 pcs kantong plastik
  inventory_item?: InventoryItem;
}

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  package_id?: string;
  package_name_cached: string;
  
  // Timbangan
  raw_weight_kg: number; // Misal 1.5
  billed_weight_kg: number; // Digenapkan jadi 2.0
  
  // Custom atribut kasir
  label_color_code: string; // Misal: Pita Kuning #01
  fragrance_name: string;   // Aroma pewangi pilihan
  service_speed: string;     // Regular, Express, Kilat
  notes?: string;
  
  // Waktu
  created_at: string;
  estimated_completion_at: string;
  completed_at?: string | null;
  status: OrderStatus;
  
  // Keuangan & HPP
  price_per_kg_applied: number; // Pricelist bisa dioverride kasir
  total_amount: number;
  calculated_hpp: number;
  gross_profit?: number;
  
  // Pembayaran & Angsulan
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  amount_paid: number;
  change_amount: number; // Angsulan (Kembalian)
  
  cashier_id?: string;
  cashier_name?: string;
}

export interface OperationalExpense {
  id: string;
  expense_name: string;
  category: string;
  amount: number;
  expense_date: string;
  notes?: string;
}
