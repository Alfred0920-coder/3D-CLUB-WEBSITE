/**
 * Team: 3D ring turned by scroll (Owner: Teja Sai)
 * Section contract: init({ lenis, reduce, fine }) and tick(scrollY, vh).
 * Loop only runs while the section is on screen (IntersectionObserver).
 */
import { cl, prog } from './shared.js';

// ======================= CONTENT =======================
// [role, name, branch · year, domain (0 Neutral, 1 Mint, 2 Blue, 3 Amber), photo url]
// Photos: square-ish, under 150 KB each. Leave '' to show initials.
const TEAM = [
  ['President', 'D.Srinivasareddy', 'CSE · 3rd Year', 0, 'assets/team/srinivas.jpg'],
  ['Vice President', 'Haneesh Reddy', 'AI · 3rd Year', 1, 'assets/team/haneesh.jpg'],
  ['General Secretary', 'Sree Vardhani', 'CSE · 3rd Year', 2, 'assets/team/vardhani.jpg'],
  ['Mentor', 'Praneeth Jarpla', 'EI · 3rd Year', 3, 'assets/team/praneeth.jpg'],
  ['Chief Executive', 'Sriram Reddy Vanga', 'CSE · 3rd Year', 0, 'assets/team/sriram.jpg'],
  ['Treasurer', 'K.Siva Shankar', 'Mech · 3rd Year', 1, 'assets/team/siva.jpg'],
  ['Management Head', 'D.Harsha', 'Mech · 3rd Year', 2, 'assets/team/harsha.jpg'],
  ['PR & Outreach Lead', 'Patti Atchut', 'CSE · 3rd Year', 3, 'assets/team/atchut.jpg'],
  ['UI/UX Design Lead', 'Abitesh', 'CSE · 3rd Year', 0, 'assets/team/abitesh.jpg'],
  ['Graphic Design Lead', 'Gangala Tanishka', 'CSE · 3rd Year', 1, 'assets/team/tanishka.jpg'],
  ['Web Dev Lead', 'Saramya', 'EC · 3rd Year', 2, 'assets/team/saramya.jpg'],
  ['ML Lead', 'Sumedh', 'CSE · 3rd Year', 3, 'assets/team/sumedh.jpg'],
  ['Data Science Lead', 'Karthik', 'CSE · 3rd Year', 0, 'assets/team/karthik.jpg'],
  ['Content Lead', 'Kuruba Tharun Teja', 'EE · 3rd Year', 1, 'assets/team/tharun.jpg']
];
// =======================================================

const DC = ['#F4F5F7', '#D98A4E', '#A1A6B0', '#F4F5F7'];
const LIGHT = [
  'radial-gradient(ellipse 85% 60% at 70% 28%,rgba(255,255,255,.12) 0%,rgba(255,255,255,.04) 45%,transparent 78%)',
  'radial-gradient(ellipse 85% 60% at 70% 28%,rgba(217,138,78,.14) 0%,rgba(217,138,78,.04) 45%,transparent 78%)',
  'radial-gradient(ellipse 85% 60% at 30% 28%,rgba(255,255,255,.1) 0%,rgba(255,255,255,.03) 45%,transparent 78%)',
  'radial-gradient(ellipse 85% 60% at 65% 30%,rgba(217,138,78,.12) 0%,rgba(217,138,78,.03) 45%,transparent 78%)'
];
const GRAIN = '<svg class="grain" aria-hidden="true"><rect width="100%" height="100%" filter="url(#g)"/></svg>';

