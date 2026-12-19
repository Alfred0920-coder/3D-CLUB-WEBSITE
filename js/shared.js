/**
 * Shared math, scroll-progress, text-sampling, and particle-burst helpers.
 * Used by Hero, Three Ds, and teammate sections.
 */

/**
 * Clamp a number between min and max.
 * @param {number} v
 * @param {number} [min=0]
 * @param {number} [max=1]
 * @returns {number}
 */
export function cl(v, min = 0, max = 1) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Cubic ease-in-out on a normalized [0, 1] value.
 * @param {number} t
 * @returns {number}
 */
export function ease3(t) {
  const x = cl(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Normalized [0, 1] scroll progress through a tall pinned section.
 * @param {HTMLElement} section
 * @returns {number}
 */
export function prog(section) {
  if (!section) return 0;
  const r = section.getBoundingClientRect();
  const span = section.offsetHeight - window.innerHeight;
  if (span <= 0) return r.top <= 0 ? 1 : 0;
  return cl(-r.top / span, 0, 1);
}

/**
 * Normalized [0, 1] progress of an element moving through the viewport.
 * 0 when its top reaches the bottom of the viewport, 1 when its bottom leaves the top.
 * @param {HTMLElement} el
 * @returns {number}
 */
export function inout(el) {
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight || 1;
  return cl((vh - r.top) / (vh + r.height), 0, 1);
}

/**
 * Draw text onto an off-screen canvas and sample opaque pixels on a regular grid.
 * @param {string} text
 * @param {number} W - Logical width in CSS pixels
 * @param {number} H - Logical height in CSS pixels
 * @param {number} gap - Grid sampling step in CSS pixels
 * @param {number} [maxH] - Maximum height budget for the text
 * @param {number} [cy] - Vertical center in CSS pixels
 * @returns {Array<{x: number, y: number}>}
 */
export function sampleTxt(text, W, H, gap, maxH = H * 0.55, cy = H * 0.5) {
  if (W <= 0 || H <= 0) return [];

  const step = Math.max(2, Math.round(gap));
  const off = document.createElement('canvas');
  off.width = Math.ceil(W);
  off.height = Math.ceil(H);
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  // Start with a large font size and fit to both width and maxH.
  const maxW = W * 0.86;
  let fontSize = Math.min(maxH, W * 0.72);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = '-0.05em';
  }

  const setFont = (sz) => {
    ctx.font = `800 ${sz}px Inter, system-ui, -apple-system, sans-serif`;
  };

  setFont(fontSize);
  const measuredW = ctx.measureText(text).width;
  if (measuredW > maxW && measuredW > 0) {
    fontSize *= maxW / measuredW;
  }
  fontSize = Math.max(24, Math.floor(fontSize));

  setFont(fontSize);
  ctx.clearRect(0, 0, off.width, off.height);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, W * 0.5, cy);

  const img = ctx.getImageData(0, 0, off.width, off.height).data;
  const pts = [];
  const halfStep = Math.floor(step * 0.5);

  for (let y = halfStep; y < off.height; y += step) {
    const rowOffset = y * off.width * 4;
    for (let x = halfStep; x < off.width; x += step) {
      const alpha = img[rowOffset + x * 4 + 3];
      if (alpha > 110) {
        pts.push({ x, y });
      }
    }
  }

  return pts;
}

/**
 * Apply a radial impulse outward from (x, y) to a list of dot particles.
 * @param {Array<{x: number, y: number, vx: number, vy: number}>} points
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 * @param {number} force
 */
export function burst(points, x, y, radius, force) {
  if (!points || radius <= 0 || force === 0) return;
  const r2 = radius * radius;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const dx = p.x - x;
    const dy = p.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r2) continue;

    const d = Math.sqrt(d2);
    const falloff = 1 - d / radius;
    const impulse = force * falloff;

    if (d < 0.001) {
      const angle = (i * 2.39996) % (Math.PI * 2);
      p.vx += Math.cos(angle) * impulse;
      p.vy += Math.sin(angle) * impulse;
    } else {
      p.vx += (dx / d) * impulse;
      p.vy += (dy / d) * impulse;
    }
  }
}
