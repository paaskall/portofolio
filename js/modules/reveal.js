let revealObserver = null;

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function observeReveals(root = document) {
  const targets = root.querySelectorAll('.reveal:not(.is-visible)');
  if (!targets.length) return;

  if (prefersReducedMotion() || !revealObserver) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  targets.forEach((el) => revealObserver.observe(el));
}

export function initImageLoadingFrames() {
  document.querySelectorAll('img[data-skeleton-frame]').forEach((img) => {
    const frame = img.closest('.img-frame-loading');
    if (!frame) return;

    const markLoaded = () => frame.classList.remove('img-frame-loading');
    if (img.complete && img.naturalWidth > 0) {
      markLoaded();
    } else {
      img.addEventListener('load', markLoaded, { once: true });
      img.addEventListener('error', markLoaded, { once: true });
    }
  });
}

export function initScrollReveal() {
  document.documentElement.classList.add('js-ready');

  if (!prefersReducedMotion() && typeof IntersectionObserver !== 'undefined') {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );
  }

  observeReveals(document);
  initImageLoadingFrames();
}
