'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context';
import { InventoryItem } from '@/types';
import { formatRupiah, formatNumber } from '@/lib/utils';
import {
  Boxes,
  Plus,
  Edit3,
  Trash2,
  Sparkles,
  Layers,
  Tag,
  Droplet,
  PackageCheck,
  X,
  Ruler,
  FlaskConical,
  Package2,
} from 'lucide-react';

// ─── helper: derive cost_per_unit from extra fields if not set ────────────────
function deriveExtraFields(
  category: InventoryItem['category'],
  fields: Partial<InventoryItem>
): Partial<InventoryItem> {
  // Auto-compute cost_per_unit from category purchase prices when possible
  if (category === 'PITA_LABEL') {
    const { purchase_price_per_roll, roll_length_meter } = fields;
    if (purchase_price_per_roll && roll_length_meter && roll_length_meter > 0) {
      // cost per cm = (Rp/roll) / (length_m * 100)
      fields.cost_per_unit = purchase_price_per_roll / (roll_length_meter * 100);
    }
  }
  if (category === 'PARFUM') {
    const { purchase_price_per_liter } = fields;
    if (purchase_price_per_liter && purchase_price_per_liter > 0) {
      // cost per ml = Rp/liter / 1000
      fields.cost_per_unit = purchase_price_per_liter / 1000;
    }
  }
  if (category === 'DETERJEN') {
    // cost_per_unit stays as manual Rp/pcs input
  }
  return fields;
}

