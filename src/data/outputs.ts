/**
 * Selected publications, posters and talks, shown on Research and the résumé.
 * A list with no entries is left out of the page, heading included.
 */
export interface Output {
  type: 'publication' | 'poster' | 'talk';
  title: string;
  /** As printed, for example "Patil, A., and Colleague, B." */
  authors?: string;
  /** Journal, conference or host institution. */
  venue: string;
  year: number;
  url?: string;
}

export const outputs: Output[] = [
  {
    type: 'publication',
    title: 'India’s First Robotic Eye for Time-domain Astrophysics: The GROWTH-India Telescope',
    authors: 'Kumar et al. (including A. Patil)',
    venue: 'The Astronomical Journal',
    year: 2022,
    url: 'https://doi.org/10.3847/1538-3881/ac7bea',
  },
  // {
  //   type: 'talk',
  //   title: 'Title of the talk',
  //   venue: 'Name of the meeting, City',
  //   year: 2026,
  //   url: 'https://example.org/slides',
  // },
];
