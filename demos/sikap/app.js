import {
  bindModalEscape,
  clearDemoState,
  downloadCsv,
  escapeHtml,
  formatCompactRupiah,
  formatRupiah,
  initDemoTopbar,
  loadDemoState,
  saveDemoState,
  showToast,
} from '../shared/demo-utils.js';
import { createInitialSikapState, MONTH_FULL, MONTH_NAMES, SIKAP_ROLES } from './data.js';

const STORAGE_KEY = 'demo_sikap_v1';

let state = loadDemoState(STORAGE_KEY, createInitialSikapState);
let expandedMonths = new Set([12]);
let aiVariantSeed = 0;

const mainEl = document.getElementById('sikapMain');
const sidebarEl = document.getElementById('skSidebar');
const sideNavEl = document.getElementById('skSideNav');
const sideFooterEl = document.getElementById('skSideFooter');
const roleSelect = document.getElementById('skRoleSelect');
const mobileBtn = document.getElementById('skMobileBtn');
const modalBackdrop = document.getElementById('skModalBackdrop');
const modalTitle = document.getElementById('skModalTitle');
const modalBody = document.getElementById('skModalBody');
const modalClose = document.getElementById('skModalClose');

function persist() {
  saveDemoState(STORAGE_KEY, state);
}

function getRoleObj() {
  return SIKAP_ROLES[state.role] || SIKAP_ROLES.keuangan;
}

function isWritable() {
  return getRoleObj().canWrite && state.year === 2026;
}

function addAudit(action, module, detail) {
  state.auditLogs.unshift({
    id: Date.now(),
    waktu: `2026-12-21 ${new Date().toTimeString().slice(0, 5)}`,
    user: getRoleObj().name,
    action,
    module,
    detail,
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

function getYearFactor() {
  if (state.year === 2025) return 0.94;
  if (state.year === 2024) return 0.89;
  return 1;
}

function getMonthTotals(monthObj) {
  const factor = getYearFactor();
  const target = Math.round(monthObj.items.reduce((s, i) => s + i.target, 0) * factor);
  const realisasi = Math.round(
    monthObj.items.reduce((s, i) => s + (state.year < 2026 ? i.target * 0.95 : i.realisasi), 0) * factor
  );
  const pct = target ? Math.round((realisasi / target) * 100) : 0;
  return { target, realisasi, pct };
}

function getAnnualTotals() {
  let target = 0;
  let realisasi = 0;
  state.months.forEach((m) => {
    const t = getMonthTotals(m);
    target += t.target;
    realisasi += t.realisasi;
  });
  return { target, realisasi, sisa: Math.max(0, target - realisasi), pct: target ? Math.round((realisasi / target) * 100) : 0 };
}

function getPengadaanStats(pkg) {
  const total = pkg.tahapans.length;
  const done = pkg.tahapans.filter((t) => t.selesai).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const status = done === 0 ? 'Draft' : done === total ? 'Selesai' : 'Proses';
  return { total, done, pct, status };
}

function computeAiRecommendation() {
  const dec = state.months[11];
  const incomplete = dec.items
    .map((item) => ({
      ...item,
      sisa: Math.max(0, item.target - item.realisasi),
      pct: item.target ? Math.round((item.realisasi / item.target) * 100) : 100,
    }))
    .filter((i) => i.pct < 100);

  if (!incomplete.length) {
    return {
      mode: 'Gemini Rule Engine',
      prioritas_utama: 'Seluruh komponen bulan Desember telah mencapai 100%',
      alasan: 'Tidak ditemukan celah penyerapan tersisa pada komponen belanja aktif.',
      strategi: 'Fokus pada verifikasi kelengkapan SPJ dan penutupan laporan tahunan 2026.',
      keyakinan: 'Tinggi',
      estimasi: 'Tuntas',
    };
  }

  // Matches GeminiService.php logic: prioritize highest completion % closest to 100% or smallest nominal gap
  const sorted = [...incomplete].sort((a, b) => (aiVariantSeed % 2 === 0 ? b.pct - a.pct : a.sisa - b.sisa));
  const top = sorted[0];
  return {
    mode: aiVariantSeed % 2 === 0 ? 'Gemini Analisa Prioritas' : 'Analisa Sisa Nominal Terkecil',
    prioritas_utama: top.nama,
    alasan: `Capaian saat ini ${top.pct}% dengan sisa target ${formatRupiah(top.sisa)} menjelang tutup buku Desember 2026.`,
    strategi: `Selesaikan verifikasi dokumen pencairan ${top.kode} terlebih dahulu sebelum mengalihkan sumber daya ke komponen lain.`,
    keyakinan: top.pct >= 70 ? 'Tinggi' : 'Sedang',
    estimasi: top.sisa <= 75000000 ? '2 hari kerja' : '4 hari kerja',
  };
}

function renderSidebar() {
  const role = getRoleObj();
  const icons = {
    dashboard: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
    anggaran: 'M3 17l6-6 4 4 8-8M17 7h4v4',
    pnbp: 'M9 14l6-6M9 8h.01M15 14h.01M4 4h16v16H4z',
    pengadaan: 'M6 6h15l-1.5 9h-12zM6 6L4 3H2M9 20a1 1 0 100-2 1 1 0 000 2zM18 20a1 1 0 100-2 1 1 0 000 2z',
    tasks: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z',
    laporan: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h5',
    audit: 'M12 8v4l3 3M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  };
  const groups = [
    { label: 'MENU UTAMA', items: [{ id: 'dashboard', label: 'Dashboard' }] },
    { label: 'PERENCANAAN', items: [{ id: 'anggaran', label: 'Target & Realisasi' }, { id: 'pnbp', label: 'PNBP' }] },
    { label: 'PELAKSANAAN', items: [{ id: 'pengadaan', label: 'Pengadaan' }, { id: 'tasks', label: 'Task Bulanan' }] },
    { label: 'PELAPORAN', items: [{ id: 'laporan', label: 'Laporan' }, { id: 'audit', label: 'Audit Trail' }] },
  ];

  sideNavEl.innerHTML = groups.map((g) => `
    <p class="sk-nav-group-label">${g.label}</p>
    ${g.items.map((item) => `
      <button type="button" class="sk-nav-btn" data-page="${item.id}" ${state.activePage === item.id ? 'aria-current="page"' : ''}>
        <span style="display:inline-flex;align-items:center;gap:0.65rem">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="${icons[item.id]}"/></svg>
          <span>${escapeHtml(item.label)}</span>
        </span>
      </button>
    `).join('')}
  `).join('');

  sideFooterEl.innerHTML = `
    <div class="sk-user-card">
      <span class="sk-avatar" aria-hidden="true">${escapeHtml(role.initials)}</span>
      <div>
        <strong style="display:block;font-size:0.85rem">${escapeHtml(role.name)}</strong>
        <span style="font-size:0.75rem;color:var(--sk-muted)">${escapeHtml(role.label)} · ${escapeHtml(role.unit)}</span>
      </div>
    </div>
  `;

  sideNavEl.querySelectorAll('[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activePage = btn.dataset.page;
      sidebarEl.classList.remove('is-open');
      mobileBtn.setAttribute('aria-expanded', 'false');
      persist();
      renderSidebar();
      renderPage();
    });
  });
}

function progressFillClass(pct) {
  if (pct >= 90) return 'sk-progress-fill--emerald';
  if (pct >= 65) return '';
  if (pct >= 40) return 'sk-progress-fill--amber';
  return 'sk-progress-fill--red';
}

function buildDonutSvg(pct) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  const strokeColor = pct === 100 ? '#047857' : pct >= 60 ? '#0A669D' : '#D97706';
  return `
    <svg width="116" height="116" viewBox="0 0 116 116" role="img" aria-label="Progress ${pct}%">
      <circle cx="58" cy="58" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="11" />
      <circle cx="58" cy="58" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="11"
        stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
        stroke-linecap="round" transform="rotate(-90 58 58)" />
      <text x="58" y="63" text-anchor="middle" font-size="18" font-weight="800" fill="#172B3A">${pct}%</text>
    </svg>
  `;
}