export const InventoryManager: React.FC = () => {
  const { inventory, addInventoryItem, updateInventoryItem, deleteInventoryItem } = useApp();

  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // ── Core form state ──────────────────────────────────────────────────────────
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('PARFUM');
  const [unit, setUnit] = useState('ml');
  const [costPerUnit, setCostPerUnit] = useState<number | ''>('');
  const [stockQty, setStockQty] = useState<number | ''>('');

  // ── PITA_LABEL extra fields ──────────────────────────────────────────────────
  const [pitaHargaRoll, setPitaHargaRoll] = useState<number | ''>('');
  const [pitaPanjangRoll, setPitaPanjangRoll] = useState<number | ''>('');
  const [pitaPemakaianCm, setPitaPemakaianCm] = useState<number | ''>('');

  // ── PARFUM extra fields ──────────────────────────────────────────────────────
  const [parfumHargaLiter, setParfumHargaLiter] = useState<number | ''>('');
  const [parfumDosisMl, setParfumDosisMl] = useState<number | ''>('');

  // ── DETERJEN extra fields ────────────────────────────────────────────────────
  const [deterjenHargaPcs, setDeterjenHargaPcs] = useState<number | ''>('');
  const [deterjenUkuran, setDeterjenUkuran] = useState<'B' | 'S'>('B');

  // ── PLASTIK extra fields ─────────────────────────────────────────────────────
  const [plastikSize, setPlastikSize] = useState<'SEDANG' | 'BESAR'>('SEDANG');
  const [plastikHargaSedang, setPlastikHargaSedang] = useState<number | ''>('');
  const [plastikBeratSedang, setPlastikBeratSedang] = useState<number | ''>('');
  const [plastikHargaBesar, setPlastikHargaBesar] = useState<number | ''>('');
  const [plastikBeratBesar, setPlastikBeratBesar] = useState<number | ''>('');

  const categories: { key: string; label: string; icon: React.ReactNode }[] = [
    { key: 'ALL', label: 'Semua Kebutuhan', icon: <Boxes size={15} /> },
    { key: 'PARFUM', label: 'Aroma Pewangi', icon: <Droplet size={15} /> },
    { key: 'PLASTIK', label: 'Plastik Packing', icon: <PackageCheck size={15} /> },
    { key: 'PITA_LABEL', label: 'Pita Label Baju', icon: <Tag size={15} /> },
    { key: 'DETERJEN', label: 'Deterjen & Kimia', icon: <Sparkles size={15} /> },
    { key: 'LAINNYA', label: 'Lain-lain', icon: <Layers size={15} /> },
  ];

  const filteredItems = inventory.filter((item) =>
    activeCategory === 'ALL' ? true : item.category === activeCategory
  );

  // ── Reset all extra fields ───────────────────────────────────────────────────
  const resetExtras = () => {
    setPitaHargaRoll('');
    setPitaPanjangRoll('');
    setPitaPemakaianCm('');
    setParfumHargaLiter('');
    setParfumDosisMl('');
    setDeterjenHargaPcs('');
    setDeterjenUkuran('B');
    setPlastikSize('SEDANG');
    setPlastikHargaSedang('');
    setPlastikBeratSedang('');
    setPlastikHargaBesar('');
    setPlastikBeratBesar('');
  };

  const handleOpenAdd = () => {
    setEditingItemId(null);
    setItemName('');
    setCategory('PARFUM');
    setUnit('ml');
    setCostPerUnit('');
    setStockQty('');
    resetExtras();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: InventoryItem) => {
    setEditingItemId(item.id);
    setItemName(item.item_name);
    setCategory(item.category);
    setUnit(item.unit);
    setCostPerUnit(item.cost_per_unit);
    setStockQty(item.stock_qty);
    // pita
    setPitaHargaRoll(item.purchase_price_per_roll ?? '');
    setPitaPanjangRoll(item.roll_length_meter ?? '');
    setPitaPemakaianCm(item.usage_per_cut_cm ?? '');
    // parfum
    setParfumHargaLiter(item.purchase_price_per_liter ?? '');
    setParfumDosisMl(item.spray_dose_ml ?? '');
    // deterjen
    setDeterjenHargaPcs(item.purchase_price_per_pcs ?? '');
    setDeterjenUkuran(item.package_size ?? 'B');
    // plastik
    setPlastikSize(item.plastic_size ?? (item.item_name.toLowerCase().includes('besar') || item.item_name.toLowerCase().includes('jumbo') ? 'BESAR' : 'SEDANG'));
    setPlastikHargaSedang(item.purchase_price_sedang ?? '');
    setPlastikBeratSedang(item.weight_sedang_kg ?? '');
    setPlastikHargaBesar(item.purchase_price_besar ?? '');
    setPlastikBeratBesar(item.weight_besar_kg ?? '');
    setIsModalOpen(true);
  };

  // Auto-set unit suggestion when category changes
  const handleCategoryChange = (cat: InventoryItem['category']) => {
    setCategory(cat);
    if (cat === 'PARFUM') setUnit('ml');
    else if (cat === 'PLASTIK') setUnit('pcs');
    else if (cat === 'PITA_LABEL') setUnit('cm');
    else if (cat === 'DETERJEN') setUnit('pcs');
    else setUnit('pcs');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;

    // Build extra-fields payload
    let extraPayload: Partial<InventoryItem> = {};
    let computedCostPerUnit = Number(costPerUnit || 0);

    if (category === 'PITA_LABEL') {
      extraPayload = {
        purchase_price_per_roll: Number(pitaHargaRoll || 0) || undefined,
        roll_length_meter: Number(pitaPanjangRoll || 0) || undefined,
        usage_per_cut_cm: Number(pitaPemakaianCm || 0) || undefined,
      };
      // Auto-compute cost per cm
      if (pitaHargaRoll && pitaPanjangRoll && Number(pitaPanjangRoll) > 0) {
        computedCostPerUnit = Number(pitaHargaRoll) / (Number(pitaPanjangRoll) * 100);
      }
    } else if (category === 'PARFUM') {
      extraPayload = {
        purchase_price_per_liter: Number(parfumHargaLiter || 0) || undefined,
        spray_dose_ml: Number(parfumDosisMl || 0) || undefined,
      };
      // Auto-compute cost per ml
      if (parfumHargaLiter && Number(parfumHargaLiter) > 0) {
        computedCostPerUnit = Number(parfumHargaLiter) / 1000;
      }
    } else if (category === 'DETERJEN') {
      extraPayload = {
        purchase_price_per_pcs: Number(deterjenHargaPcs || 0) || undefined,
        package_size: deterjenUkuran,
      };
      if (deterjenHargaPcs && Number(deterjenHargaPcs) > 0) {
        computedCostPerUnit = Number(deterjenHargaPcs);
      }
    } else if (category === 'PLASTIK') {
      extraPayload = {
        plastic_size: plastikSize,
        purchase_price_sedang: Number(plastikHargaSedang || 0) || undefined,
        weight_sedang_kg: Number(plastikBeratSedang || 0) || undefined,
        purchase_price_besar: Number(plastikHargaBesar || 0) || undefined,
        weight_besar_kg: Number(plastikBeratBesar || 0) || undefined,
      };
      // Bila belum set cost_per_unit secara manual, bisa diambil dari harga beli jika ada
      if (!costPerUnit) {
        if (plastikSize === 'SEDANG' && plastikHargaSedang) {
          computedCostPerUnit = Number(plastikHargaSedang);
        } else if (plastikSize === 'BESAR' && plastikHargaBesar) {
          computedCostPerUnit = Number(plastikHargaBesar);
        }
      }
    }

    const payload = {
      item_name: itemName,
      category,
      unit,
      cost_per_unit: computedCostPerUnit,
      stock_qty: Number(stockQty || 0),
      ...extraPayload,
    };

    if (editingItemId) {
      await updateInventoryItem(editingItemId, payload);
    } else {
      await addInventoryItem(payload);
    }
    setIsModalOpen(false);
  };

  // ── Category badge color helper ──────────────────────────────────────────────
  const catBadgeClass = (cat: InventoryItem['category']) => {
    switch (cat) {
      case 'PARFUM': return 'bg-pink-100 text-pink-700';
      case 'PLASTIK': return 'bg-amber-100 text-amber-700';
      case 'PITA_LABEL': return 'bg-indigo-100 text-indigo-700';
      case 'DETERJEN': return 'bg-emerald-100 text-emerald-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  // ── Extra info cell rendered per category ────────────────────────────────────
  const renderExtraInfo = (item: InventoryItem) => {
    if (item.category === 'PITA_LABEL') {
      return (
        <div className="space-y-0.5 text-[10px] text-slate-500">
          {item.purchase_price_per_roll != null && (
            <div className="flex items-center gap-1">
              <Tag size={10} className="text-indigo-400" />
              <span>Rp/roll: <b className="text-slate-700">{formatRupiah(item.purchase_price_per_roll)}</b></span>
            </div>
          )}
          {item.roll_length_meter != null && (
            <div className="flex items-center gap-1">
              <Ruler size={10} className="text-indigo-400" />
              <span>Panjang: <b className="text-slate-700">{item.roll_length_meter} m</b></span>
            </div>
          )}
          {item.usage_per_cut_cm != null && (
            <div className="flex items-center gap-1">
              <Ruler size={10} className="text-indigo-400" />
              <span>Pakai/potong: <b className="text-slate-700">{item.usage_per_cut_cm} cm</b></span>
            </div>
          )}
        </div>
      );
    }
    if (item.category === 'PARFUM') {
      return (
        <div className="space-y-0.5 text-[10px] text-slate-500">
          {item.purchase_price_per_liter != null && (
            <div className="flex items-center gap-1">
              <FlaskConical size={10} className="text-pink-400" />
              <span>Rp/liter: <b className="text-slate-700">{formatRupiah(item.purchase_price_per_liter)}</b></span>
            </div>
          )}
          {item.spray_dose_ml != null && (
            <div className="flex items-center gap-1">
              <Droplet size={10} className="text-pink-400" />
              <span>Dosis semprot: <b className="text-slate-700">{item.spray_dose_ml} ml</b></span>
            </div>
          )}
        </div>
      );
    }
    if (item.category === 'DETERJEN') {
      return (
        <div className="space-y-0.5 text-[10px] text-slate-500">
          {item.purchase_price_per_pcs != null && (
            <div className="flex items-center gap-1">
              <Package2 size={10} className="text-emerald-500" />
              <span>Rp/pcs: <b className="text-slate-700">{formatRupiah(item.purchase_price_per_pcs)}</b></span>
            </div>
          )}
          {item.package_size && (
            <div className="flex items-center gap-1">
              <Package2 size={10} className="text-emerald-500" />
              <span>Ukuran: <b className={`px-1.5 py-0.5 rounded text-[9px] font-black ${item.package_size === 'B' ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'}`}>{item.package_size === 'B' ? 'Besar' : 'Sedang'}</b></span>
            </div>
          )}
        </div>
      );
    }
    if (item.category === 'PLASTIK') {
      return (
        <div className="space-y-1 text-[10px] text-slate-500">
          {/* Plastik Sedang */}
          {(item.purchase_price_sedang != null || item.weight_sedang_kg != null) && (
            <div className="p-1 bg-amber-50/70 border border-amber-200/60 rounded-md">
              <div className="font-bold text-amber-800 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                <span>Plastik Sedang:</span>
              </div>
              <div className="pl-2 space-y-0.5 mt-0.5">
                {item.purchase_price_sedang != null && (
                  <div>Harga: <b className="text-slate-800">{formatRupiah(item.purchase_price_sedang)}</b></div>
                )}
                {item.weight_sedang_kg != null && (
                  <div>Berat: <b className="text-slate-800">{item.weight_sedang_kg} Kg</b></div>
                )}
              </div>
            </div>
          )}

          {/* Plastik Besar */}
          {(item.purchase_price_besar != null || item.weight_besar_kg != null) && (
            <div className="p-1 bg-orange-50/70 border border-orange-200/60 rounded-md">
              <div className="font-bold text-orange-800 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                <span>Plastik Besar:</span>
              </div>
              <div className="pl-2 space-y-0.5 mt-0.5">
                {item.purchase_price_besar != null && (
                  <div>Harga: <b className="text-slate-800">{formatRupiah(item.purchase_price_besar)}</b></div>
                )}
                {item.weight_besar_kg != null && (
                  <div>Berat: <b className="text-slate-800">{item.weight_besar_kg} Kg</b></div>
                )}
              </div>
            </div>
          )}

          {item.purchase_price_sedang == null && item.weight_sedang_kg == null && item.purchase_price_besar == null && item.weight_besar_kg == null && (
            <span className="text-slate-400 italic">Belum ada detail ukuran</span>
          )}
        </div>
      );
    }
    return <span className="text-[10px] text-slate-400 italic">—</span>;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Boxes className="text-blue-600" size={28} />
            Bahan Laundry &amp; Lainnya
          </h2>
          <p className="text-sm text-slate-500">
            Kelola stok &amp; detail biaya: Parfum (harga/liter, dosis), Plastik (sedang &amp; besar: harga &amp; berat), Pita Label (harga/roll, panjang, pemakaian), Deterjen (harga/pcs, ukuran).
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all active:scale-[0.98]"
        >
          <Plus size={16} /> Tambah Bahan Baru
        </button>
      </div>

      {/* Tabs Kategori */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeCategory === cat.key
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            {cat.icon}
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Tabel Inventaris */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Nama Bahan / Kebutuhan</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Satuan</th>
                <th className="py-3 px-4">Biaya Modal / HPP per Unit</th>
                <th className="py-3 px-4">Detail Khusus Kategori</th>
                <th className="py-3 px-4">Sisa Stok</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Belum ada data kebutuhan bahan untuk kategori ini.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{item.item_name}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${catBadgeClass(item.category)}`}>
                        {item.category === 'PITA_LABEL' ? 'PITA' : item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-600">
                      {item.unit}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {formatRupiah(item.cost_per_unit)} / {item.unit}
                    </td>
                    <td className="py-3 px-4">
                      {renderExtraInfo(item)}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`font-black ${item.stock_qty <= 100 ? 'text-red-600' : 'text-slate-800'}`}>
                        {formatNumber(item.stock_qty)} {item.unit}
                      </span>
                      {item.stock_qty <= 100 && (
                        <span className="text-[10px] text-red-500 font-semibold block">⚠️ Stok Menipis</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Hapus kebutuhan ${item.item_name}?`)) {
                              deleteInventoryItem(item.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal Tambah / Edit ──────────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingItemId ? 'Edit Kebutuhan Bahan' : 'Tambah Kebutuhan Bahan Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Nama */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Bahan / Kebutuhan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Parfum Lavender, Pita Kuning #01"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                />
              </div>

              {/* Kategori + Satuan */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value as InventoryItem['category'])}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                  >
                    <option value="PARFUM">Parfum Aroma</option>
                    <option value="PLASTIK">Plastik Packing</option>
                    <option value="PITA_LABEL">Pita Label Baju</option>
                    <option value="DETERJEN">Deterjen &amp; Kimia</option>
                    <option value="LAINNYA">Lain-lain</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan Ukuran</label>
                  <input
                    type="text"
                    required
                    placeholder="ml, pcs, cm, gram"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                  />
                </div>
              </div>

              {/* ══ PITA_LABEL extra fields ══════════════════════════════════ */}
              {category === 'PITA_LABEL' && (
                <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200 space-y-3">
                  <p className="text-[11px] font-bold text-indigo-700 flex items-center gap-1.5">
                    <Tag size={12} /> Detail Pita Label
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Harga Beli (Rp/roll)</label>
                      <input
                        type="number"
                        step="100"
                        placeholder="cth: 25000"
                        value={pitaHargaRoll}
                        onChange={(e) => setPitaHargaRoll(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 font-bold text-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Panjang Roll (meter)</label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="cth: 100"
                        value={pitaPanjangRoll}
                        onChange={(e) => setPitaPanjangRoll(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 font-bold text-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Pakai/potong (cm)</label>
                      <input
                        type="number"
                        step="0.5"
                        placeholder="cth: 15"
                        value={pitaPemakaianCm}
                        onChange={(e) => setPitaPemakaianCm(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 font-bold text-black"
                      />
                    </div>
                  </div>
                  {pitaHargaRoll && pitaPanjangRoll && Number(pitaPanjangRoll) > 0 && (
                    <p className="text-[10px] text-indigo-600 font-semibold">
                      💡 HPP per cm otomatis: <b>{formatRupiah(Number(pitaHargaRoll) / (Number(pitaPanjangRoll) * 100))}</b>
                    </p>
                  )}
                </div>
              )}

              {/* ══ PARFUM extra fields ══════════════════════════════════════ */}
              {category === 'PARFUM' && (
                <div className="p-3 bg-pink-50 rounded-xl border border-pink-200 space-y-3">
                  <p className="text-[11px] font-bold text-pink-700 flex items-center gap-1.5">
                    <FlaskConical size={12} /> Detail Parfum / Pewangi
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Harga Beli (Rp/liter)</label>
                      <input
                        type="number"
                        step="1000"
                        placeholder="cth: 120000"
                        value={parfumHargaLiter}
                        onChange={(e) => setParfumHargaLiter(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold text-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Dosis Semprot (ml/pakaian)</label>
                      <input
                        type="number"
                        step="0.5"
                        placeholder="cth: 5"
                        value={parfumDosisMl}
                        onChange={(e) => setParfumDosisMl(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold text-black"
                      />
                    </div>
                  </div>
                  {parfumHargaLiter && Number(parfumHargaLiter) > 0 && (
                    <p className="text-[10px] text-pink-600 font-semibold">
                      💡 HPP per ml otomatis: <b>{formatRupiah(Number(parfumHargaLiter) / 1000)}</b>
                    </p>
                  )}
                </div>
              )}

              {/* ══ DETERJEN extra fields ════════════════════════════════════ */}
              {category === 'DETERJEN' && (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-3">
                  <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
                    <Sparkles size={12} /> Detail Deterjen &amp; Kimia
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Harga Beli (Rp/pcs)</label>
                      <input
                        type="number"
                        step="500"
                        placeholder="cth: 15000"
                        value={deterjenHargaPcs}
                        onChange={(e) => setDeterjenHargaPcs(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 font-bold text-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Ukuran Kemasan</label>
                      <select
                        value={deterjenUkuran}
                        onChange={(e) => setDeterjenUkuran(e.target.value as 'B' | 'S')}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 font-bold text-black"
                      >
                        <option value="B">Besar (B)</option>
                        <option value="S">Sedang (S)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* ══ PLASTIK extra fields ═════════════════════════════════════ */}
              {category === 'PLASTIK' && (
                <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold text-amber-800 flex items-center gap-1.5">
                      <PackageCheck size={13} /> Detail Ukuran Plastik Packing
                    </p>
                    <div className="flex items-center gap-1 text-[10px] font-bold">
                      <span className="text-slate-500">Tipe item:</span>
                      <select
                        value={plastikSize}
                        onChange={(e) => setPlastikSize(e.target.value as 'SEDANG' | 'BESAR')}
                        className="px-2 py-0.5 rounded border border-amber-300 bg-white text-amber-900 font-bold focus:outline-none"
                      >
                        <option value="SEDANG">Plastik Sedang</option>
                        <option value="BESAR">Plastik Besar</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {/* Plastik Sedang */}
                    <div className="p-2.5 bg-white/90 rounded-lg border border-amber-200/80 space-y-2">
                      <span className="text-[11px] font-bold text-amber-900 block flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span> 1. Plastik Sedang
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-medium text-slate-600 mb-0.5">Harga Beli (Rp)</label>
                          <input
                            type="number"
                            step="100"
                            placeholder="cth: 35000"
                            value={plastikHargaSedang}
                            onChange={(e) => setPlastikHargaSedang(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full px-2 py-1 text-xs rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-amber-500 font-bold text-black"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-slate-600 mb-0.5">Berat (Kg)</label>
                          <input
                            type="number"
                            step="0.01"
                            placeholder="cth: 1.0"
                            value={plastikBeratSedang}
                            onChange={(e) => setPlastikBeratSedang(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full px-2 py-1 text-xs rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-amber-500 font-bold text-black"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Plastik Besar */}
                    <div className="p-2.5 bg-white/90 rounded-lg border border-orange-200/80 space-y-2">
                      <span className="text-[11px] font-bold text-orange-900 block flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-orange-500"></span> 2. Plastik Besar
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-medium text-slate-600 mb-0.5">Harga Beli (Rp)</label>
                          <input
                            type="number"
                            step="100"
                            placeholder="cth: 55000"
                            value={plastikHargaBesar}
                            onChange={(e) => setPlastikHargaBesar(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full px-2 py-1 text-xs rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-bold text-black"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-slate-600 mb-0.5">Berat (Kg)</label>
                          <input
                            type="number"
                            step="0.01"
                            placeholder="cth: 1.5"
                            value={plastikBeratBesar}
                            onChange={(e) => setPlastikBeratBesar(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full px-2 py-1 text-xs rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-bold text-black"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Stok + HPP manual (HPP auto-overridden for pita & parfum) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {category === 'PITA_LABEL' || category === 'PARFUM'
                      ? 'Biaya HPP per Unit (auto-hitung)'
                      : 'Biaya Modal / HPP (Rp)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder={
                      category === 'PITA_LABEL'
                        ? 'Rp/cm (auto dari roll)'
                        : category === 'PARFUM'
                        ? 'Rp/ml (auto dari liter)'
                        : 'Harga beli / unit'
                    }
                    value={costPerUnit}
                    onChange={(e) => setCostPerUnit(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-black bg-slate-50"
                  />
                  {(category === 'PITA_LABEL' || category === 'PARFUM') && (
                    <p className="text-[10px] text-slate-400 mt-0.5">Diisi otomatis dari detail di atas</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Stok Sekarang</label>
                  <input
                    type="number"
                    placeholder="Stok saat ini"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-black"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                >
                  Simpan Kebutuhan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
