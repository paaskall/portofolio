import {
  bindModalEscape,
  clearDemoState,
  escapeHtml,
  initDemoTopbar,
  loadDemoState,
  saveDemoState,
  showToast,
} from '../shared/demo-utils.js';
import { createInitialSsoState, OAUTH_SCOPES } from './data.js';

const STORAGE_KEY = 'demo_sso_lan_v1';

let state = loadDemoState(STORAGE_KEY, createInitialSsoState);
let userSearch = '';
let userRoleFilter = 'all';
let failedLoginCount = 0;
let mobileSidebarOpen = false;

const rootEl = document.getElementById('ssoAppRoot');
const modalBackdrop = document.getElementById('ssoModalBackdrop');
const modalTitle = document.getElementById('ssoModalTitle');
const modalBody = document.getElementById('ssoModalBody');
const modalClose = document.getElementById('ssoModalClose');

function persist() {
  saveDemoState(STORAGE_KEY, state);
}

function getCurrentUser() {
  return state.users.find((u) => u.id === state.activeUserId) || state.users[0];
}

function isSuperAdmin(user) {
  return user?.role === 'super_admin';
}

function getUserRoleInApp(user, app) {
  if (isSuperAdmin(user)) return app.super_admin_role;
  return user?.access?.[app.slug] || null;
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

function renderLoginView() {
  rootEl.innerHTML = `
    <main class="sso-login-grid">
      <section class="sso-login-hero" aria-label="Informasi Portal SSO">
        <img src="../assets/gedung-lanri.png" alt="" width="1280" height="720" class="sso-login-bg">
        <div class="sso-login-hero-inner">
          <div style="display:flex;align-items:center;gap:0.8rem">
            <img src="../assets/logo-lanri.png" alt="Logo LAN RI" width="181" height="220" class="sso-side-logo">
            <div>
              <strong style="display:block;font-size:1.05rem">SSO PORTAL · PUSJAR SKMP</strong>
              <span style="font-size:0.8rem;color:#bfdbfe">Single Sign-On Terintegrasi LAN RI</span>
            </div>
          </div>

          <div>
            <p style="margin:0 0 0.75rem;font-size:2rem;font-weight:700;line-height:1.2">Satu Pintu, Semua Aplikasi Terintegrasi.</p>
            <p style="margin:0 0 1.4rem;color:#dbeafe;font-size:0.95rem">Gunakan satu identitas NIP, Username, atau Email untuk berpindah antar aplikasi internal Pusjar SKMP melalui OAuth2 PKCE.</p>
            <div class="sso-login-features">
              <div class="sso-login-feat"><strong>Aman (OAuth2 + PKCE)</strong><span>Verifikasi S256 untuk setiap aplikasi klien.</span></div>
              <div class="sso-login-feat"><strong>Login &amp; Logout Sekali</strong><span>Single Logout mencabut sesi lintas aplikasi.</span></div>
              <div class="sso-login-feat"><strong>Multi Aplikasi</strong><span>SIKAP, SiPerdi, SDM Portal, SIPENA, Survei AK.</span></div>
              <div class="sso-login-feat"><strong>Terpusat</strong><span>Pengaturan hak akses role per aplikasi dari satu panel.</span></div>
            </div>
          </div>

          <p style="margin:0;font-size:0.78rem;color:#bfdbfe">© 2026 SSO Portal · LAN RI Pusjar SKMP</p>
        </div>
      </section>

      <section class="sso-login-panel" aria-label="Formulir masuk SSO">
        <div class="sso-login-box">
          <div style="text-align:center;margin-bottom:1.5rem">
            <img src="../assets/logo-lanri.png" alt="Logo LAN RI" width="181" height="220" style="width:46px;height:auto;margin:0 auto 0.65rem">
            <h1 style="margin:0 0 0.25rem;font-size:1.35rem">Masuk ke Akun Anda</h1>
            <p style="margin:0;font-size:0.85rem;color:var(--sso-sub)">Gunakan Email, Username, NIP, atau NIK terdaftar</p>
          </div>

          ${failedLoginCount >= 3 ? `
            <div class="sso-alert-amber" role="alert">
              <strong>Peringatan Anti-Brute-Force:</strong> ${failedLoginCount} percobaan gagal terdeteksi. Pada server produksi, 5 kegagalan berturut-turut memicu kunci otomatis 1 menit.
            </div>
          ` : ''}

          <form id="ssoLoginForm" novalidate>
            <div class="sso-field">
              <label for="ssoLoginId">Email / Username / NIP / NIK</label>
              <input id="ssoLoginId" class="sso-input" value="superadmin" required>
            </div>
            <div class="sso-field">
              <label for="ssoLoginPass">Password</label>
              <input id="ssoLoginPass" type="password" class="sso-input" value="password123" required>
            </div>
            <p id="ssoLoginError" style="color:var(--sso-red);font-size:0.82rem;font-weight:600;margin:0 0 0.8rem" aria-live="polite"></p>
            <button type="submit" class="ubtn ubtn--primary" style="width:100%">Masuk ke Portal SSO</button>
          </form>

          <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--sso-border)">
            <p style="margin:0 0 0.55rem;font-size:0.8rem;font-weight:600;color:var(--sso-sub)">Akun Simulasi Cepat (Password: password123):</p>
            <div class="sso-actions">
              <button type="button" class="ubtn ubtn--sm ubtn--outline" data-quick-login="superadmin">Super Admin</button>
              <button type="button" class="ubtn ubtn--sm ubtn--outline" data-quick-login="keuangan">User Keuangan</button>
              <button type="button" class="ubtn ubtn--sm ubtn--outline" data-quick-login="satria">Pegawai</button>
            </div>
          </div>
        </div>
      </section>
    </main>
  `;

  document.querySelectorAll('[data-quick-login]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('ssoLoginId').value = btn.dataset.quickLogin;
      document.getElementById('ssoLoginPass').value = 'password123';
    });
  });

  document.getElementById('ssoLoginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const ident = document.getElementById('ssoLoginId').value.trim().toLowerCase();
    const pass = document.getElementById('ssoLoginPass').value;
    const found = state.users.find(
      (u) => u.username.toLowerCase() === ident || u.email.toLowerCase() === ident || u.nip === ident || u.nik === ident
    );
    if (!found || pass !== 'password123') {
      failedLoginCount += 1;
      document.getElementById('ssoLoginError').textContent = 'Identitas tidak ditemukan atau password salah (gunakan password123 untuk demo).';
      if (failedLoginCount === 3) renderLoginView();
      return;
    }
    failedLoginCount = 0;
    state.authenticated = true;
    state.activeUserId = found.id;
    state.activeTab = 'dashboard';
    persist();
    showToast(`Berhasil masuk sebagai ${found.name}.`, 'success');
    render();
  });
}

