import {
  bindModalEscape,
  clearDemoState,
  downloadCsv,
  escapeHtml,
  initDemoTopbar,
  loadDemoState,
  saveDemoState,
  showToast,
} from '../shared/demo-utils.js';
import { CATEGORIES, createInitialSimoniqState, STATUS_META, TERMINALS } from './data.js';

const STORAGE_KEY = 'demo_simoniq_v1';

let state = loadDemoState(STORAGE_KEY, createInitialSimoniqState);
let activeView = 'dashboard';
let filters = {
  terminal: 'all',
  category: 'all',
  status: 'all',
  search: '',
  month: '2026-12',
  historyEquipmentId: 2,
  historyChartType: 'line',
  criticalOnly: false,
  autoRefresh: false,
};
let autoRefreshTimer = null;

const mainEl = document.getElementById('appMain');
const roleSelect = document.getElementById('roleSelect');
const mobileToggle = document.getElementById('mobileNavToggle');
const mobileDrawer = document.getElementById('mobileNavDrawer');
const modalBackdrop = document.getElementById('simModalBackdrop');
const modalTitle = document.getElementById('simModalTitle');
const modalBody = document.getElementById('simModalBody');
const modalClose = document.getElementById('simModalClose');

function persist() {
  saveDemoState(STORAGE_KEY, state);
}

function getAllowedTerminals() {
  if (state.role === 'makassar') return ['Terminal Makassar (TPK New Makassar)'];
  if (state.role === 'balikpapan') return ['Terminal Balikpapan'];
  return TERMINALS;
}

function getScopedEquipments() {
  const allowed = getAllowedTerminals();
  return state.equipments.filter((eq) => allowed.includes(eq.lokasi));
}

function updateHeaderNavState() {
  const scoped = getScopedEquipments();
  const bdCount = scoped.filter((e) => e.status_operasional === 'breakdown').length;
  const countEl = document.getElementById('navBreakdownCount');
  if (countEl) countEl.textContent = String(bdCount);

  document.querySelectorAll('[data-view]').forEach((btn) => {
    const isCurrent = btn.dataset.view === activeView;
    if (isCurrent) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

function openModal(title, htmlContent) {
  modalTitle.textContent = title;
  modalBody.innerHTML = htmlContent;
  modalBackdrop.hidden = false;
  modalClose.focus();
}

function closeModal() {
  modalBackdrop.hidden = true;
  modalBody.innerHTML = '';
}

function setView(viewName, presetFilters = null) {
  activeView = viewName;
  if (presetFilters) {
    filters = { ...filters, ...presetFilters };
  }
  if (mobileDrawer && !mobileDrawer.hidden) {
    mobileDrawer.hidden = true;
    mobileToggle.setAttribute('aria-expanded', 'false');
  }
  updateHeaderNavState();
  renderCurrentView();
}

function renderBadge(status) {
  const meta = STATUS_META[status] || STATUS_META.ready;
  return `<span class="sim-badge ${meta.badgeClass}">${escapeHtml(meta.label)}</span>`;
}

function renderPriority(prio) {
  const clean = (prio || 'medium').toLowerCase();
  return `<span class="sim-badge sim-prio--${escapeHtml(clean)}">${escapeHtml(clean.toUpperCase())}</span>`;
}

function getCategoryLabel(catId) {
  return CATEGORIES.find((c) => c.id === catId)?.label || catId;
}

function renderDashboard() {
  const items = getScopedEquipments();
  const terminals = getAllowedTerminals();
  const total = items.length;
  const ready = items.filter((e) => e.status_operasional === 'ready').length;
  const catatan = items.filter((e) => e.status_operasional === 'catatan').length;
  const breakdown = items.filter((e) => e.status_operasional === 'breakdown').length;
  const maint = items.filter((e) => e.status_operasional === 'maintenance').length;
  const readyPct = total ? Math.round((ready / total) * 100) : 0;

  const catCards = CATEGORIES.map((cat) => {
    const sub = items.filter((e) => e.kategori_alat === cat.id);
    const cReady = sub.filter((e) => e.status_operasional === 'ready').length;
    const cCat = sub.filter((e) => e.status_operasional === 'catatan').length;
    const cBd = sub.filter((e) => e.status_operasional === 'breakdown').length;
    return `
      <article class="sim-cat-card">
        <h3 class="sim-cat-title">${escapeHtml(cat.label)}</h3>
        <div class="tabular-nums">
          <div class="sim-cat-row"><span style="color:#15803d">Ready</span><strong>${cReady}</strong></div>
          <div class="sim-cat-row"><span style="color:#b45309">Catatan</span><strong>${cCat}</strong></div>
          <div class="sim-cat-row"><span style="color:#b91c1c">Breakdown</span><strong>${cBd}</strong></div>
          <div class="sim-cat-total"><span>Total</span><span>${sub.length}</span></div>
        </div>
      </article>
    `;
  }).join('');

  const termCards = terminals.map((term) => {
    const sub = items.filter((e) => e.lokasi === term);
    const tReady = sub.filter((e) => e.status_operasional === 'ready').length;
    const tCat = sub.filter((e) => e.status_operasional === 'catatan').length;
    const tBd = sub.filter((e) => e.status_operasional === 'breakdown').length;
    return `
      <article class="sim-term-card">
        <div>
          <h3 class="sim-term-name">${escapeHtml(term)}</h3>
          <div class="sim-term-rows tabular-nums" style="margin-top:0.85rem">
            <div class="sim-term-row"><span>Total Alat</span><strong>${sub.length}</strong></div>
            <div class="sim-term-row"><span>Ready</span><strong>${tReady}</strong></div>
            <div class="sim-term-row"><span>Catatan</span><strong>${tCat}</strong></div>
            <div class="sim-term-row"><span>Breakdown</span><strong>${tBd}</strong></div>
          </div>
        </div>
        <button type="button" class="sim-term-btn" data-open-terminal="${escapeHtml(term)}">
          Lihat Detail
        </button>
      </article>
    `;
  }).join('');

  mainEl.innerHTML = `
    <section class="sim-hero-card">
      <h1>MONITORING KESIAPAN ALAT</h1>
      <h2>PT PELINDO (Persero) Regional 4</h2>
      <p>Monitoring ${terminals.length} Terminal · Terakhir diperbarui: ${escapeHtml(state.lastUpdated)}</p>
      <div class="sim-actions" style="justify-content:center;margin-top:1rem">
        <button type="button" class="sbtn sbtn--primary" id="dashAddEquipBtn">+ Tambah Equipment</button>
        <button type="button" class="sbtn sbtn--danger" id="dashGoBreakdownBtn">Pantau Breakdown (${breakdown})</button>
      </div>
    </section>

    <section class="sim-kpi-grid" aria-label="Ringkasan statistik kesiapan alat">
      <article class="sim-kpi sim-kpi--green">
        <div>
          <p class="sim-kpi-label">Total Alat</p>
          <p class="sim-kpi-val tabular-nums">${total}</p>
          <p class="sim-kpi-note">${maint} unit maintenance terjadwal</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--emerald">
        <div>
          <p class="sim-kpi-label">Ready</p>
          <p class="sim-kpi-val tabular-nums">${ready}</p>
          <p class="sim-kpi-note">${readyPct}% kesiapan operasional</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--amber">
        <div>
          <p class="sim-kpi-label">Dengan Catatan</p>
          <p class="sim-kpi-val tabular-nums">${catatan}</p>
          <p class="sim-kpi-note">Operasi dengan pemantauan</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--red">
        <div>
          <p class="sim-kpi-label">Breakdown</p>
          <p class="sim-kpi-val tabular-nums">${breakdown}</p>
          <p class="sim-kpi-note">Perlu penanganan segera</p>
        </div>
      </article>
    </section>

    <section class="sim-panel" aria-labelledby="catSummaryTitle">
      <div class="sim-panel-head">
        <h2 id="catSummaryTitle" class="sim-panel-title">Summary Berdasarkan Kategori</h2>
      </div>
      <div class="sim-cat-grid">${catCards}</div>
    </section>

    <section class="sim-panel" aria-labelledby="termListTitle">
      <div class="sim-panel-head">
        <h2 id="termListTitle" class="sim-panel-title">Daftar Terminal</h2>
      </div>
      <div class="sim-term-grid">${termCards}</div>
    </section>
  `;

  document.getElementById('dashAddEquipBtn')?.addEventListener('click', () => openEquipmentFormModal(null));
  document.getElementById('dashGoBreakdownBtn')?.addEventListener('click', () => setView('breakdown'));
  mainEl.querySelectorAll('[data-open-terminal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setView('daily', { terminal: btn.dataset.openTerminal, status: 'all', category: 'all', search: '' });
    });
  });
  mainEl.querySelectorAll('[data-open-monthly]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setView('monthly', { terminal: btn.dataset.openMonthly, category: 'all' });
    });
  });
}

