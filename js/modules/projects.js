import { PROJECT_CATEGORIES, PROJECTS } from '../data/portfolio.js';
import { prefersReducedMotion } from './reveal.js';
import { buildProjectsSkeleton } from './skeleton.js';

function createEl(tag, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function createDemoLink(url, className, label, ariaLabel = '') {
  const link = createEl('a', className, label);
  link.href = url;
  if (ariaLabel) link.setAttribute('aria-label', ariaLabel);
  return link;
}

function buildStateBox({ title, description, isError = false, actionLabel = '', onAction = null }) {
  const box = createEl('div', `work-state${isError ? ' work-state--error' : ''}`);
  box.setAttribute('role', isError ? 'alert' : 'status');

  box.append(
    createEl('p', 'work-state-title', title),
    createEl('p', 'work-state-desc', description)
  );

  if (actionLabel && typeof onAction === 'function') {
    const button = createEl('button', 'btn btn--secondary', actionLabel);
    button.type = 'button';
    button.addEventListener('click', onAction);
    box.appendChild(button);
  }

  return box;
}

function buildFeaturedProject(project) {
  const article = createEl('article', 'featured-project');

  const mainCol = createEl('div');
  mainCol.append(
    createEl('p', 'featured-kicker', `${project.index} · Proyek Utama · ${project.categoryLabel}`),
    createEl('h3', 'featured-title', project.title),
    createEl('p', 'featured-desc', project.description)
  );

  if (project.demoUrl) {
    mainCol.appendChild(
      createDemoLink(
        project.demoUrl,
        'btn btn--primary',
        project.demoLabel || 'Buka Demo',
        `Buka demo interaktif untuk ${project.title}`
      )
    );
  }

  const specsCol = createEl('dl', 'featured-specs');
  (project.specs || []).forEach(({ key, value }) => {
    const row = createEl('div', 'spec-row');
    row.append(createEl('dt', 'spec-key', key), createEl('dd', 'spec-val', value));
    specsCol.appendChild(row);
  });

  article.append(mainCol, specsCol);
  return article;
}

function buildIndexRow(project, expandedIds, onToggle) {
  const isExpanded = expandedIds.has(project.id);
  const detailId = `detail-${project.id}`;

  const item = createEl('article', 'project-row');
  const head = createEl('div', 'project-row-head');

  const nameBlock = createEl('div');
  const titleEl = createEl('h3', 'project-name', project.title);
  const contextEl = createEl('span', 'project-context', project.context);
  nameBlock.append(titleEl, contextEl);

  const actions = createEl('div', 'project-row-actions');
  const detailBtn = createEl('button', 'row-btn', isExpanded ? 'Tutup Detail' : 'Lihat Detail');
  detailBtn.type = 'button';
  detailBtn.setAttribute('aria-expanded', String(isExpanded));
  detailBtn.setAttribute('aria-controls', detailId);
  detailBtn.addEventListener('click', () => onToggle(project.id));

  actions.appendChild(detailBtn);

  if (project.demoUrl) {
    const demoLink = createDemoLink(
      project.demoUrl,
      'row-btn row-btn--demo',
      project.demoLabel || 'Buka Demo',
      `Buka demo interaktif aplikasi ${project.title}`
    );
    actions.appendChild(demoLink);
  }

  head.append(
    createEl('span', 'project-num', project.index),
    nameBlock,
    createEl('span', 'project-stack', project.stack),
    actions
  );

  const detail = createEl('div', 'project-detail');
  detail.id = detailId;
  detail.hidden = !isExpanded;
  detail.append(
    createEl('p', '', project.description),
    createEl('p', 'project-detail-meta', `Kategori: ${project.categoryLabel}`)
  );

  item.append(head, detail);
  return item;
}

export function initProjects({ skeletonDelayMs = 300 } = {}) {
  const tabsRoot = document.getElementById('projectTabs');
  const searchInput = document.getElementById('projectSearch');
  const listRoot = document.getElementById('projectList');

  if (!tabsRoot || !listRoot) return;

  let activeCategory = 'all';
  let query = '';
  let loadingTimer = null;
  const expandedIds = new Set();

  const countByCategory = (categoryId) => {
    if (categoryId === 'all') return PROJECTS.length;
    return PROJECTS.filter((p) => p.category === categoryId).length;
  };

  const resetFilters = () => {
    activeCategory = 'all';
    query = '';
    if (searchInput) searchInput.value = '';
    renderTabs();
    renderListNow();
  };

  const renderListNow = () => {
    if (loadingTimer !== null) {
      clearTimeout(loadingTimer);
      loadingTimer = null;
    }

    try {
      if (!Array.isArray(PROJECTS)) {
        throw new Error('Data proyek tidak valid.');
      }

      const normalized = query.trim().toLowerCase();
      const filtered = PROJECTS.filter((project) => {
        const matchCategory =
          activeCategory === 'all' || project.category === activeCategory;
        if (!matchCategory) return false;
        if (!normalized) return true;

        const haystack = [
          project.title,
          project.context,
          project.stack,
          project.description,
          project.categoryLabel,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalized);
      });

      listRoot.setAttribute('aria-busy', 'false');

      if (filtered.length === 0) {
        listRoot.replaceChildren(
          buildStateBox({
            title: 'Proyek tidak ditemukan',
            description:
              'Belum ada proyek yang cocok dengan kata kunci tersebut. Coba ubah pencarian atau tampilkan semua proyek lagi.',
            actionLabel: 'Tampilkan semua proyek',
            onAction: resetFilters,
          })
        );
        return;
      }

      const fragment = document.createDocumentFragment();
      const featured = filtered.find((p) => p.featured);
      const indexItems = filtered.filter((p) => !p.featured);

      if (featured) {
        fragment.appendChild(buildFeaturedProject(featured));
      }

      if (indexItems.length > 0) {
        const indexWrap = createEl('div', 'project-index');
        indexItems.forEach((project) => {
          indexWrap.appendChild(
            buildIndexRow(project, expandedIds, (id) => {
              if (expandedIds.has(id)) {
                expandedIds.delete(id);
              } else {
                expandedIds.add(id);
              }
              renderListNow();
            })
          );
        });
        fragment.appendChild(indexWrap);
      }

      listRoot.replaceChildren(fragment);
    } catch {
      listRoot.setAttribute('aria-busy', 'false');
      listRoot.replaceChildren(
        buildStateBox({
          title: 'Gagal memuat arsip proyek',
          description: 'Terjadi kendala saat menyiapkan daftar proyek.',
          isError: true,
          actionLabel: 'Muat ulang',
          onAction: renderListNow,
        })
      );
    }
  };

  const renderWithSkeleton = (delayMs) => {
    if (loadingTimer !== null) {
      clearTimeout(loadingTimer);
      loadingTimer = null;
    }

    if (delayMs <= 0 || prefersReducedMotion()) {
      renderListNow();
      return;
    }

    const includeFeatured = activeCategory === 'all' || activeCategory === 'cv';
    const rowCount = activeCategory === 'cv' ? 0 : 5;

    listRoot.setAttribute('aria-busy', 'true');
    listRoot.replaceChildren(buildProjectsSkeleton({ includeFeatured, rowCount }));

    loadingTimer = setTimeout(() => {
      loadingTimer = null;
      renderListNow();
    }, delayMs);
  };

  const renderTabs = () => {
    const fragment = document.createDocumentFragment();
    PROJECT_CATEGORIES.forEach((cat) => {
      const btn = createEl(
        'button',
        'filter-tab',
        `${cat.label} (${countByCategory(cat.id)})`
      );
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(activeCategory === cat.id));
      btn.dataset.category = cat.id;

      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        renderTabs();
        renderWithSkeleton(skeletonDelayMs > 0 ? 180 : 0);
      });

      btn.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const tabs = [...tabsRoot.querySelectorAll('[role="tab"]')];
        const currentIndex = tabs.indexOf(btn);
        const dir = event.key === 'ArrowRight' ? 1 : -1;
        const nextTab = tabs[(currentIndex + dir + tabs.length) % tabs.length];
        if (nextTab) {
          nextTab.focus();
          nextTab.click();
        }
      });

      fragment.appendChild(btn);
    });
    tabsRoot.replaceChildren(fragment);
  };

  if (searchInput) {
    searchInput.addEventListener('input', (event) => {
      query = event.target.value;
      renderListNow();
    });
  }

  renderTabs();
  renderWithSkeleton(skeletonDelayMs);
}