function renderDashboard() {
  const annual = getAnnualTotals();
  const pnbpTarget = state.pnbp.reduce((s, p) => s + p.target, 0);
  const pnbpReal = state.pnbp.reduce((s, p) => s + p.realisasi, 0);
  const pnbpPct = pnbpTarget ? Math.round((pnbpReal / pnbpTarget) * 100) : 0;
  const maxMonthVal = Math.max(...state.months.map((m) => getMonthTotals(m).target), 1);
  const ai = computeAiRecommendation();
  const decIncomplete = state.months[11].items.filter((i) => i.realisasi < i.target);
  const upcomingTasks = state.tasks.filter((t) => t.status !== 'selesai').slice(0, 4);

  const decTotals = getMonthTotals(state.months[11]);
  const diklatItems = state.pnbp.filter((p) => p.kategori === 'Pendapatan Diklat');
  const sewaItems = state.pnbp.filter((p) => p.kategori !== 'Pendapatan Diklat');
  const pnbpGroups = [
    {
      nama: 'Pendapatan Diklat',
      target: diklatItems.reduce((s, p) => s + p.target, 0),
      real: diklatItems.reduce((s, p) => s + p.realisasi, 0),
    },
    {
      nama: 'Sewa Sarana dan Prasarana',
      target: sewaItems.reduce((s, p) => s + p.target, 0),
      real: sewaItems.reduce((s, p) => s + p.realisasi, 0),
    },
  ];

  const tabContent = state.dashboardTab === 'ringkasan'
    ? `
      <div class="sk-grid-2">
        <article class="sk-card" style="margin-bottom:0">
          <div class="sk-card-banner" style="display:flex;align-items:center;gap:0.8rem">
            <span class="sk-icon-glass" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3v18h18M7 16v-4m5 4V8m5 8v-6"/></svg>
            </span>
            <div>
              <h2>Target dan Realisasi Anggaran Tahun ${state.year}</h2>
              <p style="margin:0.15rem 0 0;font-size:0.76rem;color:#dbeafe">Ringkasan eksekutif pencapaian anggaran</p>
            </div>
          </div>
          <div class="sk-card-pad">
            <div class="sk-grid-2" style="margin-bottom:1.15rem">
              <div class="sk-metric-box">
                <span class="sk-nested-icon sk-nested-icon--blue" aria-hidden="true">
                  <span class="sk-nested-inner sk-nested-inner--blue">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>
                  </span>
                </span>
                <div>
                  <span class="sk-stat-label" style="text-transform:uppercase;letter-spacing:0.05em">Target</span>
                  <strong class="tabular-nums" style="font-size:1.15rem;color:#1e40af">${formatRupiah(annual.target)}</strong>
                </div>
              </div>
              <div class="sk-metric-box">
                <span class="sk-nested-icon sk-nested-icon--emerald" aria-hidden="true">
                  <span class="sk-nested-inner sk-nested-inner--emerald">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 17l6-6 4 4 8-8"/></svg>
                  </span>
                </span>
                <div>
                  <span class="sk-stat-label" style="text-transform:uppercase;letter-spacing:0.05em">Realisasi</span>
                  <strong class="tabular-nums" style="font-size:1.15rem;color:#047857">${formatRupiah(annual.realisasi)}</strong>
                </div>
              </div>
            </div>

            <div style="margin-bottom:1.1rem">
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:0.4rem">
                <span style="font-size:0.74rem;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.05em">Progress Pencapaian</span>
                <strong class="tabular-nums" style="font-size:1.3rem;color:#1d4ed8">${annual.pct}%</strong>
              </div>
              <div class="sk-progress sk-progress--tall">
                <div class="sk-progress-fill ${progressFillClass(annual.pct)}" style="width:${Math.min(100, annual.pct)}%">${annual.pct}%</div>
              </div>
            </div>

            <div class="sk-sisa-box">
              <div>
                <span style="display:block;font-size:0.72rem;font-weight:700;color:#92400e;text-transform:uppercase">Sisa Anggaran</span>
                <strong class="tabular-nums" style="font-size:1rem;color:#78350f">${formatRupiah(annual.sisa)}</strong>
              </div>
              <div style="text-align:right">
                <span style="display:block;font-size:0.72rem;font-weight:700;color:#b45309;text-transform:uppercase">Persentase</span>
                <strong class="tabular-nums" style="font-size:0.95rem;color:#92400e">(${(100 - annual.pct).toFixed(1)}%)</strong>
              </div>
            </div>
          </div>
        </article>

        <article class="sk-card" style="margin-bottom:0">
          <div class="sk-card-banner sk-card-banner--emerald" style="display:flex;align-items:center;gap:0.8rem">
            <span class="sk-icon-glass" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>
            </span>
            <div>
              <h2>Realisasi Penerimaan PNBP</h2>
              <p style="margin:0.15rem 0 0;font-size:0.76rem;color:#d1fae5">Tahun ${state.year} · Pusjar SKMP LAN RI</p>
            </div>
          </div>
          <div class="sk-card-pad">
            <div class="sk-grid-2" style="margin-bottom:1rem">
              <div>
                <span class="sk-stat-label" style="text-transform:uppercase">Target PNBP</span>
                <strong class="tabular-nums" style="font-size:1.08rem;color:#1e40af">${formatRupiah(pnbpTarget)}</strong>
              </div>
              <div>
                <span class="sk-stat-label" style="text-transform:uppercase">Realisasi PNBP</span>
                <strong class="tabular-nums" style="font-size:1.08rem;color:#047857">${formatRupiah(pnbpReal)}</strong>
              </div>
            </div>
            <div style="margin-bottom:1rem">
              <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:0.35rem">
                <span style="font-weight:700;color:#475569;text-transform:uppercase">Capaian</span>
                <strong class="tabular-nums" style="color:#047857">${pnbpPct}%</strong>
              </div>
              <div class="sk-progress"><div class="sk-progress-fill sk-progress-fill--emerald" style="width:${Math.min(100, pnbpPct)}%"></div></div>
            </div>
            <div style="padding-top:0.85rem;border-top:1px solid var(--sk-border);display:flex;flex-direction:column;gap:0.75rem">
              ${pnbpGroups.map((g) => {
                const gp = g.target ? Math.round((g.real / g.target) * 100) : 0;
                return `
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:0.25rem">
                      <strong>${escapeHtml(g.nama)}</strong>
                      <strong class="tabular-nums" style="color:#047857">${gp}%</strong>
                    </div>
                    <div class="sk-progress" style="height:6px;margin-bottom:0.25rem"><div class="sk-progress-fill sk-progress-fill--emerald" style="width:${Math.min(100, gp)}%"></div></div>
                    <div style="display:flex;justify-content:space-between;font-size:0.74rem" class="tabular-nums">
                      <span style="color:#047857;font-weight:600">${formatRupiah(g.real)}</span>
                      <span style="color:#1d4ed8;font-weight:600">${formatRupiah(g.target)}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </article>
      </div>

      <section class="sk-bulan-banner" aria-label="Sorotan realisasi bulan Desember">
        <div>
          <span style="font-size:0.76rem;font-weight:700;color:#bae6fd;text-transform:uppercase;letter-spacing:0.06em">Sorotan Bulan Ini · Desember ${state.year}</span>
          <p style="margin:0.2rem 0 0;font-size:1.1rem;font-weight:800">Capaian Realisasi Bulan Berjalan: <span class="tabular-nums">${decTotals.pct}%</span></p>
        </div>
        <div class="sk-actions tabular-nums" style="font-size:0.86rem">
          <span>Target: <strong>${formatRupiah(decTotals.target)}</strong></span>
          <span>·</span>
          <span>Realisasi: <strong>${formatRupiah(decTotals.realisasi)}</strong></span>
        </div>
      </section>

      <section class="sk-card">
        <div class="sk-card-pad">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;margin-bottom:0.75rem">
            <div>
              <h2 style="margin:0;font-size:1rem">Target dan realisasi bulanan</h2>
              <span style="font-size:0.8rem;color:var(--sk-muted)">Perbandingan per bulan tahun ${state.year}</span>
            </div>
            <div class="sk-actions tabular-nums" style="font-size:0.8rem">
              <span class="sk-badge sk-badge--blue">Target ${formatCompactRupiah(annual.target)}</span>
              <span class="sk-badge sk-badge--emerald">Realisasi ${formatCompactRupiah(annual.realisasi)}</span>
            </div>
          </div>
          <div class="sk-chart-scroll">
          <div class="sk-chart-wrap tabular-nums">
            ${state.months.map((m, idx) => {
              const t = getMonthTotals(m);
              const tH = Math.max(8, Math.round((t.target / maxMonthVal) * 140));
              const rH = Math.max(4, Math.round((t.realisasi / maxMonthVal) * 140));
              return `
                <div class="sk-bar-col" title="${MONTH_FULL[idx]}: Target ${formatRupiah(t.target)} | Realisasi ${formatRupiah(t.realisasi)}">
                  <div class="sk-bar-pair">
                    <div class="sk-bar sk-bar--target" style="height:${tH}px"></div>
                    <div class="sk-bar sk-bar--real" style="height:${rH}px"></div>
                  </div>
                  <span class="sk-bar-lbl">${MONTH_NAMES[idx]}</span>
                  <span class="sk-bar-pct">${t.pct}%</span>
                </div>
              `;
            }).join('')}
          </div>
          </div>
        </div>
      </section>

      <div class="sk-grid-2">
        <section class="sk-reminder-card">
          <div class="sk-reminder-head">
            <div>
              <h2 style="margin:0;font-size:0.98rem;color:#92400e">Pengingat Input · Desember ${state.year}</h2>
              <span style="font-size:0.76rem;color:#b45309">Komponen belanja belum 100% &amp; Rekomendasi AI</span>
            </div>
            <span class="sk-badge sk-badge--amber tabular-nums">${decIncomplete.length} item</span>
          </div>
          <div class="sk-card-pad">
            ${decIncomplete.map((item) => {
              const pct = item.target ? Math.round((item.realisasi / item.target) * 100) : 0;
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.55rem 0.75rem;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;margin-bottom:0.45rem">
                  <div>
                    <strong style="display:block;font-size:0.82rem;color:#1f2937">${escapeHtml(item.nama)}</strong>
                    <span style="font-size:0.74rem;color:#6b7280" class="tabular-nums">${formatRupiah(item.realisasi)} / ${formatRupiah(item.target)}</span>
                  </div>
                  <strong class="tabular-nums" style="font-size:0.82rem;color:#b91c1c">${pct}%</strong>
                </div>
              `;
            }).join('') || '<p style="margin:0 0 0.75rem;font-size:0.84rem;color:#047857">Semua komponen bulan Desember telah mencapai 100%.</p>'}

            <div class="sk-ai-embedded">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.55rem">
                <span class="sk-badge sk-badge--purple">${escapeHtml(ai.mode)}</span>
                <button type="button" class="kbtn kbtn--sm kbtn--outline" id="refreshAiBtn">Refresh Analisa</button>
              </div>
              <h3 style="margin:0 0 0.3rem;font-size:0.94rem;color:#4c1d95">${escapeHtml(ai.prioritas_utama)}</h3>
              <p style="margin:0 0 0.5rem;font-size:0.82rem;color:#374151">${escapeHtml(ai.alasan)}</p>
              <p style="margin:0 0 0.75rem;font-size:0.82rem;color:#4c1d95"><strong>Strategi:</strong> ${escapeHtml(ai.strategi)}</p>
              <div class="sk-actions">
                <span class="sk-badge sk-badge--purple">Keyakinan: ${escapeHtml(ai.keyakinan)}</span>
                <span class="sk-badge sk-badge--blue">Estimasi: ${escapeHtml(ai.estimasi)}</span>
                ${isWritable() && decIncomplete.length ? '<button type="button" class="kbtn kbtn--sm kbtn--primary" id="aiQuickInputBtn">Input Sekarang</button>' : ''}
              </div>
            </div>
          </div>
        </section>

        <section class="sk-card" style="margin-bottom:0">
          <div style="padding:0.95rem 1.15rem;border-bottom:1px solid var(--sk-border);display:flex;justify-content:space-between;align-items:center">
            <h2 style="margin:0;font-size:0.98rem">Task mendatang (${upcomingTasks.length})</h2>
            <button type="button" class="kbtn kbtn--sm kbtn--outline" id="dashGoTasksBtn">Lihat Kalender</button>
          </div>
          <div class="sk-card-pad">
            ${upcomingTasks.map((t) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.65rem 0;border-bottom:1px solid var(--sk-border)">
                <div>
                  <strong style="display:block;font-size:0.86rem">${escapeHtml(t.judul)}</strong>
                  <span style="font-size:0.76rem;color:var(--sk-muted)">PIC: ${escapeHtml(t.assignee)} · ${escapeHtml(t.tanggal)}</span>
                </div>
                <span class="sk-badge ${t.urgency.startsWith('Terlambat') ? 'sk-badge--red' : 'sk-badge--amber'}">${escapeHtml(t.urgency)}</span>
              </div>
            `).join('') || '<p style="margin:0;color:var(--sk-muted)">Seluruh task bulan ini telah selesai.</p>'}
          </div>
        </section>
      </div>
    `
    : state.dashboardTab === 'risiko'
      ? `
        <section class="sk-card">
          <div class="sk-card-pad">
            <h2 style="margin:0 0 0.9rem;font-size:1.02rem">Matriks Manajemen Risiko &amp; Kendala Realisasi</h2>
            <div class="sk-table-wrap">
              <table class="sk-table">
                <thead><tr><th>Tanggal</th><th>Kategori</th><th>Kendala / Risiko</th><th>Dampak Potensial</th><th>Tindak Lanjut</th><th>Status</th></tr></thead>
                <tbody>
                  ${state.kendalas.map((k) => `
                    <tr>
                      <td class="tabular-nums">${escapeHtml(k.tanggal)}</td>
                      <td><span class="sk-badge sk-badge--blue">${escapeHtml(k.kategori)}</span></td>
                      <td>${escapeHtml(k.deskripsi)}</td>
                      <td>${escapeHtml(k.dampak)}</td>
                      <td>${escapeHtml(k.tindak_lanjut)}</td>
                      <td><span class="sk-badge ${k.status === 'Selesai' ? 'sk-badge--emerald' : 'sk-badge--amber'}">${escapeHtml(k.status)}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section class="sk-card">
          <div class="sk-card-pad">
            <h2 style="margin:0 0 0.9rem;font-size:1.02rem">Akselerasi Penyerapan Anggaran</h2>
            ${state.akselerasi.map((a, idx) => `
              <div style="padding:0.85rem;border:1px solid var(--sk-border);border-radius:8px;margin-bottom:0.75rem">
                <div style="display:flex;justify-content:space-between;gap:0.5rem;margin-bottom:0.4rem">
                  <strong>${idx + 1}. ${escapeHtml(a.kegiatan)}</strong>
                  <span class="sk-badge sk-badge--blue tabular-nums">${a.progress}%</span>
                </div>
                <div class="sk-progress" style="margin-bottom:0.45rem"><div class="sk-progress-fill" style="width:${a.progress}%"></div></div>
                <p style="margin:0;font-size:0.8rem;color:var(--sk-muted)">${escapeHtml(a.jangka_waktu)} · ${escapeHtml(a.keterangan)}</p>
              </div>
            `).join('')}
          </div>
        </section>
      `
      : `
        <div class="sk-donut-grid">
          ${state.pengadaans.map((pkg) => {
            const st = getPengadaanStats(pkg);
            return `
              <article class="sk-donut-card">
                ${buildDonutSvg(st.pct)}
                <strong style="font-size:0.9rem">${escapeHtml(pkg.kode)}</strong>
                <span style="font-size:0.8rem;color:var(--sk-muted)">${escapeHtml(pkg.nama)}</span>
                <span class="sk-badge ${st.status === 'Selesai' ? 'sk-badge--emerald' : 'sk-badge--blue'} tabular-nums">${st.status} · ${formatCompactRupiah(pkg.nilai)}</span>
              </article>
            `;
          }).join('')}
        </div>

        <section class="sk-card">
          <div class="sk-card-pad">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem">
              <h2 style="margin:0;font-size:1.02rem">Kendala dalam Paket Pengadaan</h2>
              <button type="button" class="kbtn kbtn--sm kbtn--primary" id="goPengadaanPageBtn">Kelola Tahapan Pengadaan</button>
            </div>
            <div class="sk-table-wrap">
              <table class="sk-table">
                <thead><tr><th>Kode</th><th>Paket Pengadaan</th><th>Tahapan</th><th>Kendala Aktif</th></tr></thead>
                <tbody>
                  ${state.pengadaans.flatMap((pkg) => pkg.tahapans.filter((t) => !t.selesai && t.kendala).map((t) => `
                    <tr>
                      <td><span class="sk-badge sk-badge--red">${escapeHtml(pkg.kode)}</span></td>
                      <td>${escapeHtml(pkg.nama)}</td>
                      <td>${escapeHtml(t.nama)}</td>
                      <td>${escapeHtml(t.kendala)}</td>
                    </tr>
                  `)).join('') || '<tr><td colspan="4" style="color:var(--sk-muted)">Tidak ada kendala pengadaan aktif.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      `;

  mainEl.innerHTML = `
    <div class="sk-page-head">
      <div>
        <h1 class="sk-page-title">Dashboard Keuangan ${state.year}</h1>
        <p class="sk-page-sub">Ringkasan penyerapan anggaran, PNBP, paket pengadaan, dan analisa prioritas Pusjar SKMP.</p>
      </div>
      <div class="sk-actions">
        <label for="skYearSelect" class="sr-only">Pilih tahun anggaran</label>
        <select id="skYearSelect" class="sk-select" style="width:auto">
          <option value="2026" ${state.year === 2026 ? 'selected' : ''}>Tahun 2026 (Aktif)</option>
          <option value="2025" ${state.year === 2025 ? 'selected' : ''}>Tahun 2025 (Arsip)</option>
          <option value="2024" ${state.year === 2024 ? 'selected' : ''}>Tahun 2024 (Arsip)</option>
        </select>
        ${isWritable() ? '<button type="button" class="kbtn kbtn--primary" id="dashInputRealBtn">+ Input Realisasi</button>' : '<span class="sk-badge sk-badge--amber">Mode Baca Saja</span>'}
      </div>
    </div>

    ${state.year < 2026 ? `<div class="sk-archive-banner" role="status">Mode Arsip Tahun ${state.year} aktif: Data ditampilkan hanya untuk dibaca dan dibandingkan.</div>` : ''}

    <div class="sk-tabs" role="tablist" aria-label="Tab ringkasan dashboard">
      <button type="button" class="sk-tab" role="tab" data-dash-tab="ringkasan" aria-selected="${state.dashboardTab === 'ringkasan'}">Ringkasan Anggaran &amp; AI</button>
      <button type="button" class="sk-tab" role="tab" data-dash-tab="risiko" aria-selected="${state.dashboardTab === 'risiko'}">Pembayaran, Risiko &amp; Akselerasi</button>
      <button type="button" class="sk-tab" role="tab" data-dash-tab="pengadaan" aria-selected="${state.dashboardTab === 'pengadaan'}">Progress Pengadaan</button>
    </div>

    ${tabContent}
  `;

  document.getElementById('skYearSelect')?.addEventListener('change', (e) => {
    state.year = Number(e.target.value);
    persist();
    renderDashboard();
  });
  document.getElementById('dashInputRealBtn')?.addEventListener('click', openInputRealisasiModal);
  document.getElementById('aiQuickInputBtn')?.addEventListener('click', openInputRealisasiModal);
  document.getElementById('refreshAiBtn')?.addEventListener('click', () => {
    aiVariantSeed += 1;
    renderDashboard();
    showToast('Analisa prioritas realisasi berhasil diperbarui.', 'info');
  });
  document.getElementById('dashGoTasksBtn')?.addEventListener('click', () => {
    state.activePage = 'tasks';
    renderSidebar();
    renderPage();
  });
  document.getElementById('goPengadaanPageBtn')?.addEventListener('click', () => {
    state.activePage = 'pengadaan';
    renderSidebar();
    renderPage();
  });
  mainEl.querySelectorAll('[data-dash-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.dashboardTab = btn.dataset.dashTab;
      persist();
      renderDashboard();
    });
  });
}

