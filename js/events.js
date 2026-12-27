/**
 * Events Section — Pinned Stage, Scroll-Driven SVG Posters & Shard Transitions.
 * Exports init({ lenis, reduce, fine }) and tick(scrollY, vh).
 */

import { cl, ease3, prog, shardify } from './shared.js';

const EVENTS = [
  {
    id: 'novagrid',
    num: 'E/01',
    title: 'NOVAGRID',
    domain: 'Game Event',
    glowClass: 'ev-glow--dev',
    color: 'var(--acc)',
    date: 'Flagship Game',
    venue: 'NIT Rourkela',
    link: '#join',
    description:
      'Play a custom game built by 3D Club. Step into a universe of mystery, face mind-bending challenges, crack the codes, and prove your skills in the ultimate test of strategy, teamwork, and survival.',
    tags: ['Built by 3D Club', 'Strategy & Codes', 'Team Survival']
  },
  {
    id: 'model-mania',
    num: 'E/02',
    title: 'MODEL MANIA',
    domain: 'Data',
    glowClass: 'ev-glow--data',
    color: 'var(--acc)',
    date: 'AI / ML Hackathon',
    venue: 'NIT Rourkela',
    link: '#join',
    description:
      'The ultimate AI/ML Hackathon is here to challenge your mind and reward your grind!',
    tags: ['AI / ML', 'Hackathon', 'Data Science']
  }
];

let sectionEl = null;
let numEl = null;
let metaEl = null;
let titleEl = null;
let descEl = null;
let tagsEl = null;
let ctaEl = null;
let posterBoxEl = null;
let posterFrontEl = null;
let posterBackEl = null;
let glowEls = [];
let railBtns = [];
let railFills = [];

let lenisRef = null;
let isReduce = false;
let activeIdx = -1;
let shatterAnimId = 0;

function renderPosterSVG(ev) {
  if (ev.id === 'novagrid') {
    return `
      <svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="300" height="380" fill="none"/>
        <text x="24" y="36" fill="${ev.color}" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="2">01 // NOVAGRID</text>
        <line x1="24" y1="50" x2="276" y2="50" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
        <g stroke="rgba(255,255,255,0.14)" stroke-width="1">
          <line x1="60" y1="104" x2="240" y2="104"/>
          <line x1="60" y1="164" x2="240" y2="164"/>
          <line x1="60" y1="224" x2="240" y2="224"/>
          <line x1="90" y1="84" x2="90" y2="254"/>
          <line x1="150" y1="84" x2="150" y2="254"/>
          <line x1="210" y1="84" x2="210" y2="254"/>
        </g>
        <g id="ng-brace-l" transform="translate(0,0)">
          <text x="92" y="196" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-weight="800" font-size="104">[</text>
        </g>
        <g id="ng-brace-r" transform="translate(0,0)">
          <text x="208" y="196" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-weight="800" font-size="104">]</text>
        </g>
        <text id="ng-code" x="150" y="176" text-anchor="middle" fill="${ev.color}" font-family="JetBrains Mono, monospace" font-size="14" font-weight="600"></text>
        <text x="150" y="202" text-anchor="middle" fill="rgba(255,255,255,0.55)" font-family="JetBrains Mono, monospace" font-size="10" letter-spacing="1.5">STRATEGY · TEAMWORK · SURVIVAL</text>
        <text x="24" y="346" fill="rgba(255,255,255,0.6)" font-family="JetBrains Mono, monospace" font-size="11">${ev.title} · ${ev.date.toUpperCase()}</text>
      </svg>`;
  }

  return `
    <svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="300" height="380" fill="none"/>
      <text x="24" y="36" fill="${ev.color}" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="2">02 // MODEL MANIA</text>
      <line x1="24" y1="50" x2="276" y2="50" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
      <circle cx="150" cy="182" r="76" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="8"/>
      <circle id="mm-ring" cx="150" cy="182" r="76" fill="none" stroke="${ev.color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="477.5" stroke-dashoffset="477.5" transform="rotate(-90 150 182)"/>
      <g id="mm-dial" transform="rotate(0 150 182)">
        <circle cx="150" cy="182" r="46" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-dasharray="6 8"/>
        <line x1="150" y1="136" x2="150" y2="152" stroke="${ev.color}" stroke-width="3" stroke-linecap="round"/>
      </g>
      <text id="mm-status" x="150" y="187" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" letter-spacing="2">TRAINING</text>
      <text x="24" y="346" fill="rgba(255,255,255,0.6)" font-family="JetBrains Mono, monospace" font-size="11">${ev.title} · ${ev.date.toUpperCase()}</text>
    </svg>`;
}

