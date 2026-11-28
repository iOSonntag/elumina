import homeFigure from '@/assets/photos/home-figure.jpg';
import homeMask from '@/assets/photos/home-mask.jpg';

const UNALTERED_NOTE = 'Unveränderte Originalaufnahme.';

export const realLightHeading = 'Und im echten Raum?';

export const realLightText =
  'Keine Zeichnung, sondern Aufnahmen von LightIT: eine Maske an der Wand, eine Figur auf der Holzablage. Einzelaufnahmen aus unterschiedlichen Lichtsituationen, kein Vorher-nachher- und kein Helligkeitsvergleich.';

export const realLightPhotos = [
  {
    src: homeMask,
    alt: 'Eine geschnitzte Maske mit Hörnern und langen Fransen aus Kordel an einer hellen Wand. Ein runder, warmer Lichtkreis liegt hinter ihr, der Rest des Raums bleibt im Halbdunkel.',
    caption: `Charakter an der Wand. ${UNALTERED_NOTE}`,
  },
  {
    src: homeFigure,
    alt: 'Eine steinerne Buddhafigur mit einem brennenden Teelicht in den Händen auf einer Holzablage. Warmes Licht fällt schräg von oben auf sie und wirft ihren Schatten an die Wand.',
    caption: `Ein Platz für Lieblingsstücke. Im Foto gehört auch ein brennendes Teelicht zur Szene. ${UNALTERED_NOTE}`,
  },
];
