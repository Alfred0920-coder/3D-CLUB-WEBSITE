/**
 * Three Ds Section — Scroll-Driven Dot Morphing (Data -> Design -> Development).
 * Exports init({ lenis, reduce, fine }) and tick(scrollY, vh).
 */

import { cl, ease3, prog, sampleTxt, burst } from './shared.js';

const DOMAINS = [
  {
    word: 'Data',
    color: '#7FE3C4',
    caption:
      'Find the pattern inside the numbers, from cleaning messy tables to training models that predict something useful.',
    chips: ['Data Science', 'Machine Learning', 'AI']
  },
  {
    word: 'Design',
    color: '#6FA8FF',
    caption:
      'Make it clear before you make it pretty: research, wireframes, typography, colour and prototypes people can actually use.',
    chips: ['UI / UX', 'Wireframes', 'Prototypes']
  },
  {
    word: 'Development',
    color: '#F2B880',
    caption:
      'Turn the idea into something that runs, with modern web engineering and real products built one step at a time.',
    chips: ['Web', 'Systems', 'Real Projects']
  }
];

const SPRING = 0.085;
const DAMPING = 0.78;

let sectionEl = null;
let stageEl = null;
let canvas = null;
let ctx = null;
let lightEls = [];
let barFillEls = [];
let counterEl = null;
let captionEl = null;
let chipsEl = null;

let dots = [];
let W = 0;
let H = 0;
let dpr = 1;
let dotR = 1.5;
let statePos = 0; // Continuous [0, 2] across the 3 words
let activeIdx = -1;
let isReduce = false;
let isFine = false;
let isVisible = false;
let rafId = 0;

const pointer = { x: -9999, y: -9999, active: false };

function mapProgressToState(p) {
  // Reading holds on 0 (Data), 1 (Design), and 2 (Development)
  if (p <= 0.22) return 0;
  if (p < 0.38) return ease3((p - 0.22) / 0.16);
  if (p <= 0.62) return 1;
  if (p < 0.78) return 1 + ease3((p - 0.62) / 0.16);
  return 2;
}

function buildDots() {
  if (!canvas || !ctx) return;
  const rect = canvas.getBoundingClientRect();
  W = Math.max(1, rect.width);
  H = Math.max(1, rect.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const maxH = Math.min(H * 0.34, W * 0.26);
  const gap = cl(W / 240, 3.2, 6.2);
  dotR = cl(gap * 0.36, 1.15, 2.2);
  const cy = H * 0.48;

  const wordSamples = DOMAINS.map((d) => {
    const pts = sampleTxt(d.word, W, H, gap, maxH, cy);
    pts.sort((a, b) => a.x - b.x || a.y - b.y);
    return pts;
  });

  const totalDots = Math.max(...wordSamples.map((pts) => pts.length), 0);
  if (totalDots === 0) {
    dots = [];
    draw();
    return;
  }

  dots = new Array(totalDots);
  for (let i = 0; i < totalDots; i++) {
    const targets = wordSamples.map((pts) => {
      const idx = Math.min(pts.length - 1, Math.floor((i * pts.length) / totalDots));
      return pts[idx];
    });

    const seed = ((i * 2654435761) >>> 0) / 4294967295;
    const arcY = (seed - 0.5) * Math.min(H * 0.22, 130);
    const start = targets[Math.round(statePos)] || targets[0];

    dots[i] = {
      targets,
      x: start.x,
      y: start.y,
      vx: 0,
      vy: 0,
      arcY,
      accent: i % 5 === 0
    };
  }

  draw();
}

function getTargetAtState(dot, s) {
  const i0 = Math.min(2, Math.max(0, Math.floor(s)));
  const i1 = Math.min(2, i0 + 1);
  const t = s - i0;
  const p0 = dot.targets[i0];
  const p1 = dot.targets[i1];
  const arc = Math.sin(t * Math.PI) * dot.arcY;
  return {
    x: p0.x + (p1.x - p0.x) * t,
    y: p0.y + (p1.y - p0.y) * t + arc
  };
}

function draw() {
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  if (dots.length === 0) return;

  const nearest = Math.round(statePos);
  const accentColor = DOMAINS[nearest].color;

  // White dots
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    if (d.accent) continue;
    ctx.moveTo(d.x + dotR, d.y);
    ctx.arc(d.x, d.y, dotR, 0, Math.PI * 2);
  }
  ctx.fill();

  // Domain-colored accent dots
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    if (!d.accent) continue;
    ctx.moveTo(d.x + dotR, d.y);
    ctx.arc(d.x, d.y, dotR, 0, Math.PI * 2);
  }
  ctx.fill();
}

