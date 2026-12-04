import { register } from '../../../motion/loop.js';
import { selector } from './select.js';

/*
  Integration, one pass = 12.8 s (3.2 s per call), times on the 0.4 s grid.
   -1.6  entry: the window rises (CSS)
    0    call 1, a request from the shop: the marker sits on the system, the wire runs towards the API,
         the card shows the call, its fields and the answer
    3.2  call 2, a webhook to the ERP (the wire runs back); 6.4 call 3, a webhook to the shop;
    9.6  call 4, a request from the customer portal; 12.8 = 0
  The script moves .is-on between the faces ([data-f]) and the systems and sets --sys and data-dir. Still and reset: call 1.
*/
const ENTER = 1.6;
const EACH = 3.2;

export function hooks(mockup) {
  const view = mockup.querySelector('.w3p-hk');
  const calls = [...mockup.querySelectorAll('.w3p-hk-card [data-f]')];
  const systems = [...mockup.querySelectorAll('[data-sys]')];
  const number = mockup.querySelector('[data-n]');
  const show = selector(mockup);

  function select(index) {
    const { dir, system } = calls[index].dataset;
    show(index);
    view.dataset.dir = dir;
    view.style.setProperty('--sys', system);
    systems.forEach((el) => el.classList.toggle('is-on', el.dataset.sys === system));
    number.textContent = index + 1;
  }

  register(mockup.closest('[data-section]'), {
    focus: mockup,
    enter: ENTER,
    period: calls.length * EACH,
    steps: calls.map((_, index) => ({ at: index * EACH, name: `call-${index}`, run: () => select(index) })),
    reset: () => select(0),
    still: () => select(0),
    slow: mockup,
  });
}
