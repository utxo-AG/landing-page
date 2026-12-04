import { register } from '../../../motion/loop.js';
import { selector } from './select.js';

/*
  Stack, one pass = 12.8 s (3.2 s per layer), times on the 0.4 s grid.
   -1.2  entry: the slabs rise in from the bottom layer up, then the brackets and the panel (sp-rise)
    0    layer 1 (infrastructure) is lit, its items light one after the other, the panel shows its text
    3.2  layer 2 (API), 6.4 layer 3 (no-code tools), 9.6 layer 4 (applications), 12.8 = 0
  The script only moves .is-on between the layers and their panel faces. Still and reset: layer 1.
*/
const ENTER = 1.2;
const EACH = 3.2;

export function stack(mockup) {
  const select = selector(mockup);
  const count = mockup.querySelectorAll('.w3p-ly').length;

  register(mockup.closest('[data-section]'), {
    focus: mockup,
    enter: ENTER,
    period: count * EACH,
    steps: Array.from({ length: count }, (_, index) => ({ at: index * EACH, name: `layer-${index}`, run: () => select(index) })),
    reset: () => select(0),
    still: () => select(0),
    slow: mockup,
  });
}
