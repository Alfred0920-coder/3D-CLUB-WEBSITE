/**
 * Fixed Navigation, Active Section Tracking, Mobile Menu, and Theme Switcher.
 * Exports init({ lenis, reduce, fine }) and tick(scrollY, vh).
 */

const THEMES = [
  { id: 'teal', label: 'Teal' },
  { id: 'indigo', label: 'Indigo' },
  { id: 'ember', label: 'Ember' }
];
const STORAGE_KEY = '3dclub-theme';
const SECTION_IDS = ['about', 'domains', 'events', 'team', 'join'];

let navEl = null;
let barEl = null;
let linksEl = null;
let menuBtn = null;
let themeBtn = null;
let themeLabelEl = null;
let navLinks = [];
let sections = [];
let themeIdx = 0;

function readSavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const idx = THEMES.findIndex((t) => t.id === saved);
    return idx >= 0 ? idx : 0;
  } catch {
    return 0;
  }
}

function applyTheme(idx, persist = true) {
  themeIdx = ((idx % THEMES.length) + THEMES.length) % THEMES.length;
  const theme = THEMES[themeIdx];
  const root = document.documentElement;

  if (theme.id === 'teal') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme.id);
  }

  if (themeLabelEl) {
    themeLabelEl.textContent = theme.label;
  }
  if (themeBtn) {
    const next = THEMES[(themeIdx + 1) % THEMES.length];
    themeBtn.setAttribute('aria-label', `Theme: ${theme.label}. Switch to ${next.label}`);
    themeBtn.setAttribute('title', `Theme: ${theme.label} (click for ${next.label})`);
  }

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme.id);
    } catch {
      // Ignore storage errors in private browsing or restricted contexts.
    }
  }
}

function setMenuOpen(open) {
  if (!linksEl || !menuBtn) return;
  linksEl.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

export function init({ lenis, reduce }) {
  navEl = document.getElementById('nav');
  barEl = document.getElementById('bar');
  linksEl = document.getElementById('links');
  menuBtn = document.getElementById('mb');
  themeBtn = document.getElementById('theme-btn');
  themeLabelEl = document.getElementById('theme-label');

  navLinks = [...document.querySelectorAll('#links a[href^="#"]')];
  sections = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);

  // Sync theme UI with whatever was restored in <head> or localStorage.
  applyTheme(readSavedTheme(), false);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      applyTheme(themeIdx + 1, true);
    });
  }

  if (menuBtn && linksEl) {
    menuBtn.addEventListener('click', () => {
      const next = !linksEl.classList.contains('open');
      setMenuOpen(next);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && linksEl.classList.contains('open')) {
        setMenuOpen(false);
        menuBtn.focus();
      }
    });
  }

  // Smooth anchor scrolling via Lenis when available.
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;

      if (linksEl && linksEl.classList.contains('open')) {
        setMenuOpen(false);
      }

      if (lenis && !reduce) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: 0 });
      }
    });
  });
}

export function tick(scrollY, vh) {
  if (!navEl) return;

  if (barEl) {
    const max = document.documentElement.scrollHeight - vh;
    const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    barEl.style.transform = `scaleX(${ratio})`;
  }

  navEl.classList.toggle('solid', scrollY > 40);

  let currentId = null;
  const triggerLine = vh * 0.42;
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    if (sec.getBoundingClientRect().top <= triggerLine) {
      currentId = sec.id;
    }
  }

  for (let i = 0; i < navLinks.length; i++) {
    const a = navLinks[i];
    const isMatch = currentId !== null && a.getAttribute('href') === `#${currentId}`;
    a.classList.toggle('on', isMatch && !a.classList.contains('cta'));
  }
}
