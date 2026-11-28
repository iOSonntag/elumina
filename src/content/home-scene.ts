import havermanVaseOfFlowers from '@/assets/artworks/haverman-vase-of-flowers.jpg';
import hokusaiGreatWave from '@/assets/artworks/hokusai-great-wave.jpg';
import vanGoghIrises from '@/assets/artworks/van-gogh-irises.jpg';
import type {
  LightSceneDefinition,
  SpotControlAxis,
} from '@/light-scene/definition';
import { warmColourTemperature } from '@/product/facts';

import { sectionIds } from './anchors';
import { buildMetCredit } from './met-credit';

const buildControlNames = (
  spotName: string,
): Record<SpotControlAxis, string> => {
  return {
    position: `${spotName}: Platz auf der Schiene`,
    drop: `${spotName}: Höhe des Lichts an der Wand`,
  };
};

// Hung as at home, not in a row: three sizes at three heights, each with its light at rest.
const homeDefinition = {
  colourTemperatureKelvin: warmColourTemperature.kelvin,
  spots: [
    {
      name: 'Blumen',
      placement: { positionMeters: 0.32, dropMeters: 1.02 },
      controlNames: buildControlNames('Spot über Havermans Blumen'),
    },
    {
      name: 'Welle',
      placement: { positionMeters: 0.95, dropMeters: 0.58 },
      controlNames: buildControlNames('Spot über Hokusais Welle'),
    },
    {
      name: 'Iris',
      placement: { positionMeters: 1.27, dropMeters: 1.1 },
      controlNames: buildControlNames('Spot über Van Goghs Iris'),
    },
  ],
  artworks: [
    {
      image: havermanVaseOfFlowers,
      alt: 'Ein üppiger Strauß aus Tulpen, Rosen und vielen anderen Blumen in einer dunklen Nische, davor Trauben und ein Pfirsich.',
      credit: buildMetCredit({
        artist: 'Margareta Haverman',
        title: 'A Vase of Flowers',
        year: '1716',
        material: 'Öl auf Holz',
        creditLine: 'Purchase, 1871',
      }),
      centrePositionMeters: 0.32,
      centreDropMeters: 1.05,
      widthMeters: 0.58,
      heightMeters: 0.75,
    },
    {
      image: hokusaiGreatWave,
      alt: 'Eine hohe Welle mit krallender Gischt über drei Booten, klein dahinter der Berg Fuji.',
      credit: buildMetCredit({
        artist: 'Katsushika Hokusai',
        title: 'Under the Wave off Kanagawa',
        year: 'um 1830–32',
        material: 'Farbholzschnitt',
        creditLine:
          'H. O. Havemeyer Collection, Bequest of Mrs. H. O. Havemeyer, 1929',
      }),
      centrePositionMeters: 0.95,
      centreDropMeters: 0.6,
      widthMeters: 0.5,
      heightMeters: 0.35,
    },
    {
      image: vanGoghIrises,
      alt: 'Blaue Schwertlilien in einer weißen Vase vor hellem Grund, auf einem grünen Tisch.',
      credit: buildMetCredit({
        artist: 'Vincent van Gogh',
        title: 'Irises',
        year: '1890',
        material: 'Öl auf Leinwand',
        creditLine: 'Gift of Adele R. Levy, 1958',
      }),
      centrePositionMeters: 1.27,
      centreDropMeters: 1.12,
      widthMeters: 0.52,
      heightMeters: 0.42,
    },
  ],
  caption: `Illustration, keine Messung: eine Wand zu Hause am Abend, drei Spots mit ${warmColourTemperature.text}.`,
  travelStartPositionMeters: null,
} satisfies LightSceneDefinition;

export const homeScene = {
  id: sectionIds.homeScene,
  heading: 'Und jetzt bei dir.',
  lead: 'Räum um. Das Licht kommt mit.',
  text: 'Zieh einen Spot an der Schiene entlang oder sein Licht an der Wand höher und tiefer. Setz zwei Spots auf ein Bild und einen auf die freie Wand.',
  definition: homeDefinition,
};
