export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  const abs = Math.round(Math.abs(num));
  return `${sign}Rp${abs.toLocaleString('id-ID')}`;
}

export function formatCompactRupiah(amount) {
  const num = Number(amount) || 0;
  if (Math.abs(num) >= 1_000_000_000) {
    return `Rp${(num / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
  }
  if (Math.abs(num) >= 1_000_000) {
    return `Rp${(num / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} Jt`;
  }
  return formatRupiah(num);
}

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatDateId(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length !== 3) return String(isoDate);
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return String(isoDate);
  return `${day} ${MONTHS_ID[monthIdx]} ${year}`;
}

export function downloadCsv(filename, headers, rows) {
  const escapeCell = (cell) => {
    const text = String(cell ?? '').replace(/"/g, '""');
    return `"${text}"`;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function showToast(message, type = 'info') {
  let region = document.getElementById('demoToastRegion');
  if (!region) {
    region = document.createElement('div');
    region.id = 'demoToastRegion';
    region.className = 'demo-toast-region';
    region.setAttribute('aria-live', 'polite');
    document.body.appendChild(region);
  }

  const toast = document.createElement('div');
  toast.className = `demo-toast demo-toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const text = document.createElement('span');
  text.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'demo-toast-close';
  closeBtn.setAttribute('aria-label', 'Tutup notifikasi');
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', () => toast.remove());

  toast.append(text, closeBtn);
  region.appendChild(toast);

  window.setTimeout(() => {
    if (toast.isConnected) toast.remove();
  }, 4200);
}

export function initDemoTopbar({ currentApp, appTitle, onReset }) {
  const select = document.getElementById('demoSwitcherSelect');
  if (select) {
    select.value = currentApp;
    select.addEventListener('change', (event) => {
      const target = event.target.value;
      const map = {
        simoniq: '../simoniq/index.html',
        siperdi: '../siperdi/index.html',
        'sso-lan': '../sso-lan/index.html',
        sikap: '../sikap/index.html',
        'jagoan-terbang': '../jagoan-terbang/index.html',
      };
      if (map[target] && target !== currentApp) {
        window.location.href = map[target];
      }
    });
  }

  const resetBtn = document.getElementById('demoResetBtn');
  if (resetBtn && typeof onReset === 'function') {
    resetBtn.addEventListener('click', () => {
      onReset();
      showToast(`Data simulasi ${appTitle} telah dikembalikan ke kondisi awal.`, 'success');
    });
  }
}

export function loadDemoState(storageKey, fallbackFactory) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallbackFactory();
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallbackFactory();
  } catch {
    return fallbackFactory();
  }
}

export function saveDemoState(storageKey, state) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function clearDemoState(storageKey) {
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors
  }
}

export function bindModalEscape(isOpenFn, closeFn) {
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpenFn()) {
      closeFn();
    }
  });
}
