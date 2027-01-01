'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { 
  Employee, 
  InventoryItem, 
  ServicePackage, 
  ServicePackageRecipe, 
  Order, 
  OperationalExpense 
} from '@/types';
import { 
  INITIAL_EMPLOYEES, 
  INITIAL_INVENTORY, 
  INITIAL_PACKAGES, 
  INITIAL_RECIPES, 
  INITIAL_ORDERS, 
  INITIAL_EXPENSES 
} from './initialData';
import { supabase, isSupabaseConfigured } from './supabase';
import {
  TABLE_MAP,
  fromDbKaryawan,
  toDbKaryawan,
  fromDbBahan,
  toDbBahan,
  fromDbPaket,
  toDbPaket,
  fromDbResep,
  toDbResep,
  fromDbPesanan,
  toDbPesanan,
  fromDbBiaya,
  toDbBiaya,
} from './dbMapper';

export interface StorageStatus {
  lastSavedAt: Date | null;
  isSaving: boolean;
  totalSavedRecords: number;
}

interface AppContextType {
  // State
  employees: Employee[];
  inventory: InventoryItem[];
  packages: ServicePackage[];
  recipes: ServicePackageRecipe[];
  orders: Order[];
  expenses: OperationalExpense[];
  usingSupabase: boolean;
  storageStatus: StorageStatus;

  // CRUD Karyawan
  addEmployee: (emp: Omit<Employee, 'id'>) => Promise<void>;
  updateEmployee: (id: string, emp: Partial<Employee>) => Promise<void>;
  deleteEmployee: (id: string) => Promise<void>;

  // CRUD Bahan Baku (Plastik, Parfum, Pita Label, dll)
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => Promise<void>;
  updateInventoryItem: (id: string, item: Partial<InventoryItem>) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;

  // CRUD Paket Layanan & Pricelist Toko
  addServicePackage: (pkg: Omit<ServicePackage, 'id'>) => Promise<void>;
  updateServicePackage: (id: string, pkg: Partial<ServicePackage>) => Promise<void>;
  deleteServicePackage: (id: string) => Promise<void>;

  // CRUD Formula Resep (BOM)
  addRecipe: (recipe: Omit<ServicePackageRecipe, 'id'>) => Promise<void>;
  deleteRecipe: (id: string) => Promise<void>;

  // Order & Transaksi
  addOrder: (order: Omit<Order, 'id'>) => Promise<Order>;
  updateOrder: (id: string, order: Partial<Order>) => Promise<void>;
  updateOrderStatus: (id: string, status: Order['status']) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;

