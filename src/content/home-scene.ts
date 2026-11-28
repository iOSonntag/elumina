import havermanVaseOfFlowers from '@/assets/artworks/haverman-vase-of-flowers.jpg';
import hokusaiGreatWave from '@/assets/artworks/hokusai-great-wave.jpg';
import vanGoghIrises from '@/assets/artworks/van-gogh-irises.jpg';
import type { LightSceneDefinition } from '@/light-scene/definition';
import { warmColourTemperature } from '@/product/facts';

const LENDER = 'The Metropolitan Museum of Art, New York';
const PUBLIC_DOMAIN_NOTE = 'Gemeinfrei';

const buildControlNames = (
  spotName: string,
): { position: string; drop: string } => {
  return {
    position: `${spotName}: Platz auf der Schiene`,
    drop: `${spotName}: Höhe des Lichts an der Wand`,
  };
};

export const homeSceneHeading = 'Und jetzt bei dir.';

export const homeSceneLead = 'Räum um. Das Licht kommt mit.';

export const homeSceneText =
  'Zieh einen Spot an der Schiene entlang oder sein Licht an der Wand höher und tiefer. Setz zwei Spots auf ein Bild und einen auf die freie Wand.';

// Hung as at home, not in a row: three sizes at three heights, each with its light at rest.
export const homeScene = {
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
      placement: { positionMeters: 1.3, dropMeters: 1.1 },
      controlNames: buildControlNames('Spot über Van Goghs Iris'),
    },
  ],
  artworks: [
    {
      image: havermanVaseOfFlowers,
      alt: 'Ein üppiger Strauß aus Tulpen, Rosen und vielen anderen Blumen in einer dunklen Nische, davor Trauben und ein Pfirsich.',
      credit: {
        title: 'Margareta Haverman',
        lines: [
          '„A Vase of Flowers“, 1716',
          'Öl auf Holz',
          `${LENDER}, Purchase, 1871`,
          PUBLIC_DOMAIN_NOTE,
        ],
      },
      centrePositionMeters: 0.32,
      centreDropMeters: 1.05,
      widthMeters: 0.58,
      heightMeters: 0.75,
    },
    {
      image: hokusaiGreatWave,
      alt: 'Eine hohe Welle mit krallender Gischt über drei Booten, klein dahinter der Berg Fuji.',
      credit: {
        title: 'Katsushika Hokusai',
        lines: [
          '„Under the Wave off Kanagawa“, um 1830–32',
          'Farbholzschnitt',
          `${LENDER}, H. O. Havemeyer Collection, Bequest of Mrs. H. O. Havemeyer, 1929`,
          PUBLIC_DOMAIN_NOTE,
        ],
      },
      centrePositionMeters: 0.95,
      centreDropMeters: 0.6,
      widthMeters: 0.5,
      heightMeters: 0.35,
    },
    {
      image: vanGoghIrises,
      alt: 'Blaue Schwertlilien in einer weißen Vase vor hellem Grund, auf einem grünen Tisch.',
      credit: {
        title: 'Vincent van Gogh',
        lines: [
          '„Irises“, 1890',
          'Öl auf Leinwand',
          `${LENDER}, Gift of Adele R. Levy, 1958`,
          PUBLIC_DOMAIN_NOTE,
        ],
      },
      centrePositionMeters: 1.3,
      centreDropMeters: 1.12,
      widthMeters: 0.52,
      heightMeters: 0.42,
    },
  ],
  caption: `Illustration, keine Aufnahme: eine Wand zu Hause am Abend, drei Spots mit ${warmColourTemperature.text}.`,
  travelStartPositionMeters: null,
} satisfies LightSceneDefinition;
