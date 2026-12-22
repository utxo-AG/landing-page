/*
  Weight field for display type (hero headline, closing title).
  Markup contract (components/Weighted.astro): every letter of the text is an <i> inside [data-weight].
  The weight of each letter (Manrope 200 to 800) follows a slow diagonal pulse and, while the pointer is over
  `area`, a soft field around the pointer.

  Drawn on a canvas over the text, from the outlines of each glyph at weight 200 and 800 (page/glyphs.json,
  scripts/glyphs.py), interpolated per letter; letters after a heavier one move aside by the interpolated advance.
  The DOM letters keep the layout and the accessible text and turn transparent where the canvas draws them.
  Changing the font weight of DOM letters every frame made the browser set and raster the text anew each time,
  which stuttered on phones.

  Runs only while `area` is in view. Off with reduced motion and on desktops without hardware acceleration
  (lite mode outside phones): the DOM letters then show at rest weight (CSS).
*/
import font from './glyphs.json';

const REST = 0.033;
const PULSE = 0.42;
const PULSE_SPEED = 0.045;
const START = 9;
const MAX_RATIO = 2;

export function weight(text, area) {
  const root = document.documentElement;
  const phone = matchMedia('(max-width: 760px)').matches;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (root.classList.contains('is-lite') && !phone)) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'wt-canvas';
  text.append(canvas);

  const letters = [...text.querySelectorAll('i')]
    .map((el) => ({ el, glyph: font.glyphs[el.textContent], x: 0, y: 0, left: 0, base: 0, line: 0, v: 0 }))
    .filter((letter) => letter.glyph);
  letters.forEach((letter) => letter.el.classList.add('wt-drawn'));
  const pointer = { x: 0, y: 0, on: false };
  let width = 0;
  let height = 0;
  let size = 0;
  let spacing = 0;
  let pad = 0;
  let ratio = 1;
  let color = '';
  let follow = null;
  let mix = 0;
  let t = START;
  let last = 0;
  let raf = 0;
  let visible = false;

  const advance = (glyph, k) => (glyph[3] + (glyph[4] - glyph[3]) * k) * (size / font.upm) + spacing;

  const measure = () => {
    const style = getComputedStyle(text);
    size = parseFloat(style.fontSize);
    spacing = parseFloat(style.letterSpacing) || 0;
    color = style.color;
    pad = size * 0.4;
    const box = area.getBoundingClientRect();
    const own = text.getBoundingClientRect();
    width = box.width;
    height = box.height;
    ratio = Math.min(devicePixelRatio || 1, MAX_RATIO);
    canvas.style.left = `${-pad}px`;
    canvas.style.top = `${-pad}px`;
    canvas.style.width = `${own.width + pad * 2}px`;
    canvas.style.height = `${own.height + pad * 2}px`;
    canvas.width = Math.round((own.width + pad * 2) * ratio);
    canvas.height = Math.round((own.height + pad * 2) * ratio);
    const probe = document.createElement('b');
    probe.style.cssText = 'display:inline-block;width:0;height:0';
    letters[0]?.el.append(probe);
    const baseline = letters[0] ? probe.getBoundingClientRect().top - letters[0].el.getBoundingClientRect().top : 0;
    probe.remove();
    letters.forEach((letter) => {
      const r = letter.el.getBoundingClientRect();
      letter.x = r.left - box.left + r.width / 2;
      letter.y = r.top - box.top + r.height / 2;
      letter.left = r.left - own.left + pad;
      letter.base = r.top - own.top + baseline + pad;
      letter.line = Math.round(r.top);
    });
  };

  const draw = (dt) => {
    const radius = Math.max(width * 0.17, 92);
    const ease = (k) => 1 - Math.exp(-dt * k);
    if (pointer.on) {
      if (!follow || mix < 0.02) follow = { x: pointer.x, y: pointer.y };
      follow.x += (pointer.x - follow.x) * ease(7);
      follow.y += (pointer.y - follow.y) * ease(7);
    }
    mix += ((pointer.on ? 1 : 0) - mix) * ease(2.2);
    const crest = (((t * PULSE_SPEED) % 1.6) - 0.3) * (width + height * 0.6);
    const scale = size / font.upm;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = color;
    let line = null;
    let offset = 0;
    letters.forEach((letter) => {
      const w = (letter.x + letter.y * 0.6 - crest) / (radius * 2.1);
      let target = PULSE * Math.exp(-w * w) * (1 - mix);
      if (follow && mix > 0.001) {
        const dx = letter.x - follow.x;
        const dy = (letter.y - follow.y) * 1.25;
        target += Math.exp(-(dx * dx + dy * dy) / (radius * radius)) * mix;
      }
      letter.v += (target - letter.v) * ease(6);
      const k = letter.v * (1 - REST) + REST;
      if (letter.line !== line) { line = letter.line; offset = 0; }
      const [ops, thin, bold] = letter.glyph;
      const ox = letter.left + offset;
      const oy = letter.base;
      const px = (n) => ox + (thin[n] + (bold[n] - thin[n]) * k) * scale;
      const py = (n) => oy - (thin[n + 1] + (bold[n + 1] - thin[n + 1]) * k) * scale;
      ctx.beginPath();
      for (let o = 0, n = 0; o < ops.length; o++) {
        const op = ops[o];
        if (op === 'M') { ctx.moveTo(px(n), py(n)); n += 2; }
        else if (op === 'L') { ctx.lineTo(px(n), py(n)); n += 2; }
        else if (op === 'Q') { ctx.quadraticCurveTo(px(n), py(n), px(n + 2), py(n + 2)); n += 4; }
        else ctx.closePath();
      }
      ctx.fill('nonzero');
      offset += advance(letter.glyph, k) - advance(letter.glyph, REST);
    });
  };

  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    t += dt;
    draw(dt);
    if (visible) raf = requestAnimationFrame(frame);
  };
  const resize = () => { measure(); draw(0.016); };

  area.addEventListener('pointermove', (e) => {
    const box = area.getBoundingClientRect();
    pointer.x = e.clientX - box.left;
    pointer.y = e.clientY - box.top;
    pointer.on = true;
  }, { passive: true });
  ['pointerleave', 'pointercancel'].forEach((name) => area.addEventListener(name, () => { pointer.on = false; }));
  new ResizeObserver(resize).observe(area);
  document.fonts?.ready.then(resize);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }).observe(area);
}
