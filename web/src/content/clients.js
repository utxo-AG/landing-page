/*
  Client logos, one source for the hero logo line and the reference panels.
  sokosumi-clients.json and nmkr-clients.json: { name, file, scale, featured? } (scale = optical height factor);
  hero-clients.json: the names shown in the hero line, in order.
*/
import sokosumi from './sokosumi-clients.json';
import nmkr from './nmkr-clients.json';
import hero from './hero-clients.json';

const files = import.meta.glob('../assets/{sokosumi-clients,nmkr-clients}/*.{svg,webp,png}', { eager: true, import: 'default' });
const resolve = (folder) => (entry) => ({ ...entry, image: files[`../assets/${folder}/${entry.file}`] });

export const clients = {
  sokosumi: sokosumi.map(resolve('sokosumi-clients')),
  nmkr: nmkr.map(resolve('nmkr-clients')),
};

/* The logos a reference panel shows: the featured ones of the list, or all if none is marked. */
export function shown(list) {
  const featured = list.filter((entry) => entry.featured);
  return featured.length ? featured : list;
}

export const heroClients = hero.map((name) => {
  const entry = [...clients.sokosumi, ...clients.nmkr].find((client) => client.name === name);
  if (!entry) throw new Error(`hero-clients.json: unknown client "${name}"`);
  return entry;
});
