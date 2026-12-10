import threeSpotsWarmBeams from '@/assets/photos/three-spots-warm-beams.jpg';
import type { EmphasisedTextPhrase } from '@/design/emphasised-text';

import { sectionIds } from './anchors';

export const heroHeading = ['Dein Zuhause verdient', 'nur das beste Licht.'];

export const heroLead: EmphasisedTextPhrase[] = [
  { text: 'Gutes Licht strahlt ', emphasis: 'none' },
  { text: 'herrliche Wärme', emphasis: 'stress' },
  { text: ' aus und beleuchtet ', emphasis: 'none' },
  { text: 'genau das', emphasis: 'strong' },
  { text: ', was du zeigen willst.', emphasis: 'none' },
];

export const heroPitch: EmphasisedTextPhrase[] = [
  {
    text: 'Bisher war solches Licht ein teurer Luxus – dank ',
    emphasis: 'none',
  },
  { text: 'deutscher Ingenieurskunst', emphasis: 'strong' },
  { text: ' ist es ab sofort ', emphasis: 'none' },
  { text: 'für alle da', emphasis: 'stress' },
  { text: '.', emphasis: 'none' },
];

export const heroAction = {
  label: 'Licht neu erfahren',
  href: `#${sectionIds.galleryScene}`,
};

export const heroPhoto = {
  src: threeSpotsWarmBeams,
  alt: 'Drei schwarze Spots auf einer Schiene mit Kupferleitern, ihr warmes Licht fällt schräg nach oben ins Dunkel.',
};
