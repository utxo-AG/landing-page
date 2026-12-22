/*
  In-page links to a far section (more than three screens away, e.g. a menu link from the bottom of the page):
  the page fades out, moves to the target and fades in again, instead of a long glide through every section
  between. Near targets keep the smooth scroll of styles/base.css. Reduced motion: a plain jump.
  The fade is .is-jumping on <html> (styles/base.css); the URL hash is updated without a second scroll.
*/
const FAR = 3;
const OUT = 260;

export function jump() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="#"]');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(link.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!target || Math.abs(target.getBoundingClientRect().top) < innerHeight * FAR) return;
    e.preventDefault();
    root.classList.add('is-jumping');
    setTimeout(() => {
      history.pushState(null, '', url.hash);
      target.scrollIntoView({ behavior: 'instant' });
      requestAnimationFrame(() => root.classList.remove('is-jumping'));
    }, OUT);
  });
}
