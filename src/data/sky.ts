import catalogue from './orion.json';

// XHIP via D3-Celestial. J2000, plate carrée, north up and east left.
// The plate is 1000 × 600 at 25 units per degree.
export const stars = catalogue.map((row) => {
  const [hip, ra, dec, mag] = row as [number, number, number, number];
  return { hip, ra, dec, mag, x: (104 - ra) * 25, y: (11 - dec) * 25 };
});
export const targets = [
  [26311, 'Alnilam'],
  [27989, 'Betelgeuse'],
  [25336, 'Bellatrix'],
  [24436, 'Rigel'],
  [27366, 'Saiph'],
].map(([id, name]) => {
  const star = stars.find((s) => s.hip === id);
  if (!star) throw new Error('Missing chart target ' + id);
  return { ...star, name: String(name) };
});
export const catalogueURL =
  'https://github.com/ofrohn/d3-celestial/tree/7e720a3de062059d4c5400a379146a601d9010e0/data';