function updatePosterArt(ev, localP) {
  const t = isReduce ? 1 : cl(localP, 0, 1);

  if (ev.id === 'novagrid') {
    const bl = posterFrontEl.querySelector('#ng-brace-l');
    const br = posterFrontEl.querySelector('#ng-brace-r');
    const code = posterFrontEl.querySelector('#ng-code');
    const split = ease3(cl(t * 1.35, 0, 1)) * 46;
    if (bl) bl.setAttribute('transform', `translate(${-split.toFixed(1)}, 0)`);
    if (br) br.setAttribute('transform', `translate(${split.toFixed(1)}, 0)`);
    if (code) {
      const full = 'play(novagrid);';
      const count = Math.floor(cl((t - 0.14) / 0.68, 0, 1) * full.length);
      code.textContent = full.slice(0, count);
    }
  } else {
    const ring = posterFrontEl.querySelector('#mm-ring');
    const dial = posterFrontEl.querySelector('#mm-dial');
    const status = posterFrontEl.querySelector('#mm-status');
    const fillP = cl(t * 1.15, 0, 1);
    if (ring) ring.setAttribute('stroke-dashoffset', String((477.5 * (1 - fillP)).toFixed(1)));
    if (dial) dial.setAttribute('transform', `rotate(${(fillP * 320).toFixed(1)} 150 182)`);
    if (status) status.textContent = fillP >= 0.85 ? 'CONVERGED' : 'TRAINING';
  }
}

function setLetterTitle(text, animate) {
  if (!titleEl) return;
  const chars = [...text]
    .map((ch, i) => `<span class="ch" style="transition-delay:${i * 18}ms">${ch === ' ' ? '&nbsp;' : ch}</span>`)
    .join('');

  if (!animate || isReduce) {
    titleEl.className = 'ev-title';
    titleEl.innerHTML = chars;
    return;
  }

  titleEl.className = 'ev-title in-prep';
  titleEl.innerHTML = chars;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      titleEl.className = 'ev-title';
    });
  });
}

function runPosterShatter(prevIdx, nextIdx) {
  if (!posterBackEl || !posterFrontEl) return;

  cancelAnimationFrame(shatterAnimId);

  if (isReduce || prevIdx < 0) {
    posterBackEl.style.display = 'none';
    posterFrontEl.innerHTML = renderPosterSVG(EVENTS[nextIdx]);
    return;
  }

  posterBackEl.style.display = 'block';
  posterBackEl.innerHTML = renderPosterSVG(EVENTS[prevIdx]);
  posterFrontEl.innerHTML = renderPosterSVG(EVENTS[nextIdx]);

  const outShards = shardify(posterBackEl, 5, 1, { spread: 130, rot: 28 });
  const inShards = shardify(posterFrontEl, 5, 1, { spread: 95, rot: 20 });

  const start = performance.now();
  const duration = 560;

  const step = (now) => {
    const t = cl((now - start) / duration, 0, 1);
    outShards.setProgress(1 - t, true);
    inShards.setProgress(t, false);

    if (t < 1) {
      shatterAnimId = requestAnimationFrame(step);
    } else {
      posterBackEl.style.display = 'none';
      posterBackEl.innerHTML = '';
      inShards.setProgress(1);
    }
  };

  shatterAnimId = requestAnimationFrame(step);
}

