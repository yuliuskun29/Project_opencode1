'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context';
import { Order, OrderStatus } from '@/types';
import { formatRupiah, formatIndonesianDateTime } from '@/lib/utils';
import { 
  Search, 
  Filter, 
  Printer, 
  Trash2, 
  Edit3, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Phone,
  Layers,
  ChevronDown,
  Sparkles,
  MessageSquareText,
  FileText,
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { ReceiptModal } from './ReceiptModal';

export const OrdersManager: React.FC = () => {
  const { orders, updateOrderStatus, deleteOrder, updateOrder } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);
  const [searchMessage, setSearchMessage] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);

  const ITEMS_PER_PAGE = 10;

  const formatDateDMY = (isoDate: string) => {
    if (!isoDate) return 'DD-MM-YYYY';
    const [year, month, day] = isoDate.split('-');
    if (!year || !month || !day) return isoDate;
    return `${day}-${month}-${year}`;
  };

  // Edit Order Modal State
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editPricePerKg, setEditPricePerKg] = useState<number>(0);
  const [editTotalAmount, setEditTotalAmount] = useState<number>(0);
  const [editNotes, setEditNotes] = useState<string>('');

  const statusOptions: { label: string; value: OrderStatus | 'ALL'; color: string }[] = [
    { label: 'Semua Status', value: 'ALL', color: 'bg-slate-100 text-slate-700' },
    { label: 'Menunggu', value: 'MENUNGGU_DIPROSES', color: 'bg-amber-100 text-amber-800' },
    { label: 'Sedang Dicuci', value: 'SEDANG_DICUCI', color: 'bg-blue-100 text-blue-800' },
    { label: 'Sedang Disetrika', value: 'SEDANG_DISETRIKA', color: 'bg-purple-100 text-purple-800' },
    { label: 'Siap Diambil', value: 'SIAP_DIAMBIL', color: 'bg-emerald-100 text-emerald-800' },
    { label: 'Selesai', value: 'SELESAI', color: 'bg-slate-200 text-slate-800' },
  ];

  const filteredOrders = orders.filter((ord) => {
    const matchesSearch = 
      ord.order_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ord.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ord.customer_phone.includes(searchTerm) ||
      (ord.notes && ord.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'ALL' || ord.status === statusFilter;
    const itemDateStr = ord.created_at.split('T')[0];
    const matchesStart = !startDate || itemDateStr >= startDate;
    const matchesEnd = !endDate || itemDateStr <= endDate;
    return matchesSearch && matchesStatus && matchesStart && matchesEnd;
  });

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedOrders = filteredOrders.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handleSearchExecute = () => {
    // Hapus efek glowing sebelumnya terlebih dahulu
    document.querySelectorAll('.highlight-glow, .highlight-glow-row').forEach((el) => {
      el.classList.remove('highlight-glow', 'highlight-glow-row');
    });

    const kw = searchTerm.trim().toLowerCase();

    if (!kw) {
      setHighlightedIds([]);
      setSearchMessage('');
      return;
    }

    // Pencarian case-insensitive pada seluruh data pesanan
    const matches = orders.filter((ord) =>
      ord.order_code.toLowerCase().includes(kw) ||
      ord.customer_name.toLowerCase().includes(kw) ||
      (ord.customer_phone || '').toLowerCase().includes(kw) ||
      (ord.notes || '').toLowerCase().includes(kw) ||
      (ord.package_name_cached || '').toLowerCase().includes(kw) ||
      (ord.fragrance_name || '').toLowerCase().includes(kw) ||
      (ord.status || '').toLowerCase().includes(kw)
    );

    if (matches.length === 0) {
      setHighlightedIds([]);
      setSearchMessage('Data tidak ditemukan');
      return;
    }

    // Reset filter agar semua data yang cocok tampil di halaman pertama
    setStatusFilter('ALL');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
    setHighlightedIds(matches.map((m) => m.id));
    setSearchMessage(`Ditemukan ${matches.length} data cocok`);

    // Smooth scroll ke elemen pertama yang cocok setelah render
    setTimeout(() => {
      const firstMatch = document.querySelector('.highlight-glow-row, .highlight-glow');
      if (firstMatch) {
        firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);
  };

  const handleOpenEdit = (ord: Order) => {
    setEditingOrder(ord);
    setEditPricePerKg(ord.price_per_kg_applied);
    setEditTotalAmount(ord.total_amount);
    setEditNotes(ord.notes || '');
  };

  const handleSaveEdit = async () => {
    if (!editingOrder) return;
    await updateOrder(editingOrder.id, {
      price_per_kg_applied: editPricePerKg,
      total_amount: editTotalAmount,
      notes: editNotes,
    });
    setEditingOrder(null);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Layers className="text-blue-600" size={28} />
            Daftar Pesanan & Status Pengerjaan
          </h2>
          <p className="text-sm text-slate-500">
            Pantau jadwal masuk, estimasi pesanan selesai, update tahapan cuci/setrika, dan edit harga langsung pada pesanan.
          </p>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80 flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Cari kode order, nama, no HP..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                  if (!e.target.value.trim()) {
                    setHighlightedIds([]);
                    setSearchMessage('');
                    document.querySelectorAll('.highlight-glow, .highlight-glow-row').forEach((el) => {
                      el.classList.remove('highlight-glow', 'highlight-glow-row');
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearchExecute();
                  }
                }}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
              />
            </div>
            <button
              type="button"
              onClick={handleSearchExecute}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
            >
              Cari
            </button>
          </div>

          {/* Status Pills */}
          <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
            {statusOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setStatusFilter(opt.value);
                  setCurrentPage(1);
                }}
                className={`text-xs px-3 py-1.5 rounded-xl font-bold transition-all ${
                  statusFilter === opt.value
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Filter (di bawah search bar) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <Calendar size={14} className="text-blue-600" />
            Custom Date:
          </span>

          <div className="relative">
            <div className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5 min-w-[112px] justify-between pointer-events-none">
              <span>{formatDateDMY(startDate)}</span>
              <Calendar size={12} className="text-slate-400" />
            </div>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
              onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
              aria-label="Tanggal Mulai (DD-MM-YYYY)"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          <span className="text-xs text-slate-400 font-bold">s/d</span>

          <div className="relative">
            <div className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5 min-w-[112px] justify-between pointer-events-none">
              <span>{formatDateDMY(endDate)}</span>
              <Calendar size={12} className="text-slate-400" />
            </div>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
              onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
              aria-label="Tanggal Akhir (DD-MM-YYYY)"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setCurrentPage(1);
              }}
              className="text-xs font-bold text-slate-500 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
            >
              Reset
            </button>
          )}

          <span className="ml-auto text-xs text-slate-400 font-medium flex items-center gap-2">
            {searchMessage && (
              <span
                className={`px-2 py-0.5 rounded-full font-bold ${
                  highlightedIds.length > 0
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {searchMessage}
              </span>
            )}
            {filteredOrders.length} pesanan ditemukan
          </span>
        </div>
      </div>

      {/* Tabel Pesanan */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">No. Order & Pelanggan</th>
                <th className="py-3 px-4">Layanan & Timbangan</th>
                <th className="py-3 px-4">Aroma & Pita Label</th>
                <th className="py-3 px-4">Jadwal Masuk & Estimasi Selesai</th>
                <th className="py-3 px-4">Total & Bayar</th>
                <th className="py-3 px-4">Status Cucian</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Tidak ada pesanan laundry yang cocok dengan kriteria.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((ord) => {
                  const isDone = ord.status === 'SELESAI';
                  const isOverdue = new Date(ord.estimated_completion_at).getTime() < Date.now() && !isDone;

                  return (
                    <tr
                      key={ord.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        highlightedIds.includes(ord.id) ? 'highlight-glow highlight-glow-row' : ''
                      }`}
                    >
                      {/* Pelanggan */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{ord.order_code}</span>
                        <span className="text-slate-800 font-semibold">{ord.customer_name}</span>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Phone size={11} /> {ord.customer_phone}
                        </div>
                      </td>

                      {/* Layanan & Berat */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-blue-700 block">{ord.package_name_cached}</span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Timbangan: <span className="font-semibold text-slate-700">{ord.raw_weight_kg} kg</span> ➔ Ditagih:{' '}
                          <span className="font-bold text-blue-800">{ord.billed_weight_kg} kg</span>
                        </div>
                      </td>

                      {/* Operasional & Catatan Khusus */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="flex flex-wrap gap-1 mb-1.5">
                          <span className="inline-block bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded text-[11px] font-semibold">
                            🌸 {ord.fragrance_name}
                          </span>
                          <span className="inline-block bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded text-[10px] font-mono">
                            🏷️ {ord.label_color_code}
                          </span>
                        </div>

                        {/* FITUR TAMPILAN NOTES / CATATAN KHUSUS PELANGGAN */}
                        {ord.notes ? (
                          <div className="bg-amber-50/80 border border-amber-200/90 rounded-lg p-2 text-[11px] text-amber-900 shadow-xs">
                            <div className="flex items-center gap-1 font-bold text-[10px] uppercase tracking-wider text-amber-800 mb-0.5">
                              <MessageSquareText size={12} className="text-amber-600 shrink-0" />
                              <span>Catatan Pelanggan:</span>
                            </div>
                            <p className="font-medium text-slate-800 italic leading-snug">
                              &ldquo;{ord.notes}&rdquo;
                            </p>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">
                            - Tidak ada catatan khusus -
                          </span>
                        )}
                      </td>

                      {/* Timeline */}
                      <td className="py-3 px-4">
                        <div className="text-[11px]">
                          <span className="text-slate-400">Masuk: </span>
                          <span className="font-medium text-slate-700">{formatIndonesianDateTime(ord.created_at)}</span>
                        </div>
                        <div className="text-[11px] mt-1">
                          <span className="text-slate-400">Estimasi: </span>
                          <span className={`font-bold ${isOverdue ? 'text-red-600 flex items-center gap-1' : 'text-slate-800'}`}>
                            {formatIndonesianDateTime(ord.estimated_completion_at)}
                            {isOverdue && <span className="text-[9px] bg-red-100 text-red-700 px-1 rounded">Terlambat</span>}
                          </span>
                        </div>
                      </td>

                      {/* Finansial */}
                      <td className="py-3 px-4">
                        <div className="font-black text-slate-900 text-sm">
                          {formatRupiah(ord.total_amount)}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            ord.payment_status === 'LUNAS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {ord.payment_status}
                          </span>
                          <span className="text-[10px] text-slate-400">({ord.payment_method})</span>
                        </div>
                      </td>

                      {/* Status Dropdown */}
                      <td className="py-3 px-4">
                        <select
                          value={ord.status}
                          onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                          className={`text-xs font-bold px-2.5 py-1.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer ${
                            ord.status === 'SELESAI'
                              ? 'bg-slate-100 text-slate-700 border-slate-300'
                              : ord.status === 'SIAP_DIAMBIL'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : ord.status === 'SEDANG_DISETRIKA'
                              ? 'bg-purple-50 text-purple-800 border-purple-300'
                              : ord.status === 'SEDANG_DICUCI'
                              ? 'bg-blue-50 text-blue-800 border-blue-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          <option value="MENUNGGU_DIPROSES">⏳ Menunggu Diproses</option>
                          <option value="SEDANG_DICUCI">🫧 Sedang Dicuci Mesin</option>
                          <option value="SEDANG_DISETRIKA">♨️ Sedang Disetrika Uap</option>
                          <option value="SIAP_DIAMBIL">✨ Siap Diambil</option>
                          <option value="SELESAI">✅ Selesai</option>
                          <option value="DIBATALKAN">❌ Dibatalkan</option>
                        </select>
                      </td>

                      {/* Aksi */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Cetak Struk */}
                          <button
                            title="Cetak Struk Nota"
                            onClick={() => setSelectedReceiptOrder(ord)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Printer size={16} />
                          </button>

                          {/* Edit Harga Langsung (Order Price Editor) */}
                          <button
                            title="Edit Harga Langsung pada Pesanan"
                            onClick={() => handleOpenEdit(ord)}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <Edit3 size={16} />
                          </button>

                          {/* Hapus */}
                          <button
                            title="Hapus Order"
                            onClick={() => {
                              if (confirm(`Yakin ingin membatalkan/menghapus order ${ord.order_code}?`)) {
                                deleteOrder(ord.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (Maksimal 10 pesanan per halaman) */}
        {filteredOrders.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/70 text-xs">
            <span className="text-slate-500 font-medium">
              Menampilkan <strong className="text-slate-800">{startIndex + 1}</strong>–
              <strong className="text-slate-800">{Math.min(startIndex + ITEMS_PER_PAGE, filteredOrders.length)}</strong> dari{' '}
              <strong className="text-slate-800">{filteredOrders.length}</strong> pesanan
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold flex items-center gap-1 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={14} /> Sebelumnya
              </button>

              <span className="text-slate-600 font-bold px-2">
                Halaman {safePage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold flex items-center gap-1 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Selanjutnya <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Edit Harga Langsung Pesanan (Order Price Editor) */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Edit3 size={18} className="text-blue-600" />
              Edit Harga Langsung pada Pesanan
            </h3>
            <p className="text-xs text-slate-500">
              Ubah harga khusus untuk pelanggan <span className="font-semibold text-slate-800">{editingOrder.customer_name}</span> ({editingOrder.order_code}).
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Harga Diterapkan per Kg
                </label>
                <input
                  type="number"
                  value={editPricePerKg}
                  onChange={(e) => {
                    const price = Number(e.target.value);
                    setEditPricePerKg(price);
                    setEditTotalAmount(price * editingOrder.billed_weight_kg);
                  }}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Total Tagihan Akhir
                </label>
                <input
                  type="number"
                  value={editTotalAmount}
                  onChange={(e) => setEditTotalAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 text-blue-700 text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan / Pesan Khusus Pelanggan
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Catatan khusus pakaian pelanggan..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cetak Struk */}
      <ReceiptModal
        order={selectedReceiptOrder}
        onClose={() => setSelectedReceiptOrder(null)}
      />
    </div>
  );
};
