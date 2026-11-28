import {
  beamAngle,
  colourRendering,
  luminousFlux,
  redRendering,
} from '@/product/facts';

type MuseumLightProperty = {
  name: string;
  text: string;
  factName: string;
  factLines: string[];
};

export const museumLightHeading = [
  'Museen beleuchten keine Räume.',
  'Sie beleuchten Dinge.',
];

export const museumLightLead =
  'Nicht jeder Raum braucht viel Licht. Aber er braucht das richtige.';

export const museumLightProperties: MuseumLightProperty[] = [
  {
    name: 'Gerichtet',
    text: 'Das Licht fällt auf ein Bild, ein Regal, eine Vase. Dazwischen bleibt es ruhiger, und der Raum bekommt Tiefe.',
    factName: beamAngle.name,
    factLines: [beamAngle.text],
  },
  {
    name: 'Farbtreu',
    text: 'Farben, Materialien und feine Details zeigen sich, wie sie gemeint sind. Auch das gesättigte Rot, das der allgemeine CRI-Mittelwert nicht erfasst.',
    factName: colourRendering.name,
    factLines: [colourRendering.text, redRendering.text],
  },
  {
    name: 'Ruhig',
    text: 'Ein kleiner Spot, der sich zurücknimmt. Sichtbar wird, was er beleuchtet.',
    factName: luminousFlux.name,
    factLines: [luminousFlux.text],
  },
];