function openInputRealisasiModal() {
  const monthIdx = 11;
  const dec = state.months[monthIdx];
  openModal(
    'Input Realisasi Belanja · Desember 2026',
    `
      <form id="realInputForm" novalidate>
        <div class="sk-field">
          <label for="riMonthSel">Pilih Bulan</label>
          <select id="riMonthSel" class="sk-select">
            ${MONTH_FULL.map((m, idx) => `<option value="${idx}" ${idx === monthIdx ? 'selected' : ''}>${m} 2026</option>`).join('')}
          </select>
        </div>
        <div id="riComponentsWrap"></div>
        <div class="sk-modal-footer">
          <button type="button" class="kbtn kbtn--outline" id="riCancelBtn">Batal</button>
          <button type="submit" class="kbtn kbtn--primary">Simpan Realisasi</button>
        </div>
      </form>
    `
  );

  function renderFields(mIdx) {
    const mObj = state.months[mIdx];
    document.getElementById('riComponentsWrap').innerHTML = mObj.items.map((item, idx) => `
      <div class="sk-field">
        <label for="riVal-${idx}">${escapeHtml(item.kode)} · ${escapeHtml(item.nama)} (Target: ${formatRupiah(item.target)})</label>
        <input id="riVal-${idx}" type="number" min="0" step="1000000" class="sk-input tabular-nums" value="${item.realisasi}">
      </div>
    `).join('');
  }

  renderFields(monthIdx);
  document.getElementById('riMonthSel').addEventListener('change', (e) => renderFields(Number(e.target.value)));
  document.getElementById('riCancelBtn').addEventListener('click', closeModal);
  document.getElementById('realInputForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const mIdx = Number(document.getElementById('riMonthSel').value);
    const mObj = state.months[mIdx];
    mObj.items.forEach((item, idx) => {
      const val = Number(document.getElementById(`riVal-${idx}`).value) || 0;
      item.realisasi = Math.max(0, val);
    });
    const tot = getMonthTotals(mObj);
    addAudit('UPDATE', 'Realisasi', `Memperbarui realisasi ${MONTH_FULL[mIdx]} 2026 menjadi ${formatRupiah(tot.realisasi)} (${tot.pct}%).`);
    persist();
    closeModal();
    renderPage();
    showToast(`Realisasi ${MONTH_FULL[mIdx]} 2026 disimpan (${tot.pct}%).`, 'success');
  });
}

