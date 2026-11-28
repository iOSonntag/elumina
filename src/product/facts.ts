export type ProductFact = {
  name: string;
  text: string;
};

const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

const WARM_COLOUR_TEMPERATURE_KELVIN = 2700;
const NEUTRAL_COLOUR_TEMPERATURE_KELVIN = 4000;
const BEAM_ANGLE_DEGREES = 30;

// A figure never parts from its unit at the end of a line.
export const formatFigureWithUnit = (figure: string, unit: string): string => {
  return `${figure}${NO_BREAK_SPACE}${unit}`;
};

// Each fact reads as the maker's site states it, with the qualifier it carries there.
export const colourRendering: ProductFact = {
  name: 'Farbwiedergabe',
  text: `CRI${NO_BREAK_SPACE}97 typisch (LED-Herstellerangabe)`,
};

export const redRendering: ProductFact = {
  name: 'Rotwiedergabe',
  text: 'hoher R9-Wert (LED-Herstellerangabe)',
};

export const warmColourTemperature = {
  name: 'Farbtemperatur',
  kelvin: WARM_COLOUR_TEMPERATURE_KELVIN,
  text: formatFigureWithUnit(String(WARM_COLOUR_TEMPERATURE_KELVIN), 'K'),
} as const satisfies ProductFact & { kelvin: number };

// The shop sells 2700 K; 4000 K exists on request alone.
export const neutralColourTemperature = {
  name: 'Farbtemperatur auf Anfrage',
  kelvin: NEUTRAL_COLOUR_TEMPERATURE_KELVIN,
  text: `${formatFigureWithUnit(String(NEUTRAL_COLOUR_TEMPERATURE_KELVIN), 'K')} auf Anfrage`,
} as const satisfies ProductFact & { kelvin: number };

export type ColourTemperatureKelvin =
  typeof warmColourTemperature.kelvin | typeof neutralColourTemperature.kelvin;

export const beamAngle = {
  name: 'Abstrahlwinkel',
  degrees: BEAM_ANGLE_DEGREES,
  text: `${String(BEAM_ANGLE_DEGREES)}° Standardoptik`,
} as const satisfies ProductFact & { degrees: number };

export const luminousFlux: ProductFact = {
  name: 'Lichtstrom',
  text: `ca.${NO_BREAK_SPACE}${formatFigureWithUnit('85', 'lm')} je Spot, abhängig von Ausführung`,
};

export const powerPerSpot: ProductFact = {
  name: 'Leistung pro Spot',
  text: `ca.${NO_BREAK_SPACE}${formatFigureWithUnit('1,5', 'W')}`,
};

export const systemVoltage: ProductFact = {
  name: 'Systemspannung',
  text: formatFigureWithUnit('24', 'V'),
};
