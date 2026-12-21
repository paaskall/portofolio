import {
  bindModalEscape,
  clearDemoState,
  downloadCsv,
  escapeHtml,
  formatRupiah,
  initDemoTopbar,
  loadDemoState,
  saveDemoState,
  showToast,
} from '../shared/demo-utils.js';
import { API_ENDPOINTS, createInitialJagoanState } from './data.js';

const STORAGE_KEY = 'demo_jagoan_terbang_v1';

let state = loadDemoState(STORAGE_KEY, createInitialJagoanState);
let playEndpoint = 'destinationAirline';
let playToken = state.user.token;
let playSource = 'Makassar';
let playDest = 'Jakarta';
let playAirline = '';
let lastResponse = null;
let docLang = 'curl';
let flightFilterSource = 'all';
let flightFilterDest = 'all';
let flightFilterAirline = 'all';

const mainEl = document.getElementById('jtMain');
const sidebarEl = document.getElementById('jtSidebar');
const sideFooterEl = document.getElementById('jtSideFooter');
const headerTitleEl = document.getElementById('jtHeaderTitle');
const mobileBtn = document.getElementById('jtMobileBtn');
const modalBackdrop = document.getElementById('jtModalBackdrop');
const modalTitle = document.getElementById('jtModalTitle');
const modalBody = document.getElementById('jtModalBody');
const modalClose = document.getElementById('jtModalClose');

function persist() {
  saveDemoState(STORAGE_KEY, state);
}

function generateToken() {
  const num = Math.floor(5 + Math.random() * 90);
  const rand = `${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${num}|${rand}`;
}

async function copyText(text, label = 'Teks') {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    }
    showToast(`${label} berhasil disalin ke clipboard.`, 'success');
  } catch {
    showToast(`Salin manual: ${text.slice(0, 48)}`, 'info');
  }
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

function setView(viewName) {
  state.activeView = viewName;
  sidebarEl.classList.remove('is-open');
  document.getElementById('jtDrawerBackdrop')?.classList.remove('is-open');
  mobileBtn.setAttribute('aria-expanded', 'false');
  persist();
  updateNavState();
  renderView();
}

