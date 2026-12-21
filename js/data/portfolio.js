export const PROJECT_CATEGORIES = [
  { id: 'all', label: 'Semua' },
  { id: 'cv', label: 'Computer Vision' },
  { id: 'web', label: 'Sistem Web' },
];

export const PROJECTS = [
  {
    id: 'autogate-ocr',
    index: '01',
    featured: true,
    category: 'cv',
    categoryLabel: 'Computer Vision & OCR',
    title: 'AutoGate: Pembacaan Container ID Otomatis',
    context: 'Sistem gerbang otomatis di pelabuhan peti kemas',
    stack: 'Python, YOLOv8, EasyOCR, PyQt5, MySQL',
    description:
      'Membaca nomor kontainer, ID truk, dan plat nomor langsung dari 6 kamera RTSP secara bersamaan. Saya menggabungkan deteksi YOLOv8 dengan tiga mesin OCR (Gemini, EasyOCR, Char-YOLO), validasi check digit ISO 6346, dan integrasi jembatan timbang. Seluruh data masuk ke MySQL dan dipantau operator lewat antarmuka PyQt5.',
    specs: [
      { key: 'Kamera', value: '6 aliran RTSP aktif secara bersamaan' },
      { key: 'Deteksi & OCR', value: 'YOLOv8 dengan Gemini, EasyOCR, dan Char-YOLO' },
      { key: 'Validasi', value: 'Standar ISO 6346 dan data jembatan timbang' },
      { key: 'Aplikasi', value: 'Desktop PyQt5 terhubung ke MySQL' },
    ],
  },
  {
    id: 'pelindo-simoniq',
    index: '02',
    featured: false,
    category: 'web',
    categoryLabel: 'Sistem Web',
    title: 'SiMONIQ: Monitoring Kesiapan Alat',
    context: 'PT Pelindo (Persero) Regional 4',
    stack: 'Laravel, PHP, MySQL, REST API',
    description:
      'Dashboard real-time untuk memantau kesiapan alat operasional di terminal PT Pelindo Regional 4. Tim lapangan dapat mengecek status alat siap pakai, riwayat perawatan, dan potensi kerusakan secara cepat tanpa pencatatan manual.',
    demoUrl: 'demos/simoniq/index.html',
    demoLabel: 'Buka Demo',
  },
  {
    id: 'siperdi',
    index: '03',
    featured: false,
    category: 'web',
    categoryLabel: 'Sistem Web',
    title: 'SiPerdi: Pengelolaan Perjalanan Dinas',
    context: 'Aplikasi administrasi instansi',
    stack: 'Laravel, Tailwind CSS, Vite, MySQL',
    description:
      'Aplikasi web untuk mencatat, memverifikasi, dan merapikan administrasi perjalanan dinas agar alur pelaporan di instansi berjalan lebih cepat dan tertata.',
    demoUrl: 'demos/siperdi/index.html',
    demoLabel: 'Buka Demo',
  },
  {
    id: 'sso-lan',
    index: '04',
    featured: false,
    category: 'web',
    categoryLabel: 'Sistem Web',
    title: 'SSO LAN Pusjar SKMP',
    context: 'Jaringan internal Pusjar SKMP',
    stack: 'PHP, Laravel, Single Sign-On',
    description:
      'Layanan Single Sign-On pada jaringan lokal (LAN) Pusjar SKMP supaya pegawai cukup login satu kali untuk berpindah antar aplikasi internal.',
    demoUrl: 'demos/sso-lan/index.html',
    demoLabel: 'Buka Demo',
  },
  {
    id: 'keuangan-skmp',
    index: '05',
    featured: false,
    category: 'web',
    categoryLabel: 'Sistem Web',
    title: 'SIKAP: Sistem Keuangan & Anggaran',
    context: 'Pusjar SKMP LAN RI',
    stack: 'Laravel, PHP, MySQL, Gemini AI',
    description:
      'Aplikasi pengelolaan keuangan dan anggaran untuk mencatat target dan realisasi belanja, memantau paket pengadaan, penerimaan PNBP, serta rekomendasi prioritas realisasi dengan analisa AI.',
    demoUrl: 'demos/sikap/index.html',
    demoLabel: 'Buka Demo',
  },
  {
    id: 'jagoan-terbang',
    index: '06',
    featured: false,
    category: 'web',
    categoryLabel: 'RESTful API & Sistem Web',
    title: 'JagoanTerbang: RESTful API Penerbangan',
    context: 'Portal API & dokumentasi pengembang',
    stack: 'Laravel, PHP, Laravel Sanctum, REST API, JSON',
    description:
      'Layanan RESTful API data penerbangan Indonesia dengan autentikasi Bearer Token (Laravel Sanctum), dokumentasi endpoint interaktif, dan filter rute berdasarkan kota asal, tujuan, serta maskapai.',
    demoUrl: 'demos/jagoan-terbang/index.html',
    demoLabel: 'Buka Demo',
  },
];