function stepPhysics() {
  const pushR = Math.min(W, H) * 0.12;
  const pushR2 = pushR * pushR;

  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    const target = getTargetAtState(d, statePos);

    d.vx += (target.x - d.x) * SPRING;
    d.vy += (target.y - d.y) * SPRING;

    if (pointer.active && isFine) {
      const dx = d.x - pointer.x;
      const dy = d.y - pointer.y;
      const dist2 = dx * dx + dy * dy;
      if (dist2 < pushR2 && dist2 > 0.001) {
        const dist = Math.sqrt(dist2);
        const force = (1 - dist / pushR) * 3.0;
        d.vx += (dx / dist) * force;
        d.vy += (dy / dist) * force;
      }
    }

    d.vx *= DAMPING;
    d.vy *= DAMPING;
    d.x += d.vx;
    d.y += d.vy;
  }
}

function loop() {
  if (!isVisible || isReduce) {
    rafId = 0;
    return;
  }
  stepPhysics();
  draw();
  rafId = requestAnimationFrame(loop);
}

function startLoop() {
  if (!rafId && isVisible && !isReduce) {
    rafId = requestAnimationFrame(loop);
  }
}

function stopLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function updateUI(s, p) {
  // Cross-fade the 3 stacked light layers
  for (let i = 0; i < lightEls.length; i++) {
    const w = cl(1 - Math.abs(s - i), 0, 1);
    lightEls[i].style.opacity = String(w);
  }

  // Update 3 progress bars
  for (let i = 0; i < barFillEls.length; i++) {
    const segStart = i / 3;
    const segFill = cl((p - segStart) * 3, 0, 1);
    barFillEls[i].style.transform = `scaleX(${segFill})`;
  }

  const idx = Math.min(2, Math.max(0, Math.round(s)));
  if (idx !== activeIdx) {
    activeIdx = idx;
    const domain = DOMAINS[idx];
    if (counterEl) {
      counterEl.innerHTML = `0${idx + 1} <span>/ 03</span>`;
    }
    if (captionEl) {
      captionEl.textContent = domain.caption;
    }
    if (chipsEl) {
      chipsEl.innerHTML = domain.chips.map((c) => `<span>${c}</span>`).join('');
    }
    if (isReduce) {
      // Snap dots statically to the active word when reduced motion is enabled.
      for (let i = 0; i < dots.length; i++) {
        const t = dots[i].targets[idx];
        dots[i].x = t.x;
        dots[i].y = t.y;
      }
      draw();
    }
  }
}

export function init({ reduce, fine }) {
  sectionEl = document.getElementById('domains');
  stageEl = document.getElementById('tds-stage');
  canvas = document.getElementById('tds-canvas');
  counterEl = document.getElementById('tds-counter');
  captionEl = document.getElementById('tds-caption');
  chipsEl = document.getElementById('tds-chips');
  lightEls = [...document.querySelectorAll('.tds-light')];
  barFillEls = [...document.querySelectorAll('.tds-bar i')];

  if (!sectionEl || !canvas) return;
  ctx = canvas.getContext('2d');
  isReduce = reduce;
  isFine = fine;

  buildDots();
  updateUI(0, 0);

  if (!isReduce) {
    if (isFine) {
      stageEl.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
      });

      stageEl.addEventListener('pointerleave', () => {
        pointer.active = false;
      });
    }

    stageEl.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      burst(dots, x, y, W * 0.36, 70);
      startLoop();
    });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0].isIntersecting;
          if (isVisible) startLoop();
          else stopLoop();
        },
        { threshold: 0.01 }
      );
      io.observe(sectionEl);
    }
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildDots, 120);
  });
}

export function tick(scrollY, vh) {
  if (!sectionEl || !stageEl) return;

  const p = prog(sectionEl);
  statePos = mapProgressToState(p);
  updateUI(statePos, p);

  if (isReduce) {
    stageEl.style.clipPath = 'none';
    return;
  }

  // Rounded clip-path: inset() that opens on entry and closes on exit
  const r = sectionEl.getBoundingClientRect();
  const enterP = cl((vh - r.top) / (vh * 0.85), 0, 1);
  const leaveP = cl(r.bottom / (vh * 0.85), 0, 1);
  const open = Math.min(enterP, leaveP);
  const ins = (1 - ease3(open)) * 8;
  const rad = (1 - ease3(open)) * 36;
  stageEl.style.clipPath = `inset(${ins.toFixed(2)}% ${ins.toFixed(2)}% ${ins.toFixed(2)}% ${ins.toFixed(2)}% round ${rad.toFixed(1)}px)`;
}