function renderDailyReport() {
  const terminals = getAllowedTerminals();
  const scoped = getScopedEquipments();
  if (filters.terminal !== 'all' && !terminals.includes(filters.terminal)) {
    filters.terminal = 'all';
  }

  const normalized = filters.search.trim().toLowerCase();
  const filtered = scoped.filter((eq) => {
    if (filters.terminal !== 'all' && eq.lokasi !== filters.terminal) return false;
    if (filters.category !== 'all' && eq.kategori_alat !== filters.category) return false;
    if (filters.status !== 'all' && eq.status_operasional !== filters.status) return false;
    if (normalized) {
      const hay = `${eq.equipment_number} ${eq.nama_alat} ${eq.jenis_alat} ${eq.lokasi} ${eq.teknisi}`.toLowerCase();
      if (!hay.includes(normalized)) return false;
    }
    return true;
  });

  const rowsHtml = filtered.length
    ? `
      <div class="sim-table-wrap">
        <table class="sim-table">
          <thead>
            <tr>
              <th>Nomor Alat</th>
              <th>Nama &amp; Jenis</th>
              <th>Terminal</th>
              <th>Kategori</th>
              <th>Status</th>
              <th>Catatan Operasional</th>
              <th>Teknisi</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((eq) => `
              <tr>
                <td><span class="sim-code">${escapeHtml(eq.equipment_number)}</span></td>
                <td>
                  <strong>${escapeHtml(eq.nama_alat)}</strong><br>
                  <span style="font-size:0.78rem;color:var(--text-sub)">${escapeHtml(eq.jenis_alat)} · ${escapeHtml(eq.manufacture || '-')}</span>
                </td>
                <td>${escapeHtml(eq.lokasi)}</td>
                <td>${escapeHtml(getCategoryLabel(eq.kategori_alat))}</td>
                <td>${renderBadge(eq.status_operasional)}</td>
                <td style="max-width:260px">${escapeHtml(eq.catatan_operasional)}</td>
                <td>${escapeHtml(eq.teknisi || '-')}</td>
                <td>
                  <div class="sim-actions">
                    <button type="button" class="sbtn sbtn--sm sbtn--primary" data-update-status="${eq.id}">Update Status</button>
                    <button type="button" class="sbtn sbtn--sm sbtn--outline" data-edit-eq="${eq.id}">Edit</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `
    : `
      <div class="sim-empty" role="status">
        <h3>Tidak ada peralatan yang cocok</h3>
        <p>Ubah filter terminal, kategori, status, atau kata kunci pencarian untuk menampilkan data alat.</p>
        <button type="button" class="sbtn sbtn--primary" id="dailyResetFilterBtn">Reset Semua Filter</button>
      </div>
    `;

  mainEl.innerHTML = `
    <div class="sim-page-head">
      <div>
        <p class="sim-page-kicker">DAILY REPORT · OPERASIONAL HARIAN</p>
        <h1 class="sim-page-title">Laporan Kesiapan Alat Harian</h1>
        <p class="sim-page-sub">Perbarui status operasional alat secara langsung. Perubahan akan otomatis memperbarui Dashboard, History, dan Breakdown List.</p>
      </div>
      <div class="sim-actions">
        <button type="button" class="sbtn sbtn--primary" id="dailyAddBtn">+ Tambah Equipment</button>
        <button type="button" class="sbtn sbtn--success" id="dailyExportBtn">Export CSV</button>
      </div>
    </div>

    <div class="sim-filter-bar">
      <div class="sim-field">
        <label for="dailyTerminalFilter">Terminal</label>
        <select id="dailyTerminalFilter" class="sim-select">
          <option value="all">Semua Terminal (${terminals.length})</option>
          ${terminals.map((t) => `<option value="${escapeHtml(t)}" ${filters.terminal === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
        </select>
      </div>
      <div class="sim-field">
        <label for="dailyCategoryFilter">Kategori Alat</label>
        <select id="dailyCategoryFilter" class="sim-select">
          <option value="all">Semua Kategori</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${filters.category === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
        </select>
      </div>
      <div class="sim-field">
        <label for="dailyStatusFilter">Status Operasional</label>
        <select id="dailyStatusFilter" class="sim-select">
          <option value="all">Semua Status</option>
          ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${filters.status === k ? 'selected' : ''}>${escapeHtml(v.label)}</option>`).join('')}
        </select>
      </div>
      <div class="sim-field">
        <label for="dailySearchInput">Cari Nomor / Nama Alat</label>
        <input id="dailySearchInput" type="search" class="sim-input" value="${escapeHtml(filters.search)}" placeholder="Misal: CC-02, RTG, Kalmar...">
      </div>
    </div>

    <section class="sim-panel">
      <div class="sim-panel-head">
        <h2 class="sim-panel-title">Daftar Equipment (${filtered.length} unit)</h2>
      </div>
      ${rowsHtml}
    </section>
  `;

  document.getElementById('dailyTerminalFilter')?.addEventListener('change', (e) => {
    filters.terminal = e.target.value;
    renderDailyReport();
  });
  document.getElementById('dailyCategoryFilter')?.addEventListener('change', (e) => {
    filters.category = e.target.value;
    renderDailyReport();
  });
  document.getElementById('dailyStatusFilter')?.addEventListener('change', (e) => {
    filters.status = e.target.value;
    renderDailyReport();
  });
  document.getElementById('dailySearchInput')?.addEventListener('input', (e) => {
    filters.search = e.target.value;
    renderDailyReport();
  });
  document.getElementById('dailyResetFilterBtn')?.addEventListener('click', () => {
    filters.terminal = 'all';
    filters.category = 'all';
    filters.status = 'all';
    filters.search = '';
    renderDailyReport();
  });
  document.getElementById('dailyAddBtn')?.addEventListener('click', () => openEquipmentFormModal(null));
  document.getElementById('dailyExportBtn')?.addEventListener('click', () => {
    downloadCsv(
      'simoniq-daily-report.csv',
      ['Nomor Alat', 'Nama Alat', 'Terminal', 'Kategori', 'Status', 'Catatan Operasional', 'Teknisi'],
      filtered.map((e) => [e.equipment_number, e.nama_alat, e.lokasi, e.kategori_alat, e.status_operasional, e.catatan_operasional, e.teknisi])
    );
    showToast('File CSV Daily Report berhasil diunduh.', 'success');
  });

  mainEl.querySelectorAll('[data-update-status]').forEach((btn) => {
    btn.addEventListener('click', () => openUpdateStatusModal(Number(btn.dataset.updateStatus)));
  });
  mainEl.querySelectorAll('[data-edit-eq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const eq = state.equipments.find((item) => item.id === Number(btn.dataset.editEq));
      if (eq) openEquipmentFormModal(eq);
    });
  });
}

function renderMonthlyReport() {
  const terminals = getAllowedTerminals();
  const scoped = getScopedEquipments();
  if (filters.terminal !== 'all' && !terminals.includes(filters.terminal)) {
    filters.terminal = 'all';
  }

  const filtered = scoped.filter((eq) => {
    if (filters.terminal !== 'all' && eq.lokasi !== filters.terminal) return false;
    if (filters.category !== 'all' && eq.kategori_alat !== filters.category) return false;
    return true;
  });

  const monthFactor = filters.month === '2026-11' ? -1 : filters.month === '2026-10' ? 1 : 0;
  const computed = filtered.map((eq) => {
    const base = eq.monthly || { ready: 27, catatan: 2, breakdown: 1, trend: 'Stabil' };
    const readyDays = Math.max(15, Math.min(30, base.ready + monthFactor));
    const bdDays = Math.max(0, Math.min(30 - readyDays, base.breakdown));
    const catDays = Math.max(0, 30 - readyDays - bdDays);
    return {
      eq,
      readyDays,
      catDays,
      bdDays,
      readyPct: Math.round((readyDays / 30) * 100),
      catPct: Math.round((catDays / 30) * 100),
      bdPct: Math.round((bdDays / 30) * 100),
      trend: base.trend || 'Stabil',
    };
  });

  const avgReady = computed.length ? Math.round(computed.reduce((s, r) => s + r.readyPct, 0) / computed.length) : 0;
  const avgCat = computed.length ? Math.round(computed.reduce((s, r) => s + r.catPct, 0) / computed.length) : 0;
  const avgBd = computed.length ? Math.round(computed.reduce((s, r) => s + r.bdPct, 0) / computed.length) : 0;

  const catSummaryRows = CATEGORIES.map((cat) => {
    const sub = computed.filter((r) => r.eq.kategori_alat === cat.id);
    if (!sub.length) return '';
    const rP = Math.round(sub.reduce((s, r) => s + r.readyPct, 0) / sub.length);
    const cP = Math.round(sub.reduce((s, r) => s + r.catPct, 0) / sub.length);
    const bP = Math.max(0, 100 - rP - cP);
    return `
      <div style="margin-bottom:0.85rem">
        <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:0.35rem">
          <strong>${escapeHtml(cat.label)} (${sub.length} unit)</strong>
          <span class="tabular-nums" style="color:var(--text-sub)">Ready ${rP}% · Catatan ${cP}% · Breakdown ${bP}%</span>
        </div>
        <div class="sim-stack-bar" role="img" aria-label="${escapeHtml(cat.label)}: Ready ${rP}%, Catatan ${cP}%, Breakdown ${bP}%">
          <div class="sim-stack-ready" style="width:${rP}%"></div>
          <div class="sim-stack-catatan" style="width:${cP}%"></div>
          <div class="sim-stack-breakdown" style="width:${bP}%"></div>
        </div>
      </div>
    `;
  }).join('');

  mainEl.innerHTML = `
    <div class="sim-page-head">
      <div>
        <p class="sim-page-kicker">MONTHLY REPORT · REKAP PERFORMA</p>
        <h1 class="sim-page-title">Laporan Kesiapan Bulanan (${escapeHtml(filters.month)})</h1>
        <p class="sim-page-sub">Klik tombol Kalender pada tiap baris peralatan untuk meninjau rincian status harian selama 30 hari.</p>
      </div>
      <div class="sim-actions">
        <button type="button" class="sbtn sbtn--success" id="monthlyExportBtn">Export CSV</button>
        <button type="button" class="sbtn sbtn--outline" id="monthlyPrintBtn">Cetak Laporan</button>
      </div>
    </div>

    <div class="sim-filter-bar">
      <div class="sim-field">
        <label for="monthlyMonthSelect">Pilih Bulan</label>
        <select id="monthlyMonthSelect" class="sim-select">
          <option value="2026-12" ${filters.month === '2026-12' ? 'selected' : ''}>Desember 2026</option>
          <option value="2026-11" ${filters.month === '2026-11' ? 'selected' : ''}>November 2026</option>
          <option value="2026-10" ${filters.month === '2026-10' ? 'selected' : ''}>Oktober 2026</option>
        </select>
      </div>
      <div class="sim-field">
        <label for="monthlyTerminalSelect">Pilih Terminal</label>
        <select id="monthlyTerminalSelect" class="sim-select">
          <option value="all">Semua Terminal</option>
          ${terminals.map((t) => `<option value="${escapeHtml(t)}" ${filters.terminal === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
        </select>
      </div>
      <div class="sim-field">
        <label for="monthlyCatSelect">Filter Kategori</label>
        <select id="monthlyCatSelect" class="sim-select">
          <option value="all">Semua Kategori</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${filters.category === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
        </select>
      </div>
    </div>

    <section class="sim-kpi-grid sim-kpi-grid--3">
      <article class="sim-kpi sim-kpi--emerald">
        <div>
          <p class="sim-kpi-label">Avg. Ready Rate</p>
          <p class="sim-kpi-val tabular-nums">${avgReady}%</p>
          <p class="sim-kpi-note">Data coverage 100% dari ${computed.length} unit</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--amber">
        <div>
          <p class="sim-kpi-label">Avg. Catatan Rate</p>
          <p class="sim-kpi-val tabular-nums">${avgCat}%</p>
          <p class="sim-kpi-note">Beroperasi dengan tindak lanjut ringan</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--red">
        <div>
          <p class="sim-kpi-label">Avg. Breakdown Rate</p>
          <p class="sim-kpi-val tabular-nums">${avgBd}%</p>
          <p class="sim-kpi-note">Total peralatan dianalisis: ${computed.length} unit</p>
        </div>
      </article>
    </section>

    <section class="sim-panel">
      <div class="sim-panel-head">
        <h2 class="sim-panel-title">Performa Kesiapan Alat per Bulan</h2>
      </div>
      ${computed.length ? `
        <div class="sim-table-wrap">
          <table class="sim-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Terminal</th>
                <th>Nomor &amp; Nama Alat</th>
                <th>Ready</th>
                <th>Catatan</th>
                <th>Breakdown</th>
                <th>Visualisasi Status</th>
                <th>Trend</th>
                <th>Kalender</th>
              </tr>
            </thead>
            <tbody class="tabular-nums">
              ${computed.map((r, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td>${escapeHtml(r.eq.lokasi)}</td>
                  <td>
                    <span class="sim-code">${escapeHtml(r.eq.equipment_number)}</span><br>
                    <span style="font-size:0.8rem;color:var(--text-sub)">${escapeHtml(r.eq.nama_alat)}</span>
                  </td>
                  <td><strong style="color:var(--status-ready)">${r.readyPct}%</strong> (${r.readyDays} hr)</td>
                  <td><strong style="color:var(--status-catatan)">${r.catPct}%</strong> (${r.catDays} hr)</td>
                  <td><strong style="color:var(--status-breakdown)">${r.bdPct}%</strong> (${r.bdDays} hr)</td>
                  <td>
                    <div class="sim-stack-bar">
                      <div class="sim-stack-ready" style="width:${r.readyPct}%"></div>
                      <div class="sim-stack-catatan" style="width:${r.catPct}%"></div>
                      <div class="sim-stack-breakdown" style="width:${r.bdPct}%"></div>
                    </div>
                  </td>
                  <td>${escapeHtml(r.trend)}</td>
                  <td>
                    <button type="button" class="sbtn sbtn--sm sbtn--outline" data-open-cal="${r.eq.id}">Detail Harian</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="sim-empty"><h3>Belum ada data pada kombinasi filter ini</h3><p>Pilih kategori atau terminal lain untuk melihat performa bulanan.</p></div>`}
    </section>

    <section class="sim-panel">
      <div class="sim-panel-head">
        <h2 class="sim-panel-title">Ringkasan per Kategori</h2>
      </div>
      ${catSummaryRows || '<p style="color:var(--text-sub)">Tidak ada kategori tersedia.</p>'}
    </section>
  `;

  document.getElementById('monthlyMonthSelect')?.addEventListener('change', (e) => {
    filters.month = e.target.value;
    renderMonthlyReport();
  });
  document.getElementById('monthlyTerminalSelect')?.addEventListener('change', (e) => {
    filters.terminal = e.target.value;
    renderMonthlyReport();
  });
  document.getElementById('monthlyCatSelect')?.addEventListener('change', (e) => {
    filters.category = e.target.value;
    renderMonthlyReport();
  });
  document.getElementById('monthlyPrintBtn')?.addEventListener('click', () => window.print());
  document.getElementById('monthlyExportBtn')?.addEventListener('click', () => {
    downloadCsv(
      `simoniq-monthly-${filters.month}.csv`,
      ['Terminal', 'Nomor Alat', 'Nama Alat', 'Ready (%)', 'Catatan (%)', 'Breakdown (%)', 'Trend'],
      computed.map((r) => [r.eq.lokasi, r.eq.equipment_number, r.eq.nama_alat, r.readyPct, r.catPct, r.bdPct, r.trend])
    );
    showToast('File CSV Monthly Report berhasil diunduh.', 'success');
  });

  mainEl.querySelectorAll('[data-open-cal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = computed.find((r) => r.eq.id === Number(btn.dataset.openCal));
      if (!row) return;
      const cells = [];
      for (let d = 1; d <= 30; d++) {
        let st = 'ready';
        if (d > 30 - row.bdDays) st = 'breakdown';
        else if (d > 30 - row.bdDays - row.catDays) st = 'catatan';
        const meta = STATUS_META[st];
        cells.push(`
          <div class="sim-cal-cell" style="border-top:3px solid ${meta.color}">
            <strong class="tabular-nums">${d}</strong>
            <span style="color:${meta.color};font-weight:600">${st === 'ready' ? 'Ready' : st === 'catatan' ? 'Catatan' : 'BD'}</span>
          </div>
        `);
      }
      openModal(
        `Detail Harian · ${row.eq.equipment_number} (${filters.month})`,
        `
          <p style="margin:0 0 1rem;font-size:0.875rem;color:var(--text-sub)">
            <strong>${escapeHtml(row.eq.nama_alat)}</strong> · ${escapeHtml(row.eq.lokasi)}
          </p>
          <div class="sim-cal-grid">${cells.join('')}</div>
          <div class="sim-modal-footer">
            <button type="button" class="sbtn sbtn--primary" id="calCloseBtn">Tutup</button>
          </div>
        `
      );
      document.getElementById('calCloseBtn')?.addEventListener('click', closeModal);
    });
  });
}

function buildTrendSvg(logs, chartType) {
  const ordered = [...logs].reverse();
  const w = 640;
  const h = 220;
  const padL = 82;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const yLabels = [
    { val: 4, label: 'Ready' },
    { val: 3, label: 'Maint.' },
    { val: 2, label: 'Catatan' },
    { val: 1, label: 'Breakdown' },
  ];
  const yPos = (val) => padT + ((4 - val) / 3) * plotH;

  const gridLines = yLabels.map((item) => {
    const y = yPos(item.val);
    return `
      <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1" />
      <text x="${padL - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#475569">${item.label}</text>
    `;
  }).join('');

  if (!ordered.length) {
    return `<svg viewBox="0 0 ${w} ${h}" class="sim-chart-svg" role="img" aria-label="Belum ada data grafik">${gridLines}<text x="${w / 2}" y="${h / 2}" text-anchor="middle" font-size="13" fill="#64748b">Belum ada riwayat status</text></svg>`;
  }

  const stepX = ordered.length > 1 ? plotW / (ordered.length - 1) : 0;
  const points = ordered.map((log, idx) => {
    const meta = STATUS_META[log.status_operasional] || STATUS_META.ready;
    const x = ordered.length > 1 ? padL + idx * stepX : padL + plotW / 2;
    const y = yPos(meta.score);
    return { x, y, meta, date: log.created_at.slice(5, 10) };
  });

  let seriesSvg = '';
  if (chartType === 'bar') {
    const barW = Math.min(44, Math.max(18, plotW / (ordered.length * 1.8)));
    seriesSvg = points.map((p) => {
      const barH = Math.max(12, padT + plotH - p.y + 8);
      return `
        <rect x="${p.x - barW / 2}" y="${p.y}" width="${barW}" height="${barH}" rx="4" fill="${p.meta.color}" opacity="0.88" />
        <text x="${p.x}" y="${h - 10}" text-anchor="middle" font-size="10.5" fill="#475569">${escapeHtml(p.date)}</text>
      `;
    }).join('');
  } else {
    const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
    seriesSvg = `
      <polyline fill="none" stroke="#1587f1" stroke-width="2.5" points="${polyline}" />
      ${points.map((p) => `
        <circle cx="${p.x}" cy="${p.y}" r="5.5" fill="${p.meta.color}" stroke="#ffffff" stroke-width="2" />
        <text x="${p.x}" y="${h - 10}" text-anchor="middle" font-size="10.5" fill="#475569">${escapeHtml(p.date)}</text>
      `).join('')}
    `;
  }

  return `<svg viewBox="0 0 ${w} ${h}" class="sim-chart-svg" role="img" aria-label="Grafik tren status peralatan">${gridLines}${seriesSvg}</svg>`;
}

function renderEquipmentHistory() {
  const scoped = getScopedEquipments();
  let selectedEq = scoped.find((e) => e.id === filters.historyEquipmentId) || scoped[0];
  if (selectedEq) filters.historyEquipmentId = selectedEq.id;

  const logs = selectedEq
    ? state.historyLogs.filter((l) => l.equipment_id === selectedEq.id)
    : [];

  const totalRec = logs.length;
  const rCount = logs.filter((l) => l.status_operasional === 'ready').length;
  const cCount = logs.filter((l) => l.status_operasional === 'catatan').length;
  const bLogs = logs.filter((l) => l.status_operasional === 'breakdown');
  const totalDowntime = bLogs.reduce((s, l) => s + (Number(l.downtime_hours) || 0), 0);

  mainEl.innerHTML = `
    <div class="sim-page-head">
      <div>
        <p class="sim-page-kicker">EQUIPMENT HISTORY · RIWAYAT &amp; TREN</p>
        <h1 class="sim-page-title">Riwayat Status Peralatan</h1>
        <p class="sim-page-sub">Analisis histori kesiapan, tren grafik garis atau batang, serta akar penyebab downtime per unit.</p>
      </div>
      <div class="sim-actions">
        <button type="button" class="sbtn sbtn--outline" id="histStatsBtn">Statistik Detail</button>
        <button type="button" class="sbtn sbtn--success" id="histExportBtn">Export CSV</button>
      </div>
    </div>

    <div class="sim-filter-bar">
      <div class="sim-field">
        <label for="histEqSelect">Pilih Peralatan</label>
        <select id="histEqSelect" class="sim-select">
          ${scoped.map((e) => `<option value="${e.id}" ${selectedEq && e.id === selectedEq.id ? 'selected' : ''}>${escapeHtml(e.equipment_number)} · ${escapeHtml(e.nama_alat)} (${escapeHtml(e.lokasi)})</option>`).join('')}
        </select>
      </div>
    </div>

    <section class="sim-kpi-grid">
      <article class="sim-kpi sim-kpi--blue">
        <div>
          <p class="sim-kpi-label">Total Records</p>
          <p class="sim-kpi-val tabular-nums">${totalRec}</p>
          <p class="sim-kpi-note">Periode Desember 2026</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--emerald">
        <div>
          <p class="sim-kpi-label">Status Ready</p>
          <p class="sim-kpi-val tabular-nums">${rCount}</p>
          <p class="sim-kpi-note">${totalRec ? Math.round((rCount / totalRec) * 100) : 0}% dari total catatan</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--amber">
        <div>
          <p class="sim-kpi-label">Status Catatan</p>
          <p class="sim-kpi-val tabular-nums">${cCount}</p>
          <p class="sim-kpi-note">${totalRec ? Math.round((cCount / totalRec) * 100) : 0}% dari total catatan</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--red">
        <div>
          <p class="sim-kpi-label">Status Breakdown</p>
          <p class="sim-kpi-val tabular-nums">${bLogs.length}</p>
          <p class="sim-kpi-note">Total downtime ${totalDowntime.toFixed(1)} jam</p>
        </div>
      </article>
    </section>

    <div class="sim-history-grid">
      <section class="sim-panel" style="margin-bottom:0">
        <div class="sim-panel-head">
          <h2 class="sim-panel-title">Informasi Alat</h2>
        </div>
        ${selectedEq ? `
          <dl class="sim-kv-list">
            <div class="sim-kv-row"><dt>Nomor Alat</dt><dd>${escapeHtml(selectedEq.equipment_number)}</dd></div>
            <div class="sim-kv-row"><dt>Nama Alat</dt><dd>${escapeHtml(selectedEq.nama_alat)}</dd></div>
            <div class="sim-kv-row"><dt>Kategori</dt><dd>${escapeHtml(getCategoryLabel(selectedEq.kategori_alat))}</dd></div>
            <div class="sim-kv-row"><dt>Manufacture</dt><dd>${escapeHtml(selectedEq.manufacture || '-')} (${selectedEq.manufacture_year})</dd></div>
            <div class="sim-kv-row"><dt>Lokasi</dt><dd>${escapeHtml(selectedEq.lokasi)}</dd></div>
            <div class="sim-kv-row"><dt>Status Saat Ini</dt><dd>${renderBadge(selectedEq.status_operasional)}</dd></div>
          </dl>
        ` : ''}
      </section>

      <section class="sim-panel" style="margin-bottom:0">
        <div class="sim-panel-head">
          <h2 class="sim-panel-title">Trend Status Operasional</h2>
          <button type="button" class="sbtn sbtn--sm sbtn--outline" id="toggleChartTypeBtn">
            ${filters.historyChartType === 'line' ? 'Tampilkan Grafik Batang' : 'Tampilkan Grafik Garis'}
          </button>
        </div>
        ${buildTrendSvg(logs, filters.historyChartType)}
        <div class="sim-legend">
          <span class="sim-legend-item"><span class="sim-legend-dot" style="background:#10b981"></span>Ready (4)</span>
          <span class="sim-legend-item"><span class="sim-legend-dot" style="background:#6366f1"></span>Maintenance (3)</span>
          <span class="sim-legend-item"><span class="sim-legend-dot" style="background:#f59e0b"></span>Catatan (2)</span>
          <span class="sim-legend-item"><span class="sim-legend-dot" style="background:#ef4444"></span>Breakdown (1)</span>
        </div>
      </section>
    </div>

    <section class="sim-panel">
      <div class="sim-panel-head">
        <h2 class="sim-panel-title">Histori Status (${logs.length} log)</h2>
      </div>
      ${logs.length ? `
        <div class="sim-table-wrap">
          <table class="sim-table">
            <thead>
              <tr>
                <th>Tanggal &amp; Waktu</th>
                <th>Status</th>
                <th>Keterangan</th>
                <th>Teknisi</th>
                <th>Tindak Lanjut</th>
                <th>Prioritas</th>
              </tr>
            </thead>
            <tbody>
              ${logs.map((l) => `
                <tr>
                  <td class="tabular-nums" style="white-space:nowrap">${escapeHtml(l.created_at)}</td>
                  <td>${renderBadge(l.status_operasional)}</td>
                  <td>${escapeHtml(l.catatan_operasional)}</td>
                  <td>${escapeHtml(l.teknisi)}</td>
                  <td>${escapeHtml(l.follow_up)}</td>
                  <td>${l.breakdown_priority && l.breakdown_priority !== '-' ? renderPriority(l.breakdown_priority) : '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `<div class="sim-empty"><h3>Belum ada log histori untuk alat ini</h3><p>Ubah status peralatan melalui Daily Report untuk mulai merekam histori operasional.</p></div>`}
    </section>
  `;

  document.getElementById('histEqSelect')?.addEventListener('change', (e) => {
    filters.historyEquipmentId = Number(e.target.value);
    renderEquipmentHistory();
  });
  document.getElementById('toggleChartTypeBtn')?.addEventListener('click', () => {
    filters.historyChartType = filters.historyChartType === 'line' ? 'bar' : 'line';
    renderEquipmentHistory();
  });
  document.getElementById('histExportBtn')?.addEventListener('click', () => {
    downloadCsv(
      `simoniq-history-${selectedEq?.equipment_number || 'alat'}.csv`,
      ['Waktu', 'Status', 'Keterangan', 'Teknisi', 'Tindak Lanjut', 'Prioritas'],
      logs.map((l) => [l.created_at, l.status_operasional, l.catatan_operasional, l.teknisi, l.follow_up, l.breakdown_priority])
    );
    showToast('File CSV Equipment History berhasil diunduh.', 'success');
  });
  document.getElementById('histStatsBtn')?.addEventListener('click', () => {
    const avgDur = bLogs.length ? (totalDowntime / bLogs.length).toFixed(1) : '0';
    const maxDur = bLogs.length ? Math.max(...bLogs.map((b) => Number(b.downtime_hours) || 0)).toFixed(1) : '0';
    openModal(
      `Statistik Detail · ${selectedEq?.equipment_number || ''}`,
      `
        <dl class="sim-kv-list">
          <div class="sim-kv-row"><dt>Total Catatan Status</dt><dd class="tabular-nums">${totalRec} log</dd></div>
          <div class="sim-kv-row"><dt>Total Kejadian Breakdown</dt><dd class="tabular-nums">${bLogs.length} kali</dd></div>
          <div class="sim-kv-row"><dt>Total Downtime</dt><dd class="tabular-nums">${totalDowntime.toFixed(1)} jam</dd></div>
          <div class="sim-kv-row"><dt>Rata-rata Durasi Breakdown</dt><dd class="tabular-nums">${avgDur} jam</dd></div>
          <div class="sim-kv-row"><dt>Breakdown Terpanjang</dt><dd class="tabular-nums">${maxDur} jam</dd></div>
        </dl>
        <div class="sim-modal-footer">
          <button type="button" class="sbtn sbtn--primary" id="closeStatsBtn">Tutup</button>
        </div>
      `
    );
    document.getElementById('closeStatsBtn')?.addEventListener('click', closeModal);
  });
}

function renderBreakdownList() {
  const terminals = getAllowedTerminals();
  const scoped = getScopedEquipments();
  const allBreakdowns = scoped.filter((e) => e.status_operasional === 'breakdown');
  const criticalCount = allBreakdowns.filter((e) => e.breakdown_priority === 'critical').length;
  const bdRate = scoped.length ? Math.round((allBreakdowns.length / scoped.length) * 100) : 0;

  const normalized = filters.search.trim().toLowerCase();
  const filtered = allBreakdowns.filter((eq) => {
    if (filters.terminal !== 'all' && eq.lokasi !== filters.terminal) return false;
    if (filters.category !== 'all' && eq.kategori_alat !== filters.category) return false;
    if (filters.criticalOnly && eq.breakdown_priority !== 'critical') return false;
    if (normalized) {
      const hay = `${eq.equipment_number} ${eq.nama_alat} ${eq.lokasi} ${eq.catatan_operasional}`.toLowerCase();
      if (!hay.includes(normalized)) return false;
    }
    return true;
  });

  mainEl.innerHTML = `
    <div class="sim-page-banner">
      <div class="sim-banner-left">
        <span class="sim-banner-icon sim-banner-icon--red" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
        </span>
        <div>
          <h1 class="sim-page-title">BREAKDOWN LIST</h1>
          <p class="sim-page-sub sim-page-sub--red">Real-time Equipment Breakdown Monitoring</p>
          <div style="display:flex;align-items:center;gap:0.5rem;margin-top:0.35rem">
            <span class="sim-live-pill">LIVE</span>
            <span style="font-size:0.78rem;color:#6b7280">Update terakhir: ${escapeHtml(state.lastUpdated)}</span>
          </div>
        </div>
      </div>
      <div class="sim-actions">
        <button type="button" class="sbtn ${filters.criticalOnly ? 'sbtn--active-filter' : 'sbtn--outline'}" id="bdCriticalBtn">
          ${filters.criticalOnly ? 'Critical Only Aktif' : 'Critical Only'}
        </button>
        <button type="button" class="sbtn sbtn--warning" id="bdAlertBtn">Alert Manager (${allBreakdowns.length})</button>
        <button type="button" class="sbtn sbtn--success" id="bdExportBtn">Export</button>
      </div>
    </div>

    <section class="sim-kpi-grid">
      <article class="sim-kpi sim-kpi--red">
        <div>
          <p class="sim-kpi-label">Total Breakdown</p>
          <p class="sim-kpi-val tabular-nums">${allBreakdowns.length}</p>
          <p class="sim-kpi-note">Alat sedang breakdown</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--orange">
        <div>
          <p class="sim-kpi-label">Critical Priority</p>
          <p class="sim-kpi-val tabular-nums">${criticalCount}</p>
          <p class="sim-kpi-note">Perlu penanganan segera</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--blue">
        <div>
          <p class="sim-kpi-label">Avg. Response Time</p>
          <p class="sim-kpi-val tabular-nums">18m</p>
          <p class="sim-kpi-note">Rata-rata waktu respon simulasi</p>
        </div>
      </article>
      <article class="sim-kpi sim-kpi--purple">
        <div>
          <p class="sim-kpi-label">Breakdown Rate</p>
          <p class="sim-kpi-val tabular-nums">${bdRate}%</p>
          <p class="sim-kpi-note">Dari total ${scoped.length} alat</p>
        </div>
      </article>
    </section>

    <div class="sim-filter-bar">
      <div class="sim-field">
        <label for="bdTerminalSelect">Pilih Terminal</label>
        <select id="bdTerminalSelect" class="sim-select">
          <option value="all">Semua Terminal</option>
          ${terminals.map((t) => `<option value="${escapeHtml(t)}" ${filters.terminal === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
        </select>
      </div>
      <div class="sim-field">
        <label for="bdCategorySelect">Kategori Alat</label>
        <select id="bdCategorySelect" class="sim-select">
          <option value="all">Semua Kategori</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${filters.category === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
        </select>
      </div>
      <div class="sim-field">
        <label for="bdSearchInput">Cari Alat</label>
        <input id="bdSearchInput" type="search" class="sim-input" value="${escapeHtml(filters.search)}" placeholder="Nomor alat atau kendala...">
      </div>
      <div class="sim-actions">
        <button type="button" class="sbtn ${filters.autoRefresh ? 'sbtn--primary' : 'sbtn--outline'}" id="bdAutoRefreshBtn" aria-pressed="${filters.autoRefresh}">
          ${filters.autoRefresh ? 'Jeda Auto Refresh (Aktif)' : 'Aktifkan Auto Refresh (30s)'}
        </button>
      </div>
    </div>

    <section class="sim-panel">
      <div class="sim-panel-head">
        <h2 class="sim-panel-title">Daftar Kerusakan Aktif (${filtered.length} unit)</h2>
      </div>
      ${filtered.length ? `
        <div class="sim-table-wrap">
          <table class="sim-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Terminal</th>
                <th>Nomor &amp; Nama Alat</th>
                <th>Kategori</th>
                <th>Prioritas</th>
                <th>Durasi Breakdown</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((eq, idx) => `
                <tr>
                  <td class="tabular-nums">${idx + 1}</td>
                  <td>${escapeHtml(eq.lokasi)}</td>
                  <td>
                    <span class="sim-code">${escapeHtml(eq.equipment_number)}</span><br>
                    <span style="font-size:0.8rem;color:var(--text-sub)">${escapeHtml(eq.nama_alat)}</span>
                  </td>
                  <td>${escapeHtml(getCategoryLabel(eq.kategori_alat))}</td>
                  <td>${renderPriority(eq.breakdown_priority)}</td>
                  <td class="tabular-nums">${Number(eq.duration_hours || 1).toFixed(1)} jam</td>
                  <td>
                    <button type="button" class="sbtn sbtn--sm sbtn--primary" data-bd-detail="${eq.id}">Lihat Detail</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="sim-empty" role="status">
          <h3>Tidak ada equipment breakdown yang cocok</h3>
          <p>${allBreakdowns.length === 0 ? 'Seluruh alat pada terminal terpilih sedang beroperasi tanpa breakdown aktif.' : 'Coba matikan filter Critical Only atau ubah filter pencarian.'}</p>
          ${allBreakdowns.length > 0 ? '<button type="button" class="sbtn sbtn--primary" id="bdResetBtn">Reset Filter</button>' : ''}
        </div>
      `}
    </section>
  `;

  document.getElementById('bdTerminalSelect')?.addEventListener('change', (e) => {
    filters.terminal = e.target.value;
    renderBreakdownList();
  });
  document.getElementById('bdCategorySelect')?.addEventListener('change', (e) => {
    filters.category = e.target.value;
    renderBreakdownList();
  });
  document.getElementById('bdSearchInput')?.addEventListener('input', (e) => {
    filters.search = e.target.value;
    renderBreakdownList();
  });
  document.getElementById('bdCriticalBtn')?.addEventListener('click', () => {
    filters.criticalOnly = !filters.criticalOnly;
    renderBreakdownList();
  });
  document.getElementById('bdResetBtn')?.addEventListener('click', () => {
    filters.terminal = 'all';
    filters.category = 'all';
    filters.search = '';
    filters.criticalOnly = false;
    renderBreakdownList();
  });
  document.getElementById('bdAutoRefreshBtn')?.addEventListener('click', () => {
    filters.autoRefresh = !filters.autoRefresh;
    if (autoRefreshTimer) {
      clearInterval(autoRefreshTimer);
      autoRefreshTimer = null;
    }
    if (filters.autoRefresh) {
      autoRefreshTimer = setInterval(() => {
        state.lastUpdated = `21 Desember 2026, ${new Date().toTimeString().slice(0, 5)} WITA`;
        persist();
        if (activeView === 'breakdown') renderBreakdownList();
      }, 30000);
      showToast('Auto Refresh setiap 30 detik diaktifkan. Klik tombol yang sama untuk menjeda.', 'info');
    } else {
      showToast('Auto Refresh dijeda.', 'info');
    }
    renderBreakdownList();
  });
  document.getElementById('bdAlertBtn')?.addEventListener('click', () => {
    openModal(
      'Alert Manager · Kirim Eskalasi Teknisi',
      `
        <p style="margin:0 0 1rem;font-size:0.875rem;color:var(--text-sub)">
          Kirim notifikasi eskalasi ke koordinator teknik untuk <strong>${allBreakdowns.length} unit breakdown aktif</strong>.
        </p>
        <div class="sim-field" style="margin-bottom:1rem">
          <label for="alertNoteInput">Catatan Eskalasi</label>
          <textarea id="alertNoteInput" class="sim-textarea">Mohon prioritaskan perbaikan unit critical agar jadwal sandar kapal tidak terganggu.</textarea>
        </div>
        <div class="sim-modal-footer">
          <button type="button" class="sbtn sbtn--outline" id="alertCancelBtn">Batal</button>
          <button type="button" class="sbtn sbtn--warning" id="alertSendBtn">Kirim Notifikasi Eskalasi</button>
        </div>
      `
    );
    document.getElementById('alertCancelBtn')?.addEventListener('click', closeModal);
    document.getElementById('alertSendBtn')?.addEventListener('click', () => {
      closeModal();
      showToast(`Eskalasi terkirim ke tim teknisi untuk ${allBreakdowns.length} unit breakdown.`, 'success');
    });
  });
  document.getElementById('bdExportBtn')?.addEventListener('click', () => {
    downloadCsv(
      'simoniq-breakdown-list.csv',
      ['Terminal', 'Nomor Alat', 'Nama Alat', 'Kategori', 'Prioritas', 'Durasi (Jam)', 'Kendala', 'Teknisi'],
      filtered.map((e) => [e.lokasi, e.equipment_number, e.nama_alat, e.kategori_alat, e.breakdown_priority, e.duration_hours, e.catatan_operasional, e.teknisi])
    );
    showToast('File CSV Breakdown List berhasil diunduh.', 'success');
  });

  mainEl.querySelectorAll('[data-bd-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const eq = state.equipments.find((item) => item.id === Number(btn.dataset.bdDetail));
      if (!eq) return;
      openModal(
        `Detail Breakdown · ${eq.equipment_number}`,
        `
          <dl class="sim-kv-list" style="margin-bottom:1rem">
            <div class="sim-kv-row"><dt>Nama Alat</dt><dd>${escapeHtml(eq.nama_alat)}</dd></div>
            <div class="sim-kv-row"><dt>Terminal</dt><dd>${escapeHtml(eq.lokasi)}</dd></div>
            <div class="sim-kv-row"><dt>Prioritas</dt><dd>${renderPriority(eq.breakdown_priority)}</dd></div>
            <div class="sim-kv-row"><dt>Durasi Breakdown</dt><dd class="tabular-nums">${Number(eq.duration_hours || 1).toFixed(1)} jam</dd></div>
            <div class="sim-kv-row"><dt>Estimasi Perbaikan (ETA)</dt><dd>${escapeHtml(eq.eta || 'Sedang dievaluasi')}</dd></div>
            <div class="sim-kv-row"><dt>Lead Technician</dt><dd>${escapeHtml(eq.teknisi || '-')}</dd></div>
          </dl>
          <div style="padding:0.9rem;background:var(--status-breakdown-bg);border:1px solid #fecaca;border-radius:6px;margin-bottom:0.85rem">
            <strong style="display:block;font-size:0.8rem;color:var(--status-breakdown);margin-bottom:0.25rem">Detail Masalah</strong>
            <p style="margin:0;font-size:0.875rem">${escapeHtml(eq.catatan_operasional)}</p>
          </div>
          <div style="padding:0.9rem;background:var(--surface-muted);border:1px solid var(--border-color);border-radius:6px">
            <strong style="display:block;font-size:0.8rem;color:var(--text-sub);margin-bottom:0.25rem">Tindak Lanjut</strong>
            <p style="margin:0;font-size:0.875rem">${escapeHtml(eq.follow_up || '-')}</p>
          </div>
          <div class="sim-modal-footer">
            <button type="button" class="sbtn sbtn--outline" id="bdModalCloseBtn">Tutup</button>
            <button type="button" class="sbtn sbtn--success" id="bdResolveBtn">Tandai Selesai (Set Ready)</button>
          </div>
        `
      );
      document.getElementById('bdModalCloseBtn')?.addEventListener('click', closeModal);
      document.getElementById('bdResolveBtn')?.addEventListener('click', () => {
        eq.status_operasional = 'ready';
        eq.breakdown_priority = null;
        eq.breakdown_status = 'resolved';
        eq.duration_hours = 0;
        eq.catatan_operasional = 'Perbaikan selesai, peralatan kembali siap operasi.';
        state.historyLogs.unshift({
          id: Date.now(),
          equipment_id: eq.id,
          created_at: `2026-12-21 ${new Date().toTimeString().slice(0, 5)}`,
          status_operasional: 'ready',
          catatan_operasional: 'Breakdown diselesaikan melalui Breakdown List.',
          teknisi: eq.teknisi || 'Tim Teknik',
          follow_up: 'Uji fungsi operasional lulus',
          breakdown_status: 'resolved',
          breakdown_priority: '-',
          downtime_hours: 0,
        });
        persist();
        updateHeaderNavState();
        closeModal();
        showToast(`${eq.equipment_number} berhasil ditandai Ready.`, 'success');
        renderBreakdownList();
      });
    });
  });
}

function openUpdateStatusModal(equipmentId) {
  const eq = state.equipments.find((item) => item.id === equipmentId);
  if (!eq) return;

  openModal(
    `Update Status · ${eq.equipment_number}`,
    `
      <form id="updateStatusForm" novalidate>
        <div class="sim-form-grid">
          <div class="sim-field">
            <label for="updStatusSelect">Status Operasional</label>
            <select id="updStatusSelect" class="sim-select" required>
              ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${eq.status_operasional === k ? 'selected' : ''}>${escapeHtml(v.label)}</option>`).join('')}
            </select>
          </div>
          <div class="sim-field">
            <label for="updPrioSelect">Prioritas (jika Breakdown)</label>
            <select id="updPrioSelect" class="sim-select">
              <option value="critical" ${eq.breakdown_priority === 'critical' ? 'selected' : ''}>Critical</option>
              <option value="high" ${eq.breakdown_priority === 'high' ? 'selected' : ''}>High</option>
              <option value="medium" ${!eq.breakdown_priority || eq.breakdown_priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="low" ${eq.breakdown_priority === 'low' ? 'selected' : ''}>Low</option>
            </select>
          </div>
          <div class="sim-field">
            <label for="updTeknisiInput">Teknisi Penanggung Jawab</label>
            <input id="updTeknisiInput" class="sim-input" value="${escapeHtml(eq.teknisi || '')}" required>
          </div>
          <div class="sim-field">
            <label for="updFollowUpInput">Tindak Lanjut</label>
            <input id="updFollowUpInput" class="sim-input" value="${escapeHtml(eq.follow_up || '')}">
          </div>
          <div class="sim-field sim-form-full">
            <label for="updCatatanInput">Catatan Operasional</label>
            <textarea id="updCatatanInput" class="sim-textarea" required>${escapeHtml(eq.catatan_operasional || '')}</textarea>
            <span id="updFormError" class="sim-form-error" aria-live="polite"></span>
          </div>
        </div>
        <div class="sim-modal-footer">
          <button type="button" class="sbtn sbtn--outline" id="updCancelBtn">Batal</button>
          <button type="submit" class="sbtn sbtn--primary">Simpan Perubahan Status</button>
        </div>
      </form>
    `
  );

  document.getElementById('updCancelBtn')?.addEventListener('click', closeModal);
  document.getElementById('updateStatusForm')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const newStatus = document.getElementById('updStatusSelect').value;
    const prio = document.getElementById('updPrioSelect').value;
    const teknisi = document.getElementById('updTeknisiInput').value.trim();
    const followUp = document.getElementById('updFollowUpInput').value.trim();
    const catatan = document.getElementById('updCatatanInput').value.trim();
    const errEl = document.getElementById('updFormError');

    if (!teknisi || !catatan) {
      errEl.textContent = 'Nama teknisi dan catatan operasional wajib diisi.';
      return;
    }

    eq.status_operasional = newStatus;
    eq.teknisi = teknisi;
    eq.follow_up = followUp || '-';
    eq.catatan_operasional = catatan;
    if (newStatus === 'breakdown') {
      eq.breakdown_priority = prio;
      eq.breakdown_status = 'open';
      eq.duration_hours = eq.duration_hours || 1.0;
      eq.eta = 'Dalam diagnosa tim teknik';
    } else {
      eq.breakdown_priority = null;
      eq.breakdown_status = null;
      eq.duration_hours = 0;
    }

    state.historyLogs.unshift({
      id: Date.now(),
      equipment_id: eq.id,
      created_at: `2026-12-21 ${new Date().toTimeString().slice(0, 5)}`,
      status_operasional: newStatus,
      catatan_operasional: catatan,
      teknisi,
      follow_up: eq.follow_up,
      breakdown_status: newStatus === 'breakdown' ? 'open' : '-',
      breakdown_priority: newStatus === 'breakdown' ? prio : '-',
      downtime_hours: newStatus === 'breakdown' ? 1.0 : 0,
    });
    state.lastUpdated = `21 Desember 2026, ${new Date().toTimeString().slice(0, 5)} WITA`;
    persist();
    updateHeaderNavState();
    closeModal();
    showToast(`Status ${eq.equipment_number} diperbarui menjadi ${STATUS_META[newStatus].label}.`, 'success');
    renderCurrentView();
  });
}

function openEquipmentFormModal(existingEq) {
  const terminals = getAllowedTerminals();
  const isEdit = Boolean(existingEq);
  openModal(
    isEdit ? `Edit Equipment · ${existingEq.equipment_number}` : 'Tambah Equipment Baru',
    `
      <form id="equipForm" novalidate>
        <div class="sim-form-grid">
          <div class="sim-field">
            <label for="eqTerminal">Terminal *</label>
            <select id="eqTerminal" class="sim-select" required>
              ${terminals.map((t) => `<option value="${escapeHtml(t)}" ${existingEq?.lokasi === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>
          </div>
          <div class="sim-field">
            <label for="eqNumber">Equipment Number *</label>
            <input id="eqNumber" class="sim-input" placeholder="Misal: RTG-07" value="${escapeHtml(existingEq?.equipment_number || '')}" required>
          </div>
          <div class="sim-field">
            <label for="eqName">Nama Alat *</label>
            <input id="eqName" class="sim-input" placeholder="Misal: Rubber Tyred Gantry 07" value="${escapeHtml(existingEq?.nama_alat || '')}" required>
          </div>
          <div class="sim-field">
            <label for="eqJenis">Jenis Alat *</label>
            <input id="eqJenis" class="sim-input" placeholder="Misal: RTG / Container Crane" value="${escapeHtml(existingEq?.jenis_alat || '')}" required>
          </div>
          <div class="sim-field">
            <label for="eqKategori">Kategori Alat *</label>
            <select id="eqKategori" class="sim-select" required>
              ${CATEGORIES.map((c) => `<option value="${c.id}" ${existingEq?.kategori_alat === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="sim-field">
            <label for="eqStatus">Status Operasional *</label>
            <select id="eqStatus" class="sim-select" required>
              ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${existingEq?.status_operasional === k ? 'selected' : ''}>${escapeHtml(v.label)}</option>`).join('')}
            </select>
          </div>
          <div class="sim-field">
            <label for="eqManufacture">Manufacture</label>
            <input id="eqManufacture" class="sim-input" placeholder="Kalmar / ZPMC / Liebherr" value="${escapeHtml(existingEq?.manufacture || '')}">
          </div>
          <div class="sim-field">
            <label for="eqYear">Tahun Manufacture</label>
            <input id="eqYear" type="number" class="sim-input" value="${escapeHtml(existingEq?.manufacture_year || 2022)}">
          </div>
          <div class="sim-field sim-form-full">
            <label for="eqCatatan">Catatan Operasional Awal</label>
            <textarea id="eqCatatan" class="sim-textarea">${escapeHtml(existingEq?.catatan_operasional || 'Equipment baru ditambahkan')}</textarea>
            <span id="eqFormError" class="sim-form-error" aria-live="polite"></span>
          </div>
        </div>
        <div class="sim-modal-footer">
          <button type="button" class="sbtn sbtn--outline" id="eqCancelBtn">Batal</button>
          <button type="submit" class="sbtn sbtn--primary">${isEdit ? 'Simpan Perubahan' : 'Tambahkan Equipment'}</button>
        </div>
      </form>
    `
  );

  document.getElementById('eqCancelBtn')?.addEventListener('click', closeModal);
  document.getElementById('equipForm')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const lokasi = document.getElementById('eqTerminal').value;
    const num = document.getElementById('eqNumber').value.trim();
    const nama = document.getElementById('eqName').value.trim();
    const jenis = document.getElementById('eqJenis').value.trim();
    const kategori = document.getElementById('eqKategori').value;
    const status = document.getElementById('eqStatus').value;
    const manufacture = document.getElementById('eqManufacture').value.trim() || '-';
    const year = Number(document.getElementById('eqYear').value) || 2022;
    const catatan = document.getElementById('eqCatatan').value.trim() || 'Equipment baru ditambahkan';

    if (!num || !nama || !jenis) {
      document.getElementById('eqFormError').textContent = 'Equipment Number, Nama Alat, dan Jenis Alat wajib diisi.';
      return;
    }

    if (isEdit) {
      Object.assign(existingEq, {
        lokasi,
        equipment_number: num,
        nama_alat: nama,
        jenis_alat: jenis,
        kategori_alat: kategori,
        status_operasional: status,
        manufacture,
        manufacture_year: year,
        catatan_operasional: catatan,
      });
      showToast(`Data ${num} berhasil diperbarui.`, 'success');
    } else {
      const nextId = Math.max(0, ...state.equipments.map((e) => e.id)) + 1;
      state.equipments.unshift({
        id: nextId,
        equipment_number: num,
        nama_alat: nama,
        jenis_alat: jenis,
        kategori_alat: kategori,
        lokasi,
        manufacture,
        model: '-',
        country_of_origin: '-',
        manufacture_year: year,
        entity: 'PT Pelindo (Persero) Regional 4',
        entitas_pengguna: 'Regional 4',
        status_perhitungan: 'MASUK PERHITUNGAN',
        status_operasional: status,
        catatan_operasional: catatan,
        teknisi: 'Tim Teknik Terminal',
        follow_up: 'Monitoring awal',
        breakdown_priority: status === 'breakdown' ? 'high' : null,
        breakdown_status: status === 'breakdown' ? 'open' : null,
        duration_hours: status === 'breakdown' ? 1.0 : 0,
        eta: status === 'breakdown' ? 'Dalam diagnosa' : '-',
        monthly: { ready: 28, catatan: 2, breakdown: 0, trend: 'Stabil' },
      });
      state.historyLogs.unshift({
        id: Date.now(),
        equipment_id: nextId,
        created_at: `2026-12-21 ${new Date().toTimeString().slice(0, 5)}`,
        status_operasional: status,
        catatan_operasional: catatan,
        teknisi: 'Tim Teknik Terminal',
        follow_up: 'Registrasi peralatan baru',
        breakdown_status: status === 'breakdown' ? 'open' : '-',
        breakdown_priority: status === 'breakdown' ? 'high' : '-',
        downtime_hours: 0,
      });
      showToast(`Equipment ${num} berhasil ditambahkan ke ${lokasi}.`, 'success');
    }

    persist();
    updateHeaderNavState();
    closeModal();
    renderCurrentView();
  });
}

function renderCurrentView() {
  if (activeView === 'dashboard') renderDashboard();
  else if (activeView === 'daily') renderDailyReport();
  else if (activeView === 'monthly') renderMonthlyReport();
  else if (activeView === 'history') renderEquipmentHistory();
  else if (activeView === 'breakdown') renderBreakdownList();
}

function init() {
  initDemoTopbar({
    currentApp: 'simoniq',
    appTitle: 'SiMONIQ',
    onReset: () => {
      clearDemoState(STORAGE_KEY);
      state = createInitialSimoniqState();
      filters = {
        terminal: 'all',
        category: 'all',
        status: 'all',
        search: '',
        month: '2026-12',
        historyEquipmentId: 2,
        historyChartType: 'line',
        criticalOnly: false,
        autoRefresh: false,
      };
      if (roleSelect) roleSelect.value = state.role;
      updateHeaderNavState();
      renderCurrentView();
    },
  });

  if (roleSelect) {
    roleSelect.value = state.role;
    roleSelect.addEventListener('change', (event) => {
      state.role = event.target.value;
      filters.terminal = 'all';
      persist();
      updateHeaderNavState();
      renderCurrentView();
      showToast(`Hak akses beralih ke: ${roleSelect.options[roleSelect.selectedIndex].text}`, 'info');
    });
  }

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  mobileToggle?.addEventListener('click', () => {
    const nextOpen = mobileDrawer.hidden;
    mobileDrawer.hidden = !nextOpen;
    mobileToggle.setAttribute('aria-expanded', String(nextOpen));
  });

  modalClose?.addEventListener('click', closeModal);
  modalBackdrop?.addEventListener('click', (event) => {
    if (event.target === modalBackdrop) closeModal();
  });
  bindModalEscape(() => !modalBackdrop.hidden, closeModal);

  updateHeaderNavState();
  renderCurrentView();
}

init();
