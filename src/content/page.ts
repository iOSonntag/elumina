import {
  colourRendering,
  systemVoltage,
  warmColourTemperature,
} from '@/product/facts';

export const documentTitle =
  'Elumina von LightIT – Museumslicht für dein Zuhause';

export const documentDescription = `Elumina ist ein Schienenlicht von LightIT: Kleine Spots haften magnetisch auf einer geklebten Niedervolt-Schiene mit ${systemVoltage.text}. ${warmColourTemperature.text}, ${colourRendering.text}.`;
