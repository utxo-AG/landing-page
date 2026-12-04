/*
  Web3 mockup, pure functions shared by the component (still frame at build time) and the loop.
  A pass issues one asset: PER_PASS log lines and TICKS new blocks; the block of tick TX_TICK carries its transaction.
*/
export const PER_PASS = 4;
export const SLOTS = 5;
export const TICKS = 6;
export const STRIP = 6;
export const TX_TICK = 2;
export const NEED = 3;

export const mod = (n, m) => ((n % m) + m) % m;
const pick = (list, n) => list[mod(n, list.length)];

export const carriesTx = (block) => mod(block, TICKS) === TX_TICK;
export const confirmations = (data, n) => data.confirmations.replace('{n}', n).replace('{of}', NEED);

export function asset(data, pass) {
  return {
    name: `${data.asset} ${String(data.base.count + pass + 1).padStart(4, '0')}`,
    project: pick(data.projects, pass),
    hash: pick(data.hashes, pass),
    block: data.base.block + pass * TICKS + TX_TICK,
  };
}

export function line(data, n) {
  const subject = asset(data, Math.floor(n / PER_PASS));
  const template = pick(data.lines, n);
  const fill = (text) => text.replace('{asset}', subject.name).replace('{project}', subject.project).replace('{hash}', subject.hash).replace('{block}', subject.block);
  return { tag: template.tag, text: fill(template.text), sub: fill(template.sub) };
}
