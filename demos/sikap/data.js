export const SIKAP_ROLES = {
  keuangan: { key: 'keuangan', label: 'User Keuangan', name: 'Ahmad', initials: 'AH', unit: 'Bagian Keuangan', canWrite: true },
  pimpinan: { key: 'pimpinan', label: 'Pimpinan', name: 'Pimpinan Pusjar', initials: 'PP', unit: 'Pimpinan', canWrite: false },
  admin_keuangan: { key: 'admin_keuangan', label: 'Admin Keuangan', name: 'Siti', initials: 'ST', unit: 'Bagian Umum', canWrite: true },
  user: { key: 'user', label: 'User (Read-Only)', name: 'Staf Monitoring', initials: 'SM', unit: 'Bagian Umum', canWrite: false },
};

export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export const MONTH_FULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function createInitialSikapState() {
  return {
    role: 'keuangan',
    year: 2026,
    activePage: 'dashboard',
    dashboardTab: 'ringkasan',
    months: [
      {
        bulan: 1,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 300000000, realisasi: 280000000 },
          { kode: 'B.BAHAN', nama: 'Belanja Bahan', target: 150000000, realisasi: 150000000 },
          { kode: 'B.PD', nama: 'Belanja Perjalanan Dinas Biasa', target: 200000000, realisasi: 200000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 150000000 },
        ],
      },
      {
        bulan: 2,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 300000000, realisasi: 250000000 },
          { kode: 'B.BAHAN', nama: 'Belanja Bahan', target: 150000000, realisasi: 130000000 },
          { kode: 'B.PD', nama: 'Belanja Perjalanan Dinas Biasa', target: 150000000, realisasi: 150000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 150000000 },
        ],
      },
      {
        bulan: 3,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 230000000 },
          { kode: 'B.BAHAN', nama: 'Belanja Bahan', target: 150000000, realisasi: 150000000 },
          { kode: 'B.PD', nama: 'Belanja Perjalanan Dinas Biasa', target: 180000000, realisasi: 160000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 250000000, realisasi: 180000000 },
        ],
      },
      {
        bulan: 4,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 300000000, realisasi: 300000000 },
          { kode: 'B.BAHAN', nama: 'Belanja Bahan', target: 150000000, realisasi: 150000000 },
          { kode: 'B.PD', nama: 'Belanja Perjalanan Dinas Biasa', target: 180000000, realisasi: 170000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 220000000, realisasi: 200000000 },
        ],
      },
      {
        bulan: 5,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 250000000 },
          { kode: 'B.BAHAN', nama: 'Belanja Bahan', target: 130000000, realisasi: 130000000 },
          { kode: 'B.PD', nama: 'Belanja Perjalanan Dinas Biasa', target: 200000000, realisasi: 200000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 200000000 },
        ],
      },
      {
        bulan: 6,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 225000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 180000000 },
        ],
      },
      {
        bulan: 7,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 210000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 190000000 },
        ],
      },
      {
        bulan: 8,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 200000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 175000000 },
        ],
      },
      {
        bulan: 9,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 230000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 165000000 },
        ],
      },
      {
        bulan: 10,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 210000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 160000000 },
        ],
      },
      {
        bulan: 11,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 205000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 170000000 },
        ],
      },
      {
        bulan: 12,
        items: [
          { kode: 'B.HONOR', nama: 'Belanja Honor Output Kegiatan', target: 250000000, realisasi: 185000000 },
          { kode: 'B.OPERASIONAL', nama: 'Operasional Perkantoran & Pimpinan', target: 200000000, realisasi: 130000000 },
        ],
      },
    ],
    pengadaans: [
      {
        id: 1,
        kode: 'PGD-00045',
        nama: 'Renovasi Gedung Pembelajaran & Asrama',
        jenis: 'Kontrak',
        nilai: 850000000,
        penyedia: 'PT Karya Mandiri Sulsel',
        periode: 'Agu - Des 2026',
        tahapans: [
          { nama: 'Perencanaan', selesai: true, kendala: '' },
          { nama: 'Pemilihan Penyedia', selesai: true, kendala: '' },
          { nama: 'Penetapan', selesai: true, kendala: '' },
          { nama: 'Kontrak', selesai: true, kendala: '' },
          { nama: 'Serah Terima', selesai: false, kendala: 'Menunggu pemeriksaan akhir volume pekerjaan oleh PPK.' },
        ],
      },
      {
        id: 2,
        kode: 'PGD-00046',
        nama: 'Pengadaan Perangkat Jaringan & Server LAN',
        jenis: 'Kontrak',
        nilai: 420000000,
        penyedia: 'CV Nusantara Teknika',
        periode: 'Okt - Des 2026',
        tahapans: [
          { nama: 'Perencanaan', selesai: true, kendala: '' },
          { nama: 'Pemilihan Penyedia', selesai: true, kendala: '' },
          { nama: 'Penetapan', selesai: false, kendala: 'Klarifikasi spesifikasi teknis switch core 48-port.' },
          { nama: 'Kontrak', selesai: false, kendala: '' },
          { nama: 'Serah Terima', selesai: false, kendala: '' },
        ],
      },
      {
        id: 3,
        kode: 'PGD-00047',
        nama: 'Pengadaan Perlengkapan Kelas & Modul Diklat',
        jenis: 'Barang',
        nilai: 195000000,
        penyedia: 'PT Graha Edukasi Makassar',
        periode: 'Mei - Sep 2026',
        tahapans: [
          { nama: 'Perencanaan', selesai: true, kendala: '' },
          { nama: 'Pemilihan Penyedia', selesai: true, kendala: '' },
          { nama: 'Penetapan', selesai: true, kendala: '' },
          { nama: 'Kontrak', selesai: true, kendala: '' },
          { nama: 'Serah Terima', selesai: true, kendala: '' },
        ],
      },
      {
        id: 4,
        kode: 'PGD-00048',
        nama: 'Jasa Konsultan Evaluasi Kurikulum PKN Tk. II',
        jenis: 'Jasa',
        nilai: 140000000,
        penyedia: 'Lembaga Riset Kebijakan Publik',
        periode: 'Nov - Des 2026',
        tahapans: [
          { nama: 'Perencanaan', selesai: true, kendala: '' },
          { nama: 'Pemilihan Penyedia', selesai: false, kendala: 'Penyesuaian jadwal presentasi proposal teknis.' },
          { nama: 'Penetapan', selesai: false, kendala: '' },
          { nama: 'Kontrak', selesai: false, kendala: '' },
          { nama: 'Serah Terima', selesai: false, kendala: '' },
        ],
      },
    ],
    pnbp: [
      { id: 1, kategori: 'Pendapatan Diklat', sub: 'PKN II', target: 19200000, realisasi: 17600000, pesertaTarget: 70, pesertaReal: 66 },
      { id: 2, kategori: 'Pendapatan Diklat', sub: 'PKA', target: 24480000, realisasi: 23664000, pesertaTarget: 240, pesertaReal: 232 },
      { id: 3, kategori: 'Pendapatan Diklat', sub: 'Latsar CPNS', target: 149088000, realisasi: 142500000, pesertaTarget: 2362, pesertaReal: 2258 },
      { id: 4, kategori: 'Pendapatan Diklat', sub: 'Pelatihan AKPK', target: 774000, realisasi: 774000, pesertaTarget: 30, pesertaReal: 30 },
      { id: 5, kategori: 'Pendapatan Diklat', sub: 'Uji Kompetensi', target: 1536000, realisasi: 1408000, pesertaTarget: 80, pesertaReal: 74 },
      { id: 6, kategori: 'Sewa Sarana & Prasarana', sub: 'Sewa Gedung, Asrama & Kelas', target: 144000000, realisasi: 132000000, pesertaTarget: 0, pesertaReal: 0 },
    ],
    kendalas: [
      { id: 1, tanggal: '2026-12-10', kategori: 'Administrasi', deskripsi: 'Dokumen pertanggungjawaban kegiatan belum lengkap dari unit pengusul.', dampak: 'Menghambat pencairan termin akhir', tindak_lanjut: 'Koordinasi percepatan kelengkapan SPJ', status: 'Proses' },
      { id: 2, tanggal: '2026-11-20', kategori: 'Teknis', deskripsi: 'Spesifikasi teknis paket jaringan masih menunggu konfirmasi akhir.', dampak: 'Keterlambatan jadwal penetapan penyedia', tindak_lanjut: 'Rapat koordinasi PPK dan tim IT', status: 'Selesai' },
    ],
    akselerasi: [
      { id: 1, kegiatan: 'Percepatan penyelesaian dokumen pencairan anggaran', jangka_waktu: 'Oktober - Desember 2026', progress: 78, keterangan: 'Koordinasi kelengkapan SPJ harian bersama unit terkait' },
      { id: 2, kegiatan: 'Percepatan proses pengadaan barang dan jasa', jangka_waktu: 'Oktober - Desember 2026', progress: 65, keterangan: 'Pemantauan jadwal tahapan dan tindak lanjut penyedia' },
      { id: 3, kegiatan: 'Monitoring realisasi anggaran setiap minggu', jangka_waktu: 'Mingguan s.d. Desember 2026', progress: 85, keterangan: 'Evaluasi deviasi target bulanan bersama pimpinan' },
    ],
    tasks: [
      { id: 1, judul: 'Kirim Laporan Final Realisasi ke Pimpinan', tanggal: '2026-12-19', assignee: 'Siti', status: 'belum', urgency: 'Terlambat 2 hari' },
      { id: 2, judul: 'Input Realisasi Honor Output Desember', tanggal: '2026-12-21', assignee: 'Ahmad', status: 'proses', urgency: 'Hari ini' },
      { id: 3, judul: 'Review Laporan Bulanan & PNBP', tanggal: '2026-12-22', assignee: 'Ahmad', status: 'belum', urgency: 'Besok' },
      { id: 4, judul: 'Rapat Evaluasi Penyerapan Triwulan IV', tanggal: '2026-12-24', assignee: 'Siti', status: 'belum', urgency: '3 hari lagi' },
      { id: 5, judul: 'Update Data PNBP Latsar & Sewa', tanggal: '2026-12-28', assignee: 'Ahmad', status: 'belum', urgency: '7 hari lagi' },
      { id: 6, judul: 'Input Target Awal Bulan Desember', tanggal: '2026-12-11', assignee: 'Ahmad', status: 'selesai', urgency: 'Selesai' },
    ],
    auditLogs: [
      { id: 1, waktu: '2026-12-21 08:10', user: 'Ahmad', action: 'UPDATE', module: 'Realisasi', detail: 'Memperbarui realisasi Belanja Honor Output Desember menjadi Rp185.000.000.' },
      { id: 2, waktu: '2026-12-18 15:24', user: 'Ahmad', action: 'UPDATE', module: 'Pengadaan', detail: 'Menandai tahap Kontrak selesai pada paket PGD-00045 (progress 80%).' },
      { id: 3, waktu: '2026-12-15 10:05', user: 'Siti', action: 'CREATE', module: 'Task Bulanan', detail: 'Menambahkan agenda Rapat Evaluasi Penyerapan Triwulan IV.' },
    ],
  };
}