export const TRACK_RECORD = [
  {
    period: 'Agu 2025 - Des 2025',
    role: 'Magang Divisi IT (Full Stack Developer)',
    org: 'PT Pelindo (Persero) Regional 4',
    description:
      'Membangun SiMONIQ (Sistem Monitoring Equipment) dari nol: berdiskusi langsung dengan pengguna di terminal, merancang database, menulis backend dan frontend, sampai uji coba di lapangan.',
  },
  {
    period: '2025 - 2026',
    role: 'Developer Sistem Internal',
    org: 'Pusjar SKMP',
    description:
      'Mengerjakan rangkaian aplikasi web untuk kebutuhan kerja harian instansi, mulai dari SSO jaringan lokal, pencatatan perjalanan dinas (SiPerdi), hingga sistem keuangan dan anggaran.',
  },
  {
    period: '2022 - 2026',
    role: 'Teknik Informatika & Komputer',
    org: 'Politeknik Negeri Ujung Pandang',
    description:
      'Menempuh pendidikan vokasi dengan fokus rekayasa web dan computer vision. Di luar kelas, aktif di Pers Mahasiswa PNUP sebagai Ketua Umum (2023-2024) dan Koordinator Dewan Pers (2024-2025).',
  },
];

export const CAPABILITIES = [
  {
    index: '01',
    title: 'Aplikasi Web & Sistem Informasi',
    description:
      'Membangun aplikasi web yang rapi dan gampang dirawat untuk operasional sehari-hari, termasuk perancangan database, autentikasi terpusat (SSO), dan RESTful API.',
    tools: 'Laravel, PHP, JavaScript, MySQL, RESTful API',
  },
  {
    index: '02',
    title: 'Computer Vision & OCR Lapangan',
    description:
      'Mengolah tangkapan kamera CCTV/RTSP menjadi data siap pakai: mulai dari melatih model deteksi objek, membaca teks dengan OCR, hingga menyambungkannya ke database.',
    tools: 'Python, YOLOv8, EasyOCR, OpenCV, PyQt5',
  },
  {
    index: '03',
    title: 'Pengolahan Data & Machine Learning',
    description:
      'Menyiapkan dataset, melatih model, serta menerapkan aturan validasi agar keluaran sistem akurat saat dipakai di kondisi nyata.',
    tools: 'Python, Data Preprocessing, Model Training, Validasi ISO 6346',
  },
];

export const SOCIAL_LINKS = [
  {
    name: 'LinkedIn',
    handle: 'linkedin.com/in/paskal-arvito-weni',
    url: 'https://www.linkedin.com/in/paskal-arvito-weni',
  },
  {
    name: 'GitHub',
    handle: 'github.com/paaskall',
    url: 'https://github.com/paaskall',
  },
  {
    name: 'Instagram',
    handle: '@paskalll_',
    url: 'https://www.instagram.com/paskalll_/',
  },
  {
    name: 'YouTube',
    handle: '@paskaliitho1001',
    url: 'https://youtube.com/@paskaliitho1001',
  },
];

export const CONTACT_CONFIG = {
  // Opsional: isi dengan URL endpoint Formspree / API backend jika ingin kirim email langsung.
  formEndpoint: '',
  fallbackChannelUrl: 'https://www.linkedin.com/in/paskal-arvito-weni',
  fallbackChannelName: 'LinkedIn',
};
