function createEl(tag, className = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

export function buildProjectsSkeleton({ includeFeatured = true, rowCount = 4 } = {}) {
  const wrapper = createEl('div');
  wrapper.setAttribute('role', 'status');
  wrapper.setAttribute('aria-label', 'Memuat daftar proyek');

  if (includeFeatured) {
    const featured = createEl('div', 'skeleton-featured');
    const left = createEl('div', 'skeleton-stack');
    left.append(
      createEl('div', 'skeleton-line skeleton-line--sm'),
      createEl('div', 'skeleton-line skeleton-line--lg'),
      createEl('div', 'skeleton-line skeleton-line--full'),
      createEl('div', 'skeleton-line skeleton-line--md'),
      createEl('div', 'skeleton-block skeleton-btn')
    );

    const right = createEl('div', 'skeleton-specs');
    for (let i = 0; i < 4; i += 1) {
      const specRow = createEl('div', 'skeleton-spec-row');
      specRow.append(
        createEl('div', 'skeleton-line skeleton-line--md'),
        createEl('div', 'skeleton-line skeleton-line--full')
      );
      right.appendChild(specRow);
    }

    featured.append(left, right);
    wrapper.appendChild(featured);
  }

  if (rowCount > 0) {
    const index = createEl('div', 'skeleton-index');
    for (let i = 0; i < rowCount; i += 1) {
      const row = createEl('div', 'skeleton-row');
      const titleStack = createEl('div', 'skeleton-stack');
      titleStack.append(
        createEl('div', 'skeleton-line skeleton-line--md'),
        createEl('div', 'skeleton-line skeleton-line--sm')
      );
      row.append(
        createEl('div', 'skeleton-line skeleton-line--sm'),
        titleStack,
        createEl('div', 'skeleton-line skeleton-line--md'),
        createEl('div', 'skeleton-line skeleton-line--full')
      );
      index.appendChild(row);
    }
    wrapper.appendChild(index);
  }

  return wrapper;
}

export function buildLedgerSkeleton(count = 3) {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i += 1) {
    const li = createEl('li', 'skeleton-ledger-item');
    li.setAttribute('aria-hidden', 'true');
    const body = createEl('div', 'skeleton-stack');
    body.append(
      createEl('div', 'skeleton-line skeleton-line--md'),
      createEl('div', 'skeleton-line skeleton-line--sm'),
      createEl('div', 'skeleton-line skeleton-line--full')
    );
    li.append(createEl('div', 'skeleton-line skeleton-line--md'), body);
    fragment.appendChild(li);
  }
  return fragment;
}

export function buildCapabilitiesSkeleton(count = 3) {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i += 1) {
    const row = createEl('div', 'skeleton-cap-row');
    row.setAttribute('aria-hidden', 'true');
    const desc = createEl('div', 'skeleton-stack');
    desc.append(
      createEl('div', 'skeleton-line skeleton-line--full'),
      createEl('div', 'skeleton-line skeleton-line--md')
    );
    row.append(
      createEl('div', 'skeleton-line skeleton-line--sm'),
      createEl('div', 'skeleton-line skeleton-line--md'),
      desc,
      createEl('div', 'skeleton-line skeleton-line--md')
    );
    fragment.appendChild(row);
  }
  return fragment;
}
