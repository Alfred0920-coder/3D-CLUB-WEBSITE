/**
 * Footer: sticky reveal, email copy, IST clock, dot wordmark (Owner: Teja Sai)
 * Section contract: init({ lenis, reduce, fine }) and tick(scrollY, vh).
 * The dot canvas only runs while the footer is actually showing.
 */
import { cl, sampleTxt, burst } from './shared.js';

// ======================= CONTENT =======================
const FOOTER = {
  email: '3dclub.nitrkl@gmail.com',
  phone: '+91 87902 19323',
  phoneHref: '+918790219323',
  timeZone: 'Asia/Kolkata',
  wordmark: '3D Club',
  domainStops: [0.08, 0.5, 0.92],
  instagram: 'https://www.instagram.com/3d.nitrkl/',
  linkedin: 'https://www.linkedin.com/company/3d-nitrkl/'
};
// =======================================================

const DC = ['#ffffff', '#7FE3C4', '#6FA8FF', '#F2B880'];
const $ = (id) => document.getElementById(id);

let lenis = null, reduce = false, fine = false;
let el, main, word, cv, ctx;
let FW = 0, FH = 0, gap = 5, P = [];
let mx = -1e4, my = -1e4;
let visible = false, raf = 0, fE = 0;

// How much of the footer has come into view (0 to 1)
function entry() {
  if (reduce) return 1;
  const vh = innerHeight;
  if (main && el.classList.contains('reveal')) {
    return cl(((vh - main.getBoundingClientRect().bottom) / el.offsetHeight) * 1.15);
  }
  return cl((vh - el.getBoundingClientRect().top) / el.offsetHeight);
}

// Join lifts away and the footer waits underneath (only when the footer fits the screen)
function fit() {
  const ok = !reduce && el.offsetHeight < innerHeight - 8;
  el.classList.toggle('reveal', ok);
  document.documentElement.classList.toggle('reveal-on', ok);
  fE = entry();
}

function size() {
  if (!ctx) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  FW = word.clientWidth;
  FH = word.clientHeight;
  if (!FW || !FH) return;
  cv.width = FW * d;
  cv.height = FH * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  gap = Math.max(4, Math.round(FH / 44));
  const T = sampleTxt(FOOTER.wordmark, FW, FH, gap, FH * 0.98, FH * 0.5);
  T.forEach(({ x, y }, i) => {
    let p = P[i];
    if (!p) {
      const r = Math.random();
      p = P[i] = {
        x: x + (Math.random() - 0.5) * FW * 0.3, y: FH + Math.random() * FH,
        vx: 0, vy: 0, a: Math.random() * 6.283, sp: 0.4 + Math.random(),
        c: r < 0.06 ? 1 : r < 0.12 ? 2 : r < 0.18 ? 3 : 0, tx: 0, ty: 0, dx: 0, dy: 0
      };
    }
    p.tx = x;
    p.ty = y;
  });
  P.length = T.length;
  fE = entry();
  kick();
}

function draw() {
  if (!FW) return;
  const e = fE, sc = Math.pow(1 - e, 1.4);
  const R = Math.max(70, FW * 0.07), R2 = R * R, s = gap * 0.64, off = gap * 0.34;
  ctx.clearRect(0, 0, FW, FH);
  if (e <= 0) return;
  for (const p of P) {
    const ddx = p.x - mx, ddy = p.y - my, d2 = ddx * ddx + ddy * ddy;
    if (d2 < R2) {
      const d = Math.sqrt(d2) + 0.01, f = (1 - d2 / R2) * 5;
      p.vx += (ddx / d) * f;
      p.vy += (ddy / d) * f;
    }
    p.vx += (p.tx - p.x) * 0.06;
    p.vy += (p.ty - p.y) * 0.06;
    p.vx *= 0.8;
    p.vy *= 0.8;
    p.x += p.vx;
    p.y += p.vy;
    p.dx = p.x + Math.cos(p.a) * sc * p.sp * FW * 0.25;
    p.dy = p.y + sc * FH * (0.6 + p.sp * 0.6);
  }
  ctx.globalAlpha = e;
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  for (const p of P) ctx.fillRect(p.dx + off, p.dy + off * 1.5, s, s);
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  for (const p of P) ctx.fillRect(p.dx + off * 0.5, p.dy + off * 0.75, s, s);
  for (let c = 0; c < 4; c++) {
    ctx.fillStyle = DC[c];
    for (const p of P) if (p.c === c) ctx.fillRect(p.dx, p.dy, s, s);
  }
  ctx.globalAlpha = 1;
}

function loop() {
  raf = 0;
  draw();
  if (visible && fE > 0) raf = requestAnimationFrame(loop);
}
function kick() {
  if (ctx && !raf && visible && fE > 0 && FW) raf = requestAnimationFrame(loop);
}

