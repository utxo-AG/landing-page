import { register } from '../../../motion/loop.js';
import { selector } from './select.js';

/*
  Smart contract, one pass = 14.4 s = two cases of 7.2 s each, times on the 0.4 s grid. Per case (c = 0 or 7.2):
   c+0    the case opens: payment at the buyer, asset at the provider, no rule checked yet
   c+0.8  both are deposited: the tokens move into the contract
   c+2    rule 1 is checked, c+2.8 rule 2, c+3.6 rule 3 (a tick, or a bar when the rule is not met)
   c+4.4  the contract settles: rules met, the tokens swap sides; otherwise both return. The result appears
   c+6.4  tokens and states fade; c+6.8 the tokens go back to the start while hidden
  Positions on the track: 0 buyer, 1 contract, 2 provider (--pay, --asset). Still: case 1 settled. Reset: case 1 open.
*/
const ENTER = 1.6;
const EACH = 7.2;
const HOME = { pay: 0, asset: 2 };

export function contract(mockup) {
  const data = JSON.parse(mockup.dataset.model);
  const view = mockup.querySelector('.w3p-ct');
  const rules = [...mockup.querySelectorAll('.w3p-ct-rules li')];
  const sides = Object.fromEntries([...mockup.querySelectorAll('[data-side]')].map((el) => [el.dataset.side, el]));
  const select = selector(mockup);

  function move(pay, asset) {
    view.style.setProperty('--pay', pay);
    view.style.setProperty('--asset', asset);
  }

  function say(texts) {
    Object.entries(sides).forEach(([side, el]) => { el.textContent = texts[side]; });
  }

  function open(index) {
    select(index);
    view.dataset.phase = 'open';
    view.classList.remove('is-wrap');
    rules.forEach((rule) => { rule.dataset.check = ''; });
    move(HOME.pay, HOME.asset);
    say(data.states.open);
  }

  function hold() {
    view.dataset.phase = 'held';
    move(1, 1);
    say(data.states.held);
  }

  function check(index, rule) {
    rules[rule].dataset.check = data.cases[index].checks[rule] ? 'yes' : 'no';
  }

  function settle(index) {
    const item = data.cases[index];
    const met = item.checks.every(Boolean);
    view.dataset.phase = 'settled';
    move(met ? HOME.asset : HOME.pay, met ? HOME.pay : HOME.asset);
    say(item);
  }

  function still() {
    open(0);
    rules.forEach((_, rule) => check(0, rule));
    settle(0);
  }

  const steps = data.cases.flatMap((_, index) => {
    const c = index * EACH;
    return [
      { at: c, name: `case-${index}`, run: () => open(index) },
      { at: c + 0.8, run: hold },
      ...rules.map((_, rule) => ({ at: c + 2 + rule * 0.8, run: () => check(index, rule) })),
      { at: c + 4.4, name: `settle-${index}`, run: () => settle(index) },
      { at: c + 6.4, run: () => view.classList.add('is-wrap') },
      { at: c + 6.8, run: () => move(HOME.pay, HOME.asset) },
    ];
  });

  register(mockup.closest('[data-section]'), {
    focus: mockup,
    enter: ENTER,
    period: data.cases.length * EACH,
    steps,
    reset: () => open(0),
    still,
    slow: mockup,
  });
  if (!mockup.closest('.is-in')) open(0);
}
