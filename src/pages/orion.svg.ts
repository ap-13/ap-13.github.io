import type { APIRoute } from 'astro';
import { stars } from '../data/sky';

// A static plate. Group the more numerous faint stars into paths by magnitude.
export const GET: APIRoute = () => {
  const layers = new Map<number, string[]>();
  const lines: string[] = [];
  for (let i = 1; i < 40; i++) {
    const d = i % 4 ? 5 : 11;
    lines.push(`M${i * 25} 0v${d} M${i * 25} 600v-${d}`);
  }
  const lights = [];
  for (const { x, y, mag, hip } of stars) {
    const bucket = Math.round(mag * 2) / 2;
    const dots = layers.get(bucket) ?? [];
    dots.push(`M${x.toFixed(1)} ${y.toFixed(1)}h0`);
    layers.set(bucket, dots);
    if (mag <= 4.5) {
      const r = 65 / (mag + 1.7);
      lights.push(`<g transform="translate(${x} ${y})">
        <circle r="${r * 1.7}" fill="url(#${hip === 27989 ? 'amber' : 'blue'})"/>
        ${mag < 3.1 ? `<path d="M0 -${r} L1 0 0 ${r} -1 0Z M-${r} 0 L0 1 ${r} 0 0 -1Z" fill="#fff" opacity=".85"/>` : ''}
      </g>`);
    }
  }
  const points = [...layers].map(
    ([m, dots]) =>
      `<path stroke-width="${(0.7 + 10 * Math.exp(-0.35 * m)).toFixed(2)}" opacity="${Math.min(1, 1.65 - 0.119 * m).toFixed(2)}" d="${dots.join('')}"/>`,
  );
  // Connect the belt and four corners of the familiar Orion outline.
  const outline = [27989, 26727, 27366, 24436, 25930, 25336, 27989, 0, 26727, 26311, 25930]
    .map((hip, i, a) => {
      if (!hip) return '';
      const s = stars.find((s) => s.hip === hip)!;
      return (a[i - 1] ? 'L' : 'M') + s.x + ' ' + s.y;
    })
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600">
    <defs>
      <radialGradient id="ink" cx=".42" cy=".43" r=".72">
        <stop stop-color="#213e65"/><stop offset="1" stop-color="#08172e"/>
      </radialGradient>
      ${['blue', 'amber']
        .map(
          (id, i) => `<radialGradient id="${id}">
        <stop stop-color="white"/><stop offset=".12" stop-color="${i ? '#ffc193' : '#9bcaff'}" stop-opacity=".85"/>
        <stop offset=".48" stop-color="${i ? '#ff995b' : '#67adff'}" stop-opacity=".16"/>
        <stop offset="1" stop-color="${i ? '#ffa453' : '#5598ff'}" stop-opacity="0"/>
      </radialGradient>`,
        )
        .join('')}
      <pattern id="grid" patternUnits="userSpaceOnUse" width="100" height="100" y="75">
        <path d="M100 0H0V100" stroke="#bbd9f6" stroke-opacity=".24" stroke-width="1.5" fill="none"/>
      </pattern>
    </defs>
    <rect width="1000" height="600" fill="url(#ink)"/>
    <rect width="1000" height="600" fill="url(#grid)"/>
    <path d="${lines.join(' ')}" stroke="#c9e1ff" opacity=".72" stroke-width="1.5"/>
    <path d="${outline}" stroke="#aecdf5" opacity=".58" stroke-width="1.25" fill="none"/>
    ${lights.join('')}
    <g stroke="white" stroke-linecap="round">${points.join('')}</g>
  </svg>`;
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
};
