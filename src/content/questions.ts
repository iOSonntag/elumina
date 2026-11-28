import {
  builtInSupplyDimming,
  builtInSupplyPower,
  ceilingSupplyDimming,
  luminousFlux,
  neutralColourTemperature,
  powerPerSpot,
  warmColourTemperature,
} from '@/product/facts';
import { shopPageUrls } from '@/shop/addresses';

type Question = {
  question: string;
  answer: string[];
};

export const questionsHeading = 'Fragen, bevor geklebt wird.';

export const questions: Question[] = [
  {
    question: 'Wie wird die Schiene montiert?',
    answer: [
      'Sie wird auf glatte, geeignete Oberflächen geklebt. Der Untergrund sollte sauber, trocken und tragfähig sein. Kürzen lässt sie sich mit einer normalen Blechschere, direkt vor Ort.',
    ],
  },
  {
    question: 'Kann ich die Spots später versetzen?',
    answer: [
      'Ja. Die Spots haften magnetisch auf der Schiene und lassen sich verschieben, neu setzen und ausrichten, wenn sich der Raum verändert. Dafür musst du weder bohren noch umbauen.',
    ],
  },
  {
    question: 'Welche Lichtfarbe haben die Spots?',
    answer: [
      `Warmweiß mit ${warmColourTemperature.text}, die ruhige Basis für Wohnräume. Für Objekte, Arbeitsbereiche oder Ausstellungen gibt es neutraleres Licht mit ${neutralColourTemperature.text}.`,
    ],
  },
  {
    question: 'Lässt sich das Licht dimmen?',
    answer: [
      `Mit dem passenden Netzteil: Das Einbaunetzteil ${builtInSupplyPower.text} ist über einen ${builtInSupplyDimming.compoundPrefix}-Eingang dimmbar. Dazu brauchst du einen geeigneten externen ${builtInSupplyDimming.compoundPrefix}-Dimmer, der nicht im Lieferumfang ist. Das Deckennetzteil ist ${ceilingSupplyDimming.text}.`,
      'Wer nur ein- und ausschalten möchte, kann auch eine geschaltete Steckdose oder einen Smart-Plug nehmen.',
    ],
  },
  {
    question: 'Brauche ich eine Elektrofachkraft?',
    answer: [
      'Das Steckdosennetzteil steckst du in eine geeignete Steckdose. Decken- und Einbaunetzteil hängen an einem festen Netzanschluss, und Arbeiten daran übernimmt eine Elektrofachkraft.',
    ],
  },
  {
    question: 'Wie hell ist ein Spot?',
    answer: [
      `${luminousFlux.name}: ${luminousFlux.text}. ${powerPerSpot.name}: ${powerPerSpot.text}.`,
      'Das ist Akzentlicht, kein Raumlicht: Ein Spot zeigt ein Bild, eine Vase oder ein Regal, und dazwischen bleibt der Raum ruhiger.',
    ],
  },
];

export const questionsLinks = [
  { label: 'Montageanleitung', href: shopPageUrls.manual },
  { label: 'Technik und Daten', href: shopPageUrls.technology },
];
