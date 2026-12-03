import { prefersReducedMotion } from './reveal.js';

const SECTION_IDS = ['karya', 'rekam-jejak', 'keahlian', 'kontak'];
const HEADER_OFFSET = 76;
const SCROLL_DURATION_MS = 520;

let activeScrollFrame = null;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function cancelActiveScroll() {
  if (activeScrollFrame !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(activeScrollFrame);
    activeScrollFrame = null;
  }
}

export function smoothScrollTo(targetY) {
  cancelActiveScroll();

  if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
    window.scrollTo({ top: targetY, behavior: 'auto' });
    return;
  }

  const startY = window.scrollY;
  const distance = targetY - startY;
  if (Math.abs(distance) < 2) {
    window.scrollTo({ top: targetY, behavior: 'auto' });
    return;
  }

  const startTime = performance.now();

  const step = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / SCROLL_DURATION_MS);
    const eased = easeInOutCubic(progress);
    window.scrollTo({ top: startY + distance * eased, behavior: 'auto' });

    if (progress < 1) {
      activeScrollFrame = requestAnimationFrame(step);
    } else {
      activeScrollFrame = null;
    }
  };

  activeScrollFrame = requestAnimationFrame(step);
}

function updateScrollProgress() {
  const bar = document.getElementById('scrollProgress');
  if (!bar) return;

  const doc = document.documentElement;
  const maxScroll = Math.max(0, (doc.scrollHeight || 0) - window.innerHeight);
  const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
  bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
}

function updateActiveNav() {
  const midpoint = window.scrollY + window.innerHeight * 0.35;
  let activeId = '';

  SECTION_IDS.forEach((id) => {
    const section = document.getElementById(id);
    if (section && section.offsetTop <= midpoint) {
      activeId = id;
    }
  });

  document.querySelectorAll('.nav-link, .mobile-nav-link').forEach((link) => {
    const targetId = link.getAttribute('href')?.replace('#', '') || '';
    const isMatch = Boolean(activeId) && targetId === activeId;
    link.classList.toggle('is-active', isMatch);
    if (isMatch) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

export function initNavigation() {
  const menuBtn = document.getElementById('menuToggle');
  const drawer = document.getElementById('mobileDrawer');
  const backToTopBtn = document.getElementById('backToTop');

  const setDrawerOpen = (isOpen) => {
    if (!menuBtn || !drawer) return;
    drawer.classList.toggle('is-open', isOpen);
    drawer.hidden = !isOpen;
    menuBtn.setAttribute('aria-expanded', String(isOpen));
    menuBtn.textContent = isOpen ? 'Tutup' : 'Menu';
  };

  if (menuBtn && drawer) {
    setDrawerOpen(false);

    menuBtn.addEventListener('click', () => {
      const next = menuBtn.getAttribute('aria-expanded') !== 'true';
      setDrawerOpen(next);
    });

    drawer.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !drawer.hidden) {
        setDrawerOpen(false);
        menuBtn.focus();
      }
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;

      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      const top =
        href === '#top' ? 0 : Math.max(0, target.offsetTop - HEADER_OFFSET);
      smoothScrollTo(top);
    });
  });

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      smoothScrollTo(0);
    });
  }

  const handleScroll = () => {
    updateActiveNav();
    updateScrollProgress();
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('wheel', cancelActiveScroll, { passive: true });
  window.addEventListener('touchstart', cancelActiveScroll, { passive: true });

  handleScroll();
}
