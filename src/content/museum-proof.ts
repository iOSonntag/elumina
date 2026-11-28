import museumVitrinesPoster from '@/assets/video/museum-vitrines-poster.jpg';
import museumVitrinesVideo from '@/assets/video/museum-vitrines.mp4';
import type { ObjectLabelText } from '@/design/object-label';
import { colourRendering, neutralColourTemperature } from '@/product/facts';
import { shopPageUrls } from '@/shop/addresses';

export const museumProofHeading = 'Im Einsatz im Museum Schloss Fürstenberg.';

export const museumProofStatement = `Für die Sonderausstellung „Der edle Akt. Porzellan und Erotik“ 2026 im Museum Schloss Fürstenberg hat LightIT die Präsentation der Porzellanobjekte als technischer Beleuchtungspartner unterstützt, mit Objektlicht in ${neutralColourTemperature.figureText}.`;

export const museumProofCredit =
  'Das Ausstellungsmaterial nennt LightIT als „Sponsor Beleuchtungstechnik“.';

export const museumProofLightFact: ObjectLabelText = {
  title: 'Licht in der Ausstellung',
  lines: [`${neutralColourTemperature.figureText}, ${colourRendering.text}`],
};

export const museumProofVideo = {
  src: museumVitrinesVideo,
  poster: museumVitrinesPoster,
  description:
    'Video ohne Ton, 22 Sekunden: ein langsamer Gang an den Vitrinen der Ausstellung entlang. Weiße und bemalte Porzellanfiguren stehen auf Glasböden vor roten und hellen Rückwänden und werfen klare Schatten.',
};

export const museumProofLink = {
  label: 'Die Referenz im Shop',
  href: shopPageUrls.museum,
};