function renderAnggaranPage() {
  const annual = getAnnualTotals();
  mainEl.innerHTML = `
    <div class="sk-page-head">
      <div>
        <h1 class="sk-page-title">Target &amp; Realisasi Anggaran (${state.year})</h1>
        <p class="sk-page-sub">Klik baris bulan untuk membuka rincian per komponen belanja.</p>
      </div>
      ${isWritable() ? '<button type="button" class="kbtn kbtn--primary" id="angInputBtn">+ Input Realisasi</button>' : ''}
    </div>

    <div class="sk-grid-3">
      <div class="sk-stat"><p class="sk-stat-label">Total Target</p><p class="sk-stat-val tabular-nums">${formatRupiah(annual.target)}</p></div>
      <div class="sk-stat sk-stat--emerald"><p class="sk-stat-label">Total Realisasi</p><p class="sk-stat-val tabular-nums">${formatRupiah(annual.realisasi)}</p></div>
      <div class="sk-stat sk-stat--amber"><p class="sk-stat-label">Capaian Serapan</p><p class="sk-stat-val tabular-nums">${annual.pct}%</p></div>
    </div>

    <section class="sk-card">
      <div class="sk-table-wrap">
        <table class="sk-table">
          <thead><tr><th>Bulan</th><th>Target</th><th>Realisasi</th><th>Capaian</th><th>Rincian</th></tr></thead>
          <tbody class="tabular-nums">
            ${state.months.map((m, idx) => {
              const t = getMonthTotals(m);
              const isOpen = expandedMonths.has(m.bulan);
              return `
                <tr>
                  <td><strong>${MONTH_FULL[idx]} ${state.year}</strong></td>
                  <td>${formatRupiah(t.target)}</td>
                  <td><strong>${formatRupiah(t.realisasi)}</strong></td>
                  <td><span class="sk-badge ${t.pct >= 90 ? 'sk-badge--emerald' : t.pct >= 70 ? 'sk-badge--blue' : 'sk-badge--amber'}">${t.pct}%</span></td>
                  <td><button type="button" class="kbtn kbtn--sm kbtn--outline" data-toggle-month="${m.bulan}" aria-expanded="${isOpen}">${isOpen ? 'Tutup' : 'Rincian'}</button></td>
                </tr>
                ${isOpen ? m.items.map((item) => {
                  const p = item.target ? Math.round((item.realisasi / item.target) * 100) : 0;
                  return `
                    <tr class="sk-subrow">
                      <td style="padding-left:2rem"><strong>${escapeHtml(item.kode)}</strong> · ${escapeHtml(item.nama)}</td>
                      <td>${formatRupiah(item.target)}</td>
                      <td>${formatRupiah(item.realisasi)}</td>
                      <td colspan="2">${p}%</td>
                    </tr>
                  `;
                }).join('') : ''}
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById('angInputBtn')?.addEventListener('click', openInputRealisasiModal);
  mainEl.querySelectorAll('[data-toggle-month]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = Number(btn.dataset.toggleMonth);
      if (expandedMonths.has(b)) expandedMonths.delete(b);
      else expandedMonths.add(b);
      renderAnggaranPage();
    });
  });
}

