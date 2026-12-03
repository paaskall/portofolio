import {
  CAPABILITIES,
  SOCIAL_LINKS,
  TRACK_RECORD,
} from '../data/portfolio.js';
import { prefersReducedMotion } from './reveal.js';
import {
  buildCapabilitiesSkeleton,
  buildLedgerSkeleton,
} from './skeleton.js';

function createEl(tag, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function renderTrackRecord() {
  const container = document.getElementById('trackRecordList');
  if (!container) return;

  const fragment = document.createDocumentFragment();
  TRACK_RECORD.forEach(({ period, role, org, description }) => {
    const li = createEl('li', 'ledger-item');

    const body = createEl('div');
    body.append(
      createEl('h3', 'ledger-role', role),
      createEl('p', 'ledger-org', org),
      createEl('p', 'ledger-desc', description)
    );

    li.append(createEl('span', 'ledger-period', period), body);
    fragment.appendChild(li);
  });
  container.setAttribute('aria-busy', 'false');
  container.replaceChildren(fragment);
}

function renderCapabilities() {
  const container = document.getElementById('capabilitiesMatrix');
  if (!container) return;

  const fragment = document.createDocumentFragment();
  CAPABILITIES.forEach(({ index, title, description, tools }) => {
    const row = createEl('article', 'capability-row');
    row.append(
      createEl('span', 'capability-num', index),
      createEl('h3', 'capability-title', title),
      createEl('p', 'capability-desc', description),
      createEl('p', 'capability-tools', tools)
    );
    fragment.appendChild(row);
  });
  container.setAttribute('aria-busy', 'false');
  container.replaceChildren(fragment);
}

function renderContactChannels() {
  const container = document.getElementById('channelList');
  if (!container) return;

  const fragment = document.createDocumentFragment();
  SOCIAL_LINKS.forEach(({ name, handle, url }) => {
    const li = createEl('li', 'channel-item');
    const link = createEl('a', 'channel-link');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    link.append(
      createEl('span', 'channel-name', name),
      createEl('span', 'channel-handle', handle)
    );
    li.appendChild(link);
    fragment.appendChild(li);
  });
  container.replaceChildren(fragment);
}

export function renderStaticSections({ skeletonDelayMs = 240 } = {}) {
  renderContactChannels();

  const ledger = document.getElementById('trackRecordList');
  const caps = document.getElementById('capabilitiesMatrix');

  if (skeletonDelayMs <= 0 || prefersReducedMotion()) {
    renderTrackRecord();
    renderCapabilities();
    return;
  }

  if (ledger) {
    ledger.setAttribute('aria-busy', 'true');
    ledger.replaceChildren(buildLedgerSkeleton(TRACK_RECORD.length));
  }

  if (caps) {
    caps.setAttribute('aria-busy', 'true');
    caps.replaceChildren(buildCapabilitiesSkeleton(CAPABILITIES.length));
  }

  setTimeout(() => {
    renderTrackRecord();
    renderCapabilities();
  }, skeletonDelayMs);
}
