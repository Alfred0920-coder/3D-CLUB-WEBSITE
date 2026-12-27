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

/**
 * Split an element into triangular clip-path shard clones for scatter/assemble effects.
 * At progress >= 1, displays the single unclipped copy so there are no seams.
 * @param {HTMLElement} el
 * @param {number} [cols=3]
 * @param {number} [rows=2]
 * @param {{ spread?: number, rot?: number }} [opts]
 * @returns {{ setProgress: (p: number, fadeOut?: boolean) => void, destroy: () => void }}
 */
export function shardify(el, cols = 3, rows = 2, opts = {}) {
  const noop = { setProgress() {}, destroy() {} };
  if (!el) return noop;

  const spread = opts.spread ?? 95;
  const maxRot = opts.rot ?? 24;
  const originalHTML = el.innerHTML;
  const labelText = el.getAttribute('aria-label') || el.textContent.trim();
  if (labelText && !el.getAttribute('aria-label')) {
    el.setAttribute('aria-label', labelText);
  }

  const cs = window.getComputedStyle(el);
  if (cs.position === 'static') {
    el.style.position = 'relative';
  }

  const base = document.createElement('span');
  base.className = 'shard-base';
  base.style.display = 'block';
  base.innerHTML = originalHTML;

  const layer = document.createElement('span');
  layer.className = 'shard-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText =
    'position:absolute;inset:0;pointer-events:none;display:block;visibility:hidden;';

  const shards = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    const y0 = ((r / rows) * 100).toFixed(3);
    const y1 = (((r + 1) / rows) * 100).toFixed(3);
    for (let c = 0; c < cols; c++) {
      const x0 = ((c / cols) * 100).toFixed(3);
      const x1 = (((c + 1) / cols) * 100).toFixed(3);
      const polys = [
        `polygon(${x0}% ${y0}%, ${x1}% ${y0}%, ${x0}% ${y1}%)`,
        `polygon(${x1}% ${y0}%, ${x1}% ${y1}%, ${x0}% ${y1}%)`
      ];

      for (let t = 0; t < 2; t++) {
        const clone = document.createElement('span');
        clone.className = 'shard-piece';
        clone.setAttribute('aria-hidden', 'true');
        clone.innerHTML = originalHTML;
        clone.style.cssText =
          `position:absolute;inset:0;display:block;clip-path:${polys[t]};will-change:transform,opacity;transform-origin:center center;`;

        const s1 = Math.sin((idx + 1) * 12.9898) * 43758.5453;
        const s2 = Math.sin((idx + 1) * 78.233) * 43758.5453;
        const rx = (s1 - Math.floor(s1)) * 2 - 1;
        const ry = (s2 - Math.floor(s2)) * 2 - 1;
        const rr = (((idx * 7) % 11) / 5.5 - 1) * maxRot;

        const cx = (c + 0.5) / cols - 0.5;
        const cy = (r + 0.5) / rows - 0.5;
        const dx = (cx * 1.4 + rx * 0.65) * spread;
        const dy = (cy * 1.4 + ry * 0.65) * spread;

        layer.appendChild(clone);
        shards.push({ el: clone, dx, dy, rot: rr });
        idx++;
      }
    }
  }

  el.innerHTML = '';
  el.appendChild(base);
  el.appendChild(layer);

  function setProgress(p, fadeOut = false) {
    const clamped = cl(p, 0, 1);
    if (clamped >= 0.995) {
      base.style.opacity = '1';
      layer.style.visibility = 'hidden';
      return;
    }

    base.style.opacity = '0';
    layer.style.visibility = 'visible';
    const inv = 1 - ease3(clamped);

    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      const tx = s.dx * inv;
      const ty = s.dy * inv;
      const rot = s.rot * inv;
      s.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
      s.el.style.opacity = fadeOut ? String(cl(clamped * 1.25, 0, 1)) : '1';
    }
  }

  function destroy() {
    el.innerHTML = originalHTML;
  }

  return { setProgress, destroy };
}
