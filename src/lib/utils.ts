// Format Rupiah
export const formatRupiah = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
};

// Format Angka Biasa
export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('id-ID').format(num || 0);
};

/**
 * Logika Pembulatan Timbangan Laundry Ganjil/Pecahan
 * Contoh: 1.1 kg -> 2.0 kg, 1.5 kg -> 2.0 kg, 2.0 kg -> 2.0 kg, 2.1 kg -> 3.0 kg
 */
export const calculateBilledWeight = (rawWeight: number): number => {
  if (isNaN(rawWeight) || rawWeight <= 0) return 0;
  return Math.ceil(rawWeight);
};

// Format Tanggal Indonesia
export const formatIndonesianDateTime = (dateString?: string | null): string => {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return dateString;
  }
};

// Hitung Perkiraan Selesai dari durasi jam
export const calculateEstimatedDate = (hours: number): string => {
  const d = new Date();
  d.setHours(d.getHours() + hours);
  return d.toISOString();
};

// Generate Kode Order Unik
export const generateOrderCode = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const random = Math.floor(1000 + Math.random() * 9000);
  return `WF-${year}${month}${day}-${random}`;
};