const TN = TEAM.length;
const STEP = 360 / TN;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initials = (r, n) =>
  (n.startsWith('Name to') ? r : n).split(/[\s&]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

// The Three Ds / Hero use shared.js ease3 (in-out). The ring entrance wants ease-out, so it is local.
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
// How far the section has come in (0 to 1) and how far it has left (0 to 1).
// (This is not shared.js inout(), which returns a single value.)
const edges = (el) => {
  const r = el.getBoundingClientRect();
  const vh = innerHeight;
  return [cl(1 - r.top / vh), cl((vh - r.bottom) / vh)];
};
// Rounded "window" clip while the pinned stage enters and leaves.
const win = (el, a) => {
  const v = a > 0.002
    ? `inset(${(a * 7).toFixed(2)}% ${(a * 6).toFixed(2)}% ${(a * 7).toFixed(2)}% ${(a * 6).toFixed(2)}% round ${(a * 44).toFixed(1)}px)`
    : 'none';
  if (el._clip !== v) { el._clip = v; el.style.clipPath = v; }
};

let lenis = null, reduce = false, fine = false;
let team, pin, ring, stage, glow, num, tot, info;
let bigs = [], infos = [], cards = [];
let ringR = 0, cardW = 200;
let tA = 0, tS = 0, tilt = 0, tiltT = 0, tiltY = 0, tiltYT = 0;
let visible = false, raf = 0, lastT = 0, last = -1, cur = 0;
let hot = false, px = -1, py = -1;

const goTo = (y) => {
  if (lenis) lenis.scrollTo(y, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
};
const goToCard = (i) => {
  const top = team.getBoundingClientRect().top + scrollY;
  const span = team.offsetHeight - innerHeight;
  goTo(top + span * (i / (TN - 1)));
};

function layout() {
  const vw = innerWidth, vh = innerHeight;
  cardW = Math.round(Math.min(vw < 700 ? vw * 0.5 : vw * 0.2, vh * 0.31, 300));
  ring.style.setProperty('--w', cardW + 'px');
  ringR = (cardW * 0.62) / Math.tan(Math.PI / TN);
}

// ---------- shatter: initials break into shards and reassemble (about 600 ms) ----------
let shards = [], shardTimer = 0, shardIni = null;
function clearShards() {
  clearTimeout(shardTimer);
  shards.forEach((s) => { s.getAnimations().forEach((a) => a.cancel()); s.remove(); });
  shards = [];
  if (shardIni) { shardIni.style.visibility = ''; shardIni = null; }
}
function shatter(card) {
  clearShards();
  if (reduce || !card.ini || !card.ini.animate) return;
  const COLS = 3, ROWS = 2;
  const polys = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x0 = (c / COLS) * 100, x1 = ((c + 1) / COLS) * 100;
      const y0 = (r / ROWS) * 100, y1 = ((r + 1) / ROWS) * 100;
      polys.push(`polygon(${x0}% ${y0}%,${x1}% ${y0}%,${x0}% ${y1}%)`);
      polys.push(`polygon(${x1}% ${y0}%,${x1}% ${y1}%,${x0}% ${y1}%)`);
    }
  }
  shardIni = card.ini;
  card.ini.style.visibility = 'hidden';
  polys.forEach((poly) => {
    const s = card.ini.cloneNode(true);
    s.classList.add('t-shard');
    s.style.visibility = 'visible';
    s.style.clipPath = poly;
    s.setAttribute('aria-hidden', 'true');
    card.el.insertBefore(s, card.ini.nextSibling);
    const dx = (Math.random() - 0.5) * cardW * 1.1;
    const dy = (Math.random() - 0.5) * cardW * 1.1;
    const rot = (Math.random() - 0.5) * 140;
    s.animate(
      [
        { transform: `translate(${dx}px,${dy}px) rotate(${rot}deg)`, opacity: 0 },
        { transform: 'none', opacity: 1 }
      ],
      { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }
    );
    shards.push(s);
  });
  shardTimer = setTimeout(clearShards, 640);
}

// ---------- role, name and counter swap (two stacked copies cross-fade) ----------
function show(i) {
  if (i === last) return;
  const first = last < 0;
  last = i;
  const [r, n, s, c] = TEAM[i];
  const nx = first ? 0 : 1 - cur;
  const B = bigs[nx], I = infos[nx];
  B.textContent = r;
  B.style.fontSize = `min(13vw,${(150 / r.length).toFixed(2)}vw,220px)`;
  I.querySelector('.t-r span').textContent = r;
  I.querySelector('.t-r').style.setProperty('--c', DC[c]);
  I.querySelector('h3').textContent = n;
  I.querySelector('.t-s').textContent = s;
  num.textContent = String(i + 1).padStart(2, '0');
  glow.style.setProperty('--tc', c ? DC[c] : '#C6CECC');
  if (!first) {
    bigs[cur].classList.add('out');
    infos[cur].classList.add('out');
    infos[cur].setAttribute('aria-hidden', 'true');
  }
  B.classList.remove('out');
  I.classList.remove('out');
  I.removeAttribute('aria-hidden');
  cur = nx;
  if (!first) shatter(cards[i]);
}

// The ring turns under a still mouse
function checkHot() {
  const hit = document.elementFromPoint(px, py);
  const on = !!(hit && hit.closest && hit.closest('.t-card'));
  if (on !== hot) {
    hot = on;
    pin.classList.toggle('t-hot', on);
  }
}