function updateNavState() {
  const labels = {
    overview: 'Ringkasan & API Key',
    playground: 'API Playground (Live)',
    docs: 'Dokumentasi Endpoint',
    flights: 'Explorer Data Penerbangan',
    auth: 'Login / Daftar API Key',
  };
  headerTitleEl.textContent = labels[state.activeView] || 'JagoanTerbang';

  document.querySelectorAll('#jtNav [data-view]').forEach((btn) => {
    if (btn.dataset.view === state.activeView) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  sideFooterEl.innerHTML = `
    <strong style="display:block;color:var(--jt-text)">${escapeHtml(state.user.name)}</strong>
    <span>${escapeHtml(state.user.email)}</span>
  `;
}

function executeSimulatedApi() {
  const trimmedToken = (playToken || '').trim();
  const baseUrl = 'https://api.jagoanterbang.local';
  let url = `${baseUrl}/api/penerbangan`;
  if (playEndpoint === 'cities') url = `${baseUrl}/api/cities`;
  else if (playEndpoint === 'airlines') url = `${baseUrl}/api/airlines`;
  else if (playEndpoint === 'destinationAirline') {
    const qs = new URLSearchParams();
    if (playSource.trim()) qs.set('source', playSource.trim());
    if (playDest.trim()) qs.set('destination', playDest.trim());
    if (playAirline.trim()) qs.set('airline', playAirline.trim());
    url = `${baseUrl}/api/penerbangan/destinationAirline${qs.toString() ? `?${qs.toString()}` : ''}`;
  }

  // Laravel Sanctum auth:sanctum check
  if (!trimmedToken || trimmedToken !== state.user.token) {
    return {
      status: 401,
      statusText: '401 Unauthenticated',
      url,
      body: { message: 'Unauthenticated. Sertakan header Authorization: Bearer dengan API Key aktif.' },
    };
  }

  if (playEndpoint === 'penerbangan') {
    return {
      status: 200,
      statusText: '200 OK',
      url,
      body: { status: true, message: 'Flights found', data: state.flights },
    };
  }

  if (playEndpoint === 'cities') {
    return {
      status: 200,
      statusText: '200 OK',
      url,
      body: { status: true, message: 'Cities found', data: state.cities },
    };
  }

  if (playEndpoint === 'airlines') {
    return {
      status: 200,
      statusText: '200 OK',
      url,
      body: { status: true, message: 'Airlines found', data: state.airlines },
    };
  }

  // Exact validation matching PenerbanganController::getBySourceDestinationAndAirline
  const missing = [];
  if (!playSource.trim()) missing.push('source');
  if (!playDest.trim()) missing.push('destination');
  if (missing.length) {
    return {
      status: 400,
      statusText: '400 Bad Request',
      url,
      body: { status: false, message: `Missing required parameters: ${missing.join(', ')}` },
    };
  }

  const matched = state.flights.filter((f) => {
    const matchSource = f.source.toLowerCase() === playSource.trim().toLowerCase();
    const matchDest = f.destination.toLowerCase() === playDest.trim().toLowerCase();
    const matchAirline = !playAirline.trim() || f.Airline.toLowerCase() === playAirline.trim().toLowerCase();
    return matchSource && matchDest && matchAirline;
  });

  if (!matched.length) {
    return {
      status: 404,
      statusText: '404 Not Found',
      url,
      body: {
        status: false,
        message: `No flights found with source ${playSource.trim()}, destination ${playDest.trim()} and airline ${playAirline.trim() || 'any'}`,
      },
    };
  }

  return {
    status: 200,
    statusText: '200 OK',
    url,
    body: {
      status: true,
      message: `Flights found with source ${playSource.trim()}, destination ${playDest.trim()} and airline ${playAirline.trim() || 'any'}`,
      data: matched,
    },
  };
}

function buildSnippet(endpointPath, lang, tokenVal) {
  const full = `https://api.jagoanterbang.local${endpointPath}`;
  const tok = tokenVal || 'YOUR_API_KEY';
  if (lang === 'python') {
    return `import requests\n\nurl = "${full}"\nheaders = {\n    "Authorization": "Bearer ${tok}",\n    "Accept": "application/json"\n}\nresponse = requests.get(url, headers=headers)\nprint(response.json())`;
  }
  if (lang === 'js') {
    return `const res = await fetch("${full}", {\n  headers: {\n    "Authorization": "Bearer ${tok}",\n    "Accept": "application/json"\n  }\n});\nconst payload = await res.json();\nconsole.log(payload);`;
  }
  return `curl -X GET "${full}" \\\n  -H "Authorization: Bearer ${tok}" \\\n  -H "Accept: application/json"`;
}

function renderOverview() {
  const sampleJson = JSON.stringify(
    { status: true, message: 'Flights found', data: state.flights.slice(0, 2) },
    null,
    2
  );

  mainEl.innerHTML = `
    <section class="jt-hero">
      <div>
        <h1>JagoanTerbang API</h1>
        <p>Platform RESTful API penerbangan Indonesia untuk developer yang ingin membangun aplikasi pencarian jadwal, rute, kota, dan maskapai dengan autentikasi Laravel Sanctum.</p>
        <div class="jt-actions" style="margin-top:1.35rem">
          <button type="button" class="jbtn jbtn--white" id="ovPlaygroundBtn">Uji API di Playground</button>
          <button type="button" class="jbtn jbtn--outline" style="background:transparent;color:#fff;border-color:rgba(255,255,255,0.65)" id="ovDocsBtn">Lihat Dokumentasi</button>
        </div>
      </div>
      <div class="jt-hero-img-wrap">
        <img src="../assets/jagoanterbang-airplane.png" alt="Ilustrasi Pesawat JagoanTerbang API" width="2000" height="2000" class="jt-hero-img">
      </div>
    </section>

    <section class="jt-grid-3" aria-label="Keunggulan API">
      <article class="jt-feat-card">
        <span class="jt-feat-icon jt-feat-icon--blue" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
        </span>
        <h2 style="margin:0 0 0.4rem;font-size:1.05rem">Autentikasi Sanctum</h2>
        <p style="margin:0;font-size:0.875rem;color:#4b5563">Setiap endpoint dilindungi middleware <code>auth:sanctum</code> dengan Bearer Token personal.</p>
      </article>

      <article class="jt-feat-card jt-feat-card--indigo">
        <span class="jt-feat-icon jt-feat-icon--indigo" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/></svg>
        </span>
        <h2 style="margin:0 0 0.4rem;font-size:1.05rem">Integrasi JSON Standar</h2>
        <p style="margin:0;font-size:0.875rem;color:#4b5563">Format balasan JSON konsisten (<code>status</code>, <code>message</code>, <code>data</code>) untuk PHP, JavaScript, dan Python.</p>
      </article>

      <article class="jt-feat-card jt-feat-card--purple">
        <span class="jt-feat-icon jt-feat-icon--purple" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
        </span>
        <h2 style="margin:0 0 0.4rem;font-size:1.05rem">Data Terstruktur</h2>
        <p style="margin:0;font-size:0.875rem;color:#4b5563">Tersedia ${state.flights.length} jadwal penerbangan, ${state.cities.length} kota, dan ${state.airlines.length} maskapai dalam dataset simulasi.</p>
      </article>
    </section>

    <section class="jt-card" aria-labelledby="ovTokenHeading">
      <div class="jt-card-head">
        <h2 id="ovTokenHeading" class="jt-card-title">API Key Aktif (Laravel Sanctum Bearer Token)</h2>
        <span class="jt-badge jt-badge--get">Aktif · auth:sanctum</span>
      </div>
      <div class="jt-token-box">
        <code class="jt-token-code">${escapeHtml(state.user.token)}</code>
        <div class="jt-actions">
          <button type="button" class="jbtn jbtn--sm jbtn--primary" id="ovCopyToken">Salin Token</button>
          <button type="button" class="jbtn jbtn--sm jbtn--outline" id="ovRegenToken">Buat Token Baru</button>
        </div>
      </div>
    </section>

    <section class="jt-card" aria-labelledby="ovWelcomeHeading">
      <h2 id="ovWelcomeHeading" style="margin:0 0 0.65rem;font-size:1.35rem;font-weight:800;color:#1e293b">Selamat Datang di JagoanTerbang</h2>
      <p style="margin:0;color:#475569;font-size:0.95rem">Halo Developer! JagoanTerbang menyediakan RESTful API yang siap digunakan untuk membangun aplikasi berbasis data penerbangan, antara lain:</p>
      <ul class="jt-check-grid">
        <li><span style="color:#059669;font-weight:800">✓</span> Aplikasi pencarian penerbangan</li>
        <li><span style="color:#059669;font-weight:800">✓</span> Dashboard monitoring rute pesawat</li>
        <li><span style="color:#059669;font-weight:800">✓</span> Proyek pendidikan &amp; portofolio</li>
        <li><span style="color:#059669;font-weight:800">✓</span> Prototipe aplikasi travel</li>
        <li><span style="color:#059669;font-weight:800">✓</span> Website perbandingan harga tiket</li>
        <li><span style="color:#059669;font-weight:800">✓</span> Chatbot asisten perjalanan</li>
      </ul>

      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:1rem">
        <h3 style="margin:0 0 0.65rem;font-size:0.95rem;color:#1e293b">Contoh JSON Response (GET /api/penerbangan)</h3>
        <pre class="jt-pre" style="color:#4ade80">${escapeHtml(sampleJson)}</pre>
      </div>

      <div class="jt-cta-strip">
        <div>
          <strong style="display:block;font-size:1rem;color:#1e40af">Sudah Punya Ide Aplikasi?</strong>
          <span style="font-size:0.86rem;color:#1d4ed8">Buat akun developer simulasi atau uji langsung endpoint di API Playground.</span>
        </div>
        <button type="button" class="jbtn jbtn--primary" id="ovAuthBtn">Daftar / Terbitkan API Key</button>
      </div>
    </section>

    <section class="jt-card" aria-labelledby="ovEndpointsHeading">
      <div class="jt-card-head">
        <h2 id="ovEndpointsHeading" class="jt-card-title">Katalog Endpoint Tersedia (${API_ENDPOINTS.length})</h2>
      </div>
      <div class="jt-table-wrap">
        <table class="jt-table">
          <thead><tr><th>Method</th><th>Endpoint</th><th>Deskripsi</th><th>Aksi</th></tr></thead>
          <tbody>
            ${API_ENDPOINTS.map((ep) => `
              <tr>
                <td><span class="jt-badge jt-badge--get">${ep.method}</span></td>
                <td><code>${escapeHtml(ep.path)}</code></td>
                <td>${escapeHtml(ep.desc)}</td>
                <td><button type="button" class="jbtn jbtn--sm jbtn--outline" data-try-ep="${ep.id}">Uji di Playground</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById('ovPlaygroundBtn').addEventListener('click', () => setView('playground'));
  document.getElementById('ovDocsBtn').addEventListener('click', () => setView('docs'));
  document.getElementById('ovAuthBtn').addEventListener('click', () => setView('auth'));
  document.getElementById('ovCopyToken').addEventListener('click', () => copyText(state.user.token, 'API Key'));
  document.getElementById('ovRegenToken').addEventListener('click', () => {
    state.user.token = generateToken();
    playToken = state.user.token;
    persist();
    renderOverview();
    showToast('Token Sanctum baru berhasil diterbitkan dan disinkronkan ke Playground.', 'success');
  });

  mainEl.querySelectorAll('[data-try-ep]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playEndpoint = btn.dataset.tryEp;
      playToken = state.user.token;
      lastResponse = executeSimulatedApi();
      setView('playground');
    });
  });
}