function getAppSvgIcon(slug) {
  const paths = {
    keuangan: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    siperdi: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8',
    sdm: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
    latjar: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
    corpu: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
    sipena: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    kajian: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    survei: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z',
  };
  const d = paths[slug] || paths.survei;
  return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
}

function renderDashboardTab(user) {
  return `
    <section class="sso-banner">
      <h1>Selamat Datang, ${escapeHtml(user.name)}!</h1>
      <p>Anda dapat mengakses seluruh aplikasi instansi dengan satu akun melalui OAuth2 PKCE yang aman. Klik salah satu aplikasi di bawah ini untuk mulai bekerja.</p>
    </section>

    <section aria-labelledby="appsGridTitle">
      <div class="sso-card-head">
        <div>
          <h2 id="appsGridTitle" class="sso-card-title">Aplikasi Terintegrasi</h2>
          <p style="margin:0.15rem 0 0;font-size:0.78rem;color:var(--sso-sub)">Pilih aplikasi untuk diakses (SIKAP &amp; SIPERDI terhubung langsung ke demo penuh)</p>
        </div>
      </div>
      <div class="sso-app-grid">
        ${state.apps.map((app) => {
          const userRole = getUserRoleInApp(user, app);
          const isSoon = app.status === 'coming_soon';
          const pillHtml = isSoon
            ? '<span class="sso-pill sso-pill--soon" style="border-radius:999px">Segera Hadir</span>'
            : userRole
              ? `<span class="sso-pill sso-pill--gray" style="border-radius:999px">${escapeHtml(userRole.replace(/_/g, ' '))}</span>`
              : '<span class="sso-pill sso-pill--gray" style="border-radius:999px">Tanpa Akses</span>';

          const linkCls = !isSoon && userRole ? `sso-link--${escapeHtml(app.color)}` : 'sso-link--muted';
          const linkText = isSoon ? 'Lihat Status' : userRole ? 'Buka Aplikasi' : 'Info Hak Akses';

          return `
            <button type="button" class="sso-app-card" data-launch-app="${escapeHtml(app.slug)}">
              <div>
                <div class="sso-app-top" style="display:flex;align-items:flex-start;justify-content:space-between;gap:0.6rem">
                  <span class="sso-app-icon sso-color--${escapeHtml(app.color)}" aria-hidden="true">${getAppSvgIcon(app.slug)}</span>
                  ${pillHtml}
                </div>
                <h3 class="sso-app-name" style="margin-top:1rem">${escapeHtml(app.name)}</h3>
                <p class="sso-app-desc">${escapeHtml(app.description)}</p>
              </div>
              <span class="sso-app-link ${linkCls}">
                <span>${linkText}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
              </span>
            </button>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function openLaunchModal(user, app) {
  if (app.status === 'coming_soon') {
    openModal(
      `${app.name} · Segera Hadir`,
      `
        <p style="margin:0 0 0.75rem">Aplikasi <strong>${escapeHtml(app.name)}</strong> (${escapeHtml(app.description)}) berstatus <strong>Segera Hadir</strong> pada portal SSO LAN Pusjar SKMP.</p>
        <p style="margin:0;font-size:0.85rem;color:var(--sso-sub)">Client ID OAuth2 telah terdaftar (${escapeHtml(app.client_id)}) dan menunggu aktivasi layanan produksi.</p>
        <div class="sso-modal-footer"><button type="button" class="ubtn ubtn--primary" id="closeSoonBtn">Mengerti</button></div>
      `
    );
    document.getElementById('closeSoonBtn')?.addEventListener('click', closeModal);
    return;
  }

  const roleInApp = getUserRoleInApp(user, app);
  if (!roleInApp) {
    openModal(
      `Akses Ditolak (403) · ${app.name}`,
      `
        <p style="margin:0 0 0.75rem">Akun <strong>${escapeHtml(user.name)}</strong> belum memiliki hak akses pada aplikasi <strong>${escapeHtml(app.name)}</strong>.</p>
        <p style="margin:0;font-size:0.85rem;color:var(--sso-sub)">Beralih ke akun Super Admin untuk memberikan akses melalui menu Manajemen User.</p>
        <div class="sso-modal-footer"><button type="button" class="ubtn ubtn--primary" id="closeDeniedBtn">Tutup</button></div>
      `
    );
    document.getElementById('closeDeniedBtn')?.addEventListener('click', closeModal);
    return;
  }

  openModal(
    `Otorisasi OAuth2 PKCE · ${app.name}`,
    `
      <p style="margin:0 0 0.75rem"><strong>${escapeHtml(app.name)}</strong> meminta izin otentikasi Single Sign-On untuk akun <strong>${escapeHtml(user.name)}</strong> dengan peran <span class="sso-pill sso-pill--active">${escapeHtml(roleInApp)}</span>.</p>
      <div style="padding:0.85rem;background:var(--sso-muted);border-radius:8px;margin-bottom:0.9rem;font-size:0.82rem">
        <div><strong>Client ID:</strong> <code>${escapeHtml(app.client_id)}</code></div>
        <div><strong>Challenge Method:</strong> <code>PKCE S256</code> · <strong>Masa Berlaku Token:</strong> 120 menit</div>
      </div>
      <p style="margin:0 0 0.45rem;font-size:0.82rem;font-weight:700">Scope yang diberikan:</p>
      <ul style="margin:0 0 1rem;padding-left:1.2rem;font-size:0.84rem;color:var(--sso-sub)">
        ${OAUTH_SCOPES.map((s) => `<li><strong>${s.id}</strong>: ${escapeHtml(s.desc)}</li>`).join('')}
      </ul>
      <div class="sso-modal-footer">
        <button type="button" class="ubtn ubtn--outline" id="denyLaunchBtn">Tolak</button>
        <button type="button" class="ubtn ubtn--emerald" id="confirmLaunchBtn">
          ${app.demoHref ? `Izinkan &amp; Buka Demo ${escapeHtml(app.name)}` : 'Izinkan &amp; Terbitkan Sesi Token'}
        </button>
      </div>
    `
  );

  document.getElementById('denyLaunchBtn')?.addEventListener('click', closeModal);
  document.getElementById('confirmLaunchBtn')?.addEventListener('click', () => {
    state.tokens.unshift({
      id: `tok-${Date.now().toString().slice(-4)}`,
      userId: user.id,
      appSlug: app.slug,
      appName: app.name,
      createdAt: `21 Des 2026, ${new Date().toTimeString().slice(0, 5)}`,
      expiresAt: '21 Des 2026 (+2 jam)',
      scopes: ['openid', 'profile', 'email', 'apps'],
    });
    persist();
    if (app.demoHref) {
      window.location.href = app.demoHref;
      return;
    }
    closeModal();
    showToast(`Sesi OAuth2 PKCE untuk ${app.name} berhasil diterbitkan (lihat di Akun Saya).`, 'success');
  });
}

function renderAccountTab(user) {
  const myTokens = state.tokens.filter((t) => t.userId === user.id);
  const myAccessList = state.apps
    .filter((a) => a.status === 'active')
    .map((a) => ({ app: a, role: getUserRoleInApp(user, a) }))
    .filter((x) => x.role);

  return `
    <h1 style="margin:0 0 1rem;font-size:1.45rem">Akun Saya &amp; Sesi OAuth2</h1>
    <div class="sso-grid-2">
      <section class="sso-card">
        <div class="sso-card-head"><h2 class="sso-card-title">Informasi Profil</h2></div>
        <form id="accProfileForm" novalidate>
          <div class="sso-field"><label for="accName">Nama Lengkap</label><input id="accName" class="sso-input" value="${escapeHtml(user.name)}" required></div>
          <div class="sso-field"><label for="accUsername">Username</label><input id="accUsername" class="sso-input" value="${escapeHtml(user.username)}" required></div>
          <div class="sso-field"><label for="accEmail">Email</label><input id="accEmail" type="email" class="sso-input" value="${escapeHtml(user.email)}" required></div>
          <div class="sso-field"><label for="accNip">NIP</label><input id="accNip" class="sso-input tabular-nums" value="${escapeHtml(user.nip)}"></div>
          <div class="sso-field"><label for="accNik">NIK (16 digit)</label><input id="accNik" class="sso-input tabular-nums" value="${escapeHtml(user.nik)}"></div>
          <button type="submit" class="ubtn ubtn--primary">Simpan Profil</button>
        </form>
      </section>

      <section class="sso-card">
        <div class="sso-card-head"><h2 class="sso-card-title">Keamanan &amp; Password</h2></div>
        <form id="accPassForm" novalidate>
          <div class="sso-field"><label for="oldPass">Password Saat Ini</label><input id="oldPass" type="password" class="sso-input" placeholder="Masukkan password saat ini"></div>
          <div class="sso-field"><label for="newPass">Password Baru (min. 8 karakter)</label><input id="newPass" type="password" class="sso-input" placeholder="Minimal 8 karakter"></div>
          <div style="margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem">
            <input type="checkbox" id="revokeTokensChk" checked>
            <label for="revokeTokensChk" style="font-size:0.84rem">Cabut juga semua token aplikasi klien yang sedang aktif</label>
          </div>
          <p id="passErr" style="color:var(--sso-red);font-size:0.8rem;font-weight:600;margin:0 0 0.7rem"></p>
          <button type="submit" class="ubtn ubtn--primary">Perbarui Password</button>
        </form>
      </section>
    </div>

    <section class="sso-card">
      <div class="sso-card-head"><h2 class="sso-card-title">Hak Akses Aplikasi Saya</h2></div>
      <div class="sso-chips">
        ${myAccessList.map((x) => `<span class="sso-pill sso-pill--blue">${escapeHtml(x.app.name)} · ${escapeHtml(x.role)}</span>`).join('') || '<span style="color:var(--sso-sub);font-size:0.85rem">Belum ada akses aplikasi.</span>'}
      </div>
    </section>

    <section class="sso-card">
      <div class="sso-card-head">
        <h2 class="sso-card-title">Sesi Aplikasi OAuth2 Aktif (${myTokens.length})</h2>
      </div>
      ${myTokens.length ? `
        <div class="sso-table-wrap">
          <table class="sso-table">
            <thead><tr><th>Aplikasi</th><th>Dibuat</th><th>Kedaluwarsa</th><th>Scopes</th><th>Aksi</th></tr></thead>
            <tbody>
              ${myTokens.map((t) => `
                <tr>
                  <td><strong>${escapeHtml(t.appName)}</strong></td>
                  <td class="tabular-nums">${escapeHtml(t.createdAt)}</td>
                  <td class="tabular-nums">${escapeHtml(t.expiresAt)}</td>
                  <td><code>${escapeHtml(t.scopes.join(', '))}</code></td>
                  <td><button type="button" class="ubtn ubtn--sm ubtn--danger" data-revoke-token="${escapeHtml(t.id)}">Cabut Sesi</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<p style="margin:0;font-size:0.875rem;color:var(--sso-sub)">Tidak ada sesi OAuth2 aktif. Buka salah satu aplikasi dari Dashboard untuk menerbitkan sesi baru.</p>'}
    </section>
  `;
}

function renderUsersTab(currentUser) {
  const norm = userSearch.trim().toLowerCase();
  const filtered = state.users.filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (norm) {
      const hay = `${u.name} ${u.username} ${u.email} ${u.nip}`.toLowerCase();
      if (!hay.includes(norm)) return false;
    }
    return true;
  });

  const superCount = state.users.filter((u) => u.role === 'super_admin').length;
  const sikapCount = state.users.filter((u) => u.role === 'super_admin' || u.access?.keuangan).length;
  const siperdiCount = state.users.filter((u) => u.role === 'super_admin' || u.access?.siperdi).length;
  const sdmCount = state.users.filter((u) => u.role === 'super_admin' || u.access?.sdm).length;

  return `
    <h1 style="margin:0 0 1rem;font-size:1.45rem">Manajemen User &amp; Hak Akses</h1>
    <section class="sso-kpi-5">
      <div class="sso-kpi"><span>Total User</span><strong class="tabular-nums">${state.users.length}</strong></div>
      <div class="sso-kpi"><span>Super Admin</span><strong class="tabular-nums">${superCount}</strong></div>
      <div class="sso-kpi"><span>Akses SIKAP</span><strong class="tabular-nums">${sikapCount}</strong></div>
      <div class="sso-kpi"><span>Akses SIPERDI</span><strong class="tabular-nums">${siperdiCount}</strong></div>
      <div class="sso-kpi"><span>Akses SDM</span><strong class="tabular-nums">${sdmCount}</strong></div>
    </section>

    <section class="sso-card">
      <div class="sso-card-head">
        <h2 class="sso-card-title">Manajemen User &amp; Hak Akses Lintas Aplikasi</h2>
        <div class="sso-actions">
          <button type="button" class="ubtn ubtn--sm ubtn--outline" id="syncAccessBtn">Sinkronkan Akses Default</button>
          <button type="button" class="ubtn ubtn--sm ubtn--primary" id="addUserBtn">+ Tambah User</button>
        </div>
      </div>

      <div class="sso-actions" style="margin-bottom:1rem">
        <label for="userSearchInput" class="sr-only">Cari user</label>
        <input id="userSearchInput" type="search" class="sso-input" style="max-width:300px" value="${escapeHtml(userSearch)}" placeholder="Cari nama, username, NIP...">
        <label for="userRoleSelect" class="sr-only">Filter role global</label>
        <select id="userRoleSelect" class="sso-select" style="max-width:200px">
          <option value="all" ${userRoleFilter === 'all' ? 'selected' : ''}>Semua Role</option>
          <option value="super_admin" ${userRoleFilter === 'super_admin' ? 'selected' : ''}>Super Admin</option>
          <option value="user" ${userRoleFilter === 'user' ? 'selected' : ''}>Pengguna</option>
        </select>
      </div>

      <div class="sso-table-wrap">
        <table class="sso-table">
          <thead><tr><th>Pengguna</th><th>Role Global</th><th>Akses Aplikasi</th><th>Aksi</th></tr></thead>
          <tbody>
            ${filtered.map((u) => {
              const chips = u.role === 'super_admin'
                ? '<span class="sso-pill sso-pill--blue">Semua Aplikasi Aktif (Super Admin)</span>'
                : Object.entries(u.access || {}).map(([slug, r]) => {
                    const appObj = state.apps.find((a) => a.slug === slug);
                    return `<span class="sso-pill sso-pill--active">${escapeHtml(appObj?.name || slug)} · ${escapeHtml(r)}</span>`;
                  }).join('') || '<span class="sso-pill sso-pill--gray">Tanpa Akses</span>';

              return `
                <tr>
                  <td>
                    <strong>${escapeHtml(u.name)}</strong><br>
                    <span style="font-size:0.78rem;color:var(--sso-sub)">@${escapeHtml(u.username)} · NIP ${escapeHtml(u.nip)}</span>
                  </td>
                  <td><span class="sso-pill ${u.role === 'super_admin' ? 'sso-pill--blue' : 'sso-pill--gray'}">${u.role === 'super_admin' ? 'Super Admin' : 'Pengguna'}</span></td>
                  <td><div class="sso-chips">${chips}</div></td>
                  <td>
                    <div class="sso-actions">
                      <button type="button" class="ubtn ubtn--sm ubtn--outline" data-edit-access="${u.id}">Atur Akses</button>
                      <button type="button" class="ubtn ubtn--sm ubtn--danger" data-del-user="${u.id}" ${u.id === currentUser.id ? 'disabled' : ''}>Hapus</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderAppsTab() {
  return `
    <h1 style="margin:0 0 1rem;font-size:1.45rem">Aplikasi &amp; OAuth2 PKCE</h1>
    ${state.rotatedBanner ? `
      <div class="sso-alert-amber" role="status">
        <strong>Kredensial OAuth2 Baru (${escapeHtml(state.rotatedBanner.appName)}):</strong>
        Client Secret baru hanya tampil satu kali: <code>${escapeHtml(state.rotatedBanner.secret)}</code>
        <button type="button" class="ubtn ubtn--sm ubtn--outline" id="dismissBannerBtn" style="margin-left:0.75rem">Tutup</button>
      </div>
    ` : ''}

    <section class="sso-card">
      <div class="sso-card-head">
        <h2 class="sso-card-title">OAuth2 Discovery Endpoints</h2>
        <button type="button" class="ubtn ubtn--sm ubtn--primary" id="addAppBtn">+ Tambah Aplikasi</button>
      </div>
      <div class="sso-endpoint-grid">
        <div class="sso-endpoint"><span>Authorize (PKCE S256)</span><code>/oauth/authorize</code></div>
        <div class="sso-endpoint"><span>Token Exchange</span><code>/oauth/token</code></div>
        <div class="sso-endpoint"><span>User Info API</span><code>/api/user</code></div>
        <div class="sso-endpoint"><span>Single Logout (SLO)</span><code>/sso/logout</code></div>
      </div>
    </section>

    <div class="sso-grid-2">
      ${state.apps.map((app) => `
        <article class="sso-card" style="margin-bottom:0">
          <div class="sso-card-head">
            <div>
              <h3 style="margin:0;font-size:1rem">${escapeHtml(app.name)} <span style="color:var(--sso-sub);font-weight:500">(${escapeHtml(app.slug)})</span></h3>
              <p style="margin:0.2rem 0 0;font-size:0.82rem;color:var(--sso-sub)">${escapeHtml(app.description)}</p>
            </div>
            <span class="sso-pill ${app.status === 'active' ? 'sso-pill--active' : 'sso-pill--soon'}">${app.status === 'active' ? 'Aktif' : 'Segera Hadir'}</span>
          </div>
          <div style="padding:0.75rem;background:var(--sso-muted);border-radius:8px;font-size:0.8rem;margin-bottom:0.85rem">
            <div><strong>Client ID:</strong> <code>${escapeHtml(app.client_id)}</code></div>
            <div><strong>Login URL:</strong> <code>${escapeHtml(app.login_url)}</code></div>
            <div><strong>SLO URL:</strong> <code>${escapeHtml(app.logout_url)}</code></div>
            <div><strong>Role Tersedia:</strong> ${escapeHtml(app.available_roles.join(', '))}</div>
          </div>
          <div class="sso-actions">
            <button type="button" class="ubtn ubtn--sm ubtn--outline" data-rotate-app="${escapeHtml(app.slug)}">Rotate Secret</button>
            <button type="button" class="ubtn ubtn--sm ubtn--outline" data-toggle-status="${escapeHtml(app.slug)}">
              ${app.status === 'active' ? 'Set Segera Hadir' : 'Aktifkan Aplikasi'}
            </button>
          </div>
        </article>
      `).join('')}
    </div>
  `;
}

function triggerSingleLogout(user) {
  const activeSessions = state.tokens.filter((t) => t.userId === user.id);
  openModal(
    'Memproses Single Logout (SLO)',
    `
      <p style="margin:0 0 0.85rem">Mencabut sesi SSO pusat dan mengirim sinyal front-channel &amp; back-channel logout ke <strong>${activeSessions.length} sesi aplikasi klien</strong>:</p>
      <ul style="margin:0 0 1rem;padding-left:1.2rem;font-size:0.85rem">
        ${activeSessions.map((t) => `<li><strong>${escapeHtml(t.appName)}</strong>: Token ${escapeHtml(t.id)} dicabut (HMAC-SHA256 SLO terkirim)</li>`).join('') || '<li>Tidak ada sesi aplikasi klien aktif.</li>'}
      </ul>
      <div class="sso-modal-footer">
        <button type="button" class="ubtn ubtn--outline" id="cancelSloBtn">Batal</button>
        <button type="button" class="ubtn ubtn--danger" id="confirmSloBtn">Selesaikan Logout &amp; Ke Halaman Login</button>
      </div>
    `
  );

  document.getElementById('cancelSloBtn')?.addEventListener('click', closeModal);
  document.getElementById('confirmSloBtn')?.addEventListener('click', () => {
    state.tokens = state.tokens.filter((t) => t.userId !== user.id);
    state.authenticated = false;
    persist();
    closeModal();
    showToast('Single Logout selesai. Seluruh sesi lintas aplikasi telah dicabut.', 'info');
    render();
  });
}

function renderPortalShell() {
  const user = getCurrentUser();
  const superAdmin = isSuperAdmin(user);
  if (!superAdmin && (state.activeTab === 'users' || state.activeTab === 'apps')) {
    state.activeTab = 'dashboard';
  }

  const pageTitles = {
    dashboard: { title: 'Dashboard Portal', sub: 'Launcher aplikasi internal Pusjar SKMP LAN RI' },
    account: { title: 'Akun Saya', sub: 'Kelola profil, password, dan sesi token OAuth2 aktif' },
    users: { title: 'Manajemen User', sub: 'Pengelolaan pengguna dan hak akses role lintas aplikasi' },
    apps: { title: 'Aplikasi & OAuth2 PKCE', sub: 'Konfigurasi client OAuth2 dan Single Logout' },
  };
  const meta = pageTitles[state.activeTab] || pageTitles.dashboard;

  let bodyHtml = '';
  if (state.activeTab === 'dashboard') bodyHtml = renderDashboardTab(user);
  else if (state.activeTab === 'account') bodyHtml = renderAccountTab(user);
  else if (state.activeTab === 'users') bodyHtml = renderUsersTab(user);
  else if (state.activeTab === 'apps') bodyHtml = renderAppsTab();

  rootEl.innerHTML = `
    <div id="ssoDrawerBackdrop" class="demo-drawer-backdrop ${mobileSidebarOpen ? 'is-open' : ''}"></div>
    <div class="sso-shell">
      <aside class="sso-sidebar ${mobileSidebarOpen ? 'is-open' : ''}" aria-label="Menu samping SSO Portal">
        <div>
          <div class="sso-side-brand" style="justify-content:space-between">
            <div style="display:flex;align-items:center;gap:0.75rem;min-width:0">
              <img src="../assets/logo-lanri.png" alt="Logo LAN RI" width="181" height="220" class="sso-side-logo">
              <div>
                <span class="sso-side-title">SSO PORTAL</span>
                <span class="sso-side-sub">LAN RI · Pusjar SKMP</span>
              </div>
            </div>
            <button type="button" id="ssoCloseSidebarBtn" class="demo-drawer-close" aria-label="Tutup menu samping">×</button>
          </div>

          <div class="sso-side-group">
            <button type="button" class="sso-side-btn" data-tab="dashboard" ${state.activeTab === 'dashboard' ? 'aria-current="page"' : ''}>
              <span style="display:inline-flex;align-items:center;gap:0.65rem">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                <span>Dashboard</span>
              </span>
            </button>
            <button type="button" class="sso-side-btn" data-tab="account" ${state.activeTab === 'account' ? 'aria-current="page"' : ''}>
              <span style="display:inline-flex;align-items:center;gap:0.65rem">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                <span>Akun Saya</span>
              </span>
            </button>
          </div>

          ${superAdmin ? `
            <div class="sso-side-group" style="padding-top:0.75rem;border-top:1px solid rgba(255,255,255,0.1)">
              <p class="sso-side-label">ADMINISTRASI</p>
              <button type="button" class="sso-side-btn" data-tab="users" ${state.activeTab === 'users' ? 'aria-current="page"' : ''}>
                <span style="display:inline-flex;align-items:center;gap:0.65rem">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                  <span>Manajemen User</span>
                </span>
              </button>
              <button type="button" class="sso-side-btn" data-tab="apps" ${state.activeTab === 'apps' ? 'aria-current="page"' : ''}>
                <span style="display:inline-flex;align-items:center;gap:0.65rem">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>
                  <span>Aplikasi &amp; OAuth2</span>
                </span>
              </button>
            </div>
          ` : ''}

          <div class="sso-side-group" style="padding-top:0.75rem;border-top:1px solid rgba(255,255,255,0.1)">
            <p class="sso-side-label">APLIKASI AKTIF</p>
            ${state.apps.filter((a) => a.status === 'active').map((a) => `
              <button type="button" class="sso-side-btn" data-launch-app="${escapeHtml(a.slug)}">
                <span>${escapeHtml(a.name)}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px;opacity:0.75" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="sso-side-footer">© 2026 SSO Portal · LAN RI Pusjar SKMP</div>
      </aside>

      <div class="sso-content-col">
        <header class="sso-header">
          <div class="sso-header-left">
            <button type="button" id="ssoMobileMenuBtn" class="sso-mobile-menu-btn" aria-expanded="${mobileSidebarOpen}">Menu</button>
            <img src="../assets/lan.png" alt="Logo LAN RI" width="232" height="107" class="sso-lan-logo">
            <div>
              <p class="sso-header-title">${escapeHtml(meta.title)}</p>
              <p class="sso-header-sub">${escapeHtml(meta.sub)}</p>
            </div>
          </div>
          <div class="sso-header-right">
            <div class="sso-profile-pill">
              <span class="sso-profile-avatar" aria-hidden="true">${escapeHtml(user.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase())}</span>
              <label for="ssoSwitchUser" class="sr-only">Ganti akun simulasi</label>
              <select id="ssoSwitchUser" class="sso-user-select" style="border:none;background:transparent;min-height:36px;padding:0 0.35rem" title="Simulasi akun aktif">
                ${state.users.map((u) => `<option value="${u.id}" ${u.id === user.id ? 'selected' : ''}>${escapeHtml(u.name)} (${u.role === 'super_admin' ? 'Super Admin' : 'Pengguna'})</option>`).join('')}
              </select>
            </div>
            <button type="button" id="ssoLogoutBtn" class="ubtn ubtn--sm ubtn--danger">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main class="sso-main" tabindex="-1">${bodyHtml}</main>

        <footer class="sso-footer">
          <p>SSO Portal · LAN RI Pusjar SKMP · OAuth2 PKCE S256</p>
          <p>Demo portofolio interaktif Paskal Arvito Weni</p>
        </footer>
      </div>
    </div>
  `;

  bindPortalHandlers(user);
}

function bindPortalHandlers(user) {
  document.getElementById('ssoMobileMenuBtn')?.addEventListener('click', () => {
    mobileSidebarOpen = !mobileSidebarOpen;
    renderPortalShell();
  });

  document.getElementById('ssoCloseSidebarBtn')?.addEventListener('click', () => {
    mobileSidebarOpen = false;
    renderPortalShell();
  });

  document.getElementById('ssoDrawerBackdrop')?.addEventListener('click', () => {
    mobileSidebarOpen = false;
    renderPortalShell();
  });

  document.getElementById('ssoSwitchUser')?.addEventListener('change', (e) => {
    state.activeUserId = Number(e.target.value);
    mobileSidebarOpen = false;
    persist();
    renderPortalShell();
    showToast(`Beralih ke akun ${getCurrentUser().name}.`, 'info');
  });

  document.getElementById('ssoLogoutBtn')?.addEventListener('click', () => triggerSingleLogout(user));

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      mobileSidebarOpen = false;
      persist();
      renderPortalShell();
    });
  });

  document.querySelectorAll('[data-launch-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const app = state.apps.find((a) => a.slug === btn.dataset.launchApp);
      if (app) openLaunchModal(user, app);
    });
  });

  // Account Tab handlers
  document.getElementById('accProfileForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    user.name = document.getElementById('accName').value.trim() || user.name;
    user.username = document.getElementById('accUsername').value.trim() || user.username;
    user.email = document.getElementById('accEmail').value.trim() || user.email;
    user.nip = document.getElementById('accNip').value.trim() || user.nip;
    user.nik = document.getElementById('accNik').value.trim() || user.nik;
    persist();
    renderPortalShell();
    showToast('Profil akun berhasil diperbarui.', 'success');
  });

  document.getElementById('accPassForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const newPass = document.getElementById('newPass').value;
    if (newPass.length < 8) {
      document.getElementById('passErr').textContent = 'Password baru minimal 8 karakter.';
      return;
    }
    if (document.getElementById('revokeTokensChk').checked) {
      state.tokens = state.tokens.filter((t) => t.userId !== user.id);
    }
    persist();
    renderPortalShell();
    showToast('Password diperbarui dan token klien telah disegarkan.', 'success');
  });

  document.querySelectorAll('[data-revoke-token]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tokens = state.tokens.filter((t) => t.id !== btn.dataset.revokeToken);
      persist();
      renderPortalShell();
      showToast('Sesi OAuth2 berhasil dicabut.', 'success');
    });
  });

  // Users Tab handlers
  document.getElementById('userSearchInput')?.addEventListener('input', (e) => {
    userSearch = e.target.value;
    renderPortalShell();
  });

  document.getElementById('userRoleSelect')?.addEventListener('change', (e) => {
    userRoleFilter = e.target.value;
    renderPortalShell();
  });

  document.getElementById('syncAccessBtn')?.addEventListener('click', () => {
    const activeApps = state.apps.filter((a) => a.status === 'active');
    state.users.forEach((u) => {
      if (u.role !== 'super_admin') {
        activeApps.forEach((a) => {
          if (!u.access[a.slug]) u.access[a.slug] = a.default_role;
        });
      }
    });
    persist();
    renderPortalShell();
    showToast('Akses default seluruh aplikasi aktif telah disinkronkan untuk semua pengguna.', 'success');
  });

  document.getElementById('addUserBtn')?.addEventListener('click', () => {
    openModal(
      'Tambah User Baru',
      `
        <form id="newUserForm" novalidate>
          <div class="sso-field"><label for="nuName">Nama Lengkap *</label><input id="nuName" class="sso-input" required></div>
          <div class="sso-field"><label for="nuUsername">Username *</label><input id="nuUsername" class="sso-input" required></div>
          <div class="sso-field"><label for="nuEmail">Email *</label><input id="nuEmail" type="email" class="sso-input" required></div>
          <div class="sso-field"><label for="nuNip">NIP</label><input id="nuNip" class="sso-input tabular-nums" placeholder="18 digit NIP"></div>
          <div class="sso-field">
            <label for="nuRole">Role Global</label>
            <select id="nuRole" class="sso-select"><option value="user">Pengguna</option><option value="super_admin">Super Admin</option></select>
          </div>
          <p id="nuErr" style="color:var(--sso-red);font-size:0.8rem;font-weight:600;margin:0"></p>
          <div class="sso-modal-footer">
            <button type="button" class="ubtn ubtn--outline" id="nuCancel">Batal</button>
            <button type="submit" class="ubtn ubtn--primary">Simpan User</button>
          </div>
        </form>
      `
    );
    document.getElementById('nuCancel')?.addEventListener('click', closeModal);
    document.getElementById('newUserForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('nuName').value.trim();
      const username = document.getElementById('nuUsername').value.trim();
      const email = document.getElementById('nuEmail').value.trim();
      if (!name || !username || !email) {
        document.getElementById('nuErr').textContent = 'Nama, username, dan email wajib diisi.';
        return;
      }
      state.users.push({
        id: Date.now(),
        name,
        username,
        email,
        nip: document.getElementById('nuNip').value.trim() || '199501012022031001',
        nik: '7371010101950009',
        role: document.getElementById('nuRole').value,
        access: { keuangan: 'user', siperdi: 'pegawai', sdm: 'pegawai' },
      });
      persist();
      closeModal();
      renderPortalShell();
      showToast(`User ${name} berhasil ditambahkan.`, 'success');
    });
  });

  document.querySelectorAll('[data-edit-access]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = state.users.find((u) => u.id === Number(btn.dataset.editAccess));
      if (!target) return;
      const activeApps = state.apps.filter((a) => a.status === 'active');
      openModal(
        `Atur Akses Aplikasi · ${target.name}`,
        `
          ${target.role === 'super_admin' ? '<div class="sso-alert-amber">Super Admin otomatis mendapatkan akses tertinggi pada semua aplikasi aktif.</div>' : ''}
          <form id="accessMatrixForm">
            ${activeApps.map((a) => {
              const curRole = target.access?.[a.slug] || '';
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;padding:0.65rem 0;border-bottom:1px solid var(--sso-border)">
                  <label style="display:flex;align-items:center;gap:0.5rem;font-weight:600;font-size:0.875rem">
                    <input type="checkbox" data-app-chk="${a.slug}" ${curRole ? 'checked' : ''} ${target.role === 'super_admin' ? 'disabled' : ''}>
                    <span>${escapeHtml(a.name)}</span>
                  </label>
                  <select class="sso-select" style="max-width:190px;min-height:38px" data-app-role="${a.slug}" ${target.role === 'super_admin' ? 'disabled' : ''}>
                    ${a.available_roles.map((r) => `<option value="${r}" ${(curRole || a.default_role) === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
                  </select>
                </div>
              `;
            }).join('')}
            <div class="sso-modal-footer">
              <button type="button" class="ubtn ubtn--outline" id="accCancelBtn">Tutup</button>
              ${target.role !== 'super_admin' ? '<button type="submit" class="ubtn ubtn--primary">Simpan Hak Akses</button>' : ''}
            </div>
          </form>
        `
      );
      document.getElementById('accCancelBtn')?.addEventListener('click', closeModal);
      document.getElementById('accessMatrixForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const nextAccess = {};
        activeApps.forEach((a) => {
          const chk = modalBody.querySelector(`[data-app-chk="${a.slug}"]`);
          const sel = modalBody.querySelector(`[data-app-role="${a.slug}"]`);
          if (chk?.checked && sel) nextAccess[a.slug] = sel.value;
        });
        target.access = nextAccess;
        persist();
        closeModal();
        renderPortalShell();
        showToast(`Hak akses ${target.name} berhasil disimpan.`, 'success');
      });
    });
  });

  document.querySelectorAll('[data-del-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.delUser);
      state.users = state.users.filter((u) => u.id !== id);
      persist();
      renderPortalShell();
      showToast('User berhasil dihapus.', 'info');
    });
  });

  // Apps Tab handlers
  document.getElementById('dismissBannerBtn')?.addEventListener('click', () => {
    state.rotatedBanner = null;
    persist();
    renderPortalShell();
  });

  document.querySelectorAll('[data-rotate-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const app = state.apps.find((a) => a.slug === btn.dataset.rotateApp);
      if (!app) return;
      const secret = `skmp_live_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      state.rotatedBanner = { appName: app.name, secret };
      persist();
      renderPortalShell();
      showToast(`Client Secret ${app.name} berhasil dirotasi.`, 'success');
    });
  });

  document.querySelectorAll('[data-toggle-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const app = state.apps.find((a) => a.slug === btn.dataset.toggleStatus);
      if (!app) return;
      app.status = app.status === 'active' ? 'coming_soon' : 'active';
      persist();
      renderPortalShell();
      showToast(`Status ${app.name} diubah menjadi ${app.status === 'active' ? 'Aktif' : 'Segera Hadir'}.`, 'info');
    });
  });

  document.getElementById('addAppBtn')?.addEventListener('click', () => {
    openModal(
      'Tambah Aplikasi OAuth2 Baru',
      `
        <form id="newAppForm" novalidate>
          <div class="sso-field"><label for="naSlug">Slug Aplikasi *</label><input id="naSlug" class="sso-input" placeholder="misal: e-arsip" required></div>
          <div class="sso-field"><label for="naName">Nama Aplikasi *</label><input id="naName" class="sso-input" placeholder="Misal: E-Arsip Pusjar" required></div>
          <div class="sso-field"><label for="naDesc">Deskripsi *</label><input id="naDesc" class="sso-input" placeholder="Pengelolaan arsip surat dinas" required></div>
          <p id="naErr" style="color:var(--sso-red);font-size:0.8rem;font-weight:600;margin:0"></p>
          <div class="sso-modal-footer">
            <button type="button" class="ubtn ubtn--outline" id="naCancel">Batal</button>
            <button type="submit" class="ubtn ubtn--primary">Daftarkan Client OAuth2</button>
          </div>
        </form>
      `
    );
    document.getElementById('naCancel')?.addEventListener('click', closeModal);
    document.getElementById('newAppForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const slug = document.getElementById('naSlug').value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      const name = document.getElementById('naName').value.trim();
      const desc = document.getElementById('naDesc').value.trim();
      if (!slug || !name || !desc) {
        document.getElementById('naErr').textContent = 'Slug, nama aplikasi, dan deskripsi wajib diisi.';
        return;
      }
      state.apps.push({
        slug,
        name,
        shortIcon: name.slice(0, 2).toUpperCase(),
        description: desc,
        color: 'blue',
        status: 'active',
        default_role: 'user',
        super_admin_role: 'admin',
        available_roles: ['admin', 'user'],
        client_id: `9e4a1f02-6c1d-4d22-a811-${Date.now().toString().slice(-12)}`,
        login_url: `http://10.14.22.10:8010/${slug}/sso/login`,
        logout_url: `http://10.14.22.10:8010/${slug}/sso/logout`,
        demoHref: '',
      });
      persist();
      closeModal();
      renderPortalShell();
      showToast(`Aplikasi ${name} berhasil didaftarkan sebagai OAuth2 PKCE client.`, 'success');
    });
  });
}

function render() {
  if (state.authenticated) renderPortalShell();
  else renderLoginView();
}

function init() {
  initDemoTopbar({
    currentApp: 'sso-lan',
    appTitle: 'SSO LAN Pusjar SKMP',
    onReset: () => {
      clearDemoState(STORAGE_KEY);
      state = createInitialSsoState();
      userSearch = '';
      userRoleFilter = 'all';
      failedLoginCount = 0;
      render();
    },
  });

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  bindModalEscape(() => !modalBackdrop.hidden, closeModal);

  render();
}

init();
