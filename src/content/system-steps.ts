import type { LightStageDefinition } from '@/light-scene/definition';
import { luminousFlux, warmColourTemperature } from '@/product/facts';
import type { ShopPage } from '@/shop/addresses';

type SystemStep = {
  name: string;
  text: string;
};

type SystemLimit = {
  title: string;
  lines: string[];
};

export const systemStepsHeading = 'Kleben, aufsetzen, einstecken.';

export const systemStepsLead =
  'Eine Schiene, die Spots, ein Netzteil. In drei Schritten steht das System an der Wand, in der Reihenfolge der Anleitung.';

export const systemSteps: SystemStep[] = [
  {
    name: 'Die Schiene kleben',
    text: 'Markiere die Position der Schiene, bevor du klebst. Bei Bedarf schneidest du sie mit einer Blechschere zu und führst sie dann von einem Ende aus entlang der Markierung.',
  },
  {
    name: 'Einspeisung und Spots aufsetzen',
    text: 'Bei ausgestecktem Netzteil setzt du die Einspeisung auf die Schiene, dann die Spots, magnetisch. Richte jeden auf das aus, was du beleuchten möchtest.',
  },
  {
    name: 'Einstecken',
    text: 'Wenn alles sitzt, steckst du das Netzteil in eine Steckdose. Das Licht ist an.',
  },
];

export const systemLimitsHeading = 'Gut zu wissen';

export const systemLimits: SystemLimit[] = [
  {
    title: 'Netzanschluss',
    lines: [
      'Feste Netzanschlüsse gehören in die Hände einer Elektrofachkraft.',
    ],
  },
  {
    title: 'Magnete',
    lines: [
      'Die Spots enthalten starke Magnete. Halte Abstand zu Herzschrittmachern.',
    ],
  },
  {
    title: luminousFlux.name,
    lines: [
      luminousFlux.text,
      'Gezieltes Akzentlicht für einzelne Dinge, kein Licht für den ganzen Raum.',
    ],
  },
];

export const systemManualLink = {
  label: 'Zur Anleitung im Shop',
  page: 'manual',
} satisfies { label: string; page: ShopPage };

// A picture of the steps beside it, not a control: one spot on a bare wall.
export const systemStage = {
  colourTemperatureKelvin: warmColourTemperature.kelvin,
  spots: [
    {
      name: 'System',
      placement: { positionMeters: 0.75, dropMeters: 0.95 },
    },
  ],
  artworks: [],
} satisfies LightStageDefinition;
