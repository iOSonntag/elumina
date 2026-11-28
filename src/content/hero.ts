import threeSpotsWarmBeams from '@/assets/photos/three-spots-warm-beams.jpg';
import {
  colourRendering,
  systemVoltage,
  warmColourTemperature,
} from '@/product/facts';

import { sectionIds } from './anchors';

export const heroHeading = ['Museumslicht.', 'Jetzt für dein Zuhause.'];

export const heroLead =
  'Elumina ist ein Schienenlicht mit kleinen Spots: Sie haften magnetisch auf einer geklebten Schiene, und du richtest sie auf das aus, was du zeigen willst.';

export const heroPrimaryAction = {
  label: 'Licht ausprobieren',
  href: `#${sectionIds.galleryScene}`,
};

export const heroQuietAction = {
  label: 'Beginner Set ansehen',
  href: `#${sectionIds.offer}`,
};

export const heroFactsLabel = 'Eckdaten';

export const heroFacts = [
  colourRendering,
  warmColourTemperature,
  systemVoltage,
];

export const heroPhoto = {
  src: threeSpotsWarmBeams,
  alt: 'Drei schwarze Spots auf einer Schiene mit Kupferleitern, ihr warmes Licht fällt schräg nach oben ins Dunkel.',
};
