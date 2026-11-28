import goyaManuelOsorio from '@/assets/artworks/goya-manuel-osorio.jpg';
import { neutralColourTemperature } from '@/product/facts';

import type { LightSceneDefinition } from '@/light-scene/definition';

import { sectionIds } from './anchors';
import { buildMetCredit } from './met-credit';

const galleryDefinition = {
  colourTemperatureKelvin: neutralColourTemperature.kelvin,
  spots: [
    {
      name: 'Galerie',
      placement: { positionMeters: 0.76, dropMeters: 0.78 },
      controlNames: {
        position: 'Platz des Spots auf der Schiene, ab ihrem linken Ende',
        drop: 'Lichtpunkt an der Wand, unter der Schiene',
      },
    },
  ],
  artworks: [
    {
      image: goyaManuelOsorio,
      alt: 'Gemälde: ein kleiner Junge in rotem Anzug mit weißer Schärpe hält eine Elster an einer Schnur. Links im Dunkel zu seinen Füßen sehen drei Katzen auf den Vogel, rechts steht ein Käfig mit Finken.',
      credit: buildMetCredit({
        artist: 'Francisco de Goya',
        title: 'Manuel Osorio Manrique de Zuñiga (1784–1792)',
        year: '1787–88',
        material: 'Öl auf Leinwand',
        creditLine: 'The Jules Bache Collection, 1949',
      }),
      centrePositionMeters: 0.75,
      centreDropMeters: 1.05,
      widthMeters: 1.1,
      heightMeters: 1.48,
    },
  ],
  caption:
    'Die Szene veranschaulicht gerichtetes Licht, sie ist keine Messung und keine Simulation der Farbwiedergabe.',
  travelStartPositionMeters: 1.38,
} satisfies LightSceneDefinition;

export const galleryScene = {
  id: sectionIds.galleryScene,
  heading: 'Zieh das Licht.',
  lead: 'Fass den Spot an der Schiene oder sein Licht an der Wand, und zieh ihn über das Bild.',
  text: 'So arbeitet Elumina an deiner Wand: Der Spot haftet magnetisch auf der Schiene. Du schiebst ihn dorthin, wo etwas zu sehen ist, und richtest ihn aus.',
  definition: galleryDefinition,
};