// ---------- frame: eases toward the scroll target, only while visible ----------
function frame(now) {
  raf = 0;
  const dt = lastT ? Math.min(64, now - lastT) : 16;
  lastT = now;
  const k = 1 - Math.pow(1 - (lenis ? 0.2 : 0.1), dt / 16);
  tS = reduce ? tA : tS + (tA - tS) * k;
  tilt += (tiltT - tilt) * k;
  tiltY += (tiltYT - tiltY) * k;

  const [inn, outt] = reduce ? [1, 0] : edges(team);
  const te = easeOut(inn);
  const tw = Math.max(1 - te, outt);
  win(pin, tw);
  stage.style.opacity = (1 - tw * 0.9).toFixed(3);
  info.style.opacity = (1 - tw).toFixed(3);
  ring.style.transform =
    `translateY(${((1 - te) * 140 - outt * 90).toFixed(1)}px) translateZ(${-ringR}px) ` +
    `rotateX(${-6 + tilt + (1 - te) * 18}deg) ` +
    `rotateY(${-tS * STEP + tiltY - (1 - te) * 110 + outt * 60}deg)`;

  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    let d = (((i - tS) % TN) + TN) % TN;
    if (d > TN / 2) d -= TN;
    const ad = Math.abs(d);
    c.el.style.transform = `rotateY(${i * STEP}deg) translateZ(${ringR}px)${ad < 0.5 ? ` scale(${1.08 - ad * 0.16})` : ''}`;
    c.sh.style.opacity = Math.min(0.82, ad * 0.34);
    c.gl.style.backgroundPosition = `${50 + d * 60}% 0`;
    c.el.tabIndex = ad < 0.5 ? 0 : -1;
    c.el.style.pointerEvents = ad < 3.4 ? 'auto' : 'none';
  }
  show(((Math.round(tS) % TN) + TN) % TN);
  if (px >= 0) checkHot();
  if (visible) raf = requestAnimationFrame(frame);
}

export function init({ lenis: L, reduce: R, fine: F }) {
  lenis = L; reduce = R; fine = F;
  team = $('team');
  if (!team) return;
  pin = $('team-pin'); ring = $('team-ring'); stage = $('team-stage');
  glow = $('team-glow'); num = $('team-num'); tot = $('team-tot');
  info = $('team-info');

  ring.innerHTML = TEAM.map(([r, n, , c, ph], i) => {
    const light = `<div class="light" style="background:${LIGHT[c]},radial-gradient(ellipse 70% 45% at ${i % 2 ? '85%' : '15%'} 108%,#04121A,transparent 76%),var(--bg2)">${GRAIN}</div>`;
    const face = ph
      ? `<img class="t-ph" src="${esc(ph)}" alt="" decoding="async">`
      : `<span class="t-ini" aria-hidden="true">${esc(initials(r, n))}</span>`;
      return `<button class="t-card" type="button" data-i="${i}" style="--c:${DC[c]}" aria-label="${esc(r)}: ${esc(n)}">${light}${face}<span class="t-rl"><i></i>${esc(r)}</span><span class="t-gl"></span><span class="t-sh"></span></button>`;
  }).join('');
  tot.textContent = '/ ' + String(TN).padStart(2, '0');
  cards = [...ring.children].map((el) => ({
    el, sh: el.querySelector('.t-sh'), gl: el.querySelector('.t-gl'), ini: el.querySelector('.t-ini')
  }));

  const big = $('team-big');
  const big2 = big.cloneNode(true);
  big2.removeAttribute('id');
  big2.classList.add('out');
  big.after(big2);
  bigs = [big, big2];
  infos = [...info.children];

  layout();
  addEventListener('resize', layout);

  // Click a card to scroll to it
  ring.addEventListener('click', (e) => {
    const b = e.target.closest('.t-card');
    if (b) goToCard(+b.dataset.i);
  });

  // Keyboard: Left and Right arrows move to the previous or next card
  ring.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = cl(Math.round(tA) + step, 0, TN - 1);
    goToCard(i);
    cards[i].el.tabIndex = 0;
    cards[i].el.focus({ preventScroll: true });
  });

  // Pointer cursor follows the card under the mouse (mouse users only)
  if (fine) {
    pin.addEventListener('pointermove', (e) => {
      px = e.clientX;
      py = e.clientY;
      checkHot();
    });
    pin.addEventListener('pointerleave', () => {
      px = -1;
      if (hot) {
        hot = false;
        pin.classList.remove('t-hot');
      }
    });
  }

  if (fine && !reduce) {
    pin.addEventListener('pointermove', (e) => {
      tiltT = -((e.clientY / innerHeight) - 0.5) * 10;
      tiltYT = ((e.clientX / innerWidth) - 0.5) * 14;
    });
    pin.addEventListener('pointerleave', () => { tiltT = 0; tiltYT = 0; });
  }

  tA = prog(team) * (TN - 1);
  frame(performance.now());
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    cancelAnimationFrame(raf);
    raf = 0;
    lastT = 0;
    if (visible) {
      tA = prog(team) * (TN - 1);
      raf = requestAnimationFrame(frame);
    } else {
      clearShards();
    }
  }).observe(team);
}

export function tick() {
  if (!team || !visible) return;
  tA = prog(team) * (TN - 1);
}