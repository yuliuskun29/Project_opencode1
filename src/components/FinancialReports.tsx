'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context';
import { formatRupiah, formatNumber } from '@/lib/utils';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  DollarSign, 
  PieChart, 
  Plus, 
  Trash2, 
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Scale,
  ChevronDown,
  ChevronUp,
  ChevronsLeft,
  Printer,
  X,
  FileText,
  Download,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const FinancialReports: React.FC = () => {
  const { orders, expenses, addExpense, deleteExpense, user } = useApp();
  const userRole = String(
    user?.user_metadata?.role || user?.app_metadata?.role || user?.role || ''
  ).toUpperCase();
  const isPrivileged = true;

  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonthStr = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

  const formatDateDMY = (isoDate: string) => {
    if (!isoDate) return 'DD-MM-YYYY';
    const [year, month, day] = isoDate.split('-');
    if (!year || !month || !day) return isoDate;
    return `${day}-${month}-${year}`;
  };

  const [period, setPeriod] = useState<'CUSTOM' | 'ALL'>('CUSTOM');
  const [startDate, setStartDate] = useState(firstDayOfMonthStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [showRoundingDetail, setShowRoundingDetail] = useState(false);
  const [showProfitDetail, setShowProfitDetail] = useState(false);

  // Modal Print Laporan State
  type ReportCategory =
    | 'REKAP_KEUANGAN'
    | 'LABA_BERSIH_KOTOR'
    | 'SELISIH_CUCIAN'
    | 'REKAP_TRANSAKSI';
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printCategory, setPrintCategory] = useState<ReportCategory>('REKAP_KEUANGAN');
  const [printStartDate, setPrintStartDate] = useState(firstDayOfMonthStr);
  const [printEndDate, setPrintEndDate] = useState(todayStr);

  const reportCategories: { id: ReportCategory; label: string; desc: string }[] = [
    {
      id: 'REKAP_KEUANGAN',
      label: 'Laporan Rekapitulasi Keuangan',
      desc: 'Ringkasan omzet, HPP bahan, pengeluaran operasional, dan laba bersih.',
    },
    {
      id: 'LABA_BERSIH_KOTOR',
      label: 'Laporan Laba Bersih & Kotor',
      desc: 'Rincian perbandingan pendapatan kotor, HPP, biaya operasional, dan untung bersih.',
    },
    {
      id: 'SELISIH_CUCIAN',
      label: 'Laporan Keuntungan Selisih Cucian',
      desc: 'Daftar order yang mengalami pembulatan berat (ceiling) dan surplus nominalnya.',
    },
    {
      id: 'REKAP_TRANSAKSI',
      label: 'Laporan Rekap Transaksi Laundry',
      desc: 'Daftar seluruh transaksi pesanan pelanggan pada rentang tanggal dipilih.',
    },
  ];

  const handleOpenPrintModal = () => {
    setPrintStartDate(period === 'CUSTOM' ? startDate : '');
    setPrintEndDate(period === 'CUSTOM' ? endDate : '');
    setShowPrintModal(true);
  };

  const handlePrintReport = () => {
    const matchRange = (dateStr: string) => {
      const d = dateStr.split('T')[0];
      if (printStartDate && d < printStartDate) return false;
      if (printEndDate && d > printEndDate) return false;
      return true;
    };

    const pOrders = orders.filter((o) => matchRange(o.created_at));
    const pExpenses = expenses.filter((e) => matchRange(e.expense_date));
    const pGrossRevenue = pOrders.reduce((s, o) => s + o.total_amount, 0);
    const pTotalHPP = pOrders.reduce((s, o) => s + (o.calculated_hpp || 0), 0);
    const pGrossProfit = pGrossRevenue - pTotalHPP;
    const pTotalExpenses = pExpenses.reduce((s, e) => s + e.amount, 0);
    const pNetProfit = pGrossProfit - pTotalExpenses;
    const pTotalKg = pOrders.reduce((s, o) => s + o.billed_weight_kg, 0);

    const pRoundedOrders = pOrders.filter((o) => o.billed_weight_kg > o.raw_weight_kg);
    const pSurplusKg = pRoundedOrders.reduce((s, o) => s + (o.billed_weight_kg - o.raw_weight_kg), 0);
    const pRoundingProfit = pRoundedOrders.reduce((s, o) => {
      const diff = o.billed_weight_kg - o.raw_weight_kg;
      const price = o.price_per_kg_applied || (o.billed_weight_kg > 0 ? o.total_amount / o.billed_weight_kg : 0);
      return s + diff * price;
    }, 0);

    const selectedMeta = reportCategories.find((c) => c.id === printCategory)!;
    const periodLabel =
      printStartDate || printEndDate
        ? `${printStartDate ? formatDateDMY(printStartDate) : 'Awal'} s/d ${printEndDate ? formatDateDMY(printEndDate) : 'Sekarang'}`
        : 'Semua Periode';

    let bodyHtml = '';

    if (printCategory === 'REKAP_KEUANGAN') {
      bodyHtml = `
        <table>
          <thead>
            <tr>
              <th>Keterangan</th>
              <th class="right">Jumlah / Nilai</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Jumlah Transaksi Laundry</td><td class="right">${pOrders.length} transaksi (${pTotalKg} Kg)</td></tr>
            <tr><td>Pendapatan Kotor (Omzet)</td><td class="right">${formatRupiah(pGrossRevenue)}</td></tr>
            <tr><td>Total HPP Bahan Baku</td><td class="right">- ${formatRupiah(pTotalHPP)}</td></tr>
            <tr><td>Untung Kotor (Gross Profit)</td><td class="right">${formatRupiah(pGrossProfit)}</td></tr>
            <tr><td>Biaya Operasional Toko (${pExpenses.length} item)</td><td class="right">- ${formatRupiah(pTotalExpenses)}</td></tr>
          </tbody>
          <tfoot>
            <tr><td>UNTUNG BERSIH (NET PROFIT)</td><td class="right">${formatRupiah(pNetProfit)}</td></tr>
          </tfoot>
        </table>
      `;
    } else if (printCategory === 'LABA_BERSIH_KOTOR') {
      const expRows = pExpenses.length
        ? pExpenses
            .map(
              (e, i) => `
            <tr>
              <td>${i + 1}</td>
              <td>${formatDateDMY(e.expense_date)}</td>
              <td>${e.expense_name}</td>
              <td>${e.category}</td>
              <td class="right">${formatRupiah(e.amount)}</td>
            </tr>`
            )
            .join('')
        : `<tr><td colspan="5" class="center">Tidak ada pengeluaran operasional pada periode ini.</td></tr>`;

      bodyHtml = `
        <table>
          <thead>
            <tr><th>Komponen Laba Rugi</th><th class="right">Nominal</th></tr>
          </thead>
          <tbody>
            <tr><td>Pendapatan Kotor (Omzet)</td><td class="right">${formatRupiah(pGrossRevenue)}</td></tr>
            <tr><td>HPP Pemakaian Bahan Baku</td><td class="right">- ${formatRupiah(pTotalHPP)}</td></tr>
            <tr class="subtotal"><td>Laba Kotor (Gross Profit)</td><td class="right">${formatRupiah(pGrossProfit)}</td></tr>
            <tr><td>Total Biaya Operasional</td><td class="right">- ${formatRupiah(pTotalExpenses)}</td></tr>
          </tbody>
          <tfoot>
            <tr><td>Laba Bersih (Net Profit)</td><td class="right">${formatRupiah(pNetProfit)}</td></tr>
          </tfoot>
        </table>
        <h3 style="margin-top:20px;font-size:13px;">Rincian Biaya Operasional Toko</h3>
        <table>
          <thead>
            <tr><th>No</th><th>Tanggal</th><th>Nama Pengeluaran</th><th>Kategori</th><th class="right">Nominal</th></tr>
          </thead>
          <tbody>${expRows}</tbody>
          <tfoot>
            <tr><td colspan="4">Total Pengeluaran Operasional</td><td class="right">${formatRupiah(pTotalExpenses)}</td></tr>
          </tfoot>
        </table>
      `;
    } else if (printCategory === 'SELISIH_CUCIAN') {
      const rows = pRoundedOrders.length
        ? pRoundedOrders
            .map((o, i) => {
              const diff = +(o.billed_weight_kg - o.raw_weight_kg).toFixed(2);
              const price = o.price_per_kg_applied || (o.billed_weight_kg > 0 ? o.total_amount / o.billed_weight_kg : 0);
              return `
                <tr>
                  <td>${i + 1}</td>
                  <td>${o.order_code}</td>
                  <td>${formatDateDMY(o.created_at.split('T')[0])}</td>
                  <td>${o.customer_name}</td>
                  <td class="right">${o.raw_weight_kg} Kg</td>
                  <td class="right">${o.billed_weight_kg} Kg</td>
                  <td class="right">+${diff} Kg</td>
                  <td class="right">${formatRupiah(diff * price)}</td>
                </tr>`;
            })
            .join('')
        : `<tr><td colspan="8" class="center">Tidak ada data pembulatan berat pada periode ini.</td></tr>`;

      bodyHtml = `
        <table>
          <thead>
            <tr>
              <th>No</th><th>Kode Order</th><th>Tanggal</th><th>Pelanggan</th>
              <th class="right">Berat Asli</th><th class="right">Ditagih</th>
              <th class="right">Selisih</th><th class="right">Keuntungan</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
          <tfoot>
            <tr>
              <td colspan="6">Total (${pRoundedOrders.length} transaksi dibulatkan)</td>
              <td class="right">+${pSurplusKg.toFixed(2)} Kg</td>
              <td class="right">${formatRupiah(pRoundingProfit)}</td>
            </tr>
          </tfoot>
        </table>
      `;
    } else {
      const rows = pOrders.length
        ? pOrders
            .map(
              (o, i) => `
            <tr>
              <td>${i + 1}</td>
              <td>${o.order_code}</td>
              <td>${formatDateDMY(o.created_at.split('T')[0])}</td>
              <td>${o.customer_name}</td>
              <td>${o.package_name_cached}</td>
              <td class="right">${o.billed_weight_kg} Kg</td>
              <td>${o.payment_method}</td>
              <td class="right">${formatRupiah(o.total_amount)}</td>
            </tr>`
            )
            .join('')
        : `<tr><td colspan="8" class="center">Tidak ada transaksi laundry pada periode ini.</td></tr>`;

      bodyHtml = `
        <table>
          <thead>
            <tr>
              <th>No</th><th>Kode Order</th><th>Tanggal</th><th>Pelanggan</th>
              <th>Paket</th><th class="right">Berat</th><th>Bayar</th><th class="right">Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
          <tfoot>
            <tr>
              <td colspan="5">Total (${pOrders.length} transaksi)</td>
              <td class="right">${pTotalKg} Kg</td>
              <td></td>
              <td class="right">${formatRupiah(pGrossRevenue)}</td>
            </tr>
          </tfoot>
        </table>
      `;
    }

    const printWindow = window.open('', '_blank', 'width=960,height=720');
    if (!printWindow) {
      alert('Popup diblokir browser. Izinkan popup untuk mencetak laporan.');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>${selectedMeta.label} - RS LAUNDRY</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 24px; font-size: 12px; }
          .kop { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
          .kop h1 { margin: 0; font-size: 20px; letter-spacing: 0.5px; }
          .kop p { margin: 3px 0 0; color: #475569; font-size: 11px; }
          .meta { display: flex; justify-content: space-between; margin-bottom: 14px; font-size: 11px; color: #334155; }
          .meta strong { color: #0f172a; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
          thead th { background: #f1f5f9; font-weight: bold; }
          .right { text-align: right; }
          .center { text-align: center; color: #64748b; padding: 16px; }
          .subtotal td { background: #f8fafc; font-weight: bold; }
          tfoot td { background: #e2e8f0; font-weight: bold; font-size: 12px; }
          .footer { margin-top: 28px; display: flex; justify-content: flex-end; font-size: 11px; }
          .sign { text-align: center; width: 180px; }
          .sign .space { height: 56px; }
          @media print {
            body { padding: 0; }
            @page { margin: 14mm; }
          }
        </style>
      </head>
      <body>
        <div class="kop">
          <h1>RS LAUNDRY</h1>
          <p>Sistem Kasir &amp; Manajemen Laundry — Semangat Dalam, Handil Bakti, Barito Kuala</p>
        </div>
        <div class="meta">
          <div><strong>Kategori:</strong> ${selectedMeta.label}</div>
          <div><strong>Periode:</strong> ${periodLabel}</div>
          <div><strong>Dicetak:</strong> ${formatDateDMY(todayStr)}</div>
        </div>
        ${bodyHtml}
        <div class="footer">
          <div class="sign">
            <div>Barito Kuala, ${formatDateDMY(todayStr)}</div>
            <div>Pemilik / Kasir</div>
            <div class="space"></div>
            <div><strong>( _________________ )</strong></div>
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
    setShowPrintModal(false);
  };

  // Modal Export State
  type ExportCategory =
    | 'DATA_TRANSAKSI'
    | 'SKEMA_DB'
    | 'PAKET_KODE'
    | 'RINGKASAN_PROGRES';
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportCategory, setExportCategory] = useState<ExportCategory>('DATA_TRANSAKSI');
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');
  const [exportStartDate, setExportStartDate] = useState(firstDayOfMonthStr);
  const [exportEndDate, setExportEndDate] = useState(todayStr);
  const [maskCustomerData, setMaskCustomerData] = useState(true);
  const [codeScope, setCodeScope] = useState('Cetak Struk & Laporan');
  const [logFormat, setLogFormat] = useState<'md' | 'txt'>('md');
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const maskName = (name: string) =>
    name
      .split(' ')
      .map((part) => (part.length <= 1 ? part : `${part[0]}${'*'.repeat(Math.min(part.length - 1, 4))}`))
      .join(' ');

  const maskPhone = (phone: string) => {
    const clean = phone.replace(/\s+/g, '');
    if (clean.length <= 6) return '****';
    return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleOpenExportModal = () => {
    setExportStartDate(period === 'CUSTOM' ? startDate : '');
    setExportEndDate(period === 'CUSTOM' ? endDate : '');
    setExportStatus(null);
    setExportCategory('DATA_TRANSAKSI');
    setShowExportModal(true);
  };

  const handleDownloadExport = async () => {
    setExportStatus(null);

    if (exportCategory !== 'DATA_TRANSAKSI' && !isPrivileged) {
      setExportStatus({ type: 'error', message: 'Opsi ini hanya tersedia untuk role Admin / Owner.' });
      return;
    }

    if (exportCategory === 'DATA_TRANSAKSI' && exportStartDate && exportEndDate && exportStartDate > exportEndDate) {
      setExportStatus({ type: 'error', message: 'Tanggal mulai tidak boleh lebih besar dari tanggal selesai.' });
      return;
    }

    setIsExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 350));
      const dateTag = todayStr;

      if (exportCategory === 'DATA_TRANSAKSI') {
        const filtered = orders.filter((o) => {
          const d = o.created_at.split('T')[0];
          if (exportStartDate && d < exportStartDate) return false;
          if (exportEndDate && d > exportEndDate) return false;
          return true;
        });

        const rows = filtered.map((o) => ({
          order_code: o.order_code,
          created_at: o.created_at,
          customer_name: maskCustomerData ? maskName(o.customer_name) : o.customer_name,
          customer_phone: maskCustomerData ? maskPhone(o.customer_phone) : o.customer_phone,
          package_name: o.package_name_cached,
          raw_weight_kg: o.raw_weight_kg,
          billed_weight_kg: o.billed_weight_kg,
          total_amount: o.total_amount,
          calculated_hpp: o.calculated_hpp || 0,
          payment_method: o.payment_method,
          payment_status: o.payment_status,
          status: o.status,
          notes: o.notes || '',
        }));

        if (exportFormat === 'json') {
          triggerDownload(
            JSON.stringify(
              {
                exported_at: new Date().toISOString(),
                period: { start: exportStartDate || 'ALL', end: exportEndDate || 'ALL' },
                masked: maskCustomerData,
                total_records: rows.length,
                data: rows,
              },
              null,
              2
            ),
            `rs-laundry-transaksi-${dateTag}.json`,
            'application/json'
          );
        } else {
          const headers = Object.keys(
            rows[0] || {
              order_code: '',
              created_at: '',
              customer_name: '',
              customer_phone: '',
              package_name: '',
              raw_weight_kg: '',
              billed_weight_kg: '',
              total_amount: '',
              calculated_hpp: '',
              payment_method: '',
              payment_status: '',
              status: '',
              notes: '',
            }
          );
          const csvLines = [
            headers.join(','),
            ...rows.map((r) =>
              headers
                .map((h) => `"${String((r as Record<string, unknown>)[h] ?? '').replace(/"/g, '""')}"`)
                .join(',')
            ),
          ];
          triggerDownload(csvLines.join('\n'), `rs-laundry-transaksi-${dateTag}.csv`, 'text/csv;charset=utf-8');
        }
        setExportStatus({
          type: 'success',
          message: `Berhasil mengunduh ${rows.length} transaksi (${exportFormat.toUpperCase()}).`,
        });
      } else if (exportCategory === 'SKEMA_DB') {
        const schemaSql = `-- RS LAUNDRY - SKEMA DATABASE (TANPA KREDENSIAL & DATA PRODUKSI)
-- Diekspor: ${todayStr}

CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  role TEXT NOT NULL,
  salary NUMERIC(12,2) NOT NULL DEFAULT 0,
  phone VARCHAR(20),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  cost_per_unit NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock_qty NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_name VARCHAR(100) NOT NULL,
  base_price_per_kg NUMERIC(10,2) NOT NULL,
  default_duration_hours INT NOT NULL DEFAULT 48,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(30) UNIQUE NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(25) NOT NULL,
  package_name_cached VARCHAR(100) NOT NULL,
  raw_weight_kg NUMERIC(6,2) NOT NULL,
  billed_weight_kg NUMERIC(6,2) NOT NULL,
  label_color_code VARCHAR(50),
  fragrance_name VARCHAR(50),
  service_speed VARCHAR(50),
  notes TEXT,
  status TEXT DEFAULT 'MENUNGGU_DIPROSES',
  price_per_kg_applied NUMERIC(10,2) NOT NULL,
  total_amount NUMERIC(12,2) NOT NULL,
  calculated_hpp NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method TEXT DEFAULT 'TUNAI',
  payment_status TEXT DEFAULT 'BELUM_LUNAS',
  amount_paid NUMERIC(12,2) NOT NULL DEFAULT 0,
  change_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  estimated_completion_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS operational_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_name VARCHAR(150) NOT NULL,
  category VARCHAR(50) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
`;
        triggerDownload(schemaSql, `rs-laundry-schema-${dateTag}.sql`, 'application/sql');
        setExportStatus({ type: 'success', message: 'Berhasil mengunduh skema database (.sql).' });
      } else if (exportCategory === 'PAKET_KODE') {
        const bundle = `# Paket Kode & Konfigurasi Fitur — RS Laundry
- Cakupan: ${codeScope}
- Tanggal Export: ${todayStr}
- Catatan: Tidak menyertakan node_modules, .next, maupun kredensial rahasia.

## .env.example
\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
\`\`\`

## Daftar File Terkait
- src/components/FinancialReports.tsx (Laporan Keuangan, Modal Print & Export)
- src/components/ReceiptModal.tsx (Struk Masuk & Struk Keluar Termal 58mm)
- src/components/OrdersManager.tsx (Daftar Pesanan, Custom Date, Pagination 10 item)
- src/components/CashierPOS.tsx (Input Transaksi Kasir)
- src/lib/context.tsx (State Global, Supabase & LocalStorage Sync)
`;
        triggerDownload(bundle, `rs-laundry-fitur-${dateTag}.md`, 'text/markdown;charset=utf-8');
        setExportStatus({ type: 'success', message: `Berhasil mengunduh paket kode (${codeScope}).` });
      } else {
        const summary = `RINGKASAN PROGRES & LOG — RS LAUNDRY
Tanggal: ${todayStr}
========================================

Perubahan Terakhir:
1. Filter Custom Date (DD-MM-YYYY) pada Laporan Keuangan & Daftar Pesanan.
2. Pagination maksimal 10 pesanan per halaman di Daftar Pesanan.
3. Seed 492 data pesanan acak (Oktober–Desember 2026) dengan 71,1% catatan khusus pelanggan.
4. Struk Masuk & Struk Keluar Laundry (Bukti Pengambilan) terpisah, dioptimalkan untuk printer termal 58mm.
5. Modal Print & Modal Export pada halaman Laporan Keuangan.

Catatan & Sisa Tugas:
- Pertimbangkan upgrade keamanan Next.js sesuai peringatan npm/next dev.
- Jalankan supabase-seed-orders-okt-des-2026.sql di Supabase SQL Editor bila ingin menyinkronkan penuh ke cloud.
`;
        triggerDownload(
          summary,
          `rs-laundry-progres-${dateTag}.${logFormat}`,
          logFormat === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8'
        );
        setExportStatus({ type: 'success', message: `Berhasil mengunduh ringkasan progres (.${logFormat}).` });
      }
    } catch (err) {
      setExportStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal membuat file export.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Form Tambah Biaya Operasional Toko
  const [expenseName, setExpenseName] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('LISTRIK_AIR');
  const [expenseAmount, setExpenseAmount] = useState<number | ''>('');
  const [expenseDate, setExpenseDate] = useState(todayStr);

  // Filter Orders & Expenses berdasarkan periode waktu
  const filterByDate = (dateStr: string) => {
    if (period === 'ALL') return true;
    const itemDateStr = dateStr.split('T')[0];
    if (startDate && itemDateStr < startDate) return false;
    if (endDate && itemDateStr > endDate) return false;
    return true;
  };

  const periodOrders = orders.filter(o => filterByDate(o.created_at));
  const periodExpenses = expenses.filter(e => filterByDate(e.expense_date));

  // PERHITUNGAN KEUANGAN
  // 1. Pendapatan Kotor (Omzet)
  const grossRevenue = periodOrders.reduce((sum, o) => sum + o.total_amount, 0);

  // 2. Total HPP Pemakaian Bahan Baku (Parfum, Plastik, Pita Label, Deterjen)
  const totalMaterialHPP = periodOrders.reduce((sum, o) => sum + (o.calculated_hpp || 0), 0);

  // 3. Untung Kotor (Gross Profit = Omzet - HPP Bahan)
  const grossProfit = grossRevenue - totalMaterialHPP;

  // 4. Pengeluaran Operasional Toko Lainnya (Listrik, Gas Boiler, Sewa, Hanger)
  const totalOperationalExpenses = periodExpenses.reduce((sum, e) => sum + e.amount, 0);

  // 5. Untung Bersih (Net Profit = Untung Kotor - Biaya Operasional)
  const netProfit = grossProfit - totalOperationalExpenses;
  const isLoss = netProfit < 0;

  // Total Kilogram Dicuci
  const totalKgProcessed = periodOrders.reduce((sum, o) => sum + o.billed_weight_kg, 0);

  // ANALISIS KEUNTUNGAN DARI PEMBULATAN BERAT
  // Kebijakan toko: berat dibulatkan ke atas (ceiling), misal 2.7kg → 3kg
  const roundedOrders = periodOrders.filter(
    (o) => o.billed_weight_kg > o.raw_weight_kg
  );
  const totalRoundingProfit = roundedOrders.reduce((sum, o) => {
    const selisihKg = o.billed_weight_kg - o.raw_weight_kg;
    const pricePerKg = o.price_per_kg_applied || (o.raw_weight_kg > 0 ? o.total_amount / o.billed_weight_kg : 0);
    return sum + selisihKg * pricePerKg;
  }, 0);
  const totalRoundedKgSurplus = roundedOrders.reduce(
    (sum, o) => sum + (o.billed_weight_kg - o.raw_weight_kg),
    0
  );

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseName.trim() || !expenseAmount) return;

    await addExpense({
      expense_name: expenseName,
      category: expenseCategory,
      amount: Number(expenseAmount),
      expense_date: expenseDate,
    });

    setExpenseName('');
    setExpenseAmount('');
  };

  const isAdminOnly = userRole === 'ADMIN';

  if (!isAdminOnly) {
    return (
      <div className="p-6 max-w-2xl mx-auto mt-16">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <Lock size={24} />
          </div>
          <h2 className="text-lg font-black text-slate-900">Akses Dibatasi</h2>
          <p className="text-sm text-slate-500">
            Halaman <strong>Laporan Keuangan</strong> hanya dapat diakses oleh role <strong>ADMIN</strong>.
            Role Anda saat ini: <strong className="text-slate-700">{userRole || 'TIDAK DIKETAHUI'}</strong>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-2">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="text-blue-600" size={28} />
            Laporan Keuangan Toko (Untung Bersih & Kotor)
          </h2>
          <p className="text-sm text-slate-500">
            Pilihan laporan berdasarkan Custom Date (tanggal, bulan, tahun) serta analisis modal HPP bahan baku vs pengeluaran toko.
          </p>
        </div>

        {/* Filter Custom Date & Semua Periode */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPeriod('CUSTOM')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${
                period === 'CUSTOM'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar size={14} />
              Custom Date
            </button>
            <button
              onClick={() => setPeriod('ALL')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                period === 'ALL'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Periode
            </button>
          </div>

          {period === 'CUSTOM' && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <div className="relative">
                <div className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5 min-w-[106px] justify-between pointer-events-none">
                  <span>{formatDateDMY(startDate)}</span>
                  <Calendar size={12} className="text-slate-400" />
                </div>
                <input
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(e) => setStartDate(e.target.value)}
                  onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                  aria-label="Tanggal Mulai (DD-MM-YYYY)"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
              <span className="text-xs text-slate-400 font-bold">s/d</span>
              <div className="relative">
                <div className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5 min-w-[106px] justify-between pointer-events-none">
                  <span>{formatDateDMY(endDate)}</span>
                  <Calendar size={12} className="text-slate-400" />
                </div>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                  aria-label="Tanggal Akhir (DD-MM-YYYY)"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleOpenPrintModal}
            className="ml-1 px-3 py-1.5 text-xs font-bold rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-sm flex items-center gap-1.5 transition-all"
          >
            <Printer size={14} />
            Print
          </button>

          <button
            type="button"
            onClick={handleOpenExportModal}
            className="px-3 py-1.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center gap-1.5 transition-all"
          >
            <Download size={14} />
            Export
          </button>
        </div>
      </div>

      {/* Rangkuman 5 Kartu KPI Keuangan */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2">
        {/* Omzet / Pendapatan Kotor */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Omzet Kotor Toko</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {formatRupiah(grossRevenue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <Layers size={13} /> {periodOrders.length} transaksi ({totalKgProcessed} Kg)
          </p>
        </div>

        {/* HPP Bahan Baku */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">HPP Bahan Baku</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <PieChart size={18} />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-700 mt-2">
            {formatRupiah(totalMaterialHPP)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Parfum, Plastik, Pita Label & Deterjen
          </p>
        </div>

        {/* Untung Kotor */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Untung Kotor</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-800 mt-2">
            {formatRupiah(grossProfit)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Margin: {grossRevenue > 0 ? ((grossProfit / grossRevenue) * 100).toFixed(1) : 0}%
          </p>
        </div>

        {/* Untung Bersih (Net Profit) */}
        <div className={`p-5 rounded-2xl border shadow-sm relative overflow-hidden ${
          isLoss
            ? 'bg-red-50 border-red-200'
            : 'bg-gradient-to-br from-emerald-500 to-teal-700 text-white border-transparent'
        }`}>
          <div className="flex justify-between items-start">
            <span className={`text-xs font-bold uppercase tracking-wider ${isLoss ? 'text-red-700' : 'text-emerald-100'}`}>
              Untung Bersih (Net Profit)
            </span>
            <div className={`p-2 rounded-xl ${isLoss ? 'bg-red-100 text-red-700' : 'bg-white/20 text-white'}`}>
              {isLoss ? <TrendingDown size={18} /> : <Wallet size={18} />}
            </div>
          </div>
          <div className={`text-2xl font-black mt-2 ${isLoss ? 'text-red-700' : 'text-white'}`}>
            {formatRupiah(netProfit)}
          </div>
          <p className={`text-[11px] mt-1 ${isLoss ? 'text-red-600 font-semibold' : 'text-emerald-100'}`}>
            {isLoss ? '⚠️ Terjadi Rugi Operasional' : '✓ Bersih Setelah Biaya Operasional'}
          </p>
        </div>

        {/* Kartu KPI: Keuntungan dari Pembulatan Berat */}
        <div className="bg-white p-5 rounded-2xl border border-orange-200 shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-xs text-orange-500 font-bold uppercase tracking-wider">Keuntungan Pembulatan</span>
            <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
              <Scale size={18} />
            </div>
          </div>
          <div className="text-2xl font-black text-orange-700 mt-2">
            {formatRupiah(totalRoundingProfit)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {roundedOrders.length} pesanan dibulatkan · +{totalRoundedKgSurplus.toFixed(2)} kg
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
        {/* Kolom Kiri: Tabel Rincian Transaksi & Margin per Order — melebar ke kanan (9 kol) saat detail dibuka */}
        <div className={`${showProfitDetail ? 'lg:col-span-9 self-start' : 'lg:col-span-7'} min-w-0 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-1.5 transition-all duration-300`}>
          <div className="flex flex-wrap justify-between items-center gap-x-3 gap-y-2 pb-2 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider min-w-0">
              Rincian Keuntungan per Pesanan
            </h3>
            <div className="flex flex-wrap items-center gap-2.5 mr-1">
              <span className="text-xs text-slate-500 font-medium">Periode ini</span>
              <button
                onClick={() => setShowProfitDetail(!showProfitDetail)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 transition-colors"
              >
                {showProfitDetail ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {showProfitDetail ? 'Sembunyikan' : 'Lihat Detail'}
              </button>
            </div>
          </div>

          <div className={`overflow-x-auto ${showProfitDetail ? 'overflow-y-auto max-h-[clamp(18rem,50dvh,30rem)]' : 'max-h-96'}`}>
            <table className={`w-full text-left text-xs ${showProfitDetail ? 'min-w-[640px]' : ''}`}>
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Order</th>
                  <th className="py-2.5 px-3">Tagihan</th>
                  <th className="py-2.5 px-3">HPP Bahan</th>
                  <th className="py-2.5 px-3">Untung Kotor</th>
                  <th className="py-2.5 px-3">Status</th>
                  {showProfitDetail && (
                    <>
                      <th className="py-2.5 px-3">Tanggal</th>
                      <th className="py-2.5 px-3">Paket</th>
                      <th className="py-2.5 px-3 text-center">Berat Tagih</th>
                      <th className="py-2.5 px-3">Pembayaran</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {periodOrders.length === 0 ? (
                  <tr>
                    <td colSpan={showProfitDetail ? 9 : 5} className="py-8 text-center text-slate-400">
                      Tidak ada transaksi pada periode ini.
                    </td>
                  </tr>
                ) : (
                  periodOrders.map((ord) => {
                    const profit = ord.total_amount - (ord.calculated_hpp || 0);
                    return (
                      <tr key={ord.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-900 block">{ord.customer_name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{ord.order_code}</span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          {formatRupiah(ord.total_amount)}
                        </td>
                        <td className="py-2.5 px-3 text-amber-700 font-semibold">
                          {formatRupiah(ord.calculated_hpp)}
                        </td>
                        <td className="py-2.5 px-3 text-emerald-700 font-black">
                          {formatRupiah(profit)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            ord.payment_status === 'LUNAS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {ord.payment_status}
                          </span>
                        </td>
                        {showProfitDetail && (
                          <>
                            <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                              {ord.created_at
                                ? new Date(ord.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
                                : '-'}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 max-w-[180px] truncate" title={ord.package_name_cached || ord.service_speed || '-'}>
                              {ord.package_name_cached || ord.service_speed || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-center text-slate-700 font-semibold whitespace-nowrap">
                              {ord.billed_weight_kg != null ? `${ord.billed_weight_kg} kg` : '-'}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 font-semibold">
                              {ord.payment_method || '-'}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Kolom Kanan: Pengeluaran Operasional Toko (Listrik, Gas, Sewa, dll) — menyusut (3 kol) saat tabel sebelah melebar */}
        <div className={`${showProfitDetail ? 'lg:col-span-3 self-start' : 'lg:col-span-5'} min-w-0 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-1.5 transition-all duration-300`}>
          <div className={`flex ${showProfitDetail ? 'flex-col items-start gap-1' : 'flex-wrap justify-between items-center gap-2'} pb-2 border-b border-slate-100`}>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider min-w-0">
              Biaya Operasional Toko
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs font-bold text-red-600 whitespace-nowrap">
                Total: {formatRupiah(totalOperationalExpenses)}
              </span>
              {showProfitDetail && (
                <button
                  type="button"
                  onClick={() => setShowProfitDetail(false)}
                  title="Kembalikan ukuran normal"
                  aria-label="Kembalikan ukuran normal"
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-colors"
                >
                  <ChevronsLeft size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Form Input Pengeluaran Cepat */}
          <form onSubmit={handleAddExpense} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-700 block">Catat Pengeluaran Baru:</span>
            <div className={`grid ${showProfitDetail ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-2`}>
              <input
                type="text"
                required
                placeholder="Misal: Token Listrik 100rb"
                value={expenseName}
                onChange={(e) => setExpenseName(e.target.value)}
                className={`${showProfitDetail ? '' : 'sm:col-span-2 '}px-3 py-1.5 text-xs rounded-lg border border-slate-300 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 text-black`}
              />
              <input
                type="number"
                required
                placeholder="Nominal (Rp)"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value === '' ? '' : Number(e.target.value))}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
              />
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 font-medium text-black"
              />
            </div>
            <button
              type="submit"
              className="w-full py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus size={14} /> Catat Pengeluaran
            </button>
          </form>

          {/* List Pengeluaran Periode Ini */}
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {periodExpenses.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-4">Belum ada catatan pengeluaran.</p>
            ) : (
              periodExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex justify-between items-center gap-2 p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 text-xs transition-colors"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 block truncate">{exp.expense_name}</span>
                    <span className="text-[10px] text-slate-400">{exp.expense_date}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-red-600">{formatRupiah(exp.amount)}</span>
                    <button
                      onClick={() => deleteExpense(exp.id)}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* SEKSI: ANALISIS KEUNTUNGAN PEMBULATAN BERAT (Kebijakan Ceiling) */}
      <div className="bg-white rounded-2xl border border-orange-200 shadow-sm p-5 space-y-1.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-orange-100">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
              <Scale size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Analisis Keuntungan Pembulatan Berat
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Kebijakan toko: berat dibulatkan ke atas (misal 2,7 kg → 3 kg). Selisih ini menghasilkan pendapatan ekstra.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="text-right">
              <div className="text-lg font-black text-orange-700">{formatRupiah(totalRoundingProfit)}</div>
              <div className="text-[10px] text-slate-500">
                {roundedOrders.length} dari {periodOrders.length} pesanan · +{totalRoundedKgSurplus.toFixed(2)} kg total selisih
              </div>
            </div>
            <button
              onClick={() => setShowRoundingDetail(!showRoundingDetail)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-xl text-xs font-bold border border-orange-200 transition-colors"
            >
              {showRoundingDetail ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showRoundingDetail ? 'Sembunyikan' : 'Lihat Detail'}
            </button>
          </div>
        </div>

        {/* Ringkasan Banner */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-orange-50 rounded-xl p-3 text-center border border-orange-100">
            <div className="text-xl font-black text-orange-700">{roundedOrders.length}</div>
            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Pesanan Dibulatkan</div>
          </div>
          <div className="bg-orange-50 rounded-xl p-3 text-center border border-orange-100">
            <div className="text-xl font-black text-orange-700">+{totalRoundedKgSurplus.toFixed(2)} kg</div>
            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Total Selisih Berat</div>
          </div>
          <div className="bg-orange-50 rounded-xl p-3 text-center border border-orange-100">
            <div className="text-xl font-black text-orange-700">{formatRupiah(totalRoundingProfit)}</div>
            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Total Pendapatan Ekstra</div>
          </div>
        </div>

        {/* Tabel Detail per Pesanan */}
        {showRoundingDetail && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-orange-50 border-b border-orange-200 text-orange-700 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">No. Order</th>
                  <th className="py-2.5 px-3">Pelanggan</th>
                  <th className="py-2.5 px-3 text-center">Berat Asli</th>
                  <th className="py-2.5 px-3 text-center">Berat Tagih</th>
                  <th className="py-2.5 px-3 text-center">Selisih</th>
                  <th className="py-2.5 px-3 text-right">Harga/kg</th>
                  <th className="py-2.5 px-3 text-right">Pendapatan Ekstra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-50 font-medium">
                {roundedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      Tidak ada pesanan dengan pembulatan berat pada periode ini.
                    </td>
                  </tr>
                ) : (
                  roundedOrders.map((ord) => {
                    const selisihKg = ord.billed_weight_kg - ord.raw_weight_kg;
                    const pricePerKg = ord.price_per_kg_applied || (ord.raw_weight_kg > 0 ? ord.total_amount / ord.billed_weight_kg : 0);
                    const ekstra = selisihKg * pricePerKg;
                    return (
                      <tr key={ord.id} className="hover:bg-orange-50 transition-colors">
                        <td className="py-2.5 px-3 font-mono text-[10px] text-slate-500">{ord.order_code}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{ord.customer_name}</td>
                        <td className="py-2.5 px-3 text-center text-slate-600">{ord.raw_weight_kg} kg</td>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-900">{ord.billed_weight_kg} kg</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="bg-orange-100 text-orange-700 font-black px-2 py-0.5 rounded-lg text-[11px]">
                            +{selisihKg.toFixed(2)} kg
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600">{formatRupiah(pricePerKg)}</td>
                        <td className="py-2.5 px-3 text-right font-black text-orange-700">{formatRupiah(ekstra)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {roundedOrders.length > 0 && (
                <tfoot className="bg-orange-100 border-t-2 border-orange-300">
                  <tr>
                    <td colSpan={4} className="py-2.5 px-3 font-black text-slate-700 text-xs uppercase tracking-wider">
                      Total Keuntungan Pembulatan
                    </td>
                    <td className="py-2.5 px-3 text-center font-black text-orange-700">
                      +{totalRoundedKgSurplus.toFixed(2)} kg
                    </td>
                    <td className="py-2.5 px-3"></td>
                    <td className="py-2.5 px-3 text-right font-black text-orange-700 text-sm">
                      {formatRupiah(totalRoundingProfit)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>

      {/* Modal Pilihan Kategori Print Laporan */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Printer size={18} className="text-blue-600" />
                  Cetak Laporan Keuangan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih kategori laporan dan rentang tanggal sebelum mencetak.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Pilihan Kategori Laporan (Radio Button) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Pilih Kategori Laporan
              </label>
              <div className="space-y-2">
                {reportCategories.map((cat) => (
                  <label
                    key={cat.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      printCategory === cat.id
                        ? 'border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="printCategory"
                      value={cat.id}
                      checked={printCategory === cat.id}
                      onChange={() => setPrintCategory(cat.id)}
                      className="mt-0.5 accent-blue-600"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <FileText size={13} className="text-blue-600" />
                        {cat.label}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{cat.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Filter Rentang Tanggal di Dalam Modal */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700">
                Rentang Tanggal (kosongkan untuk semua periode)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="block text-[11px] text-slate-500 mb-1">Tanggal Mulai</span>
                  <div className="relative">
                    <div className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between pointer-events-none">
                      <span>{formatDateDMY(printStartDate)}</span>
                      <Calendar size={14} className="text-slate-400" />
                    </div>
                    <input
                      type="date"
                      value={printStartDate}
                      max={printEndDate || undefined}
                      onChange={(e) => setPrintStartDate(e.target.value)}
                      onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                      aria-label="Tanggal Mulai Cetak"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] text-slate-500 mb-1">Tanggal Selesai</span>
                  <div className="relative">
                    <div className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between pointer-events-none">
                      <span>{formatDateDMY(printEndDate)}</span>
                      <Calendar size={14} className="text-slate-400" />
                    </div>
                    <input
                      type="date"
                      value={printEndDate}
                      min={printStartDate || undefined}
                      onChange={(e) => setPrintEndDate(e.target.value)}
                      onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                      aria-label="Tanggal Selesai Cetak"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Tombol Aksi */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handlePrintReport}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <Printer size={14} />
                Cetak Laporan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Export Data & Konfigurasi */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Download size={18} className="text-emerald-600" />
                  Export Data &amp; Konfigurasi
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih item yang ingin diekspor sesuai hak akses role ({userRole || 'ADMIN'}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {exportStatus && (
              <div
                className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                  exportStatus.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {exportStatus.type === 'success' ? (
                  <CheckCircle2 size={15} className="shrink-0" />
                ) : (
                  <AlertCircle size={15} className="shrink-0" />
                )}
                <span>{exportStatus.message}</span>
              </div>
            )}

            <div className="space-y-2">
              {/* Opsi 1: Semua Role */}
              <label
                className={`block p-3 rounded-xl border cursor-pointer transition-all ${
                  exportCategory === 'DATA_TRANSAKSI'
                    ? 'border-emerald-600 bg-emerald-50/60'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="exportCategory"
                    checked={exportCategory === 'DATA_TRANSAKSI'}
                    onChange={() => setExportCategory('DATA_TRANSAKSI')}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="text-xs font-bold text-slate-900">
                      1. Data Transaksi &amp; Laporan (.csv / .json)
                    </div>
                    {exportCategory === 'DATA_TRANSAKSI' && (
                      <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="relative">
                            <div className="px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg flex items-center justify-between pointer-events-none">
                              <span>{formatDateDMY(exportStartDate)}</span>
                              <Calendar size={12} className="text-slate-400" />
                            </div>
                            <input
                              type="date"
                              value={exportStartDate}
                              onChange={(e) => setExportStartDate(e.target.value)}
                              onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                          <div className="relative">
                            <div className="px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg flex items-center justify-between pointer-events-none">
                              <span>{formatDateDMY(exportEndDate)}</span>
                              <Calendar size={12} className="text-slate-400" />
                            </div>
                            <input
                              type="date"
                              value={exportEndDate}
                              onChange={(e) => setExportEndDate(e.target.value)}
                              onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <select
                            value={exportFormat}
                            onChange={(e) => setExportFormat(e.target.value as 'csv' | 'json')}
                            className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-700"
                          >
                            <option value="csv">Format CSV (.csv)</option>
                            <option value="json">Format JSON (.json)</option>
                          </select>
                          <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={maskCustomerData}
                              onChange={(e) => setMaskCustomerData(e.target.checked)}
                              className="accent-emerald-600"
                            />
                            <span>Masking nama &amp; kontak</span>
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </label>

              {/* Opsi 2: Admin/Owner */}
              <label
                className={`block p-3 rounded-xl border transition-all ${
                  !isPrivileged
                    ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200'
                    : exportCategory === 'SKEMA_DB'
                    ? 'border-emerald-600 bg-emerald-50/60 cursor-pointer'
                    : 'border-slate-200 hover:border-slate-300 cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="exportCategory"
                    disabled={!isPrivileged}
                    checked={exportCategory === 'SKEMA_DB'}
                    onChange={() => setExportCategory('SKEMA_DB')}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div className="flex-1">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      2. Skema &amp; Migrasi Database (.sql)
                      {!isPrivileged && <Lock size={12} className="text-slate-400" />}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Struktur tabel &amp; kolom terbaru tanpa kredensial atau data produksi.
                    </p>
                  </div>
                </div>
              </label>

              {/* Opsi 3: Admin/Owner */}
              <label
                className={`block p-3 rounded-xl border transition-all ${
                  !isPrivileged
                    ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200'
                    : exportCategory === 'PAKET_KODE'
                    ? 'border-emerald-600 bg-emerald-50/60 cursor-pointer'
                    : 'border-slate-200 hover:border-slate-300 cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="exportCategory"
                    disabled={!isPrivileged}
                    checked={exportCategory === 'PAKET_KODE'}
                    onChange={() => setExportCategory('PAKET_KODE')}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      3. Paket Kode &amp; Konfigurasi Fitur (.md)
                      {!isPrivileged && <Lock size={12} className="text-slate-400" />}
                    </div>
                    {isPrivileged && exportCategory === 'PAKET_KODE' && (
                      <select
                        value={codeScope}
                        onChange={(e) => setCodeScope(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-lg font-medium text-slate-700"
                      >
                        <option value="Cetak Struk & Laporan">Cetak Struk &amp; Laporan</option>
                        <option value="Auth/Role/RLS Supabase">Auth/Role/RLS Supabase</option>
                        <option value="Komponen Export Modal">Komponen Export Modal</option>
                      </select>
                    )}
                  </div>
                </div>
              </label>

              {/* Opsi 4: Admin/Owner */}
              <label
                className={`block p-3 rounded-xl border transition-all ${
                  !isPrivileged
                    ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200'
                    : exportCategory === 'RINGKASAN_PROGRES'
                    ? 'border-emerald-600 bg-emerald-50/60 cursor-pointer'
                    : 'border-slate-200 hover:border-slate-300 cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="exportCategory"
                    disabled={!isPrivileged}
                    checked={exportCategory === 'RINGKASAN_PROGRES'}
                    onChange={() => setExportCategory('RINGKASAN_PROGRES')}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      4. Ringkasan Progres &amp; Log (.md / .txt)
                      {!isPrivileged && <Lock size={12} className="text-slate-400" />}
                    </div>
                    {isPrivileged && exportCategory === 'RINGKASAN_PROGRES' && (
                      <select
                        value={logFormat}
                        onChange={(e) => setLogFormat(e.target.value as 'md' | 'txt')}
                        className="px-2.5 py-1 text-[11px] bg-white border border-slate-200 rounded-lg font-bold text-slate-700"
                      >
                        <option value="md">Markdown (.md)</option>
                        <option value="txt">Plain Text (.txt)</option>
                      </select>
                    )}
                  </div>
                </div>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleDownloadExport}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
              >
                {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                {isExporting ? 'Memproses...' : 'Unduh Export'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
