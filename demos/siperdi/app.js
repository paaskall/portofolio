import {
  bindModalEscape,
  clearDemoState,
  downloadCsv,
  escapeHtml,
  formatDateId,
  formatRupiah,
  initDemoTopbar,
  loadDemoState,
  saveDemoState,
  showToast,
} from '../shared/demo-utils.js';
import {
  COA_OPTIONS,
  createInitialSiperdiState,
  DOC_TYPES,
  ROLES,
  SIGNATORIES,
  STATUS_LAPORAN_META,
  STATUS_UMK_META,
} from './data.js';

const STORAGE_KEY = 'demo_siperdi_v1';

let state = loadDemoState(STORAGE_KEY, createInitialSiperdiState);
let activeView = 'dashboard';
let searchQuery = '';
let statusFilter = 'all';
let formCostRows = [];
let editingLaporanId = null;

const mainEl = document.getElementById('appMain');
const desktopNav = document.getElementById('spDesktopNav');
const mobileNav = document.getElementById('spMobileDrawer');
const mobileToggle = document.getElementById('spMobileToggle');
const roleSelect = document.getElementById('spRoleSelect');
const modalBackdrop = document.getElementById('spModalBackdrop');
const modalTitle = document.getElementById('spModalTitle');
const modalBody = document.getElementById('spModalBody');
const modalClose = document.getElementById('spModalClose');

function persist() {
  saveDemoState(STORAGE_KEY, state);
}

function getCurrentUser() {
  return ROLES[state.role] || ROLES.pegawai;
}

function calcTotalBiaya(items) {
  return (items || []).reduce((sum, row) => sum + (Number(row.qty) || 0) * (Number(row.harga) || 0), 0);
}

function addAudit(aktivitas, objek, detail) {
  const user = getCurrentUser();
  state.auditLogs.unshift({
    id: Date.now(),
    waktu: `2026-12-21 ${new Date().toTimeString().slice(0, 5)} WITA`,
    pengguna: user.name,
    aktivitas,
    objek,
    ip: '10.14.22.12',
    detail,
  });
}

function getNavItemsForRole(roleKey) {
  const pendingUmk = state.perjalanans.filter((p) => p.status === 'MENUNGGU_VERIFIKASI').length;
  const pendingLap = state.perjalanans.filter((p) => p.laporan && p.laporan.status === 'SUBMITTED').length;

  if (roleKey === 'pegawai') {
    return [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'buat-umk', label: 'Buat UMK' },
      { id: 'riwayat', label: 'Riwayat UMK' },
      { id: 'laporan', label: 'Laporan Saya' },
    ];
  }
  if (roleKey === 'keuangan') {
    return [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'verifikasi-umk', label: 'Verifikasi UMK', count: pendingUmk },
      { id: 'verifikasi-laporan', label: 'Verifikasi Laporan', count: pendingLap },
      { id: 'audit', label: 'Audit Trail' },
      { id: 'tarif', label: 'Master Tarif' },
    ];
  }
  if (roleKey === 'pimpinan') {
    return [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'riwayat', label: 'Monitoring UMK' },
      { id: 'audit', label: 'Audit Trail' },
    ];
  }
  return [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'buat-umk', label: 'Buat UMK' },
    { id: 'riwayat', label: 'Riwayat UMK' },
    { id: 'verifikasi-umk', label: 'Verifikasi UMK', count: pendingUmk },
    { id: 'verifikasi-laporan', label: 'Verifikasi Laporan', count: pendingLap },
    { id: 'audit', label: 'Audit Trail' },
    { id: 'tarif', label: 'Master Tarif' },
  ];
}

function renderNav() {
  const items = getNavItemsForRole(state.role);
  if (!items.some((i) => i.id === activeView) && activeView !== 'form-laporan') {
    activeView = 'dashboard';
  }

  const shell = document.getElementById('spAppShell');
  const saSidebar = document.getElementById('spSaSidebar');
  const isSuperAdmin = state.role === 'super-admin';

  if (shell && saSidebar) {
    shell.className = isSuperAdmin ? 'sp-sa-shell' : '';
    saSidebar.hidden = !isSuperAdmin;
    if (isSuperAdmin) {
      saSidebar.innerHTML = `
        <div>
          <div class="sp-sa-head">
            <img src="../assets/logo-siperdi-light.png" alt="Logo SIPERDI" width="512" height="512" style="width:32px;height:32px;object-fit:contain">
            <div>
              <span style="display:block;font-weight:800;color:#ffffff;font-size:0.98rem;line-height:1.1">SIPERDI</span>
              <span style="display:block;font-size:0.68rem;color:#94a3b8;letter-spacing:0.08em;text-transform:uppercase">LAN RI</span>
            </div>
          </div>
          <nav class="sp-sa-nav" aria-label="Navigasi Super Admin">
            ${items.map((item) => `
              <button type="button" class="sp-sa-btn" data-nav="${item.id}" ${activeView === item.id ? 'aria-current="page"' : ''}>
                <span style="flex:1">${escapeHtml(item.label)}</span>
                ${item.count ? `<span class="sp-nav-pill tabular-nums">${item.count}</span>` : ''}
              </button>
            `).join('')}
          </nav>
        </div>
        <div class="sp-sa-footer">
          <span class="sp-sa-avatar" aria-hidden="true">S</span>
          <div>
            <strong style="display:block;color:#ffffff;font-size:0.84rem">Super Administrator</strong>
            <span style="font-size:0.74rem;color:#94a3b8">Super Admin · LAN RI</span>
          </div>
        </div>
      `;
    }
  }

  desktopNav.style.display = isSuperAdmin ? 'none' : '';
  desktopNav.innerHTML = items.map((item) => `
    <button type="button" class="sp-nav-btn" data-nav="${item.id}" ${activeView === item.id ? 'aria-current="page"' : ''}>
      <span>${escapeHtml(item.label)}</span>
      ${item.count ? `<span class="sp-nav-pill tabular-nums">${item.count}</span>` : ''}
    </button>
  `).join('');

  mobileNav.innerHTML = items.map((item) => `
    <button type="button" class="sp-mobile-link" data-nav="${item.id}" ${activeView === item.id ? 'aria-current="page"' : ''}>
      ${escapeHtml(item.label)}${item.count ? ` (${item.count})` : ''}
    </button>
  `).join('');

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeView = btn.dataset.nav;
      searchQuery = '';
      statusFilter = 'all';
      mobileNav.hidden = true;
      mobileToggle.setAttribute('aria-expanded', 'false');
      renderNav();
      renderView();
    });
  });
}

function openModal(title, html) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modalBackdrop.hidden = false;
  modalClose.focus();
}

function closeModal() {
  modalBackdrop.hidden = true;
  modalBody.innerHTML = '';
}

function statusBadge(status) {
  const meta = STATUS_UMK_META[status] || { label: status, cls: 'sp-badge--slate' };
  return `<span class="sp-badge ${meta.cls}">${escapeHtml(meta.label)}</span>`;
}

function laporanBadge(status) {
  const meta = STATUS_LAPORAN_META[status] || { label: 'Belum Dilaporkan', cls: 'sp-badge--slate' };
  return `<span class="sp-badge ${meta.cls}">${escapeHtml(meta.label)}</span>`;
}

