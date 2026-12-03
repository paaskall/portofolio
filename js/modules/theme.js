const STORAGE_KEY = 'theme';

function getStoredTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : 'light';
  } catch {
    return 'light';
  }
}

function storeTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage failures in restricted browsing modes
  }
}

export function initTheme() {
  const root = document.documentElement;
  const button = document.getElementById('themeToggle');

  const applyTheme = (theme) => {
    const isDark = theme === 'dark';
    root.setAttribute('data-theme', theme);

    if (button) {
      button.setAttribute('aria-pressed', String(isDark));
      button.setAttribute(
        'aria-label',
        isDark
          ? 'Mode gelap aktif, klik untuk pindah ke mode terang'
          : 'Mode terang aktif, klik untuk pindah ke mode gelap'
      );
    }
  };

  applyTheme(getStoredTheme());

  if (!button) return;

  button.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    storeTheme(next);
  });
}
