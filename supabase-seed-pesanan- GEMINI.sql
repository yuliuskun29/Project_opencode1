-- ==============================================================================
-- SEED PESANAN RS LAUNDRY (345 DATA, OKT–DES 2026)
-- Catatan unik (tanpa duplikat) pada 220 pesanan (~63.8% dari total)
-- Target: public.pesanan (Skema Bahasa Indonesia)
-- ==============================================================================
BEGIN;

WITH seq AS (
  SELECT generate_series(1, 345) AS n
),
nama_depan AS (
  SELECT ARRAY[
    'Tri', 'Kartika', 'Mega', 'Arif', 'Nadia', 'Nur', 'Vina', 'Laras', 'Rizky', 'Ayu',
    'Dimas', 'Salsa', 'Fajar', 'Intan', 'Bagus', 'Putri', 'Hendra', 'Citra', 'Bayu', 'Dewi',
    'Eko', 'Fitri', 'Galih', 'Hana', 'Ilham', 'Jihan', 'Kurnia', 'Lia', 'Maulana', 'Niken'
  ] AS arr
),
nama_belakang AS (
  SELECT ARRAY[
    'Kusuma', 'Ningsih', 'Fauzi', 'Khasanah', 'Susanto', 'Kurniawan', 'Maharani', 'Maulana',
    'Siregar', 'Azizah', 'Pratama', 'Wulandari', 'Saputra', 'Rahma', 'Hidayat', 'Permata',
    'Wijaya', 'Anggraini', 'Gunawan', 'Kirana', 'Santoso', 'Puspita', 'Setiawan', 'Lestari'
  ] AS arr
),
aroma_pool AS (
  SELECT ARRAY[
    'Sakura Blossom', 'Ocean Fresh', 'Sweet Vanilla Gold', 'Lavender', 'Downy Mystique'
  ] AS arr
),
warna_pool AS (
  SELECT ARRAY['Biru', 'Merah', 'Hijau', 'Kuning', 'Ungu', 'Hitam'] AS arr
),
cat_aksi AS (
  SELECT ARRAY[
    'Tolong pisahkan pakaian putih dan warna gelap',
    'Minta ekstra pewangi saat proses finishing',
    'Harap cek semua saku celana dan jaket sebelum dicuci',
    'Tolong bungkus plastik terpisah berdasarkan jenis pakaian',
    'Jangan gunakan pemutih atau bahan kimia keras',
    'Setrika dengan suhu sedang saja agar bahan tidak mengkilap',
    'Ada noda makanan ringan, mohon disikat perlahan',
    'Kancing kemeja harap dicek dan disetrika hati-hati',
    'Tolong dilipat rapi ukuran kecil untuk masuk koper',
    'Pisahkan pakaian anak dan dewasa dalam kantong berbeda',
    'Mohon pastikan kerah baju disikat lebih bersih',
    'Gunakan gantungan plastik tipis untuk kemeja putih',
    'Hindari pengering suhu tinggi pada kaos sablon',
    'Tolong prioritaskan selesainya sebelum sore hari',
    'Harap perhatikan resleting celana panjang saat dicuci',
    'Bagian ujung lengan baju agak kotor, mohon dibantu',
    'Jangan terlalu banyak parfum pada pakaian tidur',
    'Mohon dikemas rapi karena langsung dibawa bepergian',
    'Ada beberapa pakaian berbahan tipis mudah kusut',
    'Tolong pisahkan handuk dan pakaian harian'
  ] AS arr
),
cat_detail AS (
  SELECT ARRAY[
    'nanti diambil sekitar jam 17.00',
    'kabari lewat WA kalau sudah selesai',
    'pembayaran dilunasi saat serah terima',
    'untuk keperluan kerja besok pagi',
    'mohon diletakkan di rak paling atas',
    'ada 2 potong kemeja lengan panjang',
    'titipan ibu, mohon nota disimpan',
    'bagian kerah sudah agak menguning',
    'kalau bisa dibungkus double plastik',
    'jangan lupa pisahkan kaos kaki di kantong kecil',
    'diambil oleh adik saya nanti sore',
    'minta dilipat agak lebar jangan terlalu tipis',
    'ada 1 celana jeans warna biru tua',
    'terima kasih sebelumnya atas pelayanannya',
    'kalau selesai lebih cepat boleh langsung dikabari',
    'mohon dicek apakah ada peniti yang tertinggal',
    'pakaian baru sekali pakai hanya berdebu',
    'jangan dicampur dengan pesanan lain ya',
    'ada 3 potong baju sekolah anak',
    'minta plastik jinjing ukuran besar saja'
  ] AS arr
),
paket_ref AS (
  SELECT id_paket, nama_paket, tarif_dasar_per_kg, perkiraan_durasi_jam
  FROM public.paket_layanan
  WHERE status_aktif_paket = true
),
generated_orders AS (
  SELECT
    s.n,
    CASE
      WHEN s.n <= 115 THEN 'OKT2026'
      WHEN s.n <= 230 THEN 'NOV2026'
      ELSE 'DES2026'
    END AS periode_kode,
    nd.arr[1 + (abs(hashtext('nd_' || s.n)) % array_length(nd.arr, 1))]
      || ' '
      || nb.arr[1 + (abs(hashtext('nb_' || s.n)) % array_length(nb.arr, 1))] AS nama_pelanggan,
    '08' || lpad((1000000000 + (abs(hashtext('hp_' || s.n)) % 899999999))::text, 10, '0') AS no_hp_pelanggan,
    pk.id_paket,
    pk.nama_paket AS nama_paket_tercatat,
    pk.tarif_dasar_per_kg AS tarif_per_kg_diterapkan,
    pk.perkiraan_durasi_jam,
    round((1.5 + (abs(hashtext('berat_' || s.n)) % 76) / 10.0)::numeric, 1) AS berat_asli_kg,
    GREATEST(1, ceil((1.5 + (abs(hashtext('berat_' || s.n)) % 76) / 10.0) * 2) / 2)::numeric AS berat_tagih_kg,
    wp.arr[1 + (abs(hashtext('warna_' || s.n)) % array_length(wp.arr, 1))] AS kode_warna_pita,
    ap.arr[1 + (abs(hashtext('aroma_' || s.n)) % array_length(ap.arr, 1))] AS nama_aroma_parfum,
    CASE
      WHEN pk.perkiraan_durasi_jam <= 24 THEN 'EXPRESS'
      ELSE 'REGULER'
    END AS kecepatan_layanan,
    (
      CASE
        WHEN s.n <= 115 THEN TIMESTAMP WITH TIME ZONE '2026-10-01 07:00:00+07'
        WHEN s.n <= 230 THEN TIMESTAMP WITH TIME ZONE '2026-11-01 07:00:00+07'
        ELSE TIMESTAMP WITH TIME ZONE '2026-12-01 07:00:00+07'
      END
      + ((abs(hashtext('tgl_' || s.n)) % 2592000) * INTERVAL '1 second')
    ) AS dibuat_pada,
    CASE
      WHEN (abs(hashtext('status_' || s.n)) % 100) < 85 THEN 'SELESAI'
      WHEN (abs(hashtext('status_' || s.n)) % 100) < 95 THEN 'PROSES'
      ELSE 'ANTRIAN'
    END AS status_pesanan,
    CASE
      WHEN (abs(hashtext('bayar_' || s.n)) % 3) = 0 THEN 'TUNAI'
      WHEN (abs(hashtext('bayar_' || s.n)) % 3) = 1 THEN 'QRIS'
      ELSE 'TRANSFER'
    END AS metode_pembayaran,
    -- 220 dari 345 pesanan (~63.8%) diberi catatan UNIK (100% tanpa duplikat)
    CASE
      WHEN s.n <= 220 THEN
        ca.arr[1 + ((s.n - 1) % array_length(ca.arr, 1))]
        || ', '
        || cd.arr[1 + (((s.n - 1) / array_length(ca.arr, 1)) % array_length(cd.arr, 1))]
        || ' [Ref #' || lpad(s.n::text, 3, '0') || '].'
      ELSE NULL
    END AS catatan
  FROM seq s
  CROSS JOIN nama_depan nd
  CROSS JOIN nama_belakang nb
  CROSS JOIN aroma_pool ap
  CROSS JOIN warna_pool wp
  CROSS JOIN cat_aksi ca
  CROSS JOIN cat_detail cd
  CROSS JOIN LATERAL (
    SELECT id_paket, nama_paket, tarif_dasar_per_kg, perkiraan_durasi_jam
    FROM paket_ref
    ORDER BY (abs(hashtext('paket_' || s.n)) + id_paket)
    LIMIT 1
  ) pk
)
INSERT INTO public.pesanan (
  kode_pesanan,
  nama_pelanggan,
  no_hp_pelanggan,
  id_paket,
  nama_paket_tercatat,
  berat_asli_kg,
  berat_tagih_kg,
  kode_warna_pita,
  nama_aroma_parfum,
  kecepatan_layanan,
  dibuat_pada,
  perkiraan_selesai_pada,
  selesai_pada,
  status_pesanan,
  tarif_per_kg_diterapkan,
  total_tagihan,
  total_modal_hpp,
  metode_pembayaran,
  status_pembayaran,
  jumlah_bayar,
  uang_kembalian,
  catatan
)
SELECT
  'RS-' || g.periode_kode || '-' || lpad(g.n::text, 4, '0') AS kode_pesanan,
  g.nama_pelanggan,
  g.no_hp_pelanggan,
  g.id_paket,
  g.nama_paket_tercatat,
  g.berat_asli_kg,
  g.berat_tagih_kg,
  g.kode_warna_pita,
  g.nama_aroma_parfum,
  g.kecepatan_layanan,
  g.dibuat_pada,
  g.dibuat_pada + (g.perkiraan_durasi_jam * INTERVAL '1 hour') AS perkiraan_selesai_pada,
  CASE
    WHEN g.status_pesanan = 'SELESAI' THEN g.dibuat_pada + (g.perkiraan_durasi_jam * INTERVAL '1 hour')
    ELSE NULL
  END AS selesai_pada,
  g.status_pesanan::status_pesanan_enum,
  g.tarif_per_kg_diterapkan,
  (g.berat_tagih_kg * g.tarif_per_kg_diterapkan)::numeric AS total_tagihan,
  round((g.berat_tagih_kg * 1650)::numeric) AS total_modal_hpp,
  g.metode_pembayaran::metode_pembayaran_enum,
  CASE
    WHEN g.status_pesanan = 'SELESAI' THEN 'LUNAS'::status_pembayaran_enum
    WHEN (g.n % 5) = 0 THEN 'BELUM_LUNAS'::status_pembayaran_enum
    ELSE 'LUNAS'::status_pembayaran_enum
  END AS status_pembayaran,
  CASE
    WHEN g.status_pesanan = 'SELESAI' OR (g.n % 5) <> 0 THEN (g.berat_tagih_kg * g.tarif_per_kg_diterapkan)::numeric
    ELSE 0::numeric
  END AS jumlah_bayar,
  0::numeric AS uang_kembalian,
  g.catatan
FROM generated_orders g
ON CONFLICT (kode_pesanan) DO NOTHING;

-- VERIFIKASI HASIL (total, catatan terisi, catatan unik, persentase)
SELECT
  COUNT(*) AS total_pesanan,
  COUNT(*) FILTER (WHERE catatan IS NOT NULL AND btrim(catatan) <> '') AS total_dengan_catatan,
  COUNT(DISTINCT catatan) FILTER (WHERE catatan IS NOT NULL AND btrim(catatan) <> '') AS total_catatan_unik,
  round(
    100.0 * COUNT(*) FILTER (WHERE catatan IS NOT NULL AND btrim(catatan) <> '') / NULLIF(COUNT(*), 0),
    1
  ) AS persen_catatan
FROM public.pesanan;

COMMIT;
NOTIFY pgrst, 'reload schema';