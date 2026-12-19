/**
 * 3D Club NIT Rourkela — Main Entry Point & Single-rAF Scroll Driver
 * Owner: Puneeth
 *
 * Section contract:
 *   Every js/<section>.js exports:
 *     - init({ lenis, reduce, fine })
 *     - tick(scrollY, vh)
 */

import * as nav from './nav.js';
import * as hero from './hero.js';
import * as threeds from './threeds.js';
// Teammates: import your section modules below and add them to `sections`:
// import * as about from './about.js';
// import * as events from './events.js';
// import * as team from './team.js';
// import * as join from './join.js';
// import * as footer from './footer.js';

const sections = [
  nav,
  hero,
  threeds
  // about,
  // events,
  // team,
  // join,
  // footer
];

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia('(pointer: fine)').matches;

let lenis = null;
if (!reduce && typeof window.Lenis === 'function') {
  lenis = new window.Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true
  });
}

// Initialize all sections once
for (let i = 0; i < sections.length; i++) {
  sections[i].init({ lenis, reduce, fine });
}

// Reveal observer for .rv and .mk utility classes
const revealEls = document.querySelectorAll('.rv, .mk');
if (revealEls.length > 0) {
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('in', 'done'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          el.classList.add('in');
          io.unobserve(el);
          setTimeout(() => el.classList.add('done'), 1100);
        }
      },
      { threshold: 0.14 }
    );
    revealEls.forEach((el) => io.observe(el));
  }
}

// Single requestAnimationFrame scroll loop
let lastY = -1;
let lastVh = -1;
let dirty = true;

function runTicks() {
  const y = window.scrollY || window.pageYOffset || 0;
  const vh = window.innerHeight || 1;
  if (!dirty && y === lastY && vh === lastVh) return;

  dirty = false;
  lastY = y;
  lastVh = vh;

  for (let i = 0; i < sections.length; i++) {
    sections[i].tick(y, vh);
  }
}

window.addEventListener(
  'resize',
  () => {
    dirty = true;
    if (!lenis) requestAnimationFrame(runTicks);
  },
  { passive: true }
);

if (lenis) {
  function frame(time) {
    lenis.raf(time);
    runTicks();
    requestAnimationFrame(frame);
  }
  runTicks();
  requestAnimationFrame(frame);
} else {
  let scheduled = false;
  const onScroll = () => {
    dirty = true;
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        runTicks();
      });
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  runTicks();
}
