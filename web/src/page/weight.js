/*
  Weight field for display type (hero headline, closing title).
  Markup contract (components/Weighted.astro): every letter of the text is an <i> inside [data-weight];
  the weight of each letter (Manrope 200 to 800) follows a slow diagonal pulse and, while the pointer is over
  `area`, a soft field around the pointer. Positions are measured at rest relative to `area`.
  No reflow while it runs: every letter keeps its box at rest width (inline-block, inline width) and the letters
  after a heavier one move aside by transform, from the advances measured at weight 200 and 800 (otherwise the
  line is set anew every frame and its parts jump by whole pixels).
  Runs only while `area` is in view. It stays on for phones (lite mode there guards against heavy layers, this is
  light); with reduced motion and on desktops without hardware acceleration the letters keep their rest weight (CSS).
*/
const MIN = 200;
const RANGE = 600;
const REST = 0.033;
const PULSE = 0.42;
const PULSE_SPEED = 0.045;
const START = 9;

export function weight(text, area) {
  const root = document.documentElement;
  const phone = matchMedia('(max-width: 760px)').matches;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (root.classList.contains('is-lite') && !phone)) return;
  const letters = [...text.querySelectorAll('i')].map((el) => ({ el, x: 0, y: 0, line: 0, rest: 0, thin: 0, bold: 0, v: 0, shown: -1, shift: 0 }));
  const pointer = { x: 0, y: 0, on: false };
  let width = 0;
  let height = 0;
  let follow = null;
  let mix = 0;
  let t = START;
  let last = 0;
  let raf = 0;
  let visible = false;

  const widths = (wght) => {
    letters.forEach(({ el }) => { el.style.fontVariationSettings = wght ? `"wght" ${wght}` : ''; });
    return letters.map(({ el }) => el.getBoundingClientRect().width);
  };
  const measure = () => {
    letters.forEach((letter) => {
      letter.el.style.width = '';
      letter.el.style.transform = '';
      letter.shown = -1;
      letter.shift = 0;
    });
    const thin = widths(MIN);
    const bold = widths(MIN + RANGE);
    widths(0);
    const box = area.getBoundingClientRect();
    width = box.width;
    height = box.height;
    letters.forEach((letter, i) => {
      const r = letter.el.getBoundingClientRect();
      letter.x = r.left - box.left + r.width / 2;
      letter.y = r.top - box.top + r.height / 2;
      letter.line = Math.round(r.top);
      letter.rest = r.width;
      letter.thin = thin[i];
      letter.bold = bold[i];
    });
    letters.forEach((letter) => { letter.el.style.width = `${letter.rest}px`; });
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
      const wght = Math.round((MIN + RANGE * k) * 4) / 4;
      if (wght !== letter.shown) {
        letter.shown = wght;
        letter.el.style.fontVariationSettings = `"wght" ${wght}`;
      }
      if (letter.line !== line) { line = letter.line; offset = 0; }
      if (Math.abs(offset - letter.shift) > 0.02) {
        letter.shift = offset;
        letter.el.style.transform = `translateX(${offset.toFixed(2)}px)`;
      }
      offset += letter.thin + (letter.bold - letter.thin) * k - letter.rest;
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

  area.addEventListener('pointermove', (e) => {
    const box = area.getBoundingClientRect();
    pointer.x = e.clientX - box.left;
    pointer.y = e.clientY - box.top;
    pointer.on = true;
  }, { passive: true });
  ['pointerleave', 'pointercancel'].forEach((name) => area.addEventListener(name, () => { pointer.on = false; }));
  new ResizeObserver(measure).observe(area);
  document.fonts?.ready.then(measure);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !raf) {
      measure();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }).observe(area);
}