function renderDashboard() {
  const user = getCurrentUser();
  const totalUmk = state.perjalanans.length;
  const needReport = state.perjalanans.filter((p) => p.status === 'RECEIVED_BY_FINANCE' && (!p.laporan || p.laporan.status === 'REJECTED')).length;
  const completed = state.perjalanans.filter((p) => p.status === 'COMPLETED').length;
  const pendingVerify = state.perjalanans.filter((p) => p.status === 'MENUNGGU_VERIFIKASI').length;
  const pendingLap = state.perjalanans.filter((p) => p.laporan && p.laporan.status === 'SUBMITTED').length;

  const isFinance = state.role === 'keuangan' || state.role === 'super-admin';
  const isPegawai = state.role === 'pegawai' || state.role === 'super-admin';

  const quickActions = [];
  if (isPegawai) {
    quickActions.push(
      { title: 'Buat UMK Baru', desc: 'Isi tujuan perjalanan, tanggal, dan rincian biaya otomatis berbasis tarif harian.', color: '#1e3a8a', icon: 'M12 5v14M5 12h14', nav: 'buat-umk' },
      { title: 'Riwayat & 6 Dokumen UMK', desc: 'Cetak pratinjau UMK, Rincian Biaya, Kwitansi, SPD, DPR, dan Amplop.', color: '#059669', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2', nav: 'riwayat' },
      { title: 'Laporan Perjalanan Dinas', desc: `Saat ini ada ${needReport} perjalanan siap dilaporkan realisasi biayanya.`, color: '#d97706', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z', nav: state.role === 'pegawai' ? 'laporan' : 'riwayat' }
    );
  } else if (state.role === 'keuangan') {
    quickActions.push(
      { title: 'Verifikasi Pengajuan UMK', desc: `${pendingVerify} pengajuan menunggu pemeriksaan dokumen dan persetujuan keuangan.`, color: '#1e3a8a', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', nav: 'verifikasi-umk' },
      { title: 'Verifikasi Laporan Hasil', desc: `${pendingLap} laporan perjalanan dinas menunggu review biaya riil.`, color: '#059669', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z', nav: 'verifikasi-laporan' },
      { title: 'Master Tarif Harian', desc: 'Kelola standar tarif uang harian per kota dan golongan pegawai.', color: '#7c3aed', icon: 'M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7', nav: 'tarif' }
    );
  } else {
    quickActions.push(
      { title: 'Monitoring Perjalanan Dinas', desc: 'Pantau seluruh pengajuan UMK, rincian estimasi, dan status pelaksanaan.', color: '#1e3a8a', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2', nav: 'riwayat' },
      { title: 'Audit Trail Sistem', desc: 'Telusuri rekam jejak pengajuan, verifikasi keuangan, dan penyelesaian.', color: '#334155', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', nav: 'audit' },
      { title: 'Ganti Peran Simulasi', desc: 'Ubah peran ke Pegawai atau Keuangan lewat dropdown di pojok kanan atas.', color: '#059669', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1', nav: 'riwayat' }
    );
  }

  const steps = [
    { num: '1', title: 'Isi Form UMK', desc: 'Pegawai mengisi tujuan, tanggal, dan rincian biaya otomatis berbasis tarif harian.', mine: isPegawai },
    { num: '2', title: 'Cetak & Serahkan', desc: 'Dokumen UMK, SPD, dan Kwitansi dicetak lalu diverifikasi Subbag Keuangan.', mine: isFinance },
    { num: '3', title: 'Laporkan Hasil', desc: 'Setelah UMK diterima, pegawai mengisi ringkasan kegiatan dan biaya riil.', mine: isPegawai },
    { num: '4', title: 'Selesai', desc: 'Keuangan memverifikasi selisih biaya riil dan menutup status menjadi Selesai.', mine: isFinance },
  ];

  mainEl.innerHTML = `
    <section class="sp-hero">
      <div style="position:relative;z-index:2;max-width:44rem">
        <p class="sp-hero-date">Senin, 21 Desember 2026</p>
        <h1 class="sp-hero-title">Selamat datang, ${escapeHtml(user.firstName)}!</h1>
        <p class="sp-hero-sub">Kelola Uang Muka Kerja (UMK) dan laporan perjalanan dinas Anda dalam satu tempat.</p>
        <div style="margin-top:1rem;display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem">
          <span style="font-size:0.78rem;color:#bfdbfe">Peran Anda:</span>
          <span class="sp-role-tag">${escapeHtml(user.label)}</span>
          <span class="sp-role-tag">${escapeHtml(user.divisi)}</span>
        </div>
      </div>
    </section>

    <section style="margin-bottom:1.75rem" aria-labelledby="spQuickHead">
      <h2 id="spQuickHead" style="margin:0 0 0.2rem;font-size:1.12rem;font-weight:800;color:#0f172a">Akses cepat</h2>
      <p style="margin:0 0 1rem;font-size:0.86rem;color:#64748b">Menu yang tersedia sesuai peran Anda.</p>
      <div class="sp-grid-3" style="margin-bottom:0">
        ${quickActions.map((qa) => `
          <button type="button" class="sp-quick-card" data-jump="${qa.nav}">
            <span class="sp-quick-icon" style="background:${qa.color}" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="${qa.icon}"/></svg>
            </span>
            <span style="flex:1;min-width:0">
              <span style="display:block;font-weight:700;font-size:0.96rem;color:#0f172a">${escapeHtml(qa.title)}</span>
              <span style="display:block;margin-top:0.25rem;font-size:0.83rem;color:#64748b;line-height:1.45">${escapeHtml(qa.desc)}</span>
            </span>
          </button>
        `).join('')}
      </div>
    </section>

    <section style="margin-bottom:1.75rem" aria-label="Ringkasan UMK">
      <h2 style="margin:0 0 0.2rem;font-size:1.12rem;font-weight:800;color:#0f172a">Ringkasan UMK</h2>
      <p style="margin:0 0 1rem;font-size:0.86rem;color:#64748b">Statistik perjalanan dinas yang sudah diproses.</p>
      <div class="sp-grid-3" style="margin-bottom:0">
        <article class="sp-stat">
          <p class="sp-stat-label">Total UMK Diproses</p>
          <p class="sp-stat-val sp-stat-val--navy tabular-nums">${totalUmk}</p>
        </article>
        <article class="sp-stat">
          <p class="sp-stat-label">${isFinance ? 'Menunggu Verifikasi' : 'Perlu Dilaporkan'}</p>
          <p class="sp-stat-val sp-stat-val--amber tabular-nums">${isFinance ? pendingVerify + pendingLap : needReport}</p>
        </article>
        <article class="sp-stat">
          <p class="sp-stat-label">Sudah Dilaporkan (Selesai)</p>
          <p class="sp-stat-val sp-stat-val--emerald tabular-nums">${completed}</p>
        </article>
      </div>
    </section>

    <section aria-labelledby="spFlowHead">
      <h2 id="spFlowHead" style="margin:0 0 0.2rem;font-size:1.12rem;font-weight:800;color:#0f172a">Alur perjalanan dinas</h2>
      <p style="margin:0 0 1rem;font-size:0.86rem;color:#64748b">Dari pembuatan UMK hingga laporan realisasi. Langkah bertanda biru adalah tugas Anda.</p>
      <div class="sp-grid-4">
        ${steps.map((st) => `
          <article class="sp-step-card ${st.mine ? 'sp-step-card--mine' : ''}">
            <div class="sp-step-head">
              <span class="sp-step-circle">${st.num}</span>
              ${st.mine ? '<span class="sp-step-mine-tag">Tugas Anda</span>' : ''}
            </div>
            <h3 style="margin:0 0 0.3rem;font-size:0.96rem;font-weight:700;color:#0f172a">${escapeHtml(st.title)}</h3>
            <p style="margin:0;font-size:0.83rem;color:#64748b">${escapeHtml(st.desc)}</p>
          </article>
        `).join('')}
      </div>
    </section>
  `;

  mainEl.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeView = btn.dataset.jump;
      renderNav();
      renderView();
    });
  });
}

function getTarifForCityAndGol(kotaName, golongan) {
  const row = state.tarifHarian.find((t) => t.kota === kotaName) || state.tarifHarian[0];
  if (!row) return 500000;
  if (golongan === 'I') return row.gol1;
  if (golongan === 'II') return row.gol2;
  return row.gol34;
}

function buildDefaultCostRows(kota, lamaHari, golongan) {
  const tarifHarian = getTarifForCityAndGol(kota, golongan);
  const malam = Math.max(1, lamaHari - 1);
  return [
    { coa: '524111-TK', type: 'tiket', keterangan: `Tiket Berangkat & Pulang (Makassar - ${kota})`, qty: 1, satuan: 'PP', harga: 2650000 },
    { coa: '524111-HT', type: 'hotel', keterangan: `Penginapan Hotel ${kota}`, qty: malam, satuan: 'malam', harga: 850000 },
    { coa: '524111-UH', type: 'harian', keterangan: `Uang Harian ${kota} (Gol ${golongan})`, qty: lamaHari, satuan: 'OH', harga: tarifHarian },
    { coa: '524111-TX', type: 'taksi', keterangan: `Taksi Kota Asal & ${kota}`, qty: 2, satuan: 'kali', harga: 230000 },
  ];
}

function renderBuatUmk() {
  const user = getCurrentUser();
  const seqStr = String(state.nextSeq).padStart(3, '0');
  const defaultCity = state.tarifHarian[0]?.kota || 'Jakarta Pusat';
  if (!formCostRows.length) {
    formCostRows = buildDefaultCostRows(defaultCity, 3, user.golongan);
  }

  mainEl.innerHTML = `
    <div class="sp-page-head">
      <div>
        <h1 class="sp-page-title">Form Pengajuan Uang Muka Kerja (UMK)</h1>
        <p class="sp-page-sub">Nomor pengajuan, lama hari, dan standar tarif uang harian dihitung otomatis sesuai kota tujuan.</p>
      </div>
    </div>

    <form id="umkCreateForm" novalidate>
      <section class="sp-card" style="background:var(--sp-soft-blue);border-color:#bfdbfe">
        <h2 class="sp-card-title">Data Pemohon</h2>
        <div class="sp-form-grid">
          <div class="sp-field">
            <label for="umkNama">Nama Lengkap</label>
            <input id="umkNama" class="sp-input" value="${escapeHtml(user.name)}" required>
          </div>
          <div class="sp-field">
            <label for="umkNip">NIP</label>
            <input id="umkNip" class="sp-input" value="${escapeHtml(user.nip)}" readonly>
          </div>
          <div class="sp-field">
            <label for="umkGol">Golongan / Pangkat</label>
            <input id="umkGol" class="sp-input" value="${escapeHtml(user.pangkat)}" readonly>
          </div>
        </div>
      </section>

      <section class="sp-card">
        <h2 class="sp-card-title">Informasi Perjalanan Dinas</h2>
        <div class="sp-form-grid">
          <div class="sp-field">
            <label for="umkNoPengajuan">No. Pengajuan (Otomatis)</label>
            <input id="umkNoPengajuan" class="sp-input tabular-nums" value="${seqStr}/UMK/2026" readonly>
          </div>
          <div class="sp-field">
            <label for="umkNoSpd">Kode SPD (Otomatis)</label>
            <input id="umkNoSpd" class="sp-input tabular-nums" value="${2866 + state.nextSeq}/PLB.1.2.1/SDM.04.1" readonly>
          </div>
          <div class="sp-field">
            <label for="umkAkun">Akun Belanja</label>
            <input id="umkAkun" class="sp-input tabular-nums" value="086.01.CO.4825.ABQ.001.051.A" readonly>
          </div>
          <div class="sp-field">
            <label for="umkKota">Kota Tujuan *</label>
            <select id="umkKota" class="sp-select">
              ${state.tarifHarian.map((t) => `<option value="${escapeHtml(t.kota)}">${escapeHtml(t.kota)} (${escapeHtml(t.provinsi)})</option>`).join('')}
            </select>
          </div>
          <div class="sp-field">
            <label for="umkTglBerangkat">Tanggal Berangkat *</label>
            <input id="umkTglBerangkat" type="date" class="sp-input" value="2026-12-23" required>
          </div>
          <div class="sp-field">
            <label for="umkTglPulang">Tanggal Pulang *</label>
            <input id="umkTglPulang" type="date" class="sp-input" value="2026-12-25" required>
          </div>
          <div class="sp-field">
            <label for="umkAngkutan">Alat Angkutan</label>
            <select id="umkAngkutan" class="sp-select">
              <option value="Pesawat">Pesawat</option>
              <option value="Mobil">Mobil Dinas</option>
              <option value="Kereta">Kereta Api</option>
              <option value="Bus">Bus</option>
            </select>
          </div>
          <div class="sp-field">
            <label for="umkTingkat">Tingkat Biaya</label>
            <select id="umkTingkat" class="sp-select">
              <option value="B">Tingkat B</option>
              <option value="C" selected>Tingkat C</option>
              <option value="A">Tingkat A</option>
            </select>
          </div>
          <div class="sp-field">
            <label for="umkLama">Lama Perjalanan</label>
            <input id="umkLama" class="sp-input tabular-nums" value="3 Hari" readonly>
          </div>
          <div class="sp-field sp-field--full">
            <label for="umkMaksud">Maksud Perjalanan Dinas *</label>
            <textarea id="umkMaksud" class="sp-textarea" placeholder="Contoh: Menghadiri rapat koordinasi penyusunan modul pelatihan ASN..."></textarea>
          </div>
        </div>
      </section>

      <section class="sp-card">
        <div class="sp-page-head" style="margin-bottom:0.85rem">
          <h2 class="sp-card-title" style="margin:0">Rincian Estimasi Biaya</h2>
          <button type="button" class="pbtn pbtn--sm pbtn--outline" id="addCostRowBtn">+ Tambah Komponen Biaya</button>
        </div>
        <div id="costRowsWrap"></div>
        <div class="sp-summary-bar">
          <div>
            <span style="display:block;font-size:0.8rem;color:var(--sp-sub)">Total Estimasi UMK</span>
            <strong id="umkTotalDisplay" class="tabular-nums" style="font-size:1.35rem;color:var(--sp-navy)"></strong>
          </div>
          <div class="sp-actions">
            <button type="submit" class="pbtn pbtn--primary">Simpan &amp; Lanjut Cetak UMK</button>
          </div>
        </div>
        <p id="umkFormError" class="sp-error-msg" aria-live="polite"></p>
      </section>
    </form>
  `;

  function computeDuration() {
    const start = document.getElementById('umkTglBerangkat').value;
    const end = document.getElementById('umkTglPulang').value;
    if (!start || !end) return 1;
    const diff = Math.round((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, diff);
  }

  function renderCostRows() {
    const wrap = document.getElementById('costRowsWrap');
    wrap.innerHTML = formCostRows.map((row, idx) => {
      const subtotal = (Number(row.qty) || 0) * (Number(row.harga) || 0);
      return `
        <div class="sp-cost-row sp-cost-row--${escapeHtml(row.type || 'harian')}">
          <select class="sp-select" data-row-field="coa" data-idx="${idx}" aria-label="Kategori biaya baris ${idx + 1}">
            ${COA_OPTIONS.map((c) => `<option value="${c.code}" ${row.coa === c.code ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
          </select>
          <input class="sp-input" data-row-field="keterangan" data-idx="${idx}" value="${escapeHtml(row.keterangan)}" aria-label="Keterangan biaya baris ${idx + 1}">
          <input type="number" min="1" class="sp-input tabular-nums" data-row-field="qty" data-idx="${idx}" value="${row.qty}" aria-label="Kuantitas baris ${idx + 1}">
          <input class="sp-input" data-row-field="satuan" data-idx="${idx}" value="${escapeHtml(row.satuan)}" aria-label="Satuan baris ${idx + 1}">
          <input type="number" min="0" step="10000" class="sp-input tabular-nums" data-row-field="harga" data-idx="${idx}" value="${row.harga}" aria-label="Harga satuan baris ${idx + 1}">
          <strong class="tabular-nums" style="text-align:right;font-size:0.875rem">${formatRupiah(subtotal)}</strong>
          <button type="button" class="pbtn pbtn--sm pbtn--outline" data-remove-row="${idx}" aria-label="Hapus baris biaya ${idx + 1}">Hapus</button>
        </div>
      `;
    }).join('');

    document.getElementById('umkTotalDisplay').textContent = formatRupiah(calcTotalBiaya(formCostRows));

    wrap.querySelectorAll('[data-row-field]').forEach((input) => {
      input.addEventListener('change', (e) => {
        const idx = Number(e.target.dataset.idx);
        const field = e.target.dataset.rowField;
        if (field === 'coa') {
          const opt = COA_OPTIONS.find((c) => c.code === e.target.value);
          formCostRows[idx].coa = e.target.value;
          if (opt) {
            formCostRows[idx].type = opt.type;
            formCostRows[idx].satuan = opt.unit;
          }
        } else if (field === 'qty' || field === 'harga') {
          formCostRows[idx][field] = Number(e.target.value) || 0;
        } else {
          formCostRows[idx][field] = e.target.value;
        }
        renderCostRows();
      });
    });

    wrap.querySelectorAll('[data-remove-row]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (formCostRows.length <= 1) {
          showToast('Minimal harus terdapat satu komponen biaya.', 'warning');
          return;
        }
        formCostRows.splice(Number(btn.dataset.removeRow), 1);
        renderCostRows();
      });
    });
  }

  function syncTarifAndDays() {
    const days = computeDuration();
    const kota = document.getElementById('umkKota').value;
    document.getElementById('umkLama').value = `${days} Hari`;
    formCostRows = buildDefaultCostRows(kota, days, user.golongan);
    renderCostRows();
  }

  document.getElementById('umkKota').addEventListener('change', syncTarifAndDays);
  document.getElementById('umkTglBerangkat').addEventListener('change', syncTarifAndDays);
  document.getElementById('umkTglPulang').addEventListener('change', syncTarifAndDays);
  document.getElementById('addCostRowBtn').addEventListener('click', () => {
    formCostRows.push({ coa: '524111-TX', type: 'taksi', keterangan: 'Transport Lokal Tambahan', qty: 1, satuan: 'kali', harga: 150000 });
    renderCostRows();
  });

  document.getElementById('umkCreateForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const maksud = document.getElementById('umkMaksud').value.trim();
    const tglBerangkat = document.getElementById('umkTglBerangkat').value;
    const tglPulang = document.getElementById('umkTglPulang').value;
    const errEl = document.getElementById('umkFormError');

    if (!maksud) {
      errEl.textContent = 'Maksud perjalanan dinas wajib diisi.';
      return;
    }
    if (new Date(tglPulang) < new Date(tglBerangkat)) {
      errEl.textContent = 'Tanggal pulang tidak boleh lebih awal dari tanggal berangkat.';
      return;
    }

    const kota = document.getElementById('umkKota').value;
    const tarifEntry = state.tarifHarian.find((t) => t.kota === kota);
    const seq = state.nextSeq;
    const nomorPengajuan = `${String(seq).padStart(3, '0')}/UMK/2026`;
    const newItem = {
      id: Date.now(),
      nomor_pengajuan: nomorPengajuan,
      no_pembukuan: `PB/2026/${String(seq).padStart(3, '0')}`,
      no_spd: `${2866 + seq}/PLB.1.2.1/SDM.04.1`,
      akun: '086.01.CO.4825.ABQ.001.051.A',
      pegawai_nama: document.getElementById('umkNama').value.trim() || user.name,
      pegawai_nip: user.nip,
      divisi: user.divisi,
      golongan: user.golongan,
      tempat_berangkat: 'Makassar',
      kota_tujuan: kota,
      provinsi_tujuan: tarifEntry?.provinsi || '-',
      maksud,
      angkutan: document.getElementById('umkAngkutan').value,
      tingkat_biaya: document.getElementById('umkTingkat').value,
      tgl_berangkat: tglBerangkat,
      tgl_pulang: tglPulang,
      lama_hari: computeDuration(),
      status: 'MENUNGGU_VERIFIKASI',
      biaya: formCostRows.map((r) => ({ ...r })),
      laporan: null,
    };

    state.perjalanans.unshift(newItem);
    state.nextSeq += 1;
    addAudit('Mengajukan UMK Baru', `${nomorPengajuan} (${kota})`, `Total estimasi ${formatRupiah(calcTotalBiaya(newItem.biaya))}.`);
    persist();
    formCostRows = [];
    activeView = 'riwayat';
    renderNav();
    renderView();
    showToast(`Pengajuan ${nomorPengajuan} berhasil disimpan dan siap dicetak.`, 'success');
    openDokumenModal(newItem);
  });

  renderCostRows();
}

function openDokumenModal(item) {
  const total = calcTotalBiaya(item.biaya);
  openModal(
    `6 Dokumen Resmi · ${item.nomor_pengajuan}`,
    `
      <p style="margin:0 0 1rem;font-size:0.875rem;color:var(--sp-sub)">
        <strong>${escapeHtml(item.pegawai_nama)}</strong> · Tujuan ${escapeHtml(item.kota_tujuan)} (${item.lama_hari} hari) · Estimasi <strong class="tabular-nums">${formatRupiah(total)}</strong>
      </p>
      <div class="sp-doc-list">
        ${DOC_TYPES.map((doc) => `
          <div class="sp-doc-item">
            <div>
              <span class="sp-doc-code">${doc.code}</span>
              <strong>${escapeHtml(doc.title)}</strong>
              <p style="margin:0.2rem 0 0;font-size:0.8rem;color:var(--sp-sub)">${escapeHtml(doc.desc)}</p>
            </div>
            <div class="sp-actions">
              <button type="button" class="pbtn pbtn--sm pbtn--danger" data-preview-doc="${doc.code}">Pratinjau / Cetak</button>
              <button type="button" class="pbtn pbtn--sm pbtn--emerald" data-csv-doc="${doc.code}">CSV</button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="sp-modal-footer">
        <button type="button" class="pbtn pbtn--outline" id="docCloseBtn">Tutup</button>
      </div>
    `
  );

  document.getElementById('docCloseBtn')?.addEventListener('click', closeModal);
  modalBody.querySelectorAll('[data-preview-doc]').forEach((btn) => {
    btn.addEventListener('click', () => openOfficialDocPreview(item, btn.dataset.previewDoc));
  });
  modalBody.querySelectorAll('[data-csv-doc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      downloadCsv(
        `siperdi-${btn.dataset.csvDoc.toLowerCase()}-${item.nomor_pengajuan.replace(/\//g, '-')}.csv`,
        ['COA', 'Keterangan', 'Qty', 'Satuan', 'Harga Satuan', 'Jumlah'],
        item.biaya.map((b) => [b.coa, b.keterangan, b.qty, b.satuan, b.harga, b.qty * b.harga])
      );
      showToast(`Dokumen ${btn.dataset.csvDoc} berhasil diunduh dalam format CSV.`, 'success');
    });
  });
}

function openOfficialDocPreview(item, docCode) {
  const docMeta = DOC_TYPES.find((d) => d.code === docCode) || DOC_TYPES[0];
  let rows = item.biaya;
  if (docCode === 'DPR') {
    rows = item.biaya.filter((b) => b.type === 'hotel' || b.type === 'taksi');
  } else if (docCode === 'AMP') {
    rows = item.biaya.filter((b) => b.type !== 'tiket');
  }
  const subtotal = calcTotalBiaya(rows);

  openModal(
    `Pratinjau ${docMeta.title} · ${item.nomor_pengajuan}`,
    `
      <div class="sp-letterhead">
        <div class="sp-letterhead-top">
          <strong style="display:block;font-size:0.95rem">LEMBAGA ADMINISTRASI NEGARA REPUBLIK INDONESIA</strong>
          <strong style="display:block;font-size:0.88rem">PUSLATBANG KMP MAKASSAR</strong>
          <span style="font-size:0.78rem;color:var(--sp-sub)">Jl. Antang Raya No. 1 Makassar · Kode Akun ${escapeHtml(item.akun)}</span>
        </div>
        <h3 style="text-align:center;margin:0 0 0.85rem;font-size:1rem">${escapeHtml(docMeta.title.toUpperCase())}</h3>
        <p style="margin:0 0 0.3rem"><strong>No. Pengajuan / SPD:</strong> ${escapeHtml(item.nomor_pengajuan)} · ${escapeHtml(item.no_spd)}</p>
        <p style="margin:0 0 0.3rem"><strong>Pelaksana:</strong> ${escapeHtml(item.pegawai_nama)} (NIP ${escapeHtml(item.pegawai_nip)})</p>
        <p style="margin:0 0 0.3rem"><strong>Rute &amp; Tanggal:</strong> ${escapeHtml(item.tempat_berangkat)} ke ${escapeHtml(item.kota_tujuan)} (${formatDateId(item.tgl_berangkat)} s.d. ${formatDateId(item.tgl_pulang)})</p>
        <p style="margin:0 0 0.9rem"><strong>Maksud Perjalanan:</strong> ${escapeHtml(item.maksud)}</p>

        <div class="sp-table-wrap">
          <table class="sp-table">
            <thead>
              <tr><th>COA</th><th>Uraian</th><th>Volume</th><th>Harga Satuan</th><th>Jumlah</th></tr>
            </thead>
            <tbody class="tabular-nums">
              ${rows.map((r) => `
                <tr>
                  <td>${escapeHtml(r.coa)}</td>
                  <td>${escapeHtml(r.keterangan)}</td>
                  <td>${r.qty} ${escapeHtml(r.satuan)}</td>
                  <td>${formatRupiah(r.harga)}</td>
                  <td><strong>${formatRupiah(r.qty * r.harga)}</strong></td>
                </tr>
              `).join('')}
              <tr>
                <td colspan="4" style="text-align:right"><strong>Total Dokumen (${docCode})</strong></td>
                <td><strong>${formatRupiah(subtotal)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="sp-sign-grid">
          <div>
            <p style="margin:0 0 2.5rem">Pejabat Pembuat Komitmen</p>
            <strong>${escapeHtml(SIGNATORIES.ppk.name)}</strong><br>
            <span>NIP ${escapeHtml(SIGNATORIES.ppk.nip)}</span>
          </div>
          <div>
            <p style="margin:0 0 2.5rem">Bendahara Pengeluaran</p>
            <strong>${escapeHtml(SIGNATORIES.bendahara.name)}</strong><br>
            <span>NIP ${escapeHtml(SIGNATORIES.bendahara.nip)}</span>
          </div>
          <div>
            <p style="margin:0 0 2.5rem">Yang Menerima</p>
            <strong>${escapeHtml(item.pegawai_nama)}</strong><br>
            <span>NIP ${escapeHtml(item.pegawai_nip)}</span>
          </div>
        </div>
      </div>

      <div class="sp-modal-footer">
        <button type="button" class="pbtn pbtn--outline" id="docBackListBtn">Kembali ke Daftar Dokumen</button>
        <button type="button" class="pbtn pbtn--primary" id="docPrintBtn">Cetak Dokumen</button>
      </div>
    `
  );

  document.getElementById('docBackListBtn')?.addEventListener('click', () => openDokumenModal(item));
  document.getElementById('docPrintBtn')?.addEventListener('click', () => window.print());
}

function renderRiwayat(onlyNeedLaporan = false) {
  const norm = searchQuery.trim().toLowerCase();
  const list = state.perjalanans.filter((item) => {
    if (onlyNeedLaporan && item.status !== 'RECEIVED_BY_FINANCE' && !item.laporan) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (norm) {
      const hay = `${item.nomor_pengajuan} ${item.pegawai_nama} ${item.kota_tujuan} ${item.maksud}`.toLowerCase();
      if (!hay.includes(norm)) return false;
    }
    return true;
  });

  mainEl.innerHTML = `
    <div class="sp-page-head">
      <div>
        <h1 class="sp-page-title">${onlyNeedLaporan ? 'Laporan Perjalanan Dinas Saya' : 'Riwayat Pengajuan UMK'}</h1>
        <p class="sp-page-sub">${onlyNeedLaporan ? 'Kirim hasil kegiatan dan realisasi biaya untuk perjalanan yang UMK-nya telah diterima Keuangan.' : 'Kelola dokumen resmi (6 format) dan pantau progres verifikasi perjalanan dinas.'}</p>
      </div>
      ${state.role === 'pegawai' || state.role === 'super-admin' ? '<button type="button" class="pbtn pbtn--primary" id="riwayatNewBtn">+ Buat UMK Baru</button>' : ''}
    </div>

    <div class="sp-card">
      <div class="sp-filter-row">
        <div class="sp-field" style="flex:1 1 240px">
          <label for="spSearchInput">Cari Nomor UMK, Pegawai, atau Kota</label>
          <input id="spSearchInput" type="search" class="sp-input" value="${escapeHtml(searchQuery)}" placeholder="Misal: 001/UMK, Jakarta, Balikpapan...">
        </div>
        ${onlyNeedLaporan ? '' : `
          <div class="sp-field" style="flex:0 1 220px">
            <label for="spStatusSelect">Filter Status</label>
            <select id="spStatusSelect" class="sp-select">
              <option value="all">Semua Status</option>
              ${Object.entries(STATUS_UMK_META).map(([k, v]) => `<option value="${k}" ${statusFilter === k ? 'selected' : ''}>${escapeHtml(v.label)}</option>`).join('')}
            </select>
          </div>
        `}
      </div>

      ${list.length ? `
        <div class="sp-table-wrap">
          <table class="sp-table">
            <thead>
              <tr>
                <th>No. UMK &amp; SPD</th>
                <th>Pegawai</th>
                <th>Tujuan &amp; Jadwal</th>
                <th>Estimasi Biaya</th>
                <th>Status UMK</th>
                <th>Status Laporan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((p) => {
                const canReport = p.status === 'RECEIVED_BY_FINANCE' && (!p.laporan || p.laporan.status === 'REJECTED');
                return `
                  <tr>
                    <td>
                      <strong class="tabular-nums">${escapeHtml(p.nomor_pengajuan)}</strong><br>
                      <span style="font-size:0.78rem;color:var(--sp-sub)">${escapeHtml(p.no_spd)}</span>
                    </td>
                    <td>
                      <strong>${escapeHtml(p.pegawai_nama)}</strong><br>
                      <span style="font-size:0.78rem;color:var(--sp-sub)">${escapeHtml(p.divisi)}</span>
                    </td>
                    <td>
                      <strong>${escapeHtml(p.kota_tujuan)}</strong> (${p.lama_hari} hr)<br>
                      <span style="font-size:0.78rem;color:var(--sp-sub)">${formatDateId(p.tgl_berangkat)} s.d. ${formatDateId(p.tgl_pulang)}</span>
                    </td>
                    <td class="tabular-nums"><strong>${formatRupiah(calcTotalBiaya(p.biaya))}</strong></td>
                    <td>${statusBadge(p.status)}</td>
                    <td>${p.laporan ? laporanBadge(p.laporan.status) : '<span style="font-size:0.8rem;color:var(--sp-sub)">Belum ada</span>'}</td>
                    <td>
                      <div class="sp-actions">
                        <button type="button" class="pbtn pbtn--sm pbtn--primary" data-docs="${p.id}">Dokumen (6)</button>
                        ${canReport ? `<button type="button" class="pbtn pbtn--sm pbtn--emerald" data-lapor="${p.id}">${p.laporan?.status === 'REJECTED' ? 'Revisi Laporan' : 'Laporkan'}</button>` : ''}
                        ${p.laporan && p.laporan.status !== 'REJECTED' ? `<button type="button" class="pbtn pbtn--sm pbtn--outline" data-view-lapor="${p.id}">Detail Laporan</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="sp-empty" role="status">
          <h3>Data perjalanan dinas tidak ditemukan</h3>
          <p>Ubah kata kunci pencarian atau reset filter untuk melihat seluruh daftar UMK.</p>
          <button type="button" class="pbtn pbtn--primary" id="riwayatResetBtn">Reset Filter</button>
        </div>
      `}
    </div>
  `;

  document.getElementById('riwayatNewBtn')?.addEventListener('click', () => {
    activeView = 'buat-umk';
    renderNav();
    renderView();
  });
  document.getElementById('spSearchInput')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderRiwayat(onlyNeedLaporan);
  });
  document.getElementById('spStatusSelect')?.addEventListener('change', (e) => {
    statusFilter = e.target.value;
    renderRiwayat(onlyNeedLaporan);
  });
  document.getElementById('riwayatResetBtn')?.addEventListener('click', () => {
    searchQuery = '';
    statusFilter = 'all';
    renderRiwayat(onlyNeedLaporan);
  });

  mainEl.querySelectorAll('[data-docs]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.perjalanans.find((p) => p.id === Number(btn.dataset.docs));
      if (item) openDokumenModal(item);
    });
  });

  mainEl.querySelectorAll('[data-lapor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      editingLaporanId = Number(btn.dataset.lapor);
      activeView = 'form-laporan';
      renderView();
    });
  });

  mainEl.querySelectorAll('[data-view-lapor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.perjalanans.find((p) => p.id === Number(btn.dataset.viewLapor));
      if (item && item.laporan) openLaporanDetailModal(item, false);
    });
  });
}