function renderPlayground() {
  if (!lastResponse) {
    lastResponse = executeSimulatedApi();
  }
  const badgeClass = lastResponse.status === 200
    ? 'jt-badge--get'
    : lastResponse.status === 400
      ? 'jt-badge--warn'
      : 'jt-badge--err';

  const curlCmd = buildSnippet(
    lastResponse.url.replace('https://api.jagoanterbang.local', ''),
    'curl',
    playToken
  );

  mainEl.innerHTML = `
    <h1 style="margin:0 0 0.35rem;font-size:1.45rem">Interactive REST API Playground</h1>
    <p style="margin:0 0 1.25rem;font-size:0.88rem;color:var(--jt-sub)">Kirim permintaan simulasi ke controller Laravel JagoanTerbang, termasuk uji autentikasi Sanctum (401), validasi parameter wajib (400), dan respons JSON (200 / 404).</p>

    <div class="jt-grid-2">
      <section class="jt-card" style="margin-bottom:0">
        <div class="jt-card-head"><h2 class="jt-card-title">Konfigurasi Request</h2></div>
        <form id="pgForm" novalidate>
          <div class="jt-field">
            <label for="pgEndpointSel">Endpoint</label>
            <select id="pgEndpointSel" class="jt-select">
              ${API_ENDPOINTS.map((ep) => `<option value="${ep.id}" ${playEndpoint === ep.id ? 'selected' : ''}>${ep.method} ${escapeHtml(ep.path)}</option>`).join('')}
            </select>
          </div>

          <div class="jt-field">
            <label for="pgTokenInput">Header Authorization: Bearer</label>
            <input id="pgTokenInput" class="jt-input" value="${escapeHtml(playToken)}" placeholder="Masukkan Sanctum Bearer Token...">
          </div>

          <div class="jt-actions" style="margin-bottom:0.95rem">
            <button type="button" class="jbtn jbtn--sm jbtn--outline" id="pgUseValidToken">Pakai Token Aktif</button>
            <button type="button" class="jbtn jbtn--sm jbtn--outline" id="pgClearToken">Kosongkan Token (Uji 401)</button>
          </div>

          ${playEndpoint === 'destinationAirline' ? `
            <div class="jt-field">
              <label for="pgSourceInput">Query: source (wajib)</label>
              <input id="pgSourceInput" class="jt-input" value="${escapeHtml(playSource)}" placeholder="Contoh: Makassar (kosongkan untuk uji 400)">
            </div>
            <div class="jt-field">
              <label for="pgDestInput">Query: destination (wajib)</label>
              <input id="pgDestInput" class="jt-input" value="${escapeHtml(playDest)}" placeholder="Contoh: Jakarta">
            </div>
            <div class="jt-field">
              <label for="pgAirlineSel">Query: airline (opsional)</label>
              <select id="pgAirlineSel" class="jt-select">
                <option value="">Semua Maskapai</option>
                ${state.airlines.map((a) => `<option value="${escapeHtml(a.airline)}" ${playAirline === a.airline ? 'selected' : ''}>${escapeHtml(a.airline)}</option>`).join('')}
              </select>
            </div>
          ` : ''}

          <button type="submit" class="jbtn jbtn--primary" style="width:100%">Kirim Request (GET)</button>
        </form>

        <div style="margin-top:1.15rem">
          <div class="jt-card-head" style="margin-bottom:0.5rem">
            <strong style="font-size:0.82rem;color:var(--jt-sub)">Perintah cURL</strong>
            <button type="button" class="jbtn jbtn--sm jbtn--outline" id="pgCopyCurl">Salin cURL</button>
          </div>
          <pre class="jt-pre">${escapeHtml(curlCmd)}</pre>
        </div>
      </section>

      <section class="jt-card" style="margin-bottom:0">
        <div class="jt-card-head">
          <h2 class="jt-card-title">Respons JSON</h2>
          <div class="jt-actions">
            <span class="jt-badge ${badgeClass}">${escapeHtml(lastResponse.statusText)}</span>
            <button type="button" class="jbtn jbtn--sm jbtn--outline" id="pgCopyJson">Salin JSON</button>
          </div>
        </div>
        <p style="margin:0 0 0.7rem;font-size:0.8rem;color:var(--jt-sub);word-break:break-all"><code>GET ${escapeHtml(lastResponse.url)}</code></p>
        <pre class="jt-pre">${escapeHtml(JSON.stringify(lastResponse.body, null, 2))}</pre>
      </section>
    </div>
  `;

  document.getElementById('pgEndpointSel').addEventListener('change', (e) => {
    playEndpoint = e.target.value;
    lastResponse = executeSimulatedApi();
    renderPlayground();
  });

  document.getElementById('pgUseValidToken').addEventListener('click', () => {
    playToken = state.user.token;
    lastResponse = executeSimulatedApi();
    renderPlayground();
  });

  document.getElementById('pgClearToken').addEventListener('click', () => {
    playToken = '';
    lastResponse = executeSimulatedApi();
    renderPlayground();
    showToast('Token dikosongkan: API mengembalikan 401 Unauthenticated.', 'warning');
  });

  document.getElementById('pgForm').addEventListener('submit', (e) => {
    e.preventDefault();
    playToken = document.getElementById('pgTokenInput').value;
    if (playEndpoint === 'destinationAirline') {
      playSource = document.getElementById('pgSourceInput').value;
      playDest = document.getElementById('pgDestInput').value;
      playAirline = document.getElementById('pgAirlineSel').value;
    }
    lastResponse = executeSimulatedApi();
    renderPlayground();
  });

  document.getElementById('pgCopyCurl').addEventListener('click', () => copyText(curlCmd, 'Perintah cURL'));
  document.getElementById('pgCopyJson').addEventListener('click', () => copyText(JSON.stringify(lastResponse.body, null, 2), 'Respons JSON'));
}