function renderPengadaanPage() {
  const statsList = state.pengadaans.map((p) => ({ pkg: p, st: getPengadaanStats(p) }));
  const doneCount = statsList.filter((x) => x.st.status === 'Selesai').length;
  const procCount = statsList.filter((x) => x.st.status === 'Proses').length;
  const draftCount = statsList.filter((x) => x.st.status === 'Draft').length;

  mainEl.innerHTML = `
    <div class="sk-page-head">
      <div>
        <h1 class="sk-page-title">Pelaksanaan Paket Pengadaan</h1>
        <p class="sk-page-sub">Centang tahapan pada detail paket untuk menghitung ulang persentase progress dan grafik donat secara otomatis.</p>
      </div>
    </div>

    <div class="sk-grid-4">
      <div class="sk-stat"><p class="sk-stat-label">Total Paket</p><p class="sk-stat-val tabular-nums">${state.pengadaans.length}</p></div>
      <div class="sk-stat sk-stat--amber"><p class="sk-stat-label">Draft</p><p class="sk-stat-val tabular-nums">${draftCount}</p></div>
      <div class="sk-stat"><p class="sk-stat-label">Dalam Proses</p><p class="sk-stat-val tabular-nums">${procCount}</p></div>
      <div class="sk-stat sk-stat--emerald"><p class="sk-stat-label">Selesai</p><p class="sk-stat-val tabular-nums">${doneCount}</p></div>
    </div>

    <section class="sk-card">
      <div class="sk-table-wrap">
        <table class="sk-table">
          <thead><tr><th>Kode</th><th>Nama Paket &amp; Penyedia</th><th>Jenis</th><th>Nilai Kontrak</th><th>Progress</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${statsList.map(({ pkg, st }) => `
              <tr>
                <td><strong class="tabular-nums">${escapeHtml(pkg.kode)}</strong></td>
                <td><strong>${escapeHtml(pkg.nama)}</strong><br><span style="font-size:0.78rem;color:var(--sk-muted)">${escapeHtml(pkg.penyedia)} · ${escapeHtml(pkg.periode)}</span></td>
                <td>${escapeHtml(pkg.jenis)}</td>
                <td class="tabular-nums">${formatRupiah(pkg.nilai)}</td>
                <td style="min-width:150px">
                  <div class="sk-progress" style="margin-bottom:0.25rem"><div class="sk-progress-fill ${progressFillClass(st.pct)}" style="width:${st.pct}%"></div></div>
                  <span style="font-size:0.75rem;color:var(--sk-muted)" class="tabular-nums">${st.pct}% (${st.done}/${st.total} tahapan)</span>
                </td>
                <td><span class="sk-badge ${st.status === 'Selesai' ? 'sk-badge--emerald' : st.status === 'Proses' ? 'sk-badge--blue' : 'sk-badge--amber'}">${st.status}</span></td>
                <td><button type="button" class="kbtn kbtn--sm kbtn--primary" data-open-pkg="${pkg.id}">${isWritable() ? 'Kelola Tahapan' : 'Lihat Tahapan'}</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  mainEl.querySelectorAll('[data-open-pkg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pkg = state.pengadaans.find((p) => p.id === Number(btn.dataset.openPkg));
      if (!pkg) return;
      const renderPkgModal = () => {
        const st = getPengadaanStats(pkg);
        openModal(
          `${pkg.kode} · ${pkg.nama}`,
          `
            <p style="margin:0 0 0.75rem;font-size:0.86rem;color:var(--sk-muted)">Penyedia: <strong>${escapeHtml(pkg.penyedia)}</strong> · Nilai: <strong class="tabular-nums">${formatRupiah(pkg.nilai)}</strong> · Progress: <strong>${st.pct}% (${st.status})</strong></p>
            <div style="display:flex;flex-direction:column;gap:0.55rem">
              ${pkg.tahapans.map((t, idx) => `
                <label style="display:flex;align-items:flex-start;gap:0.65rem;padding:0.7rem;border:1px solid var(--sk-border);border-radius:8px;background:${t.selesai ? '#ecfdf5' : '#ffffff'}">
                  <input type="checkbox" data-stage-idx="${idx}" ${t.selesai ? 'checked' : ''} ${isWritable() ? '' : 'disabled'}>
                  <span>
                    <strong style="display:block;font-size:0.88rem">${idx + 1}. ${escapeHtml(t.nama)}</strong>
                    ${t.kendala ? `<span style="font-size:0.78rem;color:var(--sk-red)">Kendala: ${escapeHtml(t.kendala)}</span>` : '<span style="font-size:0.78rem;color:var(--sk-muted)">Tidak ada kendala tercatat</span>'}
                  </span>
                </label>
              `).join('')}
            </div>
            <div class="sk-modal-footer"><button type="button" class="kbtn kbtn--primary" id="pkgCloseBtn">Selesai</button></div>
          `
        );
        document.getElementById('pkgCloseBtn')?.addEventListener('click', () => {
          closeModal();
          renderPengadaanPage();
        });
        modalBody.querySelectorAll('[data-stage-idx]').forEach((chk) => {
          chk.addEventListener('change', () => {
            const idx = Number(chk.dataset.stageIdx);
            pkg.tahapans[idx].selesai = chk.checked;
            const nextSt = getPengadaanStats(pkg);
            addAudit('UPDATE', 'Pengadaan', `Tahap "${pkg.tahapans[idx].nama}" pada ${pkg.kode} ditandai ${chk.checked ? 'Selesai' : 'Belum'} (${nextSt.pct}%).`);
            persist();
            renderPkgModal();
          });
        });
      };
      renderPkgModal();
    });
  });
}