function renderFormLaporan() {
  const item = state.perjalanans.find((p) => p.id === editingLaporanId);
  if (!item) {
    activeView = 'riwayat';
    renderView();
    return;
  }
  const estimasi = calcTotalBiaya(item.biaya);
  const existing = item.laporan;

  mainEl.innerHTML = `
    <div class="sp-page-head">
      <div>
        <h1 class="sp-page-title">Form Laporan Hasil Perjalanan · ${escapeHtml(item.nomor_pengajuan)}</h1>
        <p class="sp-page-sub">Tujuan ${escapeHtml(item.kota_tujuan)} · Estimasi awal: <strong class="tabular-nums">${formatRupiah(estimasi)}</strong></p>
      </div>
      <button type="button" class="pbtn pbtn--outline" id="backFromLaporanBtn">Kembali</button>
    </div>

    ${existing?.alasan_penolakan ? `
      <div class="sp-card" style="background:var(--sp-red-bg);border-color:#fecaca">
        <strong style="color:var(--sp-red)">Catatan Revisi dari Keuangan:</strong>
        <p style="margin:0.25rem 0 0;font-size:0.875rem">${escapeHtml(existing.alasan_penolakan)}</p>
      </div>
    ` : ''}

    <form id="laporanForm" class="sp-card" novalidate>
      <div class="sp-form-grid sp-form-grid--2">
        <div class="sp-field sp-field--full">
          <label for="lapRingkasan">Ringkasan Kegiatan *</label>
          <textarea id="lapRingkasan" class="sp-textarea" required>${escapeHtml(existing?.ringkasan || '')}</textarea>
        </div>
        <div class="sp-field sp-field--full">
          <label for="lapHasil">Hasil Perjalanan &amp; Tindak Lanjut *</label>
          <textarea id="lapHasil" class="sp-textarea" required>${escapeHtml(existing?.hasil || '')}</textarea>
        </div>
        <div class="sp-field">
          <label for="lapBiayaRiil">Total Biaya Riil (Rp) *</label>
          <input id="lapBiayaRiil" type="number" min="0" step="10000" class="sp-input tabular-nums" value="${existing?.total_riil || estimasi}" required>
        </div>
        <div class="sp-field">
          <label for="lapSelisih">Perbandingan vs Estimasi Awal</label>
          <input id="lapSelisih" class="sp-input tabular-nums" readonly>
        </div>
        <div class="sp-field sp-field--full">
          <label for="lapKendala">Kendala di Lapangan (Opsional)</label>
          <input id="lapKendala" class="sp-input" value="${escapeHtml(existing?.kendala || '')}" placeholder="Jika tidak ada kendala, biarkan kosong atau isi 'Tidak ada'.">
        </div>
      </div>
      <p id="lapFormError" class="sp-error-msg" aria-live="polite"></p>
      <div class="sp-modal-footer">
        <button type="submit" class="pbtn pbtn--emerald">Kirim Laporan ke Keuangan</button>
      </div>
    </form>
  `;

  const riilInput = document.getElementById('lapBiayaRiil');
  const selisihInput = document.getElementById('lapSelisih');
  const updateDiff = () => {
    const val = Number(riilInput.value) || 0;
    const diff = val - estimasi;
    selisihInput.value = diff === 0
      ? 'Sesuai estimasi (Rp0)'
      : diff < 0
        ? `Lebih hemat ${formatRupiah(Math.abs(diff))}`
        : `Melebihi estimasi ${formatRupiah(diff)}`;
  };
  updateDiff();
  riilInput.addEventListener('input', updateDiff);

  document.getElementById('backFromLaporanBtn').addEventListener('click', () => {
    activeView = state.role === 'pegawai' ? 'laporan' : 'riwayat';
    renderNav();
    renderView();
  });

  document.getElementById('laporanForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const ringkasan = document.getElementById('lapRingkasan').value.trim();
    const hasil = document.getElementById('lapHasil').value.trim();
    const totalRiil = Number(riilInput.value) || 0;
    const kendala = document.getElementById('lapKendala').value.trim() || 'Tidak ada kendala berarti.';

    if (!ringkasan || !hasil || totalRiil <= 0) {
      document.getElementById('lapFormError').textContent = 'Ringkasan kegiatan, hasil perjalanan, dan total biaya riil wajib diisi.';
      return;
    }

    item.laporan = {
      status: 'SUBMITTED',
      ringkasan,
      hasil,
      kendala,
      total_riil: totalRiil,
      lampiran: `lampiran-laporan-${item.id}.pdf`,
      alasan_penolakan: '',
      submitted_at: `2026-12-21 ${new Date().toTimeString().slice(0, 5)} WITA`,
    };
    addAudit('Mengirim Laporan Perjalanan', `${item.nomor_pengajuan} (${item.kota_tujuan})`, `Total biaya riil ${formatRupiah(totalRiil)}.`);
    persist();
    activeView = state.role === 'pegawai' ? 'laporan' : 'riwayat';
    renderNav();
    renderView();
    showToast(`Laporan ${item.nomor_pengajuan} berhasil dikirim untuk verifikasi Keuangan.`, 'success');
  });
}

