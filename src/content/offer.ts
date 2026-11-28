import type { ImageMetadata } from 'astro';

import beginnerSetPhoto from '@/assets/photos/beginner-set.jpg';
import {
  builtInSupplyDimming,
  builtInSupplyPower,
  ceilingSupplyDimming,
  colourRendering,
  formatFigureWithUnit,
  plugInSupplyPower,
  warmColourTemperature,
} from '@/product/facts';
import { BEGINNER_SET_HANDLE } from '@/shop/addresses';
import type { ShopProductHandle } from '@/shop/addresses';

type OfferPart = {
  handle: ShopProductHandle;
  name: string;
  lines: string[];
};

type OfferPartGroup = {
  name: string;
  parts: OfferPart[];
};

const ELECTRICIAN_LINE = 'Anschluss durch eine Elektrofachkraft';

const spotLines = [
  'Magnetische Leuchte für die Schiene',
  `${warmColourTemperature.text}, ${colourRendering.text}`,
];

const railLines = [
  'Die Basis des Systems, geklebt statt gebohrt',
  'Entlang von Möbeln, Wänden oder Decken',
];

export const offerHeading = [
  'Eine Schiene, drei Spots, ein Netzteil.',
  'So fängt Museumslicht an.',
];

export const offerPriceMissingText = 'Preis im Shop';

export const offerPriceNoteText = 'inkl. MwSt., zzgl. Versand';

export const beginnerSet = {
  handle: BEGINNER_SET_HANDLE,
  name: 'Beginner Set',
  text: 'Drei Lichtakzente auf einem Regal: Jeden Spot richtest du auf ein anderes Objekt. Räumst du um, versetzt du die Spots auf der Schiene und richtest sie neu aus.',
  contentsTitle: 'Im Set',
  lines: [
    `3 schwarze Spots, ${warmColourTemperature.text}`,
    `${formatFigureWithUnit('1,5', 'm')} schwarze Schiene`,
    `Schwarzes Steckdosennetzteil, ${plugInSupplyPower.text}, mit Einspeisung`,
  ],
  actionLabel: 'Beginner Set im Shop',
  photo: {
    src: beginnerSetPhoto,
    alt: 'Das Beginner Set, ausgelegt auf grauem Grund: drei schwarze Spots, die aufgerollte schwarze Schiene mit ihren Kupferleitern, das Steckdosennetzteil mit Kabel und Einspeisung und drei Steckdosenadapter.',
  },
} satisfies OfferPart & {
  text: string;
  contentsTitle: string;
  actionLabel: string;
  photo: { src: ImageMetadata; alt: string };
};

export const offerPartsHeading = 'Einzeln';

export const offerPartsLead =
  'Jedes Teil gibt es auch für sich, zum Ergänzen oder für eine eigene Linie.';

export const offerPartActionLabel = 'Im Shop ansehen';

export const offerPartGroups: OfferPartGroup[] = [
  {
    name: 'Spots',
    parts: [
      {
        handle: 'spot-light-black',
        name: 'Spot Light schwarz',
        lines: spotLines,
      },
      { handle: 'spot-light-white', name: 'Spot Light weiß', lines: spotLines },
    ],
  },
  {
    name: 'Schiene',
    parts: [
      {
        handle: 'schiene-schwarz-pro-meter',
        name: 'Schiene schwarz pro Meter',
        lines: railLines,
      },
      {
        handle: 'schiene-weiss-pro-meter',
        name: 'Schiene weiß pro Meter',
        lines: railLines,
      },
    ],
  },
  {
    name: 'Netzteile',
    parts: [
      {
        handle: 'steckdosennetzteil-schwarz-15w',
        name: `Steckdosennetzteil schwarz ${plugInSupplyPower.text}`,
        lines: [
          `Für die Steckdose, mit ${formatFigureWithUnit('3', 'm')} Kabel und internationalen Adaptern`,
          'Für bis zu 10 Leuchten',
        ],
      },
      {
        handle: 'deckennetzteil-weiss-25w',
        name: `Deckennetzteil weiß ${formatFigureWithUnit('25', 'W')}`,
        lines: [
          'Für einen vorhandenen Netzanschluss an der Decke',
          `Für bis zu 16 Leuchten, ${ceilingSupplyDimming.text}`,
          ELECTRICIAN_LINE,
        ],
      },
      {
        handle: 'einbaunetzteil-60w',
        name: `Einbaunetzteil ${builtInSupplyPower.text}, ${builtInSupplyDimming.text} dimmbar (ohne Dimmer)`,
        lines: [
          'Für Einbauten in Möbel und Ausbau',
          'Für bis zu 40 Leuchten',
          `Dimmbar mit einem externen ${builtInSupplyDimming.compoundPrefix}-Dimmer, der nicht im Lieferumfang ist`,
          ELECTRICIAN_LINE,
        ],
      },
    ],
  },
];