function renderPnbpPage() {
  const totalT = state.pnbp.reduce((s, p) => s + p.target, 0);
  const totalR = state.pnbp.reduce((s, p) => s + p.realisasi, 0);
  const pct = totalT ? Math.round((totalR / totalT) * 100) : 0;

  mainEl.innerHTML = `
    <div class="sk-page-head">
      <div>
        <h1 class="sk-page-title">Penerimaan Negara Bukan Pajak (PNBP)</h1>
        <p class="sk-page-sub">Realisasi pendapatan diklat (termasuk jumlah peserta) dan sewa sarana prasarana.</p>
      </div>
      ${isWritable() ? '<button type="button" class="kbtn kbtn--emerald" id="addPnbpRealBtn">+ Catat Realisasi PNBP</button>' : ''}
    </div>

    <div class="sk-grid-3">
      <div class="sk-stat"><p class="sk-stat-label">Target PNBP</p><p class="sk-stat-val tabular-nums">${formatRupiah(totalT)}</p></div>
      <div class="sk-stat sk-stat--emerald"><p class="sk-stat-label">Realisasi PNBP</p><p class="sk-stat-val tabular-nums">${formatRupiah(totalR)}</p></div>
      <div class="sk-stat"><p class="sk-stat-label">Capaian</p><p class="sk-stat-val tabular-nums">${pct}%</p></div>
    </div>

    <section class="sk-card">
      <div class="sk-table-wrap">
        <table class="sk-table">
          <thead><tr><th>Kategori</th><th>Layanan / Sub-Item</th><th>Peserta (Real/Target)</th><th>Target (Rp)</th><th>Realisasi (Rp)</th><th>Capaian</th></tr></thead>
          <tbody class="tabular-nums">
            ${state.pnbp.map((p) => {
              const c = p.target ? Math.round((p.realisasi / p.target) * 100) : 0;
              return `
                <tr>
                  <td><span class="sk-badge sk-badge--blue">${escapeHtml(p.kategori)}</span></td>
                  <td><strong>${escapeHtml(p.sub)}</strong></td>
                  <td>${p.pesertaTarget ? `${p.pesertaReal.toLocaleString('id-ID')} / ${p.pesertaTarget.toLocaleString('id-ID')}` : '-'}</td>
                  <td>${formatRupiah(p.target)}</td>
                  <td><strong>${formatRupiah(p.realisasi)}</strong></td>
                  <td><span class="sk-badge ${c >= 90 ? 'sk-badge--emerald' : 'sk-badge--amber'}">${c}%</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById('addPnbpRealBtn')?.addEventListener('click', () => {
    openModal(
      'Catat Tambahan Realisasi PNBP',
      `
        <form id="pnbpForm">
          <div class="sk-field">
            <label for="pnbpItemSel">Pilih Layanan PNBP</label>
            <select id="pnbpItemSel" class="sk-select">
              ${state.pnbp.map((p) => `<option value="${p.id}">${escapeHtml(p.sub)} (Saat ini: ${formatRupiah(p.realisasi)})</option>`).join('')}
            </select>
          </div>
          <div class="sk-field">
            <label for="pnbpAddAmt">Tambahan Realisasi (Rp)</label>
            <input id="pnbpAddAmt" type="number" min="100000" step="100000" class="sk-input tabular-nums" value="2500000">
          </div>
          <div class="sk-modal-footer">
            <button type="button" class="kbtn kbtn--outline" id="pnbpCancelBtn">Batal</button>
            <button type="submit" class="kbtn kbtn--emerald">Simpan Penerimaan</button>
          </div>
        </form>
      `
    );
    document.getElementById('pnbpCancelBtn')?.addEventListener('click', closeModal);
    document.getElementById('pnbpForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = Number(document.getElementById('pnbpItemSel').value);
      const amt = Number(document.getElementById('pnbpAddAmt').value) || 0;
      const item = state.pnbp.find((p) => p.id === id);
      if (item && amt > 0) {
        item.realisasi += amt;
        addAudit('UPDATE', 'PNBP', `Menambahkan realisasi ${formatRupiah(amt)} pada ${item.sub}.`);
        persist();
        closeModal();
        renderPnbpPage();
        showToast(`Realisasi PNBP ${item.sub} bertambah ${formatRupiah(amt)}.`, 'success');
      }
    });
  });
}