function switchEvent(idx) {
  if (idx === activeIdx || idx < 0 || idx >= EVENTS.length) return;
  const prevIdx = activeIdx;
  activeIdx = idx;
  const ev = EVENTS[idx];

  if (numEl) numEl.textContent = ev.num;
  if (metaEl) metaEl.textContent = `${ev.date} · ${ev.venue}`;
  if (descEl) descEl.textContent = ev.description;
  if (tagsEl) tagsEl.innerHTML = ev.tags.map((t) => `<span>${t}</span>`).join('');
  if (ctaEl) ctaEl.setAttribute('href', ev.link);

  setLetterTitle(ev.title, prevIdx >= 0);
  runPosterShatter(prevIdx, idx);

  glowEls.forEach((g) => {
    g.style.opacity = g.classList.contains(ev.glowClass) ? '1' : '0';
  });

  railBtns.forEach((btn, i) => {
    btn.classList.toggle('active', i === idx);
  });
}

export function init({ lenis, reduce }) {
  lenisRef = lenis;
  isReduce = reduce;

  sectionEl = document.getElementById('events');
  numEl = document.getElementById('ev-num');
  metaEl = document.getElementById('ev-meta');
  titleEl = document.getElementById('ev-title');
  descEl = document.getElementById('ev-desc');
  tagsEl = document.getElementById('ev-tags');
  ctaEl = document.getElementById('ev-cta');
  posterBoxEl = document.getElementById('ev-poster-box');
  posterFrontEl = document.getElementById('ev-poster-front');
  posterBackEl = document.getElementById('ev-poster-back');
  glowEls = [...document.querySelectorAll('.ev-glow')];

  const railEl = document.getElementById('ev-rail');
  if (railEl) {
    railEl.style.setProperty('--ev-count', String(EVENTS.length));
    railEl.innerHTML = EVENTS.map(
      (ev, i) =>
        `<button class="ev-rail-btn" type="button" data-ev-idx="${i}">
          <span class="ev-rail-bar"><i></i></span>
          <span class="ev-rail-label"><span>${ev.num} ${ev.title}</span><span>${ev.domain}</span></span>
        </button>`
    ).join('');

    railBtns = [...railEl.querySelectorAll('.ev-rail-btn')];
    railFills = railBtns.map((b) => b.querySelector('.ev-rail-bar i'));

    railBtns.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        if (!sectionEl) return;
        const top = sectionEl.offsetTop;
        const span = Math.max(0, sectionEl.offsetHeight - window.innerHeight);
        const step = 1 / EVENTS.length;
        const targetP = step * i + step * 0.45;
        const y = top + span * targetP;
        if (lenisRef && !isReduce) {
          lenisRef.scrollTo(y);
        } else {
          window.scrollTo({ top: y, behavior: isReduce ? 'auto' : 'smooth' });
        }
      });
    });
  }

  switchEvent(0);
  updatePosterArt(EVENTS[0], isReduce ? 1 : 0.25);
}

export function tick() {
  if (!sectionEl) return;
  const p = prog(sectionEl);
  const count = EVENTS.length;
  const seg = Math.min(count - 1, Math.floor(p * count));

  if (seg !== activeIdx) {
    switchEvent(seg);
  }

  const segSize = 1 / count;
  const localP = cl((p - seg * segSize) / segSize, 0, 1);

  updatePosterArt(EVENTS[seg], localP);

  if (posterBoxEl && !isReduce) {
    const tilt = Math.sin(localP * Math.PI) * 10;
    posterBoxEl.style.transform = `rotateY(${(tilt - 4).toFixed(2)}deg) rotateX(2deg)`;
  }

  for (let i = 0; i < railFills.length; i++) {
    const fill = cl((p - i * segSize) / segSize, 0, 1);
    railFills[i].style.transform = `scaleX(${fill})`;
  }
}
