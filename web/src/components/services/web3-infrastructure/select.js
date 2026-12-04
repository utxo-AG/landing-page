/* Shared by the visuals of this page: shows one of several faces. Parts carry data-f (their index); the root gets --sel. */
export function selector(root) {
  const parts = [...root.querySelectorAll('[data-f]')];
  return (index) => {
    parts.forEach((part) => part.classList.toggle('is-on', Number(part.dataset.f) === index));
    root.style.setProperty('--sel', index);
  };
}