function renderTasksPage() {
  const counts = {
    belum: state.tasks.filter((t) => t.status === 'belum').length,
    proses: state.tasks.filter((t) => t.status === 'proses').length,
    selesai: state.tasks.filter((t) => t.status === 'selesai').length,
  };

  const calCells = [];
  for (let d = 1; d <= 31; d++) {
    const iso = `2026-12-${String(d).padStart(2, '0')}`;
    const dayTasks = state.tasks.filter((t) => t.tanggal === iso);
    calCells.push(`
      <div class="sk-cal-day ${d === 21 ? 'sk-cal-day--today' : ''}">
        <strong class="tabular-nums">${d}</strong>
        ${dayTasks.length ? `<span class="sk-badge sk-badge--blue" style="font-size:0.68rem">${dayTasks.length} task</span>` : ''}
      </div>
    `);
  }

  mainEl.innerHTML = `
    <div class="sk-page-head">
      <div>
        <h1 class="sk-page-title">Task Bulanan &amp; Kalender Agenda (Desember 2026)</h1>
        <p class="sk-page-sub">Kelola tenggat pelaporan, rapat evaluasi, dan status penyelesaian tim keuangan.</p>
      </div>
      ${isWritable() ? '<button type="button" class="kbtn kbtn--primary" id="addTaskBtn">+ Tambah Task</button>' : ''}
    </div>

    <div class="sk-grid-3">
      <div class="sk-stat"><p class="sk-stat-label">Belum Dikerjakan</p><p class="sk-stat-val tabular-nums">${counts.belum}</p></div>
      <div class="sk-stat sk-stat--amber"><p class="sk-stat-label">Sedang Proses</p><p class="sk-stat-val tabular-nums">${counts.proses}</p></div>
      <div class="sk-stat sk-stat--emerald"><p class="sk-stat-label">Selesai</p><p class="sk-stat-val tabular-nums">${counts.selesai}</p></div>
    </div>

    <div class="sk-grid-2">
      <section class="sk-card" style="margin-bottom:0">
        <div class="sk-card-pad">
          <h2 style="margin:0 0 0.85rem;font-size:1rem">Kalender Desember 2026</h2>
          <div class="sk-cal-grid">${calCells.join('')}</div>
        </div>
      </section>

      <section class="sk-card" style="margin-bottom:0">
        <div class="sk-card-pad">
          <h2 style="margin:0 0 0.85rem;font-size:1rem">Daftar Task (${state.tasks.length})</h2>
          ${state.tasks.map((t) => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.7rem 0;border-bottom:1px solid var(--sk-border)">
              <div>
                <strong style="display:block;font-size:0.88rem">${escapeHtml(t.judul)}</strong>
                <span style="font-size:0.76rem;color:var(--sk-muted)">${escapeHtml(t.tanggal)} · PIC: ${escapeHtml(t.assignee)}</span>
              </div>
              <select class="sk-select" style="width:auto;min-height:38px;font-size:0.8rem" data-task-status="${t.id}" aria-label="Status task ${escapeHtml(t.judul)}" ${isWritable() ? '' : 'disabled'}>
                <option value="belum" ${t.status === 'belum' ? 'selected' : ''}>Belum</option>
                <option value="proses" ${t.status === 'proses' ? 'selected' : ''}>Proses</option>
                <option value="selesai" ${t.status === 'selesai' ? 'selected' : ''}>Selesai</option>
              </select>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;

  mainEl.querySelectorAll('[data-task-status]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const task = state.tasks.find((t) => t.id === Number(sel.dataset.taskStatus));
      if (!task) return;
      task.status = sel.value;
      task.urgency = sel.value === 'selesai' ? 'Selesai' : task.urgency;
      addAudit('UPDATE', 'Task Bulanan', `Status task "${task.judul}" diubah ke ${sel.value}.`);
      persist();
      renderTasksPage();
      showToast(`Status task diperbarui menjadi ${sel.value}.`, 'success');
    });
  });

  document.getElementById('addTaskBtn')?.addEventListener('click', () => {
    openModal(
      'Tambah Task Bulanan',
      `
        <form id="newTaskForm" novalidate>
          <div class="sk-field"><label for="ntTitle">Judul Task *</label><input id="ntTitle" class="sk-input" required></div>
          <div class="sk-field"><label for="ntDate">Tanggal Tenggat</label><input id="ntDate" type="date" class="sk-input" value="2026-12-26"></div>
          <div class="sk-field"><label for="ntPic">Penanggung Jawab</label><input id="ntPic" class="sk-input" value="${escapeHtml(getRoleObj().name)}"></div>
          <div class="sk-modal-footer">
            <button type="button" class="kbtn kbtn--outline" id="ntCancel">Batal</button>
            <button type="submit" class="kbtn kbtn--primary">Simpan Task</button>
          </div>
        </form>
      `
    );
    document.getElementById('ntCancel')?.addEventListener('click', closeModal);
    document.getElementById('newTaskForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const judul = document.getElementById('ntTitle').value.trim();
      if (!judul) return;
      state.tasks.unshift({
        id: Date.now(),
        judul,
        tanggal: document.getElementById('ntDate').value || '2026-12-26',
        assignee: document.getElementById('ntPic').value.trim() || 'Ahmad',
        status: 'belum',
        urgency: 'Terjadwal',
      });
      addAudit('CREATE', 'Task Bulanan', `Menambahkan task baru: "${judul}".`);
      persist();
      closeModal();
      renderTasksPage();
      showToast('Task baru berhasil ditambahkan ke kalender.', 'success');
    });
  });
}

function renderLaporanPage() {
  const annual = getAnnualTotals();
  mainEl.innerHTML = `
    <div class="sk-page-head">
      <div>
        <h1 class="sk-page-title">Laporan Bulanan &amp; Export (${state.year})</h1>
        <p class="sk-page-sub">Unduh rekap target dan realisasi dalam format CSV atau cetak langsung untuk pimpinan.</p>
      </div>
      <div class="sk-actions">
        <button type="button" class="kbtn kbtn--emerald" id="lapExportCsvBtn">Export CSV</button>
        <button type="button" class="kbtn kbtn--primary" id="lapPrintBtn">Cetak / PDF</button>
      </div>
    </div>

    <section class="sk-card">
      <div class="sk-table-wrap">
        <table class="sk-table">
          <thead><tr><th>Bulan</th><th>Target Anggaran</th><th>Realisasi</th><th>Sisa</th><th>Capaian</th></tr></thead>
          <tbody class="tabular-nums">
            ${state.months.map((m, idx) => {
              const t = getMonthTotals(m);
              return `
                <tr>
                  <td><strong>${MONTH_FULL[idx]} ${state.year}</strong></td>
                  <td>${formatRupiah(t.target)}</td>
                  <td>${formatRupiah(t.realisasi)}</td>
                  <td>${formatRupiah(Math.max(0, t.target - t.realisasi))}</td>
                  <td><strong>${t.pct}%</strong></td>
                </tr>
              `;
            }).join('')}
            <tr style="background:var(--sk-info-bg)">
              <td><strong>TOTAL TAHUN ${state.year}</strong></td>
              <td><strong>${formatRupiah(annual.target)}</strong></td>
              <td><strong>${formatRupiah(annual.realisasi)}</strong></td>
              <td><strong>${formatRupiah(annual.sisa)}</strong></td>
              <td><strong>${annual.pct}%</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById('lapPrintBtn')?.addEventListener('click', () => window.print());
  document.getElementById('lapExportCsvBtn')?.addEventListener('click', () => {
    downloadCsv(
      `sikap-laporan-${state.year}.csv`,
      ['Bulan', 'Target', 'Realisasi', 'Sisa', 'Capaian (%)'],
      state.months.map((m, idx) => {
        const t = getMonthTotals(m);
        return [`${MONTH_FULL[idx]} ${state.year}`, t.target, t.realisasi, Math.max(0, t.target - t.realisasi), t.pct];
      })
    );
    showToast(`Laporan SIKAP ${state.year} berhasil diunduh dalam format CSV.`, 'success');
  });
}

