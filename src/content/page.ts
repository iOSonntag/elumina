import {
  colourRendering,
  systemVoltage,
  warmColourTemperature,
} from '@/product/facts';

export const documentTitle =
  'LightIT – Herrliches Licht für dein Zuhause';

export const documentDescription = `LightIT ist ein Schienenlicht: Kleine Spots haften magnetisch auf einer geklebten Niedervolt-Schiene mit ${systemVoltage.text}. ${warmColourTemperature.text}, ${colourRendering.text}.`;
