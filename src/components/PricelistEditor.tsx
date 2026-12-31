'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context';
import { ServicePackage, ServicePackageRecipe } from '@/types';
import { formatRupiah } from '@/lib/utils';
import { 
  Tag, 
  Plus, 
  Edit3, 
  Trash2, 
  Clock, 
  Sparkles, 
  Utensils, 
  CheckCircle,
  X,
  AlertCircle
} from 'lucide-react';

export const PricelistEditor: React.FC = () => {
  const { packages, inventory, recipes, addServicePackage, updateServicePackage, deleteServicePackage, addRecipe, deleteRecipe } = useApp();

  // State Modal Tambah/Edit Paket
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [packageName, setPackageName] = useState('');
  const [description, setDescription] = useState('');
  const [basePricePerKg, setBasePricePerKg] = useState<number | ''>('');
  const [durationHours, setDurationHours] = useState<number>(48);

  // State Modal Resep (Bill of Materials)
  const [selectedPkgForRecipe, setSelectedPkgForRecipe] = useState<ServicePackage | null>(null);
  const [recipeItemId, setRecipeItemId] = useState('');
  const [usagePerKg, setUsagePerKg] = useState<number | ''>('');
  const [fixedUsagePerOrder, setFixedUsagePerOrder] = useState<number | ''>('');

  const handleOpenAdd = () => {
    setEditingPkgId(null);
    setPackageName('');
    setDescription('');
    setBasePricePerKg('');
    setDurationHours(48);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (pkg: ServicePackage) => {
    setEditingPkgId(pkg.id);
    setPackageName(pkg.package_name);
    setDescription(pkg.description || '');
    setBasePricePerKg(pkg.base_price_per_kg);
    setDurationHours(pkg.default_duration_hours);
    setIsModalOpen(true);
  };

  const handleSubmitPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packageName.trim() || basePricePerKg === '') return;

    if (editingPkgId) {
      await updateServicePackage(editingPkgId, {
        package_name: packageName,
        description,
        base_price_per_kg: Number(basePricePerKg),
        default_duration_hours: durationHours,
      });
    } else {
      await addServicePackage({
        package_name: packageName,
        description,
        base_price_per_kg: Number(basePricePerKg),
        default_duration_hours: durationHours,
        is_active: true,
      });
    }

    setIsModalOpen(false);
  };

  const handleAddRecipeItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkgForRecipe || !recipeItemId) return;

    await addRecipe({
      package_id: selectedPkgForRecipe.id,
      inventory_item_id: recipeItemId,
      usage_per_kg: Number(usagePerKg || 0),
      fixed_usage_per_order: Number(fixedUsagePerOrder || 0),
    });

    setRecipeItemId('');
    setUsagePerKg('');
    setFixedUsagePerOrder('');
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Tag className="text-blue-600" size={28} />
            Daftar Harga &amp; Layanan
          </h2>
          <p className="text-sm text-slate-500">
            Kelola daftar paket cuci, tarif dasar per kg, estimasi durasi waktu pengerjaan, serta formula pemakaian bahan (parfum, plastik, pita label).
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all active:scale-[0.98]"
        >
          <Plus size={16} /> Tambah Paket Layanan Baru
        </button>
      </div>

      {/* Grid Paket Layanan */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {packages.map((pkg) => {
          const pkgRecipes = recipes.filter(r => r.package_id === pkg.id);

          return (
            <div
              key={pkg.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow relative"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-base leading-snug">
                    {pkg.package_name}
                  </h3>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-xl whitespace-nowrap">
                    {formatRupiah(pkg.base_price_per_kg)}/kg
                  </span>
                </div>

                <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                  {pkg.description || 'Tidak ada keterangan khusus.'}
                </p>

                <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 mt-3 pt-3 border-t border-slate-100">
                  <Clock size={14} className="text-slate-400" />
                  <span>Estimasi Pengerjaan: {pkg.default_duration_hours} Jam</span>
                </div>

                {/* Ringkasan Resep Bahan Baku */}
                <div className="mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-center text-[11px] font-bold text-slate-700 mb-1.5">
                    <span className="flex items-center gap-1">
                      <Sparkles size={12} className="text-blue-500" /> Resep Konsumsi Bahan:
                    </span>
                    <button
                      onClick={() => setSelectedPkgForRecipe(pkg)}
                      className="text-blue-600 hover:underline"
                    >
                      {pkgRecipes.length > 0 ? `${pkgRecipes.length} Bahan (Edit)` : '+ Atur Resep'}
                    </button>
                  </div>

                  {pkgRecipes.length === 0 ? (
                    <p className="text-[10px] text-slate-400 italic">Belum ada formula bahan baku.</p>
                  ) : (
                    <div className="space-y-1">
                      {pkgRecipes.map(rcp => {
                        const invItem = inventory.find(i => i.id === rcp.inventory_item_id);
                        return (
                          <div key={rcp.id} className="text-[10px] text-slate-600 flex justify-between">
                            <span>{invItem?.item_name || 'Bahan'}:</span>
                            <span className="font-semibold">
                              {rcp.usage_per_kg > 0 ? `${rcp.usage_per_kg} ${invItem?.unit}/kg ` : ''}
                              {rcp.fixed_usage_per_order > 0 ? `+ ${rcp.fixed_usage_per_order} ${invItem?.unit}/pesanan` : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-4 mt-4 border-t border-slate-100">
                <button
                  onClick={() => handleOpenEdit(pkg)}
                  className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Edit3 size={14} /> Edit Layanan
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Hapus paket layanan ${pkg.package_name}?`)) {
                      deleteServicePackage(pkg.id);
                    }
                  }}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Tambah/Edit Paket Layanan */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingPkgId ? 'Edit Paket Layanan' : 'Tambah Paket Layanan Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitPackage} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Layanan / Paket <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Cuci Komplit Express"
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Harga Pokok Dasar per Kg (Rp) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  placeholder="Misal: 8000"
                  value={basePricePerKg}
                  onChange={(e) => setBasePricePerKg(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Durasi Standar Selesai (Jam)
                </label>
                <input
                  type="number"
                  required
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Singkat
                </label>
                <textarea
                  rows={2}
                  placeholder="Deskripsi layanan untuk pelanggan..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                />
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
                  Simpan Paket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Resep Pemakaian Bahan (BOM) */}
      {selectedPkgForRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Formula Pemakaian Bahan: {selectedPkgForRecipe.package_name}
                </h3>
                <p className="text-xs text-slate-500">
                  Tentukan konsumsi parfum (ml/kg), plastik (pcs/pesanan), atau pita label (cm/pesanan).
                </p>
              </div>
              <button onClick={() => setSelectedPkgForRecipe(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {/* List Resep yang Sudah Terpasang */}
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {recipes.filter(r => r.package_id === selectedPkgForRecipe.id).map(rcp => {
                const item = inventory.find(i => i.id === rcp.inventory_item_id);
                return (
                  <div key={rcp.id} className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{item?.item_name || 'Bahan'}</span>
                      <div className="text-[11px] text-slate-500">
                        {rcp.usage_per_kg > 0 && `${rcp.usage_per_kg} ${item?.unit} / kg cucian`}
                        {rcp.usage_per_kg > 0 && rcp.fixed_usage_per_order > 0 && ' | '}
                        {rcp.fixed_usage_per_order > 0 && `${rcp.fixed_usage_per_order} ${item?.unit} / pesanan`}
                      </div>
                    </div>
                    <button
                      onClick={() => deleteRecipe(rcp.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Form Tambah Bahan ke Resep */}
            <form onSubmit={handleAddRecipeItem} className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200 space-y-3">
              <h4 className="text-xs font-bold text-blue-900 uppercase">Tambah Bahan Ke Formula Ini:</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className="md:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Pilih Bahan Baku</label>
                  <select
                    value={recipeItemId}
                    onChange={(e) => setRecipeItemId(e.target.value)}
                    required
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 font-medium"
                  >
                    <option value="">-- Pilih --</option>
                    {inventory.map(i => (
                      <option key={i.id} value={i.id}>{i.item_name} ({i.unit})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Takaran / Kg</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Contoh: 15 ml"
                    value={usagePerKg}
                    onChange={(e) => setUsagePerKg(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tetap / Pesanan</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Contoh: 1 pcs"
                    value={fixedUsagePerOrder}
                    onChange={(e) => setFixedUsagePerOrder(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 font-medium"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
              >
                + Tambahkan Bahan ke Formula
              </button>
            </form>

            <div className="pt-2">
              <button
                onClick={() => setSelectedPkgForRecipe(null)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
