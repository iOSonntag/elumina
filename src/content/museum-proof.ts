import museumVitrinesPoster from '@/assets/video/museum-vitrines-poster.jpg';
import museumVitrinesVideo from '@/assets/video/museum-vitrines.mp4';
import {
  colourRendering,
  formatFigureWithUnit,
  neutralColourTemperature,
} from '@/product/facts';

import type { ShopPage } from '@/shop/addresses';

const neutralKelvinText = formatFigureWithUnit(
  String(neutralColourTemperature.kelvin),
  'K',
);

export const museumProofHeading = 'Im Einsatz im Museum Schloss Fürstenberg.';

export const museumProofStatement = `Für die Sonderausstellung „Der edle Akt. Porzellan und Erotik“ 2026 im Museum Schloss Fürstenberg hat LightIT die Präsentation der Porzellanobjekte als technischer Beleuchtungspartner unterstützt, mit Objektlicht in ${neutralKelvinText}.`;

export const museumProofCredit =
  'Das Ausstellungsmaterial nennt LightIT als „Sponsor Beleuchtungstechnik“.';

export const museumProofLightFact = {
  title: 'Licht in der Ausstellung',
  lines: [`${neutralKelvinText}, ${colourRendering.text}`],
};

export const museumProofVideo = {
  src: museumVitrinesVideo,
  poster: museumVitrinesPoster,
  description:
    'Video ohne Ton, 22 Sekunden: ein langsamer Gang an den Vitrinen der Ausstellung entlang. Weiße und bemalte Porzellanfiguren stehen auf Glasböden vor roten und hellen Rückwänden und werfen klare Schatten.',
};

export const museumProofLink: { label: string; page: ShopPage } = {
  label: 'Die Referenz im Shop',
  page: 'museum',
};