function renderDocs() {
  mainEl.innerHTML = `
    <h1 style="margin:0 0 0.35rem;font-size:1.45rem">Dokumentasi Endpoint API</h1>
    <p style="margin:0 0 1.25rem;font-size:0.88rem;color:var(--jt-sub)">Referensi endpoint, header wajib Laravel Sanctum, parameter query, dan contoh integrasi dalam cURL, JavaScript, dan Python.</p>

    <section class="jt-card">
      <div class="jt-card-head">
        <h2 class="jt-card-title">Pilih Bahasa Contoh Kode</h2>
        <div class="jt-tabs" role="tablist" aria-label="Bahasa contoh kode">
          <button type="button" class="jt-tab" role="tab" data-doc-lang="curl" aria-selected="${docLang === 'curl'}">cURL</button>
          <button type="button" class="jt-tab" role="tab" data-doc-lang="js" aria-selected="${docLang === 'js'}">JavaScript</button>
          <button type="button" class="jt-tab" role="tab" data-doc-lang="python" aria-selected="${docLang === 'python'}">Python</button>
        </div>
      </div>
      <p style="margin:0;font-size:0.85rem;color:var(--jt-sub)">Setiap request wajib menyertakan <code>Authorization: Bearer YOUR_API_KEY</code> dan <code>Accept: application/json</code>.</p>
    </section>

    ${API_ENDPOINTS.map((ep) => {
      const samplePath = ep.id === 'destinationAirline'
        ? `${ep.path}?source=Makassar&destination=Jakarta&airline=Garuda+Indonesia`
        : ep.path;
      const codeText = buildSnippet(samplePath, docLang, state.user.token);
      return `
        <article class="jt-card">
          <div class="jt-card-head">
            <div>
              <div class="jt-actions" style="margin-bottom:0.25rem">
                <span class="jt-badge jt-badge--get">${ep.method}</span>
                <code style="font-weight:700;color:var(--jt-blue-dark)">${escapeHtml(ep.path)}</code>
              </div>
              <h2 class="jt-card-title">${escapeHtml(ep.title)}</h2>
            </div>
            <div class="jt-actions">
              <button type="button" class="jbtn jbtn--sm jbtn--outline" data-copy-path="${escapeHtml(ep.path)}">Salin URL</button>
              <button type="button" class="jbtn jbtn--sm jbtn--primary" data-doc-try="${ep.id}">Coba di Playground</button>
            </div>
          </div>
          <p style="margin:0 0 0.85rem;font-size:0.875rem;color:var(--jt-sub)">${escapeHtml(ep.desc)}</p>

          ${ep.params.length ? `
            <div class="jt-table-wrap" style="margin-bottom:0.9rem">
              <table class="jt-table">
                <thead><tr><th>Parameter</th><th>Tipe</th><th>Sifat</th><th>Keterangan</th></tr></thead>
                <tbody>
                  ${ep.params.map((p) => `
                    <tr>
                      <td><code>${escapeHtml(p.name)}</code></td>
                      <td>${escapeHtml(p.type)}</td>
                      <td><span class="jt-badge ${p.required ? 'jt-badge--warn' : 'jt-badge--blue'}">${p.required ? 'Wajib' : 'Opsional'}</span></td>
                      <td>${escapeHtml(p.desc)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}

          <pre class="jt-pre">${escapeHtml(codeText)}</pre>
        </article>
      `;
    }).join('')}
  `;

  mainEl.querySelectorAll('[data-doc-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      docLang = btn.dataset.docLang;
      renderDocs();
    });
  });

  mainEl.querySelectorAll('[data-copy-path]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copyPath, 'Endpoint URL'));
  });

  mainEl.querySelectorAll('[data-doc-try]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playEndpoint = btn.dataset.docTry;
      playToken = state.user.token;
      lastResponse = executeSimulatedApi();
      setView('playground');
    });
  });
}

