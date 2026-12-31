'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '@/lib/context';
import { formatRupiah, formatNumber } from '@/lib/utils';
import { 
  TrendingUp, 
  Layers, 
  Clock, 
  Boxes, 
  Receipt, 
  ArrowRight,
  Search,
  ChevronDown,
  Calendar,
  Settings,
  X,
  Filter,
  WashingMachine,
  Shirt,
  Droplets,
  Wind,
  Sparkles,
  Zap,
  Banknote,
  QrCode,
  Landmark,
  HandCoins,
  Wallet,
  Smartphone,
  CreditCard,
  Bubbles
} from 'lucide-react';
import { TabType } from './Sidebar';

interface DashboardViewProps {
  setCurrentTab: (tab: TabType) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ setCurrentTab }) => {
  const { orders, inventory, employees, usingSupabase, user } = useApp();
  const isAdmin =
    String(
      user?.user_metadata?.role || user?.app_metadata?.role || user?.role || ''
    ).toUpperCase() === 'ADMIN';

  // Nominal hanya terlihat oleh admin; selain admin disamarkan
  const displayAmount = (value: number) => (isAdmin ? formatRupiah(value) : '***********');

  const [searchQuery, setSearchQuery] = useState('');
  const [breakdownTab, setBreakdownTab] = useState<'category' | 'payment'>('category');
  
  // Custom Date Range State (Stored in YYYY-MM-DD internally, displayed as DD-MM-YYYY)
  const [dateMode, setDateMode] = useState<'all' | '7' | '30' | 'custom'>('30');
  const [startDateInput, setStartDateInput] = useState(''); // DD-MM-YYYY string
  const [endDateInput, setEndDateInput] = useState('');     // DD-MM-YYYY string
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [highlightedOrderIds, setHighlightedOrderIds] = useState<string[]>([]);
  const [searchExecuted, setSearchExecuted] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');

  const searchRef = useRef<HTMLDivElement>(null);
  const dateDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(e.target as Node)) {
        setIsDateDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Helper to convert DD-MM-YYYY to YYYY-MM-DD
  const parseDDMMYYYYtoYYYYMMDD = (dateStr: string) => {
    if (!dateStr || !dateStr.includes('-')) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return '';
    const [d, m, y] = parts;
    if (!d || !m || !y || y.length !== 4) return '';
    return `${y}-${m}-${d}`;
  };

  // Helper to convert YYYY-MM-DD to DD-MM-YYYY
  const parseYYYYMMDDtoDDMMYYYY = (dateStr: string) => {
    if (!dateStr || !dateStr.includes('-')) return '';
    const [y, m, d] = dateStr.split('-');
    if (!y || !m || !d) return dateStr;
    return `${d}-${m}-${y}`;
  };

  const parsedStartDate = parseDDMMYYYYtoYYYYMMDD(startDateInput);
  const parsedEndDate = parseDDMMYYYYtoYYYYMMDD(endDateInput);

  // Filter orders by date range / custom date
  const now = new Date();
  const filteredByDateOrders = orders.filter(o => {
    const orderDateStr = o.created_at;
    if (!orderDateStr) return true;
    const orderDate = new Date(orderDateStr);

    if (dateMode === 'all') return true;
    if (dateMode === '7') {
      const diffDays = (now.getTime() - orderDate.getTime()) / (1000 * 3600 * 24);
      return diffDays <= 7;
    }
    if (dateMode === '30') {
      const diffDays = (now.getTime() - orderDate.getTime()) / (1000 * 3600 * 24);
      return diffDays <= 30;
    }
    if (dateMode === 'custom') {
      if (parsedStartDate && orderDate < new Date(parsedStartDate)) return false;
      if (parsedEndDate) {
        const endDateTime = new Date(parsedEndDate);
        endDateTime.setHours(23, 59, 59, 999);
        if (orderDate > endDateTime) return false;
      }
      return true;
    }
    return true;
  });

  const totalOmzet = filteredByDateOrders.reduce((sum, o) => sum + o.total_amount, 0);
  const totalKg = filteredByDateOrders.reduce((sum, o) => sum + o.billed_weight_kg, 0);
  const activeOrders = filteredByDateOrders.filter(o => o.status !== 'SELESAI' && o.status !== 'DIBATALKAN');
  const avgOrderValue = filteredByDateOrders.length > 0 ? totalOmzet / filteredByDateOrders.length : 0;
  const lowStockItems = inventory.filter(i => i.stock_qty <= 200);

  // Warna (hex) untuk kategori berdasarkan kata kunci pada label (tidak peka huruf besar/kecil)
  const getCategoryColor = (label: string): string => {
    const upper = label.toUpperCase();
    if (upper.includes('EXPRESS')) return '#06b6d4'; // cyan-500
    if (upper.includes('REGULER')) return '#3b82f6'; // blue-500
    if (upper.includes('KILAT')) return '#f43f5e'; // rose-500
    if (upper.includes('SANTAI')) return '#10b981'; // emerald-500
    return '#64748b'; // slate-500
  };

  // Kategori Pendapatan (dikelompokkan dari data pesanan yang difilter)
  const categoryBreakdown = (() => {
    const groups = new Map<string, number>();
    filteredByDateOrders.forEach((o) => {
      const key = o.service_speed || o.package_name_cached || 'Lainnya';
      groups.set(key, (groups.get(key) || 0) + o.total_amount);
    });
    return Array.from(groups.entries())
      .map(([label, amount]) => ({
        label,
        val: displayAmount(amount),
        pct: totalOmzet > 0 ? Math.round((amount / totalOmzet) * 100) : 0,
        color: getCategoryColor(label),
      }));
  })();

  // Rincian Metode Pembayaran (dari data pesanan yang difilter)
  const paymentBreakdown = (['TUNAI', 'QRIS', 'TRANSFER'] as const).map((method) => {
    const methodTotal = filteredByDateOrders
      .filter((o) => o.payment_method === method)
      .reduce((sum, o) => sum + o.total_amount, 0);
    return {
      label: method,
      val: displayAmount(methodTotal),
      pct: totalOmzet > 0 ? Math.round((methodTotal / totalOmzet) * 100) : 0,
      color: method === 'TUNAI' ? '#10b981' : method === 'QRIS' ? '#06b6d4' : '#3b82f6',
    };
  });

  // Breakdown yang sedang ditampilkan berdasarkan tab aktif
  const currentBreakdown = breakdownTab === 'category' ? categoryBreakdown : paymentBreakdown;

  // Ikon yang relevan untuk tiap kategori layanan
  const renderBreakdownIcon = (label: string) => {
    const upper = label.toUpperCase();
    if (upper.includes('EXPRESS') || upper.includes('KILAT')) return <Zap size={13} />;
    if (upper.includes('REGULER')) return <WashingMachine size={13} />;
    if (upper.includes('SANTAI')) return <Clock size={13} />;
    return <Sparkles size={13} />;
  };

  // Ikon metode pembayaran dengan aksen laundry:
  // TUNAI = bayar di kasir laundry, QRIS = scan di outlet, TRANSFER = transfer bank
  const renderPaymentIcon = (label: string) => {
    const upper = label.toUpperCase();
    const main = upper.includes('TUNAI')
      ? <HandCoins size={14} />
      : upper.includes('QRIS')
        ? <QrCode size={14} />
        : upper.includes('TRANSFER')
          ? <Landmark size={14} />
          : <Banknote size={14} />;
    const accent = upper.includes('TUNAI')
      ? <Shirt size={8} />
      : upper.includes('QRIS')
        ? <WashingMachine size={8} />
        : upper.includes('TRANSFER')
          ? <Sparkles size={8} />
          : <Droplets size={8} />;
    return (
      <span className="relative flex items-center justify-center w-full h-full">
        {main}
        <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm">
          {accent}
        </span>
      </span>
    );
  };

  // Data tren pendapatan harian untuk line chart
  const revenueTrend = (() => {
    const byDay = new Map<string, number>();
    filteredByDateOrders.forEach((o) => {
      const d = o.created_at ? new Date(o.created_at) : null;
      if (!d || isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      byDay.set(key, (byDay.get(key) || 0) + o.total_amount);
    });
    const entries = Array.from(byDay.entries()).sort(([a], [b]) => a.localeCompare(b));
    // Batasi maksimal 14 titik (diambil merata jika data lebih banyak)
    const sampled = entries.length > 14
      ? Array.from({ length: 14 }, (_, i) => entries[Math.round((i * (entries.length - 1)) / 13)])
      : entries;
    return sampled.map(([key, value]) => {
      const [, m, d] = key.split('-');
      return { label: `${d}/${m}`, value };
    });
  })();

  const revenueChart = (() => {
    const W = 300;
    const H = 100;
    const padX = 6;
    const padTop = 8;
    const padBottom = 10;
    const max = Math.max(...revenueTrend.map((p) => p.value), 0);
    if (revenueTrend.length === 0) {
      return { area: '', points: '', dots: [] as Array<{ x: number; y: number }> };
    }
    const stepX = revenueTrend.length > 1 ? (W - padX * 2) / (revenueTrend.length - 1) : 0;
    const dots = revenueTrend.map((p, i) => {
      const x = revenueTrend.length > 1 ? padX + i * stepX : W / 2;
      const ratio = max > 0 ? p.value / max : 0;
      const y = H - padBottom - ratio * (H - padTop - padBottom);
      return { x, y };
    });
    const points = dots.map((d) => `${d.x.toFixed(1)},${d.y.toFixed(1)}`).join(' ');
    const baseY = (H - padBottom).toFixed(1);
    const area = `${dots[0].x.toFixed(1)},${baseY} ${points} ${dots[dots.length - 1].x.toFixed(1)},${baseY}`;
    return { area, points, dots };
  })();

  // Data Income Dynamics: dinamika pendapatan per hari (Senin - Minggu)
  const incomeChart = (() => {
    const dayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    const jsDayToIndex = [6, 0, 1, 2, 3, 4, 5]; // getDay(): 0 = Minggu
    const totals = new Array(7).fill(0);
    filteredByDateOrders.forEach((o) => {
      const d = o.created_at ? new Date(o.created_at) : null;
      if (!d || isNaN(d.getTime())) return;
      totals[jsDayToIndex[d.getDay()]] += o.total_amount;
    });

    const W = 280;
    const H = 110;
    const padX = 8;
    const padTop = 12;
    const padBottom = 6;
    const max = Math.max(...totals, 0);
    const positive = totals.filter((v) => v > 0);
    const minPositive = positive.length > 0 ? Math.min(...positive) : 0;
    const slot = (W - padX * 2) / 7;
    const barW = slot * 0.5;
    const baseY = H - padBottom;

    const bars = dayLabels.map((day, i) => {
      const value = totals[i];
      const ratio = max > 0 ? value / max : 0;
      const barH = max > 0 ? Math.max(3, ratio * (baseY - padTop)) : 3;
      const x = padX + i * slot + (slot - barW) / 2;
      const y = baseY - barH;
      return {
        day,
        x,
        y,
        barW,
        barH,
        cx: x + barW / 2,
        isMax: max > 0 && value === max,
        isMin: positive.length > 0 && value === minPositive && value < max,
      };
    });

    const linePoints = bars.map((b) => `${b.cx.toFixed(1)},${b.y.toFixed(1)}`).join(' ');
    return { bars, linePoints, W, H, baseY };
  })();

  // Data Stacked Bar / Column Chart: jumlah pesanan per hari ditumpuk berdasarkan status
  const stackedOrders = (() => {
    const categories = [
      { label: 'Diproses', color: '#3b82f6', statuses: ['MENUNGGU_DIPROSES', 'SEDANG_DICUCI', 'SEDANG_DISETRIKA'] },
      { label: 'Siap Diambil', color: '#f59e0b', statuses: ['SIAP_DIAMBIL'] },
      { label: 'Selesai', color: '#10b981', statuses: ['SELESAI'] },
      { label: 'Dibatalkan', color: '#f43f5e', statuses: ['DIBATALKAN'] },
    ];

    const byDay = new Map<string, number[]>();
    filteredByDateOrders.forEach((o) => {
      const d = o.created_at ? new Date(o.created_at) : null;
      if (!d || isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!byDay.has(key)) byDay.set(key, [0, 0, 0, 0]);
      const counts = byDay.get(key)!;
      const idx = categories.findIndex((c) => c.statuses.includes(o.status));
      counts[idx >= 0 ? idx : 0] += 1;
    });

    const entries = Array.from(byDay.entries()).sort(([a], [b]) => a.localeCompare(b));
    const maxBuckets = 12;
    const buckets = entries.length > maxBuckets
      ? Array.from({ length: maxBuckets }, (_, i) => {
          const start = Math.floor((i * entries.length) / maxBuckets);
          const end = Math.floor(((i + 1) * entries.length) / maxBuckets);
          const slice = entries.slice(start, Math.max(end, start + 1));
          const totals = [0, 0, 0, 0];
          slice.forEach(([, c]) => c.forEach((v, j) => { totals[j] += v; }));
          return { startKey: slice[0][0], endKey: slice[slice.length - 1][0], totals };
        })
      : entries.map(([key, counts]) => ({ startKey: key, endKey: key, totals: counts }));

    const W = 300;
    const H = 100;
    const padX = 4;
    const padTop = 8;
    const padBottom = 4;
    const gap = 2;
    const chartH = H - padTop - padBottom;
    const baseY = H - padBottom;
    const maxTotal = Math.max(...buckets.map((b) => b.totals.reduce((s, v) => s + v, 0)), 0);
    const n = buckets.length;
    const colW = n > 0 ? (W - padX * 2 - gap * (n - 1)) / n : 0;

    const columns = buckets.map((b, i) => {
      const x = padX + i * (colW + gap);
      let acc = 0;
      const segments = categories.map((c, j) => {
        const count = b.totals[j];
        const h = maxTotal > 0 ? (count / maxTotal) * chartH : 0;
        const y = baseY - acc - h;
        acc += h;
        return { x, y, w: colW, h, color: c.color };
      }).filter((s) => s.h > 0);
      return { x, segments };
    });

    const fmt = (key: string) => {
      const [, m, d] = key.split('-');
      return `${d}/${m}`;
    };
    const labels = buckets.length > 0
      ? {
          first: fmt(buckets[0].startKey),
          middle: buckets.length > 2 ? fmt(buckets[Math.floor(buckets.length / 2)].startKey) : '',
          last: fmt(buckets[buckets.length - 1].endKey),
        }
      : { first: '-', middle: '', last: '' };

    return { columns, categories, W, H, baseY, labels };
  })();

  // Search results
  const searchResults = orders.filter(o => 
    searchQuery.trim() !== '' && (
      o.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.order_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.customer_phone || '').toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  // Hapus nol di depan pada bagian tanggal/bulan (mis. 01-11-2026 -> 1-11-2026)
  const formatDisplayDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const [d, m, y] = parts;
    const clean = (v: string) => v.replace(/^0+(?=\d)/, '');
    return `${clean(d)}-${clean(m)}-${y}`;
  };

  const getDateLabel = () => {
    if (dateMode === 'all') return 'Semua Waktu';
    if (dateMode === '7') return '7 Hari Terakhir';
    if (dateMode === '30') return '30 Hari Terakhir';
    if (dateMode === 'custom') {
      const start = startDateInput ? formatDisplayDate(startDateInput) : '';
      const end = endDateInput ? formatDisplayDate(endDateInput) : '';
      if (start && end) return `${start} sampai ${end}`;
      if (start) return `Dari ${start}`;
      if (end) return `Sampai ${end}`;
      return 'Custom Date (DD-MM-YYYY)';
    }
    return 'Custom Date';
  };

  const handleDashboardSearch = () => {
    // Hapus efek glowing sebelumnya terlebih dahulu
    document.querySelectorAll('.highlight-glow').forEach((el) => {
      el.classList.remove('highlight-glow');
    });

    const kw = searchQuery.trim().toLowerCase();

    if (!kw) {
      setHighlightedOrderIds([]);
      setSearchExecuted(false);
      setSearchMessage('');
      return;
    }

    // Pencarian case-insensitive pada data pesanan
    const matches = orders.filter((o) =>
      o.order_code.toLowerCase().includes(kw) ||
      o.customer_name.toLowerCase().includes(kw) ||
      (o.customer_phone || '').toLowerCase().includes(kw) ||
      (o.notes || '').toLowerCase().includes(kw) ||
      (o.package_name_cached || '').toLowerCase().includes(kw) ||
      (o.fragrance_name || '').toLowerCase().includes(kw) ||
      (o.status || '').toLowerCase().includes(kw)
    );

    setSearchExecuted(true);
    setIsSearchFocused(false);

    if (matches.length === 0) {
      setHighlightedOrderIds([]);
      setSearchMessage('Data tidak ditemukan');
      return;
    }

    setHighlightedOrderIds(matches.map((m) => m.id));
    setSearchMessage(`Ditemukan ${matches.length} data cocok`);

    // Smooth scroll ke elemen pertama yang cocok setelah render
    setTimeout(() => {
      const firstEl = document.querySelector('.highlight-glow');
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-2 bg-white min-h-screen">

      {/* Search & Filter Row */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm relative">
        {/* Functional Search Bar */}
        <div className="flex items-center gap-2 flex-1 max-w-md relative" ref={searchRef}>
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari pesanan, nama pelanggan, atau no HP..."
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (!val.trim()) {
                  setHighlightedOrderIds([]);
                  setSearchExecuted(false);
                  setSearchMessage('');
                  document.querySelectorAll('.highlight-glow').forEach((el) => {
                    el.classList.remove('highlight-glow');
                  });
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleDashboardSearch();
                }
              }}
              onFocus={() => setIsSearchFocused(true)}
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-xl text-xs font-medium text-black focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
            {searchQuery && (
              <button 
                onClick={() => {
                  setSearchQuery('');
                  setHighlightedOrderIds([]);
                  setSearchExecuted(false);
                  setSearchMessage('');
                  document.querySelectorAll('.highlight-glow').forEach((el) => {
                    el.classList.remove('highlight-glow');
                  });
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleDashboardSearch}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all shrink-0"
          >
            Cari
          </button>

          {/* Search Dropdown Results Popup */}
          {isSearchFocused && searchQuery.trim() !== '' && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 max-h-80 overflow-y-auto p-2 space-y-1">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Hasil Pencarian ({searchResults.length})
              </div>
              {searchResults.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  Tidak ada pesanan ditemukan untuk &quot;{searchQuery}&quot;
                </div>
              ) : (
                searchResults.map((ord) => (
                  <div
                    key={ord.id}
                    onClick={() => {
                      setCurrentTab('orders');
                      setIsSearchFocused(false);
                    }}
                    className="p-2.5 hover:bg-slate-50 rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-slate-100"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">{ord.customer_name}</span>
                        <span className="text-[10px] font-mono text-blue-600">({ord.order_code})</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {ord.package_name_cached} • {ord.billed_weight_kg} Kg
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-xs text-slate-900 block">{displayAmount(ord.total_amount)}</span>
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                        {ord.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Custom Date Picker & Filter */}
        <div className="flex items-center gap-2.5 relative" ref={dateDropdownRef}>
          <div className="relative">
            <button
              onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-colors shadow-sm"
            >
              <Calendar size={15} className="text-blue-600" />
              <span>{getDateLabel()}</span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>

            {/* Custom Date Dropdown Modal */}
            {isDateDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Filter size={14} className="text-blue-600" /> Atur Rentang Tanggal (DD-MM-YYYY)
                  </span>
                  <button 
                    onClick={() => setIsDateDropdownOpen(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Preset buttons */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => { setDateMode('7'); setIsDateDropdownOpen(false); }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${dateMode === '7' ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  >
                    7 Hari Terakhir
                  </button>
                  <button
                    onClick={() => { setDateMode('30'); setIsDateDropdownOpen(false); }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${dateMode === '30' ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  >
                    30 Hari Terakhir
                  </button>
                  <button
                    onClick={() => { setDateMode('all'); setIsDateDropdownOpen(false); }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${dateMode === 'all' ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  >
                    Semua Waktu
                  </button>
                  <button
                    onClick={() => setDateMode('custom')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${dateMode === 'custom' ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  >
                    Custom Tanggal
                  </button>
                </div>

                {/* Custom Date Inputs (DD-MM-YYYY format) */}
                {dateMode === 'custom' && (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">Dari Tanggal (DD-MM-YYYY):</label>
                      <input
                        type="text"
                        placeholder="DD-MM-YYYY (contoh: 01-10-2026)"
                        value={startDateInput}
                        onChange={(e) => setStartDateInput(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">Sampai Tanggal (DD-MM-YYYY):</label>
                      <input
                        type="text"
                        placeholder="DD-MM-YYYY (contoh: 31-10-2026)"
                        value={endDateInput}
                        onChange={(e) => setEndDateInput(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono"
                      />
                    </div>
                    <button
                      onClick={() => setIsDateDropdownOpen(false)}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-md shadow-blue-500/20 transition-all"
                    >
                      Terapkan Filter Tanggal
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button 
            onClick={() => setCurrentTab('reports')}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-colors shadow-sm"
          >
            <Settings size={14} className="text-slate-400" />
            <span>Laporan</span>
          </button>
        </div>
      </div>

      {/* Search Results Section with Glowing Highlight */}
      {searchExecuted && searchQuery.trim() !== '' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
              <Search size={16} className="text-blue-600" /> Hasil Pencarian: &ldquo;{searchQuery}&rdquo;
            </h3>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full ${
                highlightedOrderIds.length > 0
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {searchMessage}
            </span>
          </div>

          {highlightedOrderIds.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center text-xs font-semibold text-slate-500">
              Data tidak ditemukan untuk kata kunci &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {orders
                .filter((o) => highlightedOrderIds.includes(o.id))
                .map((ord) => (
                  <div
                    key={ord.id}
                    onClick={() => setCurrentTab('orders')}
                    className="highlight-glow bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-900">{ord.customer_name}</span>
                        <span className="text-[10px] font-mono text-blue-600">({ord.order_code})</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {ord.package_name_cached} • {ord.billed_weight_kg} Kg
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                        No. HP: {ord.customer_phone}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-black text-xs text-slate-900 block">
                        {displayAmount(ord.total_amount)}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                        {ord.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 1: REVENUE (PENDAPATAN) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
            <span className="text-blue-600 font-bold">Rp</span> Pendapatan ({getDateLabel()})
          </h3>
          <button 
            onClick={() => setCurrentTab('reports')}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
          >
            Selengkapnya tentang pendapatan <ArrowRight size={13} />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          {/* Total Revenue Card */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Pendapatan</span>
                <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Aktif ↑</span>
              </div>
              <div className="text-3xl font-black text-slate-900 mt-2">
                {displayAmount(totalOmzet)}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Dari {filteredByDateOrders.length} pesanan tercatat
              </span>
            </div>

            {/* Revenue Line Chart */}
            <div className="mt-6 pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tren Pendapatan</span>
                <span className="text-[10px] font-semibold text-slate-400">
                  {revenueTrend.length > 0 ? `${revenueTrend.length} titik data` : 'Belum ada data'}
                </span>
              </div>
              <div className="h-32 w-full relative">
                <svg className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 300 100">
                  <defs>
                    <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[20, 40, 60, 80].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2="300"
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {revenueTrend.length > 0 && (
                    <>
                      <polygon points={revenueChart.area} fill="url(#revGradient)" />
                      <polyline
                        points={revenueChart.points}
                        fill="none"
                        stroke="#2563eb"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                      {revenueChart.dots.map((d, i) => (
                        <circle
                          key={i}
                          cx={d.x}
                          cy={d.y}
                          r="2.2"
                          fill="#ffffff"
                          stroke="#2563eb"
                          strokeWidth="2"
                          vectorEffect="non-scaling-stroke"
                        />
                      ))}
                    </>
                  )}
                </svg>
                {revenueTrend.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-slate-400">
                    Belum ada data pendapatan pada periode ini
                  </div>
                )}
              </div>
              <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-2 border-t border-slate-100 pt-2">
                {revenueTrend.length > 0 ? (
                  [0, Math.floor((revenueTrend.length - 1) / 2), revenueTrend.length - 1]
                    .filter((v, i, arr) => arr.indexOf(v) === i)
                    .map((idx) => <span key={idx}>{revenueTrend[idx].label}</span>)
                ) : (
                  <span>-</span>
                )}
              </div>
            </div>
          </div>

          {/* Total Revenue Breakdown Card */}
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-2">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <WashingMachine size={17} />
                  </span>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">Rincian Pendapatan Total</h4>
                    <span className="text-[10px] font-semibold text-slate-400">Cuci • Kering • Setrika • Lipat</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
                  <button 
                    onClick={() => setBreakdownTab('category')}
                    className={`px-3 py-1 rounded-lg transition-all ${breakdownTab === 'category' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}
                  >
                    Kategori
                  </button>
                  <button 
                    onClick={() => setBreakdownTab('payment')}
                    className={`px-3 py-1 rounded-lg transition-all ${breakdownTab === 'payment' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}
                  >
                    Metode Pembayaran
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center pt-4">
                {/* Breakdown List dengan ikon laundry */}
                <div className="md:col-span-7 flex flex-col justify-between gap-3 self-stretch">
                  {/* Ikon kontekstual (atas): proses laundry atau metode pembayaran */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(breakdownTab === 'payment'
                      ? [
                          { label: 'Tunai', icon: <Wallet size={12} />, cls: 'bg-amber-50 text-amber-600' },
                          { label: 'QRIS', icon: <Smartphone size={12} />, cls: 'bg-fuchsia-50 text-fuchsia-600' },
                          { label: 'Transfer', icon: <CreditCard size={12} />, cls: 'bg-rose-50 text-rose-600' },
                        ]
                      : [
                          { label: 'Cuci', icon: <Droplets size={12} />, cls: 'bg-teal-50 text-teal-600' },
                          { label: 'Kering', icon: <Wind size={12} />, cls: 'bg-orange-50 text-orange-600' },
                          { label: 'Setrika', icon: <Shirt size={12} />, cls: 'bg-violet-50 text-violet-600' },
                          { label: 'Wangi', icon: <Sparkles size={12} />, cls: 'bg-pink-50 text-pink-600' },
                        ]
                    ).map((step) => (
                      <span key={step.label} className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-slate-50 border border-slate-100">
                        <span className={`w-5 h-5 rounded-md flex items-center justify-center ${step.cls}`}>
                          {step.icon}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600">{step.label}</span>
                      </span>
                    ))}
                  </div>

                  {/* Daftar rincian */}
                  <div className="space-y-1 max-w-[260px]">
                    {currentBreakdown.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`${breakdownTab === 'payment' ? 'w-7 h-7' : 'w-6 h-6'} rounded-lg flex items-center justify-center shrink-0`}
                            style={{ backgroundColor: `${item.color}1A`, color: item.color }}
                          >
                            {breakdownTab === 'payment' ? renderPaymentIcon(item.label) : renderBreakdownIcon(item.label)}
                          </span>
                          <span className="font-semibold text-slate-700">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-slate-500">{item.val}</span>
                          <span className="font-bold text-slate-900 w-8 text-right">{item.pct}%</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Ringkasan cucian (bawah) */}
                  <div className="grid grid-cols-2 gap-1.5 max-w-[260px]">
                    <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-indigo-50/70 border border-indigo-100">
                      <span className="w-7 h-7 rounded-lg bg-white text-indigo-600 flex items-center justify-center shadow-sm shrink-0">
                        <WashingMachine size={15} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold text-slate-500 leading-tight">Total Cucian</div>
                        <div className="text-xs font-black text-slate-900 leading-tight truncate">{formatNumber(totalKg)} Kg</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-lime-50/70 border border-lime-100">
                      <span className="w-7 h-7 rounded-lg bg-white text-lime-600 flex items-center justify-center shadow-sm shrink-0">
                        <Shirt size={15} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold text-slate-500 leading-tight">Total Pesanan</div>
                        <div className="text-xs font-black text-slate-900 leading-tight truncate">{filteredByDateOrders.length} Pesanan</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Donut Chart */}
                <div className="md:col-span-5 flex items-center justify-center">
                  <div className="relative w-52 h-52 rounded-full flex items-center justify-center bg-slate-100 shadow-inner">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      {currentBreakdown.map((item, idx) => {
                        let start = 0;
                        for (let i = 0; i < idx; i++) start += currentBreakdown[i].pct;
                        return (
                          <path
                            key={idx}
                            strokeDasharray={`${item.pct}, ${100 - item.pct}`}
                            strokeDashoffset={-start}
                            strokeWidth="4"
                            stroke={item.color}
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                        );
                      })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <WashingMachine size={16} className="text-slate-400 mb-0.5" />
                      <span className="text-xs uppercase font-bold text-slate-400">Total</span>
                      <span className="text-lg font-black text-slate-900">
                        {currentBreakdown.reduce((sum, item) => sum + item.pct, 0)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer dekoratif laundry */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px] font-semibold text-slate-400">
              <span className="flex items-center gap-1.5">
                <Sparkles size={12} className="text-amber-400" /> Bersih, Wangi, Rapi & Tepat Waktu
              </span>
              <div className="flex items-center gap-1">
                <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center"><Bubbles size={12} /></span>
                <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center"><WashingMachine size={12} /></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: ORDERS (PESANAN) */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
            <span className="text-blue-600 font-bold">📋</span> Pesanan ({getDateLabel()})
          </h3>
          <button 
            onClick={() => setCurrentTab('orders')}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
          >
            Selengkapnya tentang pesanan <ArrowRight size={13} />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          {/* Left Column: Total Orders Line Chart */}
          <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Pesanan</span>
                <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Aktif ↑</span>
              </div>
              <div className="text-3xl font-black text-slate-900 mt-2">
                {filteredByDateOrders.length} Pesanan
              </div>
            </div>

            {/* Stacked Bar / Column Chart */}
            <div className="mt-5 pt-3">
              <div className="h-28 w-full relative">
                <svg className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" viewBox={`0 0 ${stackedOrders.W} ${stackedOrders.H}`}>
                  {[20, 45, 70, 95].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2={stackedOrders.W}
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {stackedOrders.columns.map((col, cIdx) => (
                    <g key={cIdx}>
                      {col.segments.map((seg, sIdx) => (
                        <rect
                          key={sIdx}
                          x={seg.x}
                          y={seg.y}
                          width={seg.w}
                          height={seg.h}
                          rx="1.5"
                          fill={seg.color}
                          opacity="0.9"
                        />
                      ))}
                    </g>
                  ))}
                </svg>
                {filteredByDateOrders.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-slate-400">
                    Belum ada data pesanan
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-2">
                {stackedOrders.categories.map((cat) => (
                  <span key={cat.label} className="flex items-center gap-1 text-[9px] font-bold text-slate-500">
                    <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: cat.color }} />
                    {cat.label}
                  </span>
                ))}
              </div>
              <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-2 border-t border-slate-100 pt-2">
                <span>{stackedOrders.labels.first}</span>
                {stackedOrders.labels.middle && <span>{stackedOrders.labels.middle}</span>}
                <span>{stackedOrders.labels.last}</span>
              </div>
            </div>
          </div>

          {/* Middle Column: Active Orders & Avg Order Value */}
          <div className="lg:col-span-3 space-y-3 flex flex-col justify-between">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pesanan Aktif</span>
                <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Proses</span>
              </div>
              <div className="text-3xl font-black text-blue-700 mt-3">
                {activeOrders.length}
              </div>
              <span className="text-[11px] text-slate-400 font-medium mt-1 block">Dalam antrean proses</span>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rata-rata Nilai Pesanan</span>
                <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Stabil</span>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-3">
                {displayAmount(avgOrderValue)}
              </div>
              <span className="text-[11px] text-slate-400 font-medium mt-1 block">Per transaksi</span>
            </div>
          </div>

          {/* Right Column: Income Dynamics */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h4 className="text-sm font-black text-slate-900">Income Dynamics</h4>
                <span className="text-[11px] text-slate-400 font-medium">Dinamika pendapatan per hari</span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="flex items-center gap-1 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Tertinggi
                </span>
                <span className="flex items-center gap-1 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-rose-600" /> Terendah
                </span>
              </div>
            </div>

            {/* Income Dynamics: bars + trend line */}
            <div className="pt-5 pb-1">
              <div className="h-32 w-full relative">
                <svg className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" viewBox={`0 0 ${incomeChart.W} ${incomeChart.H}`}>
                  <defs>
                    <linearGradient id="dynBar" x1="0" y1="1" x2="0" y2="0">
                      <stop offset="0%" stopColor="#2563eb" />
                      <stop offset="100%" stopColor="#22d3ee" />
                    </linearGradient>
                    <linearGradient id="dynMax" x1="0" y1="1" x2="0" y2="0">
                      <stop offset="0%" stopColor="#059669" />
                      <stop offset="100%" stopColor="#34d399" />
                    </linearGradient>
                    <linearGradient id="dynMin" x1="0" y1="1" x2="0" y2="0">
                      <stop offset="0%" stopColor="#e11d48" />
                      <stop offset="100%" stopColor="#fb7185" />
                    </linearGradient>
                  </defs>
                  {[20, 48, 76, 100].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2={incomeChart.W}
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {incomeChart.bars.map((bar, idx) => (
                    <rect
                      key={idx}
                      x={bar.x}
                      y={bar.y}
                      width={bar.barW}
                      height={bar.barH}
                      rx="4"
                      fill={bar.isMax ? 'url(#dynMax)' : bar.isMin ? 'url(#dynMin)' : 'url(#dynBar)'}
                      opacity="0.9"
                    />
                  ))}
                  <polyline
                    points={incomeChart.linePoints}
                    fill="none"
                    stroke="#1d4ed8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  {incomeChart.bars.map((bar, idx) => (
                    <circle
                      key={idx}
                      cx={bar.cx}
                      cy={bar.y}
                      r="2.4"
                      fill="#ffffff"
                      stroke="#1d4ed8"
                      strokeWidth="2"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </svg>
                {filteredByDateOrders.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-slate-400">
                    Belum ada data pendapatan pada periode ini
                  </div>
                )}
              </div>
              <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-500 mt-2 border-t border-slate-100 pt-2">
                {incomeChart.bars.map((bar) => (
                  <span key={bar.day}>{bar.day}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Button to POS */}
      <div className="pt-2">
        <button
          onClick={() => setCurrentTab('cashier')}
          className="w-full py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-2xl font-black text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
        >
          <Receipt size={18} /> Buka Mesin Kasir POS Sekarang <ArrowRight size={16} />
        </button>
      </div>

    </div>
  );
};