export function init({ lenis: L, reduce: R, fine: F }) {
  lenis = L; reduce = R; fine = F;
  el = $('footer');
  if (!el) return;
  main = document.querySelector('main');
  word = $('f-word');
  cv = $('f-canvas');

  // Contact details come from FOOTER at the top of this file
  document.querySelectorAll('[data-f-mail]').forEach((a) => { a.href = 'mailto:' + FOOTER.email; });
  document.querySelectorAll('[data-f-mail-text]').forEach((s) => { s.textContent = FOOTER.email; });
  document.querySelectorAll('[data-f-tel]').forEach((a) => { a.href = 'tel:' + FOOTER.phoneHref; });
  document.querySelectorAll('[data-f-tel-text]').forEach((s) => { s.textContent = FOOTER.phone; });
  document.querySelectorAll('[data-f-insta]').forEach((a) => { a.href = FOOTER.instagram; });
  document.querySelectorAll('[data-f-linkedin]').forEach((a) => { a.href = FOOTER.linkedin; });

  // Reveal behaviour
  fit();
  addEventListener('resize', fit);
  if (document.fonts) document.fonts.ready.then(fit);

  // Live clock and date
  const clock = $('f-clock');
  const dateEl = $('f-date');
  let tf = null;
  let df = null;
  try {
    tf = new Intl.DateTimeFormat('en-GB', {
      timeZone: FOOTER.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    df = new Intl.DateTimeFormat('en-GB', {
      timeZone: FOOTER.timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch (e) {}
  const tickClock = () => {
    const now = new Date();
    if (tf && clock) clock.textContent = tf.format(now);
    if (df && dateEl) dateEl.textContent = df.format(now);
  };
  tickClock();
  setInterval(() => { if (visible) tickClock(); }, 1000);

  // Copy email
  const copy = $('f-copy');
  if (copy) {
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(FOOTER.email);
        copy.textContent = 'Copied ✓';
      } catch (err) {
        copy.textContent = FOOTER.email;
      }
      setTimeout(() => { copy.textContent = 'Copy email'; }, 1800);
    });
  }

  // Smooth anchor links inside the footer (and Back to top)
  const scrollToY = (y, duration = 1.25) => {
    if (lenis) {
      lenis.scrollTo(y, {
        duration,
        easing: (t) => 1 - Math.pow(1 - t, 4)
      });
    } else {
      scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
  };
  el.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');

    // "What we do" links jump to Data, Design or Development
    // inside the pinned Three Ds section
    if (a.dataset.fDomain !== undefined) {
      const sec = document.getElementById('domains');
      if (!sec) return;
      e.preventDefault();
      e.stopPropagation();
      const top = sec.getBoundingClientRect().top + scrollY;
      const span = sec.offsetHeight - innerHeight;
      scrollToY(top + span * FOOTER.domainStops[+a.dataset.fDomain], 1.6);
      return;
    }

    // Every other footer link (About, Events, Team, Back to top)
    if (e.defaultPrevented) return;
    const target = id.length > 1 ? document.querySelector(id) : null;
    if (id !== '#top' && !target) return;
    if (!lenis) return;
    e.preventDefault();
    lenis.scrollTo(id === '#top' ? 0 : target, {
      offset: id === '#top' ? 0 : -72,
      duration: 1.25,
      easing: (t) => 1 - Math.pow(1 - t, 4)
    });
  });

  // Back to top: always ends at the very top
  const topLink = $('f-top');
  if (topLink) {
    topLink.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      scrollToY(0, 1.6);
      // Safety: if anything interrupted the scroll, jump to the top
      setTimeout(() => {
        if (scrollY > 2) {
          if (lenis) lenis.scrollTo(0, { immediate: true });
          scrollTo(0, 0);
        }
      }, 2200);
    });
  }

  // Magnetic Back to top
  const tt = $('f-top');
  const ttc = tt && tt.querySelector('.f-circle');
  if (tt && ttc && fine && !reduce) {
    tt.addEventListener('pointermove', (e) => {
      const r = ttc.getBoundingClientRect();
      ttc.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.35}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    tt.addEventListener('pointerleave', () => { ttc.style.transform = ''; });
  }

  // Dot wordmark. Under reduced motion the plain text stays (no canvas).
  ctx = !reduce && cv ? cv.getContext('2d') : null;
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible) { tickClock(); kick(); } else { cancelAnimationFrame(raf); raf = 0; }
  }).observe(el);

  if (ctx) {
    word.classList.add('cvon');
    let rt;
    new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(size, 120); }).observe(word);
    size();
    if (document.fonts && document.fonts.load) document.fonts.load('800 200px Inter').then(size).catch(() => {});
    if (fine) {
      word.addEventListener('pointermove', (e) => {
        const r = cv.getBoundingClientRect();
        mx = e.clientX - r.left;
        my = e.clientY - r.top;
      });
      word.addEventListener('pointerleave', () => { mx = my = -1e4; });
    }
    // Click or tap shatters the dots, then they spring back
    word.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect();
      burst(P, e.clientX - r.left, e.clientY - r.top, FW * 0.4, 42);
      kick();
    });
  }
}

export function tick() {
  if (!el || reduce) return;
  fE = entry();
  kick();
}