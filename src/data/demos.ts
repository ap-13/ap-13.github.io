import type { ImageMetadata } from 'astro';
import afterlight from '../demos/afterlight/still.jpg';
import indiaAtlas from '../demos/india-atlas/still.jpg';

/** Interactive pieces, in the order the Demos page shows them. README.md explains how to add one. */
export interface Demo {
  title: string;
  /** Root-relative address. A page in `src/demos/<name>/` is served at `/<name>/`. */
  path: string;
  year: number;
  /** One line, set under the title. */
  line: string;
  about: string;
  image: ImageMetadata;
  alt: string;
  /** Another version of the same piece, as a smaller link. */
  other?: { path: string; link: string; about: string };
  /** Data credits and licences, one paragraph each. */
  credits?: string[];
}

export const demos: Demo[] = [
  {
    title: 'AFTERLIGHT',
    path: '/afterlight/',
    year: 2026,
    line: 'Where is your childhood now?',
    about:
      'Give an old photograph its date and watch how far that day’s light could have travelled among the real stars around the Sun. Your photograph stays on your device.',
    image: afterlight,
    alt: 'Nested glowing spheres of light around the Sun, one for each memory, with the nearby stars inside and beyond them.',
    other: {
      path: '/afterlight/gaia/',
      link: 'A second version',
      about:
        'from the same brief: 84 star systems, placed mostly with Gaia and Hipparcos data. Two Claude models built them, Sonnet the first and Opus the second.',
    },
    credits: [
      'First version. Stars: AT-HYG and HYG catalogues by David Nash, CC BY-SA 4.0, adapted, drawing on Gaia DR3 (ESA, Gaia DPAC) and Hipparcos. Place names: GeoNames, CC BY 4.0, adapted. Earth images: NASA.',
      'Second version. Stars: ESA, Gaia DPAC and ESA (Hipparcos), CC BY-NC 3.0 IGO, for non-commercial use only. HYG Database by David Nash, CC BY-SA 4.0, adapted. Cities: GeoNames, CC BY 4.0, adapted. Earth images: NASA.',
    ],
  },
  {
    title: 'India: an atlas of state symbols',
    path: '/india-atlas/',
    year: 2026,
    line: 'The animals, birds, flowers and trees that stand for each state.',
    about:
      'Choose a state or union territory on the map to see its symbols, or pick a category, such as birds or trees, and search it by name, in English or in many of India’s own scripts. It has 296 records, each with its sources, and 147 pictures. This is an early version, and I’m still adding to it.',
    image: indiaAtlas,
    alt: 'A map of India with Assam picked out in orange, beside photographs of a Himalayan monal, a cannonball flower and a one-horned rhinoceros.',
    credits: [
      'Pictures: Wikimedia Commons and iNaturalist, each credited in the atlas under Image credits. Shown above, cropped: rhinoceros by Pranav Nath and monal by Pratap Gurung, both CC BY-SA 4.0, and cannonball flower by Karthik Easvur, CC BY-SA 3.0.',
      'Map: adapted from a Wikimedia Commons map by Saravask and KCVelaga, CC BY-SA 4.0. Type: Fraunces, DM Sans and Noto, SIL Open Font License 1.1.',
    ],
  },
];
