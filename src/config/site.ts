/**
 * Identity, contact routes and optional assets.
 * Anything set to `null` is left off the site, and the pages are designed to
 * look finished without it.
 */

interface Portrait {
  /** File name inside `src/assets/portrait/`. */
  file: string;
  alt: string;
}

interface SiteConfig {
  name: string;
  /** Shown once, on About. */
  chineseName: string;
  origin: string;
  title: string;
  description: string;
  email: string;
  github: string;
  linkedin: string;
  now: string;
  openTo: string;
  portrait: Portrait | null;
  /** File name inside `public/`, for example `atharva-patil-resume.pdf`. */
  resumePdf: string | null;
}

export const site: SiteConfig = {
  name: 'Atharva Patil',
  chineseName: '潘提爾',
  origin: 'https://atharvapatil.xyz',
  title: 'Atharva Patil · Astrophysics, machine learning and statistics',
  description:
    'Astrophysics PhD candidate in Taiwan. I build software to measure stars in crowded, dusty parts of the Milky Way, and work on machine learning and statistics.',

  email: 'atharva.patil.astro@gmail.com',
  github: 'https://github.com/ap-13',
  linkedin: 'https://www.linkedin.com/in/atharva-astro/',

  now: 'I’m calibrating u-band measurements of crowded star fields, so that a star’s brightness means the same thing in every image it appears in.',
  openTo:
    'Open to data science and machine learning roles.',

  portrait: { file: 'atharva.jpg', alt: 'Atharva Patil' },
  resumePdf: null,
};