function renderFlights() {
  const filtered = state.flights.filter((f) => {
    if (flightFilterSource !== 'all' && f.source !== flightFilterSource) return false;
    if (flightFilterDest !== 'all' && f.destination !== flightFilterDest) return false;
    if (flightFilterAirline !== 'all' && f.Airline !== flightFilterAirline) return false;
    return true;
  });

  mainEl.innerHTML = `
    <div class="jt-card-head" style="margin-bottom:1.15rem">
      <div>
        <h1 style="margin:0;font-size:1.45rem">Explorer Data Penerbangan</h1>
        <p style="margin:0.2rem 0 0;font-size:0.875rem;color:var(--jt-sub)">Data yang ditambahkan di sini langsung tersedia saat Anda memanggil <code>GET /api/penerbangan</code> di Playground.</p>
      </div>
      <div class="jt-actions">
        <button type="button" class="jbtn jbtn--primary" id="addFlightBtn">+ Tambah Jadwal</button>
        <button type="button" class="jbtn jbtn--ok" id="exportFlightsBtn">Export CSV</button>
      </div>
    </div>

    <section class="jt-card">
      <div class="jt-grid-3" style="margin-bottom:1rem">
        <div class="jt-field" style="margin-bottom:0">
          <label for="flSourceSel">Kota Asal</label>
          <select id="flSourceSel" class="jt-select">
            <option value="all">Semua Kota Asal</option>
            ${state.cities.map((c) => `<option value="${escapeHtml(c.city)}" ${flightFilterSource === c.city ? 'selected' : ''}>${escapeHtml(c.city)} (${escapeHtml(c.kode)})</option>`).join('')}
          </select>
        </div>
        <div class="jt-field" style="margin-bottom:0">
          <label for="flDestSel">Kota Tujuan</label>
          <select id="flDestSel" class="jt-select">
            <option value="all">Semua Kota Tujuan</option>
            ${state.cities.map((c) => `<option value="${escapeHtml(c.city)}" ${flightFilterDest === c.city ? 'selected' : ''}>${escapeHtml(c.city)} (${escapeHtml(c.kode)})</option>`).join('')}
          </select>
        </div>
        <div class="jt-field" style="margin-bottom:0">
          <label for="flAirlineSel">Maskapai</label>
          <select id="flAirlineSel" class="jt-select">
            <option value="all">Semua Maskapai</option>
            ${state.airlines.map((a) => `<option value="${escapeHtml(a.airline)}" ${flightFilterAirline === a.airline ? 'selected' : ''}>${escapeHtml(a.airline)}</option>`).join('')}
          </select>
        </div>
      </div>

      ${filtered.length ? `
        <div class="jt-table-wrap">
          <table class="jt-table">
            <thead><tr><th>No. Penerbangan</th><th>Maskapai</th><th>Rute</th><th>Tanggal</th><th>Berangkat / Tiba</th><th>Transit</th><th>Harga</th></tr></thead>
            <tbody class="tabular-nums">
              ${filtered.map((f) => `
                <tr>
                  <td><strong>${escapeHtml(f.flight_number)}</strong></td>
                  <td>${escapeHtml(f.Airline)}</td>
                  <td><strong>${escapeHtml(f.source)}</strong> ke <strong>${escapeHtml(f.destination)}</strong></td>
                  <td>${escapeHtml(f.Date_of_Journey)}</td>
                  <td>${escapeHtml(f.dep_time.slice(0, 5))} - ${escapeHtml(f.Arrival_time.slice(0, 5))}</td>
                  <td><span class="jt-badge ${f.Transit === 'Langsung' ? 'jt-badge--get' : 'jt-badge--warn'}">${escapeHtml(f.Transit)}</span></td>
                  <td><strong>${formatRupiah(f.price)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="jt-empty" role="status">
          <h3 style="margin:0 0 0.35rem">Tidak ada jadwal penerbangan yang cocok</h3>
          <p style="margin:0 0 1rem;font-size:0.875rem;color:var(--jt-sub)">Reset filter atau tambahkan jadwal baru untuk rute ini.</p>
          <button type="button" class="jbtn jbtn--primary" id="flResetBtn">Reset Filter</button>
        </div>
      `}
    </section>
  `;

  document.getElementById('flSourceSel').addEventListener('change', (e) => {
    flightFilterSource = e.target.value;
    renderFlights();
  });
  document.getElementById('flDestSel').addEventListener('change', (e) => {
    flightFilterDest = e.target.value;
    renderFlights();
  });
  document.getElementById('flAirlineSel').addEventListener('change', (e) => {
    flightFilterAirline = e.target.value;
    renderFlights();
  });
  document.getElementById('flResetBtn')?.addEventListener('click', () => {
    flightFilterSource = 'all';
    flightFilterDest = 'all';
    flightFilterAirline = 'all';
    renderFlights();
  });
  document.getElementById('exportFlightsBtn').addEventListener('click', () => {
    downloadCsv(
      'jagoanterbang-flights.csv',
      ['ID', 'Flight Number', 'Airline', 'Source', 'Destination', 'Date', 'Departure', 'Arrival', 'Transit', 'Price'],
      filtered.map((f) => [f.id, f.flight_number, f.Airline, f.source, f.destination, f.Date_of_Journey, f.dep_time, f.Arrival_time, f.Transit, f.price])
    );
    showToast('Data penerbangan berhasil diekspor ke CSV.', 'success');
  });

  document.getElementById('addFlightBtn').addEventListener('click', () => {
    openModal(
      'Tambah Jadwal Penerbangan Baru',
      `
        <form id="newFlightForm" novalidate>
          <div class="jt-grid-2" style="margin-bottom:0">
            <div class="jt-field">
              <label for="nfSource">Kota Asal</label>
              <select id="nfSource" class="jt-select">${state.cities.map((c) => `<option value="${escapeHtml(c.city)}">${escapeHtml(c.city)}</option>`).join('')}</select>
            </div>
            <div class="jt-field">
              <label for="nfDest">Kota Tujuan</label>
              <select id="nfDest" class="jt-select">${state.cities.map((c, i) => `<option value="${escapeHtml(c.city)}" ${i === 1 ? 'selected' : ''}>${escapeHtml(c.city)}</option>`).join('')}</select>
            </div>
            <div class="jt-field">
              <label for="nfAirline">Maskapai</label>
              <select id="nfAirline" class="jt-select">${state.airlines.map((a) => `<option value="${escapeHtml(a.airline)}">${escapeHtml(a.airline)}</option>`).join('')}</select>
            </div>
            <div class="jt-field">
              <label for="nfNumber">Kode Penerbangan *</label>
              <input id="nfNumber" class="jt-input" value="GA-619" required>
            </div>
            <div class="jt-field">
              <label for="nfDate">Tanggal</label>
              <input id="nfDate" type="date" class="jt-input" value="2026-12-26">
            </div>
            <div class="jt-field">
              <label for="nfPrice">Harga Tiket (Rp)</label>
              <input id="nfPrice" type="number" min="100000" step="25000" class="jt-input tabular-nums" value="1250000">
            </div>
          </div>
          <p id="nfErr" style="color:var(--jt-err);font-size:0.8rem;font-weight:600;margin:0"></p>
          <div class="jt-modal-footer">
            <button type="button" class="jbtn jbtn--outline" id="nfCancel">Batal</button>
            <button type="submit" class="jbtn jbtn--primary">Simpan Jadwal</button>
          </div>
        </form>
      `
    );
    document.getElementById('nfCancel')?.addEventListener('click', closeModal);
    document.getElementById('newFlightForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const source = document.getElementById('nfSource').value;
      const dest = document.getElementById('nfDest').value;
      const num = document.getElementById('nfNumber').value.trim();
      if (source === dest) {
        document.getElementById('nfErr').textContent = 'Kota asal dan kota tujuan tidak boleh sama.';
        return;
      }
      if (!num) {
        document.getElementById('nfErr').textContent = 'Kode penerbangan wajib diisi.';
        return;
      }
      const nextId = Math.max(0, ...state.flights.map((f) => f.id)) + 1;
      state.flights.push({
        id: nextId,
        Date_of_Journey: document.getElementById('nfDate').value || '2026-12-26',
        source,
        destination: dest,
        Transit: 'Langsung',
        dep_time: '10:00:00',
        Arrival_time: '11:45:00',
        Airline: document.getElementById('nfAirline').value,
        flight_number: num,
        price: Number(document.getElementById('nfPrice').value) || 1000000,
      });
      persist();
      closeModal();
      renderFlights();
      showToast(`Jadwal ${num} (${source} ke ${dest}) ditambahkan dan siap diakses via API.`, 'success');
    });
  });
}

function renderAuthView() {
  mainEl.innerHTML = `
    <h1 style="margin:0 0 0.35rem;font-size:1.45rem">Registrasi &amp; Penerbitan Sanctum API Key</h1>
    <p style="margin:0 0 1.25rem;font-size:0.88rem;color:var(--jt-sub)">Simulasi alur <code>POST /register</code> dan <code>POST /login</code> pada JagoanTerbang untuk menerbitkan token personal <code>createToken('penerbangan')</code>.</p>

    <div class="jt-grid-2">
      <section class="jt-card" style="margin-bottom:0">
        <div class="jt-card-head"><h2 class="jt-card-title">Daftar / Masuk Akun Developer</h2></div>
        <form id="jtAuthForm" novalidate>
          <div class="jt-field">
            <label for="authName">Nama Developer *</label>
            <input id="authName" class="jt-input" value="${escapeHtml(state.user.name)}" required>
          </div>
          <div class="jt-field">
            <label for="authEmail">Email *</label>
            <input id="authEmail" type="email" class="jt-input" value="${escapeHtml(state.user.email)}" required>
          </div>
          <div class="jt-field">
            <label for="authPass">Password (min. 8 karakter) *</label>
            <input id="authPass" type="password" class="jt-input" placeholder="Minimal 8 karakter" value="secret1234" required>
          </div>
          <p id="authErr" style="color:var(--jt-err);font-size:0.8rem;font-weight:600;margin:0 0 0.75rem" aria-live="polite"></p>
          <button type="submit" class="jbtn jbtn--primary">Terbitkan API Key Baru</button>
        </form>
      </section>

      <section class="jt-card" style="margin-bottom:0">
        <div class="jt-card-head"><h2 class="jt-card-title">Token Aktif Saat Ini</h2></div>
        <p style="margin:0 0 0.75rem;font-size:0.875rem;color:var(--jt-sub)">Gunakan token berikut pada header <code>Authorization: Bearer</code> di API Playground.</p>
        <div class="jt-token-box" style="margin-bottom:1rem">
          <code class="jt-token-code">${escapeHtml(state.user.token)}</code>
        </div>
        <div class="jt-actions">
          <button type="button" class="jbtn jbtn--sm jbtn--primary" id="authCopyBtn">Salin API Key</button>
          <button type="button" class="jbtn jbtn--sm jbtn--outline" id="authGoPlayBtn">Gunakan di Playground</button>
        </div>
      </section>
    </div>
  `;

  document.getElementById('authCopyBtn').addEventListener('click', () => copyText(state.user.token, 'API Key'));
  document.getElementById('authGoPlayBtn').addEventListener('click', () => {
    playToken = state.user.token;
    lastResponse = executeSimulatedApi();
    setView('playground');
  });

  document.getElementById('jtAuthForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('authName').value.trim();
    const email = document.getElementById('authEmail').value.trim();
    const pass = document.getElementById('authPass').value;
    if (!name || !email || pass.length < 8) {
      document.getElementById('authErr').textContent = 'Nama, email, dan password minimal 8 karakter wajib diisi.';
      return;
    }
    state.user = { name, email, token: generateToken() };
    playToken = state.user.token;
    persist();
    updateNavState();
    renderAuthView();
    showToast(`API Key baru diterbitkan untuk ${name}.`, 'success');
  });
}

function renderView() {
  if (state.activeView === 'overview') renderOverview();
  else if (state.activeView === 'playground') renderPlayground();
  else if (state.activeView === 'docs') renderDocs();
  else if (state.activeView === 'flights') renderFlights();
  else if (state.activeView === 'auth') renderAuthView();
}

function init() {
  initDemoTopbar({
    currentApp: 'jagoan-terbang',
    appTitle: 'JagoanTerbang',
    onReset: () => {
      clearDemoState(STORAGE_KEY);
      state = createInitialJagoanState();
      playToken = state.user.token;
      lastResponse = null;
      updateNavState();
      renderView();
    },
  });

  document.querySelectorAll('#jtNav [data-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  document.getElementById('jtQuickCopyTokenBtn').addEventListener('click', () => copyText(state.user.token, 'API Key'));
  document.getElementById('jtQuickPlayBtn').addEventListener('click', () => {
    playToken = state.user.token;
    lastResponse = executeSimulatedApi();
    setView('playground');
  });

  const jtBackdrop = document.getElementById('jtDrawerBackdrop');
  const closeJtDrawer = () => {
    sidebarEl.classList.remove('is-open');
    jtBackdrop?.classList.remove('is-open');
    mobileBtn.setAttribute('aria-expanded', 'false');
  };

  mobileBtn.addEventListener('click', () => {
    const isOpen = sidebarEl.classList.toggle('is-open');
    jtBackdrop?.classList.toggle('is-open', isOpen);
    mobileBtn.setAttribute('aria-expanded', String(isOpen));
  });
  document.getElementById('jtCloseSidebarBtn')?.addEventListener('click', closeJtDrawer);
  jtBackdrop?.addEventListener('click', closeJtDrawer);

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  bindModalEscape(() => !modalBackdrop.hidden, closeModal);

  updateNavState();
  renderView();
}

init();
