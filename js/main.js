import { CONTACT_CONFIG } from './data/portfolio.js';
import { initTheme } from './modules/theme.js';
import { initNavigation } from './modules/navigation.js';
import { initScrollReveal } from './modules/reveal.js';
import { initProjects } from './modules/projects.js';
import { renderStaticSections } from './modules/render.js';
import { initContactForm } from './modules/contact.js';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNavigation();
  initScrollReveal();
  initProjects();
  renderStaticSections();
  initContactForm(CONTACT_CONFIG);
});
