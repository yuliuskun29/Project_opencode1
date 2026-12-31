import React from 'react';
import { Order } from '@/types';
import { formatRupiah, formatIndonesianDateTime } from '@/lib/utils';
import { Printer, X, MessageSquare } from 'lucide-react';

interface ReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ order, onClose }) => {
  if (!order) return null;

  const isCompleted = order.status === 'SELESAI';
  const receiptTitle = isCompleted
    ? 'Struk Keluar Laundry (Bukti Pengambilan)'
    : 'Struk Masuk Laundry (Tanda Terima)';

  const handlePrint = () => {
    const content = document.getElementById('printable-receipt');
    if (!content) return;

    const printWindow = window.open('', '_blank', 'width=380,height=700');
    if (!printWindow) {
      alert('Popup diblokir browser. Izinkan popup untuk mencetak struk.');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>${receiptTitle} - ${order.order_code}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          @page {
            size: 58mm auto;
            margin: 2mm;
          }
          body {
            font-family: "Courier New", Courier, monospace;
            color: #000;
            background: #fff;
            width: 54mm;
            max-width: 54mm;
            margin: 0 auto;
            padding: 2mm 1mm;
            font-size: 9.5px;
            line-height: 1.35;
          }
          h2 {
            font-size: 13px;
            font-weight: 900;
            letter-spacing: 0.5px;
            text-align: center;
          }
          h3 {
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            margin: 6px 0 3px;
            padding-bottom: 2px;
            border-bottom: 1px dashed #000;
          }
          p { margin: 1.5px 0; word-wrap: break-word; }
          table { width: 100%; border-collapse: collapse; margin-top: 2px; }
          thead { display: none; }
          th, td {
            border: none;
            border-bottom: 1px dotted #999;
            padding: 2.5px 0;
            font-size: 9px;
            vertical-align: top;
          }
          tr:last-child td { border-bottom: none; }
          ul { margin: 2px 0 0; padding-left: 12px; font-size: 8.5px; }
          li { margin-bottom: 1px; }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .text-left { text-align: left; }
          .font-bold, .font-black, .font-semibold { font-weight: 700; }
          .font-medium { font-weight: 600; }
          .text-slate-500, .text-slate-600, .text-slate-700, .text-slate-800, .text-slate-900,
          .text-emerald-700, .text-emerald-800, .text-blue-700, .text-blue-800, .text-amber-700 {
            color: #000;
          }
          .border-b-2 {
            border-bottom: 1.5px dashed #000;
            padding-bottom: 6px;
            margin-bottom: 4px;
          }
          .border-b {
            border-bottom: 1px dashed #000;
            padding-bottom: 5px;
          }
          .border-t {
            border-top: 1px dashed #000;
            padding-top: 5px;
          }
          /* Single column stacked layout for 58mm width */
          .grid {
            display: block;
            margin-top: 4px;
          }
          .grid > div {
            margin-bottom: 2px;
          }
          .flex {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 4px;
          }
          .flex > span:last-child {
            text-align: right;
            max-width: 60%;
            word-break: break-word;
          }
          .rounded-full {
            display: inline-block;
            padding: 2px 6px;
            margin-top: 4px;
            border: 1px solid #000;
            font-size: 8.5px;
            font-weight: 700;
            text-transform: uppercase;
            text-align: center;
          }
          .rounded-xl {
            border: 1px dashed #000;
            padding: 5px;
            margin-top: 6px;
            background: transparent;
          }
          .space-y-1 > * + *, .space-y-1\\.5 > * + * { margin-top: 2px; }
          .h-14 { height: 28px; border-bottom: 1px solid #000; margin-bottom: 2px; }
          .w-44 { width: 46%; font-size: 8.5px; }
          .mt-4, .mt-5, .mt-6 { margin-top: 7px; }
          .pt-2 { padding-top: 4px; }
          .px-4 { padding-left: 0; padding-right: 0; }
          @media print {
            body {
              width: 54mm;
              max-width: 54mm;
              padding: 0;
              margin: 0 auto;
            }
          }
        </style>
      </head>
      <body>
        ${content.innerHTML}
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleSendWhatsApp = () => {
    const cleanPhone = order.customer_phone.replace(/[^0-9]/g, '');
    const phoneWithCountry = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;

    const headerText = isCompleted
      ? `*${receiptTitle.toUpperCase()}*\nHalo Kak *${order.customer_name}*, cucian Anda di *RS LAUNDRY* telah *SELESAI & DISERAHKAN*!\n\n`
      : `*${receiptTitle.toUpperCase()}*\nHalo Kak *${order.customer_name}*, terima kasih telah mencuci di *RS LAUNDRY*!\n\n`;

    const footerText = isCompleted
      ? `\nStatus Pesanan: *SELESAI*\nTerima kasih atas kepercayaan Anda di RS Laundry.`
      : `\nStatus Pesanan: *${order.status.replace(/_/g, ' ')}*\nSimpan nota tanda terima ini untuk pengambilan cucian.`;

    const message =
      headerText +
      `Alamat: Jl. Garis I, Semangat Dalam No.30, Handil Bakti\n\n` +
      `*Kode Pesanan:* ${order.order_code}\n` +
      `*Layanan:* ${order.package_name_cached}\n` +
      `*Berat Asli:* ${order.raw_weight_kg} kg\n` +
      `*Berat Tagih:* ${order.billed_weight_kg} kg\n` +
      `*Aroma Parfum:* ${order.fragrance_name}\n` +
      `*Kode Pita:* ${order.label_color_code}\n` +
      (order.notes ? `*Catatan:* ${order.notes}\n` : '') +
      `*Tanggal Masuk:* ${formatIndonesianDateTime(order.created_at)}\n` +
      (isCompleted
        ? `*Tanggal Selesai:* ${formatIndonesianDateTime(order.completed_at || new Date().toISOString())}\n\n`
        : `*Estimasi Selesai:* ${formatIndonesianDateTime(order.estimated_completion_at)}\n\n`) +
      `*Total Tagihan:* ${formatRupiah(order.total_amount)}\n` +
      `*Metode Pembayaran:* ${order.payment_method} (${order.payment_status.replace(/_/g, ' ')})\n` +
      (order.payment_method === 'TUNAI'
        ? `*Jumlah Bayar:* ${formatRupiah(order.amount_paid)}\n*Kembalian:* ${formatRupiah(order.change_amount)}\n`
        : '') +
      footerText;

    const url = `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const cashierDisplay = order.cashier_name || 'Kasir RS Laundry';
  const statusLabel = order.status.replace(/_/g, ' ');
  const paymentStatusLabel = order.payment_status.replace(/_/g, ' ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 print:static print:bg-white print:p-0">
      <div className="bg-white text-slate-900 rounded-2xl max-w-sm w-full p-4 shadow-2xl relative border border-slate-200 max-h-[92vh] flex flex-col print:shadow-none print:border-none print:rounded-none print:max-w-full print:max-h-none print:p-4">
        {/* Tombol Tutup */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-100 print:hidden"
        >
          <X size={18} />
        </button>

        {/* Konten Struk Profesional */}
        <div id="printable-receipt" className="text-[11px] leading-snug text-slate-800 overflow-y-auto flex-1 pr-1">
          {/* Header / Kop */}
          <div className="text-center pb-3 border-b-2 border-slate-900">
            <h2 className="text-base font-black tracking-wider text-slate-900">RS LAUNDRY</h2>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Jl. Garis I, Semangat Dalam No.30, Handil Bakti &bull; Telp/WA: 0812-3456-7890
            </p>
            <div
              className={`mt-2 inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                isCompleted
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-blue-50 text-blue-800 border-blue-200'
              }`}
            >
              {receiptTitle}
            </div>
          </div>

          {/* Grid Info Pesanan */}
          <div className="space-y-1 mt-3 pb-3 border-b border-slate-200">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Kode Pesanan</span>
              <span className="font-bold text-slate-900">{order.order_code}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Tanggal Masuk</span>
              <span className="font-medium text-right">{formatIndonesianDateTime(order.created_at)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Nama Pelanggan</span>
              <span className="font-semibold text-slate-900 text-right">{order.customer_name}</span>
            </div>
            {isCompleted ? (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Tanggal Selesai</span>
                <span className="font-semibold text-emerald-700 text-right">
                  {formatIndonesianDateTime(order.completed_at || new Date().toISOString())}
                </span>
              </div>
            ) : (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Estimasi Selesai</span>
                <span className="font-semibold text-blue-700 text-right">
                  {formatIndonesianDateTime(order.estimated_completion_at)}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">No. HP / WA</span>
              <span className="font-medium">{order.customer_phone}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Status Pesanan</span>
              <span className={`font-bold ${isCompleted ? 'text-emerald-700' : 'text-blue-700'}`}>
                {statusLabel}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Kasir</span>
              <span className="font-medium">{cashierDisplay}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Layanan Kecepatan</span>
              <span className="font-medium">{order.service_speed}</span>
            </div>
          </div>

          {/* Tabel Rincian */}
          <div className="mt-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              {isCompleted ? 'Rincian Cucian & Tarif' : 'Rincian Penimbangan & Layanan'}
            </h3>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-200 px-3 py-2 text-left font-bold">Keterangan</th>
                  <th className="border border-slate-200 px-3 py-2 text-right font-bold">Detail</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-200 px-3 py-1.5 text-slate-600">Paket Layanan</td>
                  <td className="border border-slate-200 px-3 py-1.5 text-right font-semibold text-slate-900">
                    {order.package_name_cached}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-200 px-3 py-1.5 text-slate-600">Berat Timbangan Asli</td>
                  <td className="border border-slate-200 px-3 py-1.5 text-right font-medium">
                    {order.raw_weight_kg} kg
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-200 px-3 py-1.5 text-slate-600">Berat Ditagih</td>
                  <td className="border border-slate-200 px-3 py-1.5 text-right font-bold text-slate-900">
                    {order.billed_weight_kg} kg
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-200 px-3 py-1.5 text-slate-600">Tarif per kg</td>
                  <td className="border border-slate-200 px-3 py-1.5 text-right font-medium">
                    {formatRupiah(order.price_per_kg_applied)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-200 px-3 py-1.5 text-slate-600">Aroma Parfum</td>
                  <td className="border border-slate-200 px-3 py-1.5 text-right font-medium">
                    {order.fragrance_name}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-200 px-3 py-1.5 text-slate-600">Kode Pita Label</td>
                  <td className="border border-slate-200 px-3 py-1.5 text-right font-medium">
                    {order.label_color_code}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Ringkasan Pembayaran */}
          <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
            <div className="flex justify-between items-center text-sm font-black text-slate-900">
              <span>Total Tagihan</span>
              <span>{formatRupiah(order.total_amount)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Status Pembayaran</span>
                <span
                  className={`font-bold ${
                    order.payment_status === 'LUNAS' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {paymentStatusLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode Pembayaran</span>
                <span className="font-medium">{order.payment_method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Jumlah Bayar</span>
                <span className="font-medium">{formatRupiah(order.amount_paid)}</span>
              </div>
              {isCompleted && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Uang Kembalian</span>
                  <span className="font-medium">{formatRupiah(order.change_amount)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Catatan */}
          <div className="mt-4 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600">
            <p className="font-bold text-slate-800 mb-1">Catatan</p>
            {isCompleted ? (
              <p>
                {order.notes || 'Cucian telah selesai dan diserahkan dalam kondisi baik. Mohon periksa kelengkapan pakaian sebelum meninggalkan toko.'}
              </p>
            ) : (
              <ul className="list-disc pl-4 space-y-0.5">
                {order.notes && <li>{order.notes}</li>}
                <li>Nota wajib dibawa saat pengambilan cucian.</li>
                <li>Klaim ketidaksesuaian maksimal 1x24 jam setelah pengambilan.</li>
                <li>Notifikasi selesai akan dikirim melalui WhatsApp ke {order.customer_phone}.</li>
              </ul>
            )}
          </div>

          {/* Tanda Tangan */}
          <div className="flex justify-between mt-6 px-4 text-xs">
            <div className="w-44 text-center">
              <p className="font-semibold text-slate-700">
                {isCompleted ? 'Diserahkan oleh (Kasir)' : 'Pelanggan'}
              </p>
              <div className="h-14 border-b border-slate-400 mb-1.5" />
              <p className="font-medium text-slate-900">
                {isCompleted ? cashierDisplay : order.customer_name}
              </p>
            </div>
            <div className="w-44 text-center">
              <p className="font-semibold text-slate-700">
                {isCompleted ? 'Diterima oleh (Pelanggan)' : 'Kasir Penerima'}
              </p>
              <div className="h-14 border-b border-slate-400 mb-1.5" />
              <p className="font-medium text-slate-900">
                {isCompleted ? order.customer_name : cashierDisplay}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-5 pt-3 border-t border-dashed border-slate-300 text-center text-[11px] text-slate-500">
            {isCompleted ? (
              <p>Terima kasih atas kepercayaan Anda di RS Laundry.</p>
            ) : (
              <p>Simpan nota tanda terima ini untuk pengambilan cucian.</p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 pt-3 border-t border-slate-200 flex flex-col gap-2 print:hidden">
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-[0.98]"
            >
              <Printer size={15} /> Cetak Struk
            </button>
            <button
              onClick={handleSendWhatsApp}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-[0.98]"
            >
              <MessageSquare size={15} /> Kirim WhatsApp
            </button>
          </div>
          <button
            onClick={onClose}
            className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            Tutup Jendela
          </button>
        </div>
      </div>
    </div>
  );
};
