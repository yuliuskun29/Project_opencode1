'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/lib/context';
import { Order, PaymentMethod, PaymentStatus } from '@/types';
import { 
  formatRupiah, 
  calculateBilledWeight, 
  generateOrderCode,
  calculateEstimatedDate 
} from '@/lib/utils';
import { 
  User, 
  Phone, 
  Scale, 
  PackageCheck, 
  Sparkles, 
  Clock, 
  Banknote, 
  QrCode, 
  ArrowRightLeft,
  CheckCircle2, 
  Edit3, 
  Coins,
  ShieldCheck,
  AlertTriangle,
  FileText
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ReceiptModal } from './ReceiptModal';

export const CashierPOS: React.FC = () => {
  const { packages, inventory, employees, recipes, addOrder } = useApp();

  // Active cashier
  const activeEmployees = employees.filter(e => e.is_active);
  const activeCashier = activeEmployees.find(e => e.role === 'KASIR') || activeEmployees[0];

  // State Form Input Kasir
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [rawWeight, setRawWeight] = useState<number | ''>('');
  
  // Custom Overrides (Pricelist Editor Langsung di Pesanan)
  const [appliedPricePerKg, setAppliedPricePerKg] = useState<number>(0);
  const [isEditingPrice, setIsEditingPrice] = useState(false);

  // Kebutuhan Tambahan Kasir
  const [fragranceName, setFragranceName] = useState<string>('');
  const [labelColorCode, setLabelColorCode] = useState<string>('');
  const [plasticType, setPlasticType] = useState<string>('');
  const [serviceSpeed, setServiceSpeed] = useState<string>('REGULER');
  const [notes, setNotes] = useState('');
  const [durationHours, setDurationHours] = useState<number>(48);

  // Pembayaran & Angsulan Otomatis
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('TUNAI');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('LUNAS');
  const [amountPaid, setAmountPaid] = useState<number | ''>('');

  // Modal Cetak Struk
  const [printedOrder, setPrintedOrder] = useState<Order | null>(null);
  const [successNotice, setSuccessNotice] = useState(false);

  // List opsi dari inventory
  const fragrances = inventory.filter(i => i.category === 'PARFUM');
  const labelRibbons = inventory.filter(i => i.category === 'PITA_LABEL');
  const plastics = inventory.filter(i => i.category === 'PLASTIK');

  // Load Draft Kasir dari LocalStorage saat pertama kali buka
  useEffect(() => {
    try {
      const draft = localStorage.getItem('wf_pos_draft');
      if (draft) {
        const parsed = JSON.parse(draft);
        if (parsed.customerName) setCustomerName(parsed.customerName);
        if (parsed.customerPhone) setCustomerPhone(parsed.customerPhone);
        if (parsed.selectedPackageId) setSelectedPackageId(parsed.selectedPackageId);
        if (parsed.rawWeight !== undefined) setRawWeight(parsed.rawWeight);
        if (parsed.appliedPricePerKg) setAppliedPricePerKg(parsed.appliedPricePerKg);
        if (parsed.fragranceName) setFragranceName(parsed.fragranceName);
        if (parsed.labelColorCode) setLabelColorCode(parsed.labelColorCode);
        if (parsed.plasticType) setPlasticType(parsed.plasticType);
        if (parsed.serviceSpeed) setServiceSpeed(parsed.serviceSpeed);
        if (parsed.notes) setNotes(parsed.notes);
        if (parsed.durationHours) setDurationHours(parsed.durationHours);
        if (parsed.paymentMethod) setPaymentMethod(parsed.paymentMethod);
      }
    } catch (e) {
      console.error('Gagal memuat draft kasir:', e);
    }
  }, []);

  // Set default saat packages/inventory pertama kali termuat (jika belum ada draft)
  useEffect(() => {
    if (packages.length > 0 && !selectedPackageId) {
      setSelectedPackageId(packages[0].id);
      setAppliedPricePerKg(packages[0].base_price_per_kg);
      setDurationHours(packages[0].default_duration_hours);
    }
    if (fragrances.length > 0 && !fragranceName) {
      setFragranceName(fragrances[0].item_name);
    }
    if (labelRibbons.length > 0 && !labelColorCode) {
      setLabelColorCode(labelRibbons[0].item_name);
    }
    if (plastics.length > 0 && !plasticType) {
      setPlasticType(plastics[0].item_name);
    }
  }, [packages, inventory]);

  // Realtime Auto-Save Draft Input Kasir ke LocalStorage
  useEffect(() => {
    const draftData = {
      customerName,
      customerPhone,
      selectedPackageId,
      rawWeight,
      appliedPricePerKg,
      fragranceName,
      labelColorCode,
      plasticType,
      serviceSpeed,
      notes,
      durationHours,
      paymentMethod,
    };
    try {
      localStorage.setItem('wf_pos_draft', JSON.stringify(draftData));
    } catch (err) {
      console.error('Gagal simpan draft POS:', err);
    }
  }, [
    customerName,
    customerPhone,
    selectedPackageId,
    rawWeight,
    appliedPricePerKg,
    fragranceName,
    labelColorCode,
    plasticType,
    serviceSpeed,
    notes,
    durationHours,
    paymentMethod,
  ]);

  // Handle pergantian paket layanan
  const handlePackageChange = (pkgId: string) => {
    setSelectedPackageId(pkgId);
    const pkg = packages.find(p => p.id === pkgId);
    if (pkg) {
      setAppliedPricePerKg(pkg.base_price_per_kg);
      setDurationHours(pkg.default_duration_hours);
      setIsEditingPrice(false);
    }
  };

  // LOGIKA PEMBULATAN GANJIL / PECAHAN
  // Misal 1.5 kg -> 2.0 kg; 1.1 kg -> 2.0 kg; 3.0 kg -> 3.0 kg
  const billedWeight = typeof rawWeight === 'number' && rawWeight > 0 ? calculateBilledWeight(rawWeight) : 0;
  
  // Total harga laundry yang harus dibayar
  const totalAmount = billedWeight * appliedPricePerKg;

  // Hitung Estimasi HPP Konsumsi Bahan (Parfum, Plastik, Pita)
  const currentPackageRecipes = recipes.filter(r => r.package_id === selectedPackageId);
  const estimatedHpp = currentPackageRecipes.reduce((sum, rcp) => {
    const invItem = inventory.find(i => i.id === rcp.inventory_item_id);
    if (!invItem) return sum;
    const usage = (rcp.usage_per_kg * billedWeight) + (rcp.fixed_usage_per_order || 0);
    return sum + (usage * invItem.cost_per_unit);
  }, 0);

  // Estimasi untung kotor langsung untuk kasir
  const estimatedProfit = Math.max(0, totalAmount - estimatedHpp);

  // FITUR PERHITUNGAN ANGSULAN OTOMATIS
  // user bayar pakai duit 200rb, biaya 125rb -> angsuran / kembalian = 75rb
  const currentPaid = typeof amountPaid === 'number' ? amountPaid : 0;
  const changeAmount = Math.max(0, currentPaid - totalAmount);
  const isUnderpaid = paymentMethod === 'TUNAI' && currentPaid < totalAmount && paymentStatus === 'LUNAS';

  // Rekomendasi Tombol Cepat Uang Pas & Uang Pecahan (Pecahan umum Indonesia)
  const quickCashOptions = [
    { label: 'Uang Pas', value: totalAmount },
    { label: '20.000', value: 20000 },
    { label: '50.000', value: 50000 },
    { label: '100.000', value: 100000 },
    { label: '200.000', value: 200000 },
  ];

  // Submit Transaksi Kasir
  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      alert('Silakan lengkapi nama pelanggan dan nomor telepon/WA!');
      return;
    }
    if (billedWeight <= 0) {
      alert('Timbangan kg harus lebih dari 0!');
      return;
    }
    if (paymentMethod === 'TUNAI' && paymentStatus === 'LUNAS' && currentPaid < totalAmount) {
      alert(`Nominal bayar tunai (${formatRupiah(currentPaid)}) kurang dari total tagihan (${formatRupiah(totalAmount)})!`);
      return;
    }

    const selectedPkg = packages.find(p => p.id === selectedPackageId);
    const orderCode = generateOrderCode();
    const createdAt = new Date().toISOString();
    const estimatedCompletionAt = calculateEstimatedDate(durationHours);

    const newOrderData: Omit<Order, 'id'> = {
      order_code: orderCode,
      customer_name: customerName,
      customer_phone: customerPhone,
      package_id: selectedPackageId,
      package_name_cached: selectedPkg ? selectedPkg.package_name : 'Layanan Custom',
      raw_weight_kg: Number(rawWeight),
      billed_weight_kg: billedWeight,
      label_color_code: labelColorCode || 'Standar Toko',
      fragrance_name: fragranceName || 'Standar Toko',
      service_speed: serviceSpeed,
      notes: notes,
      created_at: createdAt,
      estimated_completion_at: estimatedCompletionAt,
      status: 'MENUNGGU_DIPROSES',
      price_per_kg_applied: appliedPricePerKg,
      total_amount: totalAmount,
      calculated_hpp: estimatedHpp > 0 ? estimatedHpp : Math.round(totalAmount * 0.2), // Fallback 20% HPP jika resep kosong
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      amount_paid: paymentMethod === 'TUNAI' ? (currentPaid || totalAmount) : totalAmount,
      change_amount: paymentMethod === 'TUNAI' ? changeAmount : 0,
      cashier_id: activeCashier?.id,
      cashier_name: activeCashier?.name,
    };

    const savedOrder = await addOrder(newOrderData);

    // Animasi Selebrasi
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 }
    });

    setPrintedOrder(savedOrder);
    setSuccessNotice(true);

    // Reset Form Input & Hapus Draft LocalStorage
    setCustomerName('');
    setCustomerPhone('');
    setRawWeight('');
    setAmountPaid('');
    setNotes('');
    try {
      localStorage.removeItem('wf_pos_draft');
    } catch {}
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-2">
      {/* Header Kasir */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <PackageCheck className="text-blue-600" size={28} />
            Kasir Transaksi Baru & Point of Sale
          </h2>
          <p className="text-sm text-slate-500">
            Input data pelanggan, timbangan kg dengan pembulatan otomatis, rincian pewangi & pita label, serta cetak struk nota.
          </p>
        </div>

        {/* Kasir Bertugas (disembunyikan) */}
        {false && (
        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
            {activeCashier ? activeCashier.name.charAt(0) : 'K'}
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Kasir Bertugas:</span>
            <p className="text-xs font-bold text-slate-800">{activeCashier ? activeCashier.name : 'Admin Utama'}</p>
          </div>
        </div>
        )}
      </div>

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-2">
        {/* Kolom Kiri: Form Detail Pesanan (8 Kolom) */}
        <div className="lg:col-span-7 space-y-2">
          {/* 1. Informasi Pelanggan */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <User size={16} className="text-blue-600" />
              1. Identitas Pelanggan
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Pelanggan <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ibu Rina, Mas Kevin"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-medium text-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor WhatsApp / HP <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="tel"
                    required
                    placeholder="Contoh: 081234567890"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-medium text-black"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Pemilihan Paket & Pricelist Editor */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Sparkles size={16} className="text-blue-600" />
                2. Paket Layanan & Pricelist
              </h3>
              <button
                type="button"
                onClick={() => setIsEditingPrice(!isEditingPrice)}
                className="text-xs text-blue-600 font-semibold hover:text-blue-800 flex items-center gap-1 hover:underline"
              >
                <Edit3 size={13} />
                {isEditingPrice ? 'Selesai Edit Harga' : 'Edit Harga Pada Pesanan Ini'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {packages.map((pkg) => {
                const isSelected = selectedPackageId === pkg.id;
                return (
                  <div
                    key={pkg.id}
                    onClick={() => handlePackageChange(pkg.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 leading-snug">{pkg.package_name}</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">{pkg.description || `${pkg.default_duration_hours} Jam`}</p>
                      </div>
                      <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-lg whitespace-nowrap">
                        {formatRupiah(pkg.base_price_per_kg)}/kg
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Input Edit Harga Langsung (Order Price Editor) */}
            {isEditingPrice && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs space-y-2">
                <div className="flex items-center gap-2 text-amber-800 font-bold">
                  <AlertTriangle size={15} />
                  <span>Fitur Order Price Editor (Tawar / Diskon Khusus Pelanggan Ini)</span>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-slate-700 font-medium">Harga Khusus per Kg:</label>
                  <input
                    type="number"
                    value={appliedPricePerKg}
                    onChange={(e) => setAppliedPricePerKg(Math.max(0, Number(e.target.value)))}
                    className="w-36 px-3 py-1.5 bg-white border border-amber-300 rounded-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="text-slate-500">Harga normal: {formatRupiah(packages.find(p => p.id === selectedPackageId)?.base_price_per_kg || 0)}</span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Timbangan & Logika Pembulatan Ganjil */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Scale size={16} className="text-blue-600" />
              3. Timbangan & Logika Pembulatan
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Input Timbangan Asli (Kg) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Scale size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    placeholder="Contoh: 1.5 atau 2.3"
                    value={rawWeight}
                    onChange={(e) => setRawWeight(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-900"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Ketik timbangan riil mesin timbang digital (bisa koma/pecahan).
                </p>
              </div>

              {/* Box Pembulatan Otomatis */}
              <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50/50 rounded-xl border border-blue-200/80 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                    Hasil Pembulatan Ganjil/Pecahan
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-2xl font-black text-blue-900">{billedWeight} Kg</span>
                    <span className="text-xs text-blue-600 font-semibold">(Ditagihkan ke Pelanggan)</span>
                  </div>
                </div>
                <p className="text-[10px] text-blue-700/80 italic">
                  💡 Logika: Pecahan (misal 1,5 kg) otomatis dihitung {billedWeight > 0 ? billedWeight : 2} kg untuk efisiensi cuci & deterjen.
                </p>
              </div>
            </div>
          </div>

          {/* 4. Input Kebutuhan Tambahan (Parfum, Pita Label, Plastik, Waktu) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Clock size={16} className="text-blue-600" />
              4. Kebutuhan Tambahan & Atribut Operasional
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {/* Aroma Pewangi */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Aroma Pewangi Pilihan
                </label>
                <select
                  value={fragranceName}
                  onChange={(e) => setFragranceName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                >
                  {fragrances.map(f => (
                    <option key={f.id} value={f.item_name}>{f.item_name}</option>
                  ))}
                  {fragrances.length === 0 && <option value="Aroma Reguler">Aroma Reguler Toko</option>}
                </select>
              </div>

              {/* Kode Pita Label */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Warna / Kode Pita Label
                </label>
                <select
                  value={labelColorCode}
                  onChange={(e) => setLabelColorCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                >
                  {labelRibbons.map(r => (
                    <option key={r.id} value={r.item_name}>{r.item_name}</option>
                  ))}
                  {labelRibbons.length === 0 && <option value="Pita Biru Standar">Pita Biru Standar</option>}
                </select>
              </div>

              {/* Ukuran Plastik */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ukuran Plastik Packing
                </label>
                <select
                  value={plasticType}
                  onChange={(e) => setPlasticType(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
                >
                  {plastics.map(p => (
                    <option key={p.id} value={p.item_name}>{p.item_name}</option>
                  ))}
                  {plastics.length === 0 && <option value="Plastik Sedang">Plastik Sedang (35x50)</option>}
                </select>
              </div>
            </div>

            <div className="pt-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kecepatan Pengerjaan (Durasi Jam)
              </label>
              <select
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black"
              >
                <option value={6}>Super Kilat (6 Jam)</option>
                <option value={24}>Express (24 Jam / 1 Hari)</option>
                <option value={48}>Reguler (48 Jam / 2 Hari)</option>
                <option value={72}>Santai (72 Jam / 3 Hari)</option>
              </select>
            </div>
          </div>

          {/* 5. FITUR NOTES / CATATAN / PESAN KHUSUS DARI PELANGGAN */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <FileText size={16} className="text-blue-600" />
                5. Notes / Catatan / Pesan Khusus Pelanggan
              </h3>
              <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-bold">
                Tampil di Daftar Pesanan & Struk
              </span>
            </div>

            <div>
              <textarea
                rows={3}
                placeholder="Tuliskan catatan khusus pakaian pelanggan (Contoh: Kemeja putih pisahkan dari baju luntur, celana jeans ada noda kopi di saku, jangan gunakan setrika suhu terlalu panas, kancing cadangan ada di saku...)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium placeholder:text-slate-400 leading-relaxed"
              />
            </div>

            {/* Quick Suggestions / Tag Cepat untuk Kasir */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-500 font-semibold block">Template Cepat Catatan:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Baju putih mohon pisahkan (jangan campur warna)',
                  'Ada pakaian luntur / rentan luntur',
                  'Ada noda membandel minta spotting khusus',
                  'Kancing rapuh / payet manik-manik halus',
                  'Bahan sutra/batik halus mohon hati-hati',
                  'Lipat kecil rapih untuk koper travel'
                ].map((tag, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (!notes) {
                        setNotes(tag);
                      } else if (!notes.includes(tag)) {
                        setNotes(`${notes}, ${tag}`);
                      }
                    }}
                    className="text-[10px] bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 px-2.5 py-1 rounded-lg border border-slate-200 transition-colors font-medium"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Rangkuman Kasir & Perhitungan Angsulan Otomatis (5 Kolom) */}
        <div className="lg:col-span-5 space-y-2">
          <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-xl border border-slate-800 space-y-2 sticky top-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-black text-sm uppercase tracking-wider text-slate-200 flex items-center gap-2">
                <Banknote className="text-cyan-400" size={18} />
                Pembayaran & Angsulan
              </h3>
              <span className="text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 px-2 py-0.5 rounded-full font-bold">
                Auto Calculation
              </span>
            </div>

            {/* Total Tagihan */}
            <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
              <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">
                Total Biaya Yang Harus Dibayar:
              </span>
              <div className="text-3xl font-black text-cyan-400 mt-1">
                {formatRupiah(totalAmount)}
              </div>
              <div className="flex justify-between items-center text-xs text-slate-400 mt-2 pt-2 border-t border-slate-800/80">
                <span>Rincian: {billedWeight} Kg × {formatRupiah(appliedPricePerKg)}</span>
                <span className="text-emerald-400 font-semibold">Est. Untung: {formatRupiah(estimatedProfit)}</span>
              </div>
            </div>

            {/* Metode Pembayaran */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['TUNAI', 'QRIS', 'TRANSFER'] as PaymentMethod[]).map((method) => {
                  const isSelected = paymentMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 ${
                        isSelected
                          ? 'bg-blue-600 text-white ring-2 ring-blue-400 shadow-md'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {method === 'TUNAI' && <Coins size={14} />}
                      {method === 'QRIS' && <QrCode size={14} />}
                      {method === 'TRANSFER' && <ArrowRightLeft size={14} />}
                      <span>{method}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Status Bayar */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPaymentStatus('LUNAS')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  paymentStatus === 'LUNAS'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                Langsung Lunas
              </button>
              <button
                type="button"
                onClick={() => setPaymentStatus('BELUM_LUNAS')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  paymentStatus === 'BELUM_LUNAS'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                Bayar Nanti (Ambil)
              </button>
            </div>

            {/* INPUT ANGSULAN (KEMBALIAN) TUNAI */}
            {paymentMethod === 'TUNAI' && (
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-300">
                      Uang Diterima dari Pelanggan:
                    </label>
                    <span className="text-[11px] text-cyan-400 font-semibold">Ketik nominal uang</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-xs">Rp</span>
                    <input
                      type="number"
                      step="1000"
                      placeholder="Misal: 200000"
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-bold text-base focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                {/* Tombol Cepat Pecahan Uang */}
                <div className="flex flex-wrap gap-1.5">
                  {quickCashOptions.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAmountPaid(opt.value)}
                      className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-lg font-medium transition-colors"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* BOX NOMINAL ANGSULAN (KEMBALIAN) */}
                <div className={`p-4 rounded-xl border transition-all ${
                  changeAmount > 0
                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                    : isUnderpaid
                    ? 'bg-red-950/60 border-red-500/50 text-red-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Nominal Angsulan (Kembalian):
                    </span>
                    <Coins size={16} />
                  </div>
                  <div className="text-2xl font-black mt-1">
                    {isUnderpaid ? `Kurang ${formatRupiah(totalAmount - currentPaid)}` : formatRupiah(changeAmount)}
                  </div>
                  <p className="text-[11px] mt-1 opacity-80">
                    {changeAmount > 0
                      ? `Kembalikan uang ke pelanggan sebesar ${formatRupiah(changeAmount)}`
                      : isUnderpaid
                      ? 'Uang pelanggan masih kurang!'
                      : 'Uang pas / belum diinput.'}
                  </p>
                </div>
              </div>
            )}

            {/* Tombol Simpan & Cetak Struk */}
            <button
              type="submit"
              className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl font-black text-sm uppercase tracking-wider shadow-lg shadow-cyan-500/25 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <CheckCircle2 size={18} />
              Simpan Transaksi & Struk Masuk Laundry
            </button>
          </div>
        </div>
      </form>

      {/* Modal Cetak Struk yang Muncul Setelah Berhasil */}
      <ReceiptModal
        order={printedOrder}
        onClose={() => setPrintedOrder(null)}
      />
    </div>
  );
};