function renderVerifikasiUmk() {
  const pending = state.perjalanans.filter((p) => p.status === 'MENUNGGU_VERIFIKASI');
  mainEl.innerHTML = `
    <div class="sp-page-head">
      <div>
        <h1 class="sp-page-title">Verifikasi Pengajuan UMK</h1>
        <p class="sp-page-sub">Periksa kelengkapan rincian estimasi dan terima UMK agar pegawai dapat melanjutkan pelaporan.</p>
      </div>
    </div>

    <section class="sp-card">
      <h2 class="sp-card-title">Antrean Menunggu Verifikasi (${pending.length})</h2>
      ${pending.length ? `
        <div class="sp-table-wrap">
          <table class="sp-table">
            <thead>
              <tr><th>No. UMK</th><th>Pegawai</th><th>Tujuan</th><th>Tgl Berangkat</th><th>Total Estimasi</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${pending.map((p) => `
                <tr>
                  <td class="tabular-nums"><strong>${escapeHtml(p.nomor_pengajuan)}</strong></td>
                  <td>${escapeHtml(p.pegawai_nama)}</td>
                  <td>${escapeHtml(p.kota_tujuan)} (${p.lama_hari} hr)</td>
                  <td>${formatDateId(p.tgl_berangkat)}</td>
                  <td class="tabular-nums"><strong>${formatRupiah(calcTotalBiaya(p.biaya))}</strong></td>
                  <td>
                    <div class="sp-actions">
                      <button type="button" class="pbtn pbtn--sm pbtn--primary" data-review-umk="${p.id}">Lihat &amp; Verifikasi</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="sp-empty" role="status">
          <h3>Semua pengajuan UMK sudah diverifikasi</h3>
          <p>Ganti peran ke Pegawai untuk membuat pengajuan UMK baru dan uji alur verifikasi ini.</p>
        </div>
      `}
    </section>
  `;

  mainEl.querySelectorAll('[data-review-umk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = state.perjalanans.find((item) => item.id === Number(btn.dataset.reviewUmk));
      if (!p) return;
      openModal(
        `Verifikasi UMK · ${p.nomor_pengajuan}`,
        `
          <p style="margin:0 0 0.4rem"><strong>Pegawai:</strong> ${escapeHtml(p.pegawai_nama)} (${escapeHtml(p.divisi)})</p>
          <p style="margin:0 0 0.4rem"><strong>Tujuan:</strong> ${escapeHtml(p.kota_tujuan)} (${formatDateId(p.tgl_berangkat)} s.d. ${formatDateId(p.tgl_pulang)})</p>
          <p style="margin:0 0 1rem"><strong>Maksud:</strong> ${escapeHtml(p.maksud)}</p>
          <div class="sp-table-wrap">
            <table class="sp-table">
              <thead><tr><th>Uraian</th><th>Qty</th><th>Harga</th><th>Jumlah</th></tr></thead>
              <tbody class="tabular-nums">
                ${p.biaya.map((b) => `<tr><td>${escapeHtml(b.keterangan)}</td><td>${b.qty} ${escapeHtml(b.satuan)}</td><td>${formatRupiah(b.harga)}</td><td>${formatRupiah(b.qty * b.harga)}</td></tr>`).join('')}
                <tr><td colspan="3" style="text-align:right"><strong>Total Estimasi</strong></td><td><strong>${formatRupiah(calcTotalBiaya(p.biaya))}</strong></td></tr>
              </tbody>
            </table>
          </div>
          <div class="sp-modal-footer">
            <button type="button" class="pbtn pbtn--danger" id="rejectUmkBtn">Tolak</button>
            <button type="button" class="pbtn pbtn--emerald" id="approveUmkBtn">Terima &amp; Verifikasi</button>
          </div>
        `
      );
      document.getElementById('approveUmkBtn')?.addEventListener('click', () => {
        p.status = 'RECEIVED_BY_FINANCE';
        addAudit('Verifikasi UMK Diterima', `${p.nomor_pengajuan} (${p.kota_tujuan})`, 'Status diperbarui ke RECEIVED_BY_FINANCE; pelaporan hasil dibuka.');
        persist();
        closeModal();
        renderNav();
        renderVerifikasiUmk();
        showToast(`${p.nomor_pengajuan} diterima Keuangan. Pegawai kini dapat mengisi laporan.`, 'success');
      });
      document.getElementById('rejectUmkBtn')?.addEventListener('click', () => {
        p.status = 'REJECTED';
        addAudit('Penolakan UMK', `${p.nomor_pengajuan} (${p.kota_tujuan})`, 'Pengajuan ditolak oleh Subbag Keuangan.');
        persist();
        closeModal();
        renderNav();
        renderVerifikasiUmk();
        showToast(`${p.nomor_pengajuan} ditandai Ditolak.`, 'warning');
      });
    });
  });
}

function openLaporanDetailModal(p, allowReview) {
  const est = calcTotalBiaya(p.biaya);
  const riil = p.laporan.total_riil;
  const diff = riil - est;
  const diffColor = diff > 0 ? 'var(--sp-red)' : 'var(--sp-emerald)';

  openModal(
    `Review Laporan · ${p.nomor_pengajuan}`,
    `
      <p style="margin:0 0 0.4rem"><strong>Pegawai:</strong> ${escapeHtml(p.pegawai_nama)}</p>
      <p style="margin:0 0 0.4rem"><strong>Tujuan:</strong> ${escapeHtml(p.kota_tujuan)} (${formatDateId(p.tgl_berangkat)} s.d. ${formatDateId(p.tgl_pulang)})</p>
      <p style="margin:0 0 0.9rem"><strong>Status Laporan:</strong> ${laporanBadge(p.laporan.status)}</p>

      <div style="padding:0.9rem;background:var(--sp-muted-bg);border-radius:8px;margin-bottom:0.9rem">
        <p style="margin:0 0 0.45rem"><strong>Ringkasan Kegiatan:</strong> ${escapeHtml(p.laporan.ringkasan)}</p>
        <p style="margin:0 0 0.45rem"><strong>Hasil Perjalanan:</strong> ${escapeHtml(p.laporan.hasil)}</p>
        <p style="margin:0"><strong>Kendala:</strong> ${escapeHtml(p.laporan.kendala)}</p>
      </div>

      <div class="sp-grid-3" style="margin-bottom:0.9rem">
        <div class="sp-stat"><p class="sp-stat-label">Estimasi Awal</p><p class="sp-stat-val tabular-nums" style="font-size:1.15rem">${formatRupiah(est)}</p></div>
        <div class="sp-stat"><p class="sp-stat-label">Total Biaya Riil</p><p class="sp-stat-val tabular-nums" style="font-size:1.15rem">${formatRupiah(riil)}</p></div>
        <div class="sp-stat"><p class="sp-stat-label">Selisih</p><p class="sp-stat-val tabular-nums" style="font-size:1.15rem;color:${diffColor}">${diff <= 0 ? 'Hemat ' : '+'}${formatRupiah(Math.abs(diff))}</p></div>
      </div>

      ${allowReview ? `
        <div class="sp-field">
          <label for="revNoteInput">Catatan / Alasan Penolakan (isi jika menolak laporan)</label>
          <textarea id="revNoteInput" class="sp-textarea" placeholder="Contoh: Lampiran struk hotel malam kedua belum jelas."></textarea>
        </div>
        <div class="sp-modal-footer">
          <button type="button" class="pbtn pbtn--danger" id="rejectLapBtn">Tolak (Minta Revisi)</button>
          <button type="button" class="pbtn pbtn--emerald" id="verifyLapBtn">Verifikasi &amp; Selesaikan</button>
        </div>
      ` : `
        <div class="sp-modal-footer">
          <button type="button" class="pbtn pbtn--primary" id="closeLapBtn">Tutup</button>
        </div>
      `}
    `
  );

  document.getElementById('closeLapBtn')?.addEventListener('click', closeModal);
  document.getElementById('verifyLapBtn')?.addEventListener('click', () => {
    p.laporan.status = 'VERIFIED';
    p.laporan.alasan_penolakan = '';
    p.status = 'COMPLETED';
    addAudit('Verifikasi Laporan Tuntas', `${p.nomor_pengajuan} (${p.kota_tujuan})`, `Biaya riil ${formatRupiah(riil)} terverifikasi; status perjalanan COMPLETED.`);
    persist();
    closeModal();
    renderNav();
    renderVerifikasiLaporan();
    showToast(`Laporan ${p.nomor_pengajuan} terverifikasi dan status perjalanan selesai.`, 'success');
  });
  document.getElementById('rejectLapBtn')?.addEventListener('click', () => {
    const reason = document.getElementById('revNoteInput').value.trim() || 'Mohon lengkapi bukti kuitansi biaya riil.';
    p.laporan.status = 'REJECTED';
    p.laporan.alasan_penolakan = reason;
    addAudit('Penolakan Laporan Perjalanan', `${p.nomor_pengajuan} (${p.kota_tujuan})`, `Alasan: ${reason}`);
    persist();
    closeModal();
    renderNav();
    renderVerifikasiLaporan();
    showToast(`Laporan ${p.nomor_pengajuan} dikembalikan ke pegawai untuk revisi.`, 'warning');
  });
}

function renderVerifikasiLaporan() {
  const submitted = state.perjalanans.filter((p) => p.laporan && p.laporan.status === 'SUBMITTED');
  mainEl.innerHTML = `
    <div class="sp-page-head">
      <div>
        <h1 class="sp-page-title">Verifikasi Laporan Hasil Perjalanan</h1>
        <p class="sp-page-sub">Review perbandingan biaya estimasi dengan biaya riil sebelum menuntaskan perjalanan dinas.</p>
      </div>
    </div>

    <section class="sp-card">
      <h2 class="sp-card-title">Laporan Menunggu Review (${submitted.length})</h2>
      ${submitted.length ? `
        <div class="sp-table-wrap">
          <table class="sp-table">
            <thead><tr><th>No. UMK</th><th>Pegawai</th><th>Tujuan</th><th>Estimasi</th><th>Biaya Riil</th><th>Aksi</th></tr></thead>
            <tbody>
              ${submitted.map((p) => `
                <tr>
                  <td class="tabular-nums"><strong>${escapeHtml(p.nomor_pengajuan)}</strong></td>
                  <td>${escapeHtml(p.pegawai_nama)}</td>
                  <td>${escapeHtml(p.kota_tujuan)}</td>
                  <td class="tabular-nums">${formatRupiah(calcTotalBiaya(p.biaya))}</td>
                  <td class="tabular-nums"><strong>${formatRupiah(p.laporan.total_riil)}</strong></td>
                  <td><button type="button" class="pbtn pbtn--sm pbtn--primary" data-rev-lap="${p.id}">Review Laporan</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="sp-empty" role="status">
          <h3>Tidak ada laporan menunggu verifikasi</h3>
          <p>Semua laporan yang masuk sudah diproses.</p>
        </div>
      `}
    </section>
  `;

  mainEl.querySelectorAll('[data-rev-lap]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = state.perjalanans.find((item) => item.id === Number(btn.dataset.revLap));
      if (p && p.laporan) openLaporanDetailModal(p, true);
    });
  });
}