  // Biaya Operasional Toko
  addExpense: (expense: Omit<OperationalExpense, 'id'>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  // Reset Mock
  resetAllToDefault: () => void;
  // Manual trigger realtime save
  forceSaveLocalStorage: () => void;

  // Autentikasi Supabase
  user: User | null;
  session: Session | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (identifier: string, password: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Seed 492 order (433 KB source) dimuat lazy sebagai chunk terpisah setelah
// mount, agar tidak membebani First Load JS. Digabung ke state tanpa duplikat.
async function loadSeedOrders(): Promise<Order[]> {
  const mod = await import('./seedOrdersOktDes2026');
  return mod.SEED_ORDERS_OKT_DES_2026;
}

function mergeMissingOrders(prev: Order[], seed: Order[]): Order[] {
  if (seed.length === 0) return prev;
  const codes = new Set(prev.map((o) => o.order_code));
  const missing = seed.filter((o) => !codes.has(o.order_code));
  return missing.length > 0 ? [...missing, ...prev] : prev;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [packages, setPackages] = useState<ServicePackage[]>(INITIAL_PACKAGES);
  const [recipes, setRecipes] = useState<ServicePackageRecipe[]>(INITIAL_RECIPES);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [expenses, setExpenses] = useState<OperationalExpense[]>(INITIAL_EXPENSES);
  const [usingSupabase, setUsingSupabase] = useState<boolean>(false);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  // State Autentikasi Supabase
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // Status Realtime Save LocalStorage
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    lastSavedAt: null,
    isSaving: false,
    totalSavedRecords: 0,
  });

  // 0. Listener & Pengecekan Session Supabase Auth
  useEffect(() => {
    let subscription: { unsubscribe: () => void } | null = null;

    const checkAuthSession = async () => {
      try {
        if (isSupabaseConfigured() && supabase) {
          const { data, error } = await supabase.auth.getSession();
          if (data?.session && !error) {
            setSession(data.session);
            setUser(data.session.user);
            setIsAuthenticated(true);
          } else {
            setSession(null);
            setUser(null);
            setIsAuthenticated(false);
          }

          const { data: authListener } = supabase.auth.onAuthStateChange((_event, currentSession) => {
            setSession(currentSession);
            setUser(currentSession?.user ?? null);
            setIsAuthenticated(!!currentSession);
          });
          subscription = authListener.subscription;
        } else {
          setIsAuthenticated(false);
        }
      } catch (err) {
        console.error('Error inisialisasi session auth:', err);
        setIsAuthenticated(false);
      } finally {
        setAuthLoading(false);
      }
    };

    checkAuthSession();

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  // 1a. Seed order Okt-Des dimuat lazy (chunk terpisah) setelah mount,
  // lalu digabung tanpa menimpa data Supabase/LocalStorage yang sudah ada.
  useEffect(() => {
    let cancelled = false;
    loadSeedOrders()
      .then((seed) => {
        if (!cancelled) setOrders((prev) => mergeMissingOrders(prev, seed));
      })
      .catch(() => { /* seed opsional, abaikan bila gagal dimuat */ });
    return () => { cancelled = true; };
  }, []);

  // 1. Inisialisasi data dari Supabase atau LocalStorage saat load pertama
  useEffect(() => {
    const initData = async () => {
      const configured = isSupabaseConfigured();
      if (configured && supabase) {
        setUsingSupabase(true);
        try {
          const { data: emps } = await supabase.from(TABLE_MAP.karyawan).select('*');
          if (emps && emps.length > 0) setEmployees(emps.map(fromDbKaryawan));

          const { data: inv } = await supabase.from(TABLE_MAP.bahan_laundry).select('*');
          if (inv && inv.length > 0) setInventory(inv.map(fromDbBahan));

          const { data: pkgs } = await supabase.from(TABLE_MAP.paket_layanan).select('*');
          if (pkgs && pkgs.length > 0) setPackages(pkgs.map(fromDbPaket));

          const { data: rcps } = await supabase.from(TABLE_MAP.resep_paket_layanan).select('*');
          if (rcps && rcps.length > 0) setRecipes(rcps.map(fromDbResep));

          const { data: ords } = await supabase.from(TABLE_MAP.pesanan).select('*').order('dibuat_pada', { ascending: false });
          if (ords && ords.length > 0) {
            const seedByCode = new Map(INITIAL_ORDERS.map((o) => [o.order_code, o]));
            const merged = ords.map(fromDbPesanan).map((o: Order) => {
              const s = seedByCode.get(o.order_code);
              return s && !o.notes && s.notes ? { ...o, notes: s.notes } : o;
            });
            setOrders(merged);
          }

          const { data: exps } = await supabase.from(TABLE_MAP.biaya_operasional).select('*');
          if (exps && exps.length > 0) setExpenses(exps.map(fromDbBiaya));

          setIsLoaded(true);
          return;
        } catch (err) {
          console.error('Error fetching Supabase data, falling back to LocalStorage:', err);
        }
      }

      // Load dari LocalStorage jika ada
      try {
        const localEmp = localStorage.getItem('wf_employees');
        if (localEmp) setEmployees(JSON.parse(localEmp));

        const localInv = localStorage.getItem('wf_inventory');
        if (localInv) setInventory(JSON.parse(localInv));

        const localPkg = localStorage.getItem('wf_packages');
        if (localPkg) setPackages(JSON.parse(localPkg));

        const localRcp = localStorage.getItem('wf_recipes');
        if (localRcp) setRecipes(JSON.parse(localRcp));

        const localOrd = localStorage.getItem('wf_orders');
        if (localOrd) {
          const parsedOrd = JSON.parse(localOrd);
          if (Array.isArray(parsedOrd) && !parsedOrd.some((o: Order) => o.id?.startsWith('seed-'))) {
            const existingCodes = new Set(parsedOrd.map((o: Order) => o.order_code));
            const merged = [
              ...parsedOrd,
              ...INITIAL_ORDERS.filter((o) => !existingCodes.has(o.order_code)),
            ];
            setOrders(merged);
            localStorage.setItem('wf_orders', JSON.stringify(merged));
          } else if (Array.isArray(parsedOrd) && !parsedOrd.some((o: Order) => o.id?.startsWith('seed-') && o.notes)) {
            const seedMap = new Map(INITIAL_ORDERS.map((o) => [o.id, o]));
            const updated = parsedOrd.map((o: Order) => {
              const seedOrd = seedMap.get(o.id);
              return seedOrd && !o.notes && seedOrd.notes ? { ...o, notes: seedOrd.notes } : o;
            });
            setOrders(updated);
            localStorage.setItem('wf_orders', JSON.stringify(updated));
          } else {
            setOrders(parsedOrd);
          }
        }

        const localExp = localStorage.getItem('wf_expenses');
        if (localExp) setExpenses(JSON.parse(localExp));

        const lastSave = localStorage.getItem('wf_last_saved');
        if (lastSave) {
          setStorageStatus(prev => ({ ...prev, lastSavedAt: new Date(lastSave) }));
        }
      } catch (e) {
        console.error('Gagal membaca dari LocalStorage:', e);
      } finally {
        setIsLoaded(true);
      }
    };

    initData();
  }, []);

  // 2. Fungsi Simpan Realtime ke LocalStorage
  const saveToLocalStorage = useCallback((
    curEmp: Employee[],
    curInv: InventoryItem[],
    curPkg: ServicePackage[],
    curRcp: ServicePackageRecipe[],
    curOrd: Order[],
    curExp: OperationalExpense[]
  ) => {
    try {
      setStorageStatus(prev => ({ ...prev, isSaving: true }));
      
      const now = new Date();
      localStorage.setItem('wf_employees', JSON.stringify(curEmp));
      localStorage.setItem('wf_inventory', JSON.stringify(curInv));
      localStorage.setItem('wf_packages', JSON.stringify(curPkg));
      localStorage.setItem('wf_recipes', JSON.stringify(curRcp));
      localStorage.setItem('wf_orders', JSON.stringify(curOrd));
      localStorage.setItem('wf_expenses', JSON.stringify(curExp));
      localStorage.setItem('wf_last_saved', now.toISOString());

      const totalCount = curEmp.length + curInv.length + curPkg.length + curRcp.length + curOrd.length + curExp.length;

      // Berikan efek visual feedback realtime save
      setTimeout(() => {
        setStorageStatus({
          lastSavedAt: now,
          isSaving: false,
          totalSavedRecords: totalCount,
        });
      }, 150);
    } catch (err) {
      console.error('Gagal menyimpan ke LocalStorage:', err);
      setStorageStatus(prev => ({ ...prev, isSaving: false }));
    }
  }, []);

  // 3. Trigger Realtime Simpan Setiap Kali Ada Perubahan State Data
  useEffect(() => {
    if (!isLoaded) return;
    saveToLocalStorage(employees, inventory, packages, recipes, orders, expenses);
  }, [employees, inventory, packages, recipes, orders, expenses, isLoaded, saveToLocalStorage]);

  // 4. Sinkronisasi Antar Tab Browser (Storage Event Listener)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key || !e.newValue) return;
      try {
        if (e.key === 'wf_orders') setOrders(JSON.parse(e.newValue));
        if (e.key === 'wf_inventory') setInventory(JSON.parse(e.newValue));
        if (e.key === 'wf_packages') setPackages(JSON.parse(e.newValue));
        if (e.key === 'wf_recipes') setRecipes(JSON.parse(e.newValue));
        if (e.key === 'wf_employees') setEmployees(JSON.parse(e.newValue));
        if (e.key === 'wf_expenses') setExpenses(JSON.parse(e.newValue));
        if (e.key === 'wf_last_saved') {
          setStorageStatus(prev => ({ ...prev, lastSavedAt: new Date(e.newValue!) }));
        }
      } catch (err) {
        console.error('Gagal sync tab:', err);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Manual trigger save
  const forceSaveLocalStorage = () => {
    saveToLocalStorage(employees, inventory, packages, recipes, orders, expenses);
  };

  // CRUD Karyawan
  const addEmployee = async (emp: Omit<Employee, 'id'>) => {
    const newEmp: Employee = { ...emp, id: 'emp-' + Date.now(), created_at: new Date().toISOString() };
    if (usingSupabase && supabase) {
      const { data, error } = await supabase.from(TABLE_MAP.karyawan).insert([toDbKaryawan(newEmp)]).select().single();
      if (error) console.error('Gagal menyimpan karyawan ke Supabase:', error.message);
      if (!error && data) {
        setEmployees(prev => [fromDbKaryawan(data), ...prev]);
        return;
      }
    }
    setEmployees(prev => [newEmp, ...prev]);
  };

  const updateEmployee = async (id: string, updated: Partial<Employee>) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.karyawan).update(toDbKaryawan(updated)).eq('id_karyawan', id);
    }
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, ...updated } : e));
  };

  const deleteEmployee = async (id: string) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.karyawan).delete().eq('id_karyawan', id);
    }
    setEmployees(prev => prev.filter(e => e.id !== id));
  };

  // CRUD Inventaris (Bahan Laundry)
  const addInventoryItem = async (item: Omit<InventoryItem, 'id'>) => {
    const newItem: InventoryItem = { ...item, id: 'inv-' + Date.now(), created_at: new Date().toISOString() };
    if (usingSupabase && supabase) {
      const { data, error } = await supabase.from(TABLE_MAP.bahan_laundry).insert([toDbBahan(newItem)]).select().single();
      if (error) console.error('Gagal menyimpan bahan laundry ke Supabase:', error.message);
      if (!error && data) {
        setInventory(prev => [fromDbBahan(data), ...prev]);
        return;
      }
    }
    setInventory(prev => [newItem, ...prev]);
  };

  const updateInventoryItem = async (id: string, updated: Partial<InventoryItem>) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.bahan_laundry).update(toDbBahan(updated)).eq('id_bahan', id);
    }
    setInventory(prev => prev.map(i => i.id === id ? { ...i, ...updated } : i));
  };

  const deleteInventoryItem = async (id: string) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.bahan_laundry).delete().eq('id_bahan', id);
    }
    setInventory(prev => prev.filter(i => i.id !== id));
  };

  // CRUD Paket Layanan & Pricelist
  const addServicePackage = async (pkg: Omit<ServicePackage, 'id'>) => {
    const newPkg: ServicePackage = { ...pkg, id: 'pkg-' + Date.now(), created_at: new Date().toISOString() };
    if (usingSupabase && supabase) {
      const { data, error } = await supabase.from(TABLE_MAP.paket_layanan).insert([toDbPaket(newPkg)]).select().single();
      if (error) console.error('Gagal menyimpan paket layanan ke Supabase:', error.message);
      if (!error && data) {
        setPackages(prev => [fromDbPaket(data), ...prev]);
        return;
      }
    }
    setPackages(prev => [newPkg, ...prev]);
  };

  const updateServicePackage = async (id: string, updated: Partial<ServicePackage>) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.paket_layanan).update(toDbPaket(updated)).eq('id_paket', id);
    }
    setPackages(prev => prev.map(p => p.id === id ? { ...p, ...updated } : p));
  };

  const deleteServicePackage = async (id: string) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.paket_layanan).delete().eq('id_paket', id);
    }
    setPackages(prev => prev.filter(p => p.id !== id));
  };

  // CRUD Resep Paket (BOM)
  const addRecipe = async (recipe: Omit<ServicePackageRecipe, 'id'>) => {
    const newRecipe: ServicePackageRecipe = { ...recipe, id: 'rcp-' + Date.now() };
    if (usingSupabase && supabase) {
      const { data, error } = await supabase.from(TABLE_MAP.resep_paket_layanan).insert([toDbResep(newRecipe)]).select().single();
      if (error) console.error('Gagal menyimpan resep ke Supabase:', error.message);
      if (!error && data) {
        setRecipes(prev => [...prev, fromDbResep(data)]);
        return;
      }
    }
    setRecipes(prev => [...prev, newRecipe]);
  };

  const deleteRecipe = async (id: string) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.resep_paket_layanan).delete().eq('id_resep', id);
    }
    setRecipes(prev => prev.filter(r => r.id !== id));
  };

  // Orders (Pesanan)
  const addOrder = async (orderData: Omit<Order, 'id'>): Promise<Order> => {
    const newOrder: Order = {
      ...orderData,
      id: 'ord-' + Date.now(),
    };

    // Auto potong stok bahan baku sesuai resep jika ada
    if (orderData.package_id) {
      const packageRecipes = recipes.filter(r => r.package_id === orderData.package_id);
      setInventory(prevInv => {
        return prevInv.map(inv => {
          const rcp = packageRecipes.find(r => r.inventory_item_id === inv.id);
          if (rcp) {
            const usage = (rcp.usage_per_kg * orderData.billed_weight_kg) + (rcp.fixed_usage_per_order || 0);
            return {
              ...inv,
              stock_qty: Math.max(0, inv.stock_qty - usage)
            };
          }
          return inv;
        });
      });
    }

    if (usingSupabase && supabase) {
      const { data, error } = await supabase.from(TABLE_MAP.pesanan).insert([toDbPesanan(newOrder)]).select().single();
      if (error) console.error('Gagal menyimpan pesanan ke Supabase:', error.message);
      if (!error && data) {
        const mapped = fromDbPesanan(data);
        setOrders(prev => [mapped, ...prev]);
        return mapped;
      }
    }

    setOrders(prev => [newOrder, ...prev]);
    return newOrder;
  };

  const updateOrder = async (id: string, updated: Partial<Order>) => {
    if (usingSupabase && supabase) {
      const { error } = await supabase.from(TABLE_MAP.pesanan).update(toDbPesanan(updated)).eq('id_pesanan', id);
      if (error) console.error('Gagal update pesanan di Supabase:', error.message);
    }
    setOrders(prev => prev.map(o => o.id === id ? { ...o, ...updated } : o));
  };

  const updateOrderStatus = async (id: string, status: Order['status']) => {
    const completed_at = status === 'SELESAI' ? new Date().toISOString() : null;
    const updateData: Partial<Order> = { status };
    if (completed_at) updateData.completed_at = completed_at;

    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.pesanan).update(toDbPesanan(updateData)).eq('id_pesanan', id);
    }
    setOrders(prev => prev.map(o => o.id === id ? { ...o, ...updateData } : o));
  };

  const deleteOrder = async (id: string) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.pesanan).delete().eq('id_pesanan', id);
    }
    setOrders(prev => prev.filter(o => o.id !== id));
  };

  // Biaya Operasional
  const addExpense = async (expense: Omit<OperationalExpense, 'id'>) => {
    const newExp: OperationalExpense = { ...expense, id: 'exp-' + Date.now() };
    if (usingSupabase && supabase) {
      const { data, error } = await supabase.from(TABLE_MAP.biaya_operasional).insert([toDbBiaya(newExp)]).select().single();
      if (error) console.error('Gagal menyimpan biaya operasional ke Supabase:', error.message);
      if (!error && data) {
        setExpenses(prev => [fromDbBiaya(data), ...prev]);
        return;
      }
    }
    setExpenses(prev => [newExp, ...prev]);
  };

  const deleteExpense = async (id: string) => {
    if (usingSupabase && supabase) {
      await supabase.from(TABLE_MAP.biaya_operasional).delete().eq('id_pengeluaran', id);
    }
    setExpenses(prev => prev.filter(e => e.id !== id));
  };

  const resetAllToDefault = () => {
    setEmployees(INITIAL_EMPLOYEES);
    setInventory(INITIAL_INVENTORY);
    setPackages(INITIAL_PACKAGES);
    setRecipes(INITIAL_RECIPES);
    setOrders(INITIAL_ORDERS);
    loadSeedOrders()
      .then((seed) => setOrders((prev) => mergeMissingOrders(prev, seed)))
      .catch(() => { /* seed opsional */ });
    setExpenses(INITIAL_EXPENSES);
    localStorage.removeItem('wf_employees');
    localStorage.removeItem('wf_inventory');
    localStorage.removeItem('wf_packages');
    localStorage.removeItem('wf_recipes');
    localStorage.removeItem('wf_orders');
    localStorage.removeItem('wf_expenses');
    localStorage.removeItem('wf_last_saved');
    localStorage.removeItem('wf_pos_draft');
    setStorageStatus({
      lastSavedAt: new Date(),
      isSaving: false,
      totalSavedRecords: INITIAL_EMPLOYEES.length + INITIAL_INVENTORY.length + INITIAL_PACKAGES.length + INITIAL_RECIPES.length + INITIAL_ORDERS.length + INITIAL_EXPENSES.length
    });
  };

  // Fungsi Autentikasi Supabase
  const login = async (identifier: string, password: string): Promise<{ success: boolean; error?: string }> => {
    const trimmed = identifier.trim();
    if (!trimmed) {
      return { success: false, error: 'Email atau Username wajib diisi.' };
    }
    if (!password) {
      return { success: false, error: 'Password wajib diisi.' };
    }

    if (!isSupabaseConfigured() || !supabase) {
      return {
        success: false,
        error: 'Koneksi Supabase belum terkonfigurasi. Pastikan variabel NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY telah diisi dengan benar di file .env.local untuk menggunakan autentikasi Supabase.',
      };
    }

    const email = trimmed;
    if (!email.includes('@')) {
      return {
        success: false,
        error: 'Supabase Authentication membutuhkan alamat email terdaftar (contoh: admin@rslaundry.com). Masukkan format email yang valid.',
      };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        let msg = error.message;
        if (msg === 'Invalid login credentials') {
          msg = 'Email atau password salah. Silakan periksa kembali kredensial Anda.';
        }
        return { success: false, error: msg };
      }

      if (data.session && data.user) {
        setSession(data.session);
        setUser(data.user);
        setIsAuthenticated(true);
        return { success: true };
      }

      return { success: false, error: 'Gagal mendapatkan sesi login dari server Supabase.' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Terjadi kesalahan sistem saat menghubungi Supabase.' };
    }
  };

  const signUp = async (identifier: string, password: string): Promise<{ success: boolean; error?: string; message?: string }> => {
    const trimmed = identifier.trim();
    if (!trimmed) {
      return { success: false, error: 'Email atau Username wajib diisi.' };
    }
    if (!password || password.length < 6) {
      return { success: false, error: 'Password minimal 6 karakter.' };
    }

    if (!isSupabaseConfigured() || !supabase) {
      return {
        success: false,
        error: 'Koneksi Supabase belum aktif di .env.local.',
      };
    }

    if (!trimmed.includes('@')) {
      return {
        success: false,
        error: 'Format email tidak valid. Masukkan alamat email untuk mendaftar akun di Supabase (contoh: admin@rslaundry.com).',
      };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmed,
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data.user) {
        if (data.session) {
          setSession(data.session);
          setUser(data.user);
          setIsAuthenticated(true);
          return { success: true, message: 'Pendaftaran berhasil dan Anda telah otomatis masuk!' };
        } else {
          return {
            success: true,
            message: 'Pendaftaran akun berhasil! Silakan periksa email ' + trimmed + ' untuk verifikasi akun Anda.',
          };
        }
      }

      return { success: false, error: 'Pendaftaran tidak mengembalikan data pengguna.' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Terjadi kesalahan saat pendaftaran akun.' };
    }
  };

  const logout = async (): Promise<void> => {
    try {
      if (isSupabaseConfigured() && supabase) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.error('Error saat logout:', err);
    } finally {
      setSession(null);
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        employees,
        inventory,
        packages,
        recipes,
        orders,
        expenses,
        usingSupabase,
        storageStatus,
        user,
        session,
        isAuthenticated,
        authLoading,
        login,
        signUp,
        logout,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        addServicePackage,
        updateServicePackage,
        deleteServicePackage,
        addRecipe,
        deleteRecipe,
        addOrder,
        updateOrder,
        updateOrderStatus,
        deleteOrder,
        addExpense,
        deleteExpense,
        resetAllToDefault,
        forceSaveLocalStorage,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
