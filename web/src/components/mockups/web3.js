import { register } from '../../motion/loop.js';
import { NEED, PER_PASS, SLOTS, STRIP, TICKS, asset, carriesTx, confirmations, line, mod } from './web3-model.js';

/*
  Web3 console, one pass = 9.6 s = one asset, all times on the 0.4 s grid. The chain grows by one block every
  1.6 s through the whole pass (0, 1.6 ... 8), independent of the asset.
   0     a new asset fades in at "API-Anfrage"; log line 1 (API call), "angefragt" steps
   0.8   the request is accepted, the token moves to "Zahlung"
   1.6   the payment is received; log line 2
   2.4   the token moves to "Bestätigung", the transaction is sent
   3.2   the new block carries the transaction (filled): 1 of 3 confirmations; log line 3
   4.8   2 of 3; 6.4 3 of 3: confirmed on chain, "bestätigt" steps, the token moves to "Auslieferung"
   7.2   delivered; log line 4 (webhook), "ausgeliefert" steps
   8.8   the asset fades out; 9.2 token and stations return to the start while hidden; 9.6 = 0
  Blocks and log lines are recycled (one element more than visible), so nothing is created or removed and the
  state is a pure function of the pass: arrange(g) is the frame right before pass g.
*/
const PERIOD = 9.6;
const ENTER = 1.6;
const STILL_AT = 4.8;

export function web3(mockup) {
  const data = JSON.parse(mockup.dataset.model);
  const flow = mockup.querySelector('.w3-flow');
  const path = mockup.querySelector('.w3-path');
  const stations = [...mockup.querySelectorAll('.w3-steps li')];
  const blocks = [...mockup.querySelectorAll('.w3-block')];
  const lines = [...mockup.querySelectorAll('.w3-line')];
  const name = mockup.querySelector('[data-name]');
  const meta = mockup.querySelector('[data-meta]');
  const blockLabel = mockup.querySelector('[data-block]');
  const counters = Object.fromEntries([...mockup.querySelectorAll('[data-count]')].map((el) => [el.dataset.count, el]));
  const CHAIN = 2;

  const blockEl = (n) => blocks[mod(n, blocks.length)];
  const lineEl = (n) => lines[mod(n, lines.length)];
  const count = (key, value) => { counters[key].textContent = data.base.count + value; };

  function station(index, state, text) {
    stations[index].dataset.state = state;
    stations[index].querySelector('[data-value]').textContent = text ?? (state === 'todo' ? '' : data.stations[index][state]);
  }

  function moveTo(index) {
    path.style.setProperty('--at', index);
  }

  function confirm(n) {
    path.style.setProperty('--confs', n);
    if (n > 0 && n < NEED) station(CHAIN, 'active', confirmations(data, n));
  }

  function placeBlocks(latest) {
    for (let age = 0; age <= STRIP; age++) {
      const el = blockEl(latest - age);
      el.style.setProperty('--slot', STRIP - 1 - age);
      el.classList.toggle('is-tx', carriesTx(latest - age));
      el.classList.toggle('is-out', age === STRIP);
    }
    blockLabel.textContent = data.base.block + latest;
  }

  function placeLines(latest) {
    for (let age = 0; age <= SLOTS; age++) {
      const el = lineEl(latest - age);
      el.style.setProperty('--slot', SLOTS - 1 - age);
      el.classList.toggle('is-out', age === SLOTS);
      el.classList.toggle('is-new', age === 0);
    }
  }

  function writeLine(n) {
    const content = line(data, n);
    const el = lineEl(n);
    el.querySelector('[data-tag]').textContent = content.tag;
    el.querySelector('[data-text]').textContent = content.text;
    el.querySelector('[data-sub]').textContent = content.sub;
  }

  function enter(el, slot, prepare) {
    el.classList.add('is-off', 'is-out');
    el.style.setProperty('--slot', slot);
    prepare?.();
    el.offsetHeight;
    el.classList.remove('is-off');
  }

  function mine(n) {
    enter(blockEl(n), STRIP, () => blockEl(n).classList.toggle('is-tx', carriesTx(n)));
    placeBlocks(n);
  }

  function log(n) {
    enter(lineEl(n), SLOTS, () => writeLine(n));
    placeLines(n);
  }

  function park() {
    stations.forEach((_, index) => station(index, 'todo'));
    moveTo(0);
    confirm(0);
  }

  function arrange(g) {
    [...blocks, ...lines].forEach((el) => el.classList.remove('is-off'));
    for (let age = 0; age <= SLOTS; age++) writeLine(g * PER_PASS - 1 - age);
    placeLines(g * PER_PASS - 1);
    placeBlocks(g * TICKS - 1);
    park();
    flow.classList.add('is-swap');
    Object.keys(counters).forEach((key) => count(key, g));
  }

  function request(g) {
    const next = asset(data, g);
    name.textContent = next.name;
    meta.textContent = next.project;
    station(0, 'active');
    flow.classList.remove('is-swap');
    log(g * PER_PASS);
    count('requested', g + 1);
  }

  function accept() {
    station(0, 'done');
    station(1, 'active');
    moveTo(1);
  }

  function paid(g) {
    station(1, 'done');
    log(g * PER_PASS + 1);
  }

  function send() {
    station(CHAIN, 'active');
    moveTo(CHAIN);
  }

  function include(g) {
    confirm(1);
    log(g * PER_PASS + 2);
  }

  function confirmed(g) {
    confirm(NEED);
    station(CHAIN, 'done');
    station(3, 'active');
    moveTo(3);
    count('confirmed', g + 1);
  }

  function deliver(g) {
    station(3, 'done');
    log(g * PER_PASS + 3);
    count('delivered', g + 1);
  }

  const steps = [
    ...Array.from({ length: TICKS }, (_, k) => ({ at: k * 1.6, run: (g) => mine(g * TICKS + k) })),
    { at: 0, name: 'request', run: request },
    { at: 0.8, name: 'pay', run: accept },
    { at: 1.6, run: paid },
    { at: 2.4, name: 'chain', run: send },
    { at: 3.2, run: include },
    { at: 4.8, run: () => confirm(2) },
    { at: 6.4, name: 'deliver', run: confirmed },
    { at: 7.2, run: deliver },
    { at: 8.8, name: 'next', run: () => flow.classList.add('is-swap') },
    { at: 9.2, run: park },
  ].sort((a, b) => a.at - b.at);

  const setup = () => arrange(0);
  function still() {
    setup();
    steps.filter((step) => step.at <= STILL_AT).forEach((step) => step.run(0));
  }

  setup();
  register(mockup.closest('[data-section]'), {
    focus: mockup,
    enter: ENTER,
    period: PERIOD,
    steps,
    still,
    reset: setup,
    slow: mockup.querySelector('.w3-win'),
  });
}
