/**
 * Hero Section — Interactive "3D" Dot-Matrix Canvas.
 * Exports init({ lenis, reduce, fine }) and tick(scrollY, vh).
 */

import { cl, sampleTxt, burst } from './shared.js';

const SPRING = 0.055;
const DAMPING = 0.8;
const COLORS = {
  mint: '#7FE3C4',
  blue: '#6FA8FF',
  amber: '#F2B880',
  white: '#FFFFFF'
};

let sectionEl = null;
let stageEl = null;
let dimEl = null;
let hintEl = null;
let canvas = null;
let ctx = null;

let dots = [];
let W = 0;
let H = 0;
let dpr = 1;
let dotR = 1.6;
let scrollP = 0;
let isReduce = false;
let isFine = false;
let isVisible = true;
let rafId = 0;

const pointer = { x: -9999, y: -9999, active: false };
let hintDismissed = false;

function buildDots() {
  if (!canvas || !ctx) return;
  const rect = canvas.getBoundingClientRect();
  W = Math.max(1, rect.width);
  H = Math.max(1, rect.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const fontSize = Math.min(H * 0.62, W * 0.68);
  const gap = Math.max(3, fontSize / 92);
  dotR = cl(gap * 0.36, 1.15, 2.4);

  const sampled = sampleTxt('3D', W, H, gap, H * 0.62, H * 0.48);
  dots = sampled.map((pt, idx) => {
    // Deterministic-ish hash for stable color distribution (~6% each accent)
    const h = ((idx * 2654435761) >>> 0) % 100;
    let colorKey = 'white';
    if (h < 6) colorKey = 'mint';
    else if (h < 12) colorKey = 'blue';
    else if (h < 18) colorKey = 'amber';

    return {
      tx: pt.x,
      ty: pt.y,
      x: pt.x,
      y: pt.y,
      vx: 0,
      vy: 0,
      colorKey
    };
  });

  draw();
}

function draw() {
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  if (dots.length === 0) return;

  const fade = isReduce ? 1 : cl(1 - scrollP * 1.1, 0, 1);
  if (fade <= 0.01) return;

  const ox1 = dotR * 2.6;
  const oy1 = dotR * 3.4;
  const ox2 = dotR * 1.3;
  const oy2 = dotR * 1.7;

  // Extruded dark depth copies behind the main dots
  ctx.globalAlpha = fade * 0.42;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    ctx.moveTo(d.x + ox1 + dotR, d.y + oy1);
    ctx.arc(d.x + ox1, d.y + oy1, dotR, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.globalAlpha = fade * 0.24;
  ctx.beginPath();
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    ctx.moveTo(d.x + ox2 + dotR, d.y + oy2);
    ctx.arc(d.x + ox2, d.y + oy2, dotR, 0, Math.PI * 2);
  }
  ctx.fill();

  // Batched colored dot passes
  const groups = ['white', 'mint', 'blue', 'amber'];
  ctx.globalAlpha = fade;
  for (let g = 0; g < groups.length; g++) {
    const key = groups[g];
    ctx.fillStyle = COLORS[key];
    ctx.beginPath();
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      if (d.colorKey !== key) continue;
      ctx.moveTo(d.x + dotR, d.y);
      ctx.arc(d.x, d.y, dotR, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function stepPhysics() {
  const cx = W * 0.5;
  const cy = H * 0.48;
  const scatter = scrollP * 0.55;
  const pushR = Math.min(W, H) * 0.14;
  const pushR2 = pushR * pushR;

  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    const targetX = d.tx + (d.tx - cx) * scatter;
    const targetY = d.ty + (d.ty - cy) * scatter;

    d.vx += (targetX - d.x) * SPRING;
    d.vy += (targetY - d.y) * SPRING;

    if (pointer.active && isFine) {
      const dx = d.x - pointer.x;
      const dy = d.y - pointer.y;
      const dist2 = dx * dx + dy * dy;
      if (dist2 < pushR2 && dist2 > 0.001) {
        const dist = Math.sqrt(dist2);
        const force = (1 - dist / pushR) * 3.8;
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

export function init({ reduce, fine }) {
  sectionEl = document.getElementById('top');
  stageEl = document.getElementById('hero-stage');
  dimEl = document.getElementById('hero-dim');
  hintEl = document.getElementById('hero-hint');
  canvas = document.getElementById('hero-canvas');
  if (!sectionEl || !canvas) return;

  ctx = canvas.getContext('2d');
  isReduce = reduce;
  isFine = fine;

  buildDots();

  if (!isReduce) {
    if (isFine) {
      sectionEl.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;

        if (!hintDismissed && hintEl) {
          hintDismissed = true;
          hintEl.classList.add('hidden');
        }
      });

      sectionEl.addEventListener('pointerleave', () => {
        pointer.active = false;
      });
    }

    sectionEl.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      burst(dots, x, y, W * 0.4, 42);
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

    startLoop();
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildDots, 120);
  });
}

export function tick(scrollY, vh) {
  if (!sectionEl || !stageEl) return;
  if (isReduce) {
    scrollP = 0;
    stageEl.style.transform = 'none';
    if (dimEl) dimEl.style.opacity = '0';
    return;
  }

  const p = cl(scrollY / Math.max(1, vh), 0, 1);
  scrollP = p;
  stageEl.style.transform = `scale(${1 - p * 0.06})`;
  if (dimEl) {
    dimEl.style.opacity = String(p * 0.65);
  }
}