function renderAuditPage() {
  mainEl.innerHTML = `
    <div class="sk-page-head">
      <div>
        <h1 class="sk-page-title">Audit Trail Sistem SIKAP</h1>
        <p class="sk-page-sub">Catatan otomatis setiap perubahan realisasi, tahapan pengadaan, PNBP, dan task bulanan.</p>
      </div>
    </div>

    <section class="sk-card">
      <div class="sk-table-wrap">
        <table class="sk-table">
          <thead><tr><th>Waktu</th><th>User</th><th>Aksi</th><th>Modul</th><th>Detail Perubahan</th></tr></thead>
          <tbody>
            ${state.auditLogs.map((l) => `
              <tr>
                <td class="tabular-nums" style="white-space:nowrap">${escapeHtml(l.waktu)}</td>
                <td><strong>${escapeHtml(l.user)}</strong></td>
                <td><span class="sk-badge ${l.action === 'CREATE' ? 'sk-badge--emerald' : 'sk-badge--blue'}">${escapeHtml(l.action)}</span></td>
                <td>${escapeHtml(l.module)}</td>
                <td>${escapeHtml(l.detail)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderPage() {
  if (state.activePage === 'dashboard') renderDashboard();
  else if (state.activePage === 'anggaran') renderAnggaranPage();
  else if (state.activePage === 'pengadaan') renderPengadaanPage();
  else if (state.activePage === 'pnbp') renderPnbpPage();
  else if (state.activePage === 'tasks') renderTasksPage();
  else if (state.activePage === 'laporan') renderLaporanPage();
  else if (state.activePage === 'audit') renderAuditPage();
}

function init() {
  initDemoTopbar({
    currentApp: 'sikap',
    appTitle: 'SIKAP',
    onReset: () => {
      clearDemoState(STORAGE_KEY);
      state = createInitialSikapState();
      roleSelect.value = state.role;
      renderSidebar();
      renderPage();
    },
  });

  roleSelect.value = state.role;
  roleSelect.addEventListener('change', (e) => {
    state.role = e.target.value;
    persist();
    renderSidebar();
    renderPage();
    showToast(`Peran SIKAP beralih ke ${getRoleObj().label} (${getRoleObj().name}).`, 'info');
  });

  const skBackdrop = document.getElementById('skDrawerBackdrop');
  const closeSkDrawer = () => {
    sidebarEl.classList.remove('is-open');
    skBackdrop?.classList.remove('is-open');
    mobileBtn.setAttribute('aria-expanded', 'false');
  };

  mobileBtn.addEventListener('click', () => {
    const isOpen = sidebarEl.classList.toggle('is-open');
    skBackdrop?.classList.toggle('is-open', isOpen);
    mobileBtn.setAttribute('aria-expanded', String(isOpen));
  });
  document.getElementById('skCloseSidebarBtn')?.addEventListener('click', closeSkDrawer);
  skBackdrop?.addEventListener('click', closeSkDrawer);
  sideNavEl.addEventListener('click', (e) => {
    if (e.target.closest('[data-page]')) closeSkDrawer();
  });

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  bindModalEscape(() => !modalBackdrop.hidden, closeModal);

  renderSidebar();
  renderPage();
}

init();
