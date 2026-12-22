/*
  Menu sheet (components/Nav.astro): one sheet, two views (menu, contact), two modes.
  mode "hero":   over the headline inside the home hero ([data-nav-anchor].hero), desktop only; the hero
                 gets .is-open (headline and logo line fade out). Closes when the hero is less than half visible.
  mode "screen": fixed over the whole page with scroll lock (.is-locked on <html>) and a focus trap;
                 used on phones, on pages without a hero and when opened from the bar.
  Toggles: any button[data-open="menu|contact"]; the same button closes its open view, the other one switches.
  Closes on Escape, the close button, a link inside the sheet (so in-page links scroll the unlocked page),
  and (hero mode) a click outside links and buttons.
  The bar (.bar) slides in when the page head ([data-nav-anchor]) is less than 12 % visible.
*/
const PHONE = 820;
const SWITCH = 240;
const FADE = 420;

export function sheet() {
  const panel = document.getElementById('sheet');
  if (!panel) return;
  const root = document.documentElement;
  const anchor = document.querySelector('[data-nav-anchor]');
  const hero = anchor?.classList.contains('hero') ? anchor : null;
  const bar = document.querySelector('.bar');
  const toggles = [...document.querySelectorAll('[data-open]')];
  let view = null;
  let from = null;
  let timer = 0;

  const mark = () => toggles.forEach((button) => button.setAttribute('aria-expanded', String(view === button.dataset.open)));
  const show = (name, mode) => {
    panel.dataset.view = name;
    void panel.offsetWidth;
    panel.classList.add('is-on');
    if (mode === 'screen') panel.querySelector('.s-close').focus({ preventScroll: true });
  };
  const open = (name, button) => {
    clearTimeout(timer);
    const was = view;
    const mode = was ? panel.dataset.mode : (button.closest('.bar') || !hero || innerWidth <= PHONE ? 'screen' : 'hero');
    if (!was) from = button;
    view = name;
    panel.hidden = false;
    panel.dataset.mode = mode;
    panel.setAttribute('aria-label', panel.dataset[`${name}Label`]);
    panel.setAttribute('aria-modal', String(mode === 'screen'));
    if (was) {
      panel.classList.remove('is-on');
      timer = setTimeout(() => show(name, mode), SWITCH);
    } else show(name, mode);
    hero?.classList.toggle('is-open', mode === 'hero');
    root.classList.toggle('is-locked', mode === 'screen');
    mark();
  };
  const close = (back) => {
    if (!view) return;
    view = null;
    clearTimeout(timer);
    panel.classList.remove('is-on');
    hero?.classList.remove('is-open');
    root.classList.remove('is-locked');
    mark();
    timer = setTimeout(() => { panel.hidden = true; }, FADE);
    if (back && from) from.focus({ preventScroll: true });
  };

  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-open]');
    if (button) { if (view === button.dataset.open) close(true); else open(button.dataset.open, button); return; }
    if (e.target.closest('.s-close')) { close(true); return; }
    if (view && e.target.closest('#sheet a')) { close(false); return; }
    if (view && panel.dataset.mode === 'hero' && !e.target.closest('a, button')) close(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close(true);
    if (e.key !== 'Tab' || !view || panel.dataset.mode !== 'screen') return;
    const focusable = [...panel.querySelectorAll('a, button')].filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  if (anchor) new IntersectionObserver((entries) => {
    const ratio = entries[entries.length - 1].intersectionRatio;
    bar?.classList.toggle('is-on', ratio < 0.12);
    if (ratio < 0.5 && view && panel.dataset.mode === 'hero') close(false);
  }, { threshold: [0, 0.12, 0.5] }).observe(anchor);
}