function renderAuditTrail() {
  const norm = searchQuery.trim().toLowerCase();
  const logs = state.auditLogs.filter((l) => {
    if (!norm) return true;
    return `${l.pengguna} ${l.aktivitas} ${l.objek} ${l.detail}`.toLowerCase().includes(norm);
  });

  mainEl.innerHTML = `
    <div class="sp-page-head">
      <div>
        <h1 class="sp-page-title">Audit Trail Aktivitas (WITA)</h1>
        <p class="sp-page-sub">Rekam jejak otomatis setiap pengajuan UMK, verifikasi keuangan, dan persetujuan laporan.</p>
      </div>
    </div>

    <section class="sp-card">
      <div class="sp-filter-row">
        <div class="sp-field" style="flex:1 1 280px">
          <label for="auditSearch">Cari Aktivitas, Pengguna, atau Nomor UMK</label>
          <input id="auditSearch" type="search" class="sp-input" value="${escapeHtml(searchQuery)}" placeholder="Ketik kata kunci...">
        </div>
      </div>

      ${logs.length ? `
        <div class="sp-table-wrap">
          <table class="sp-table">
            <thead><tr><th>Waktu</th><th>Pengguna</th><th>Aktivitas</th><th>Objek Terkait</th><th>IP</th><th>Detail</th></tr></thead>
            <tbody>
              ${logs.map((l) => `
                <tr>
                  <td class="tabular-nums" style="white-space:nowrap">${escapeHtml(l.waktu)}</td>
                  <td><strong>${escapeHtml(l.pengguna)}</strong></td>
                  <td><span class="sp-badge sp-badge--blue">${escapeHtml(l.aktivitas)}</span></td>
                  <td>${escapeHtml(l.objek)}</td>
                  <td class="tabular-nums">${escapeHtml(l.ip)}</td>
                  <td><button type="button" class="pbtn pbtn--sm pbtn--outline" data-audit-id="${l.id}">Lihat</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="sp-empty"><h3>Log audit tidak ditemukan</h3><p>Coba kata kunci lain.</p></div>`}
    </section>
  `;

  document.getElementById('auditSearch')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderAuditTrail();
  });

  mainEl.querySelectorAll('[data-audit-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const log = state.auditLogs.find((l) => l.id === Number(btn.dataset.auditId));
      if (!log) return;
      openModal(
        `Detail Audit · ${log.aktivitas}`,
        `
          <p style="margin:0 0 0.4rem"><strong>Waktu:</strong> ${escapeHtml(log.waktu)}</p>
          <p style="margin:0 0 0.4rem"><strong>Pelaku:</strong> ${escapeHtml(log.pengguna)}</p>
          <p style="margin:0 0 0.4rem"><strong>Objek Terkait:</strong> ${escapeHtml(log.objek)}</p>
          <p style="margin:0 0 0.9rem"><strong>IP Address:</strong> ${escapeHtml(log.ip)}</p>
          <div style="padding:0.9rem;background:var(--sp-muted-bg);border-radius:8px">${escapeHtml(log.detail)}</div>
          <div class="sp-modal-footer"><button type="button" class="pbtn pbtn--primary" id="closeAuditBtn">Tutup</button></div>
        `
      );
      document.getElementById('closeAuditBtn')?.addEventListener('click', closeModal);
    });
  });
}

function renderMasterTarif() {
  mainEl.innerHTML = `
    <div class="sp-page-head">
      <div>
        <h1 class="sp-page-title">Master Tarif Uang Harian</h1>
        <p class="sp-page-sub">Standar tarif uang harian per kota dan golongan yang otomatis dipakai saat pengajuan UMK.</p>
      </div>
      <button type="button" class="pbtn pbtn--primary" id="addTarifBtn">+ Tambah Kota / Tarif</button>
    </div>

    <section class="sp-card">
      <div class="sp-table-wrap">
        <table class="sp-table">
          <thead>
            <tr><th>Kota / Kabupaten</th><th>Provinsi</th><th>Golongan III &amp; IV</th><th>Golongan II</th><th>Golongan I</th></tr>
          </thead>
          <tbody class="tabular-nums">
            ${state.tarifHarian.map((t) => `
              <tr>
                <td><strong>${escapeHtml(t.kota)}</strong></td>
                <td>${escapeHtml(t.provinsi)}</td>
                <td>${formatRupiah(t.gol34)} / OH</td>
                <td>${formatRupiah(t.gol2)} / OH</td>
                <td>${formatRupiah(t.gol1)} / OH</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById('addTarifBtn')?.addEventListener('click', () => {
    openModal(
      'Tambah Master Tarif Harian',
      `
        <form id="tarifForm" novalidate>
          <div class="sp-form-grid sp-form-grid--2">
            <div class="sp-field"><label for="tKota">Kota *</label><input id="tKota" class="sp-input" placeholder="Misal: Jayapura" required></div>
            <div class="sp-field"><label for="tProv">Provinsi *</label><input id="tProv" class="sp-input" placeholder="Misal: Papua" required></div>
            <div class="sp-field"><label for="tGol34">Tarif Gol III/IV (Rp)</label><input id="tGol34" type="number" class="sp-input tabular-nums" value="550000"></div>
            <div class="sp-field"><label for="tGol2">Tarif Gol II (Rp)</label><input id="tGol2" type="number" class="sp-input tabular-nums" value="480000"></div>
          </div>
          <p id="tarifErr" class="sp-error-msg" aria-live="polite"></p>
          <div class="sp-modal-footer">
            <button type="button" class="pbtn pbtn--outline" id="cancelTarifBtn">Batal</button>
            <button type="submit" class="pbtn pbtn--primary">Simpan Tarif</button>
          </div>
        </form>
      `
    );
    document.getElementById('cancelTarifBtn')?.addEventListener('click', closeModal);
    document.getElementById('tarifForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const kota = document.getElementById('tKota').value.trim();
      const prov = document.getElementById('tProv').value.trim();
      if (!kota || !prov) {
        document.getElementById('tarifErr').textContent = 'Nama kota dan provinsi wajib diisi.';
        return;
      }
      const gol34 = Number(document.getElementById('tGol34').value) || 500000;
      const gol2 = Number(document.getElementById('tGol2').value) || 430000;
      state.tarifHarian.push({ id: Date.now(), kota, provinsi: prov, gol34, gol2, gol1: Math.max(300000, gol2 - 60000) });
      addAudit('Menambah Master Tarif', `${kota} (${prov})`, `Tarif Gol III/IV: ${formatRupiah(gol34)}/OH.`);
      persist();
      closeModal();
      renderMasterTarif();
      showToast(`Tarif harian untuk ${kota} berhasil ditambahkan.`, 'success');
    });
  });
}

function renderView() {
  if (activeView === 'dashboard') renderDashboard();
  else if (activeView === 'buat-umk') renderBuatUmk();
  else if (activeView === 'riwayat') renderRiwayat(false);
  else if (activeView === 'laporan') renderRiwayat(true);
  else if (activeView === 'form-laporan') renderFormLaporan();
  else if (activeView === 'verifikasi-umk') renderVerifikasiUmk();
  else if (activeView === 'verifikasi-laporan') renderVerifikasiLaporan();
  else if (activeView === 'audit') renderAuditTrail();
  else if (activeView === 'tarif') renderMasterTarif();
}

function init() {
  initDemoTopbar({
    currentApp: 'siperdi',
    appTitle: 'SiPerdi',
    onReset: () => {
      clearDemoState(STORAGE_KEY);
      state = createInitialSiperdiState();
      activeView = 'dashboard';
      formCostRows = [];
      roleSelect.value = state.role;
      renderNav();
      renderView();
    },
  });

  roleSelect.value = state.role;
  roleSelect.addEventListener('change', (e) => {
    state.role = e.target.value;
    activeView = 'dashboard';
    formCostRows = [];
    persist();
    renderNav();
    renderView();
    showToast(`Peran simulasi diubah ke ${ROLES[state.role].label} (${ROLES[state.role].name}).`, 'info');
  });

  mobileToggle.addEventListener('click', () => {
    const open = mobileNav.hidden;
    mobileNav.hidden = !open;
    mobileToggle.setAttribute('aria-expanded', String(open));
  });

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  bindModalEscape(() => !modalBackdrop.hidden, closeModal);

  renderNav();
  renderView();
}

init();
