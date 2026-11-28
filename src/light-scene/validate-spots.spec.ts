import { describe, expect, it } from 'vitest';

import type { LightStageSpot } from './definition';

import { stageGeometry } from './stage';
import { validateStageSpots } from './validate-spots';

// A place is a whole number of steps divided by the steps of a metre, the way the model names it,
// so a place compares equal to the value the model returns.
const stepsPerMeter = Math.round(1 / stageGeometry.stepMeters);
const spotWidthSteps = Math.round(
  stageGeometry.spotWidthMeters * stepsPerMeter,
);
const railLengthSteps = Math.round(
  stageGeometry.railLengthMeters * stepsPerMeter,
);
const railCentreSteps = railLengthSteps / 2;
const spotCount = railLengthSteps / spotWidthSteps;
const dropMeters = stageGeometry.dropRangeMeters.minimum;

// The first spot sits with its middle half a width from the end of the rail, and each next one a width further on.
const toSpotPositionSteps = (index: number): number => {
  return spotWidthSteps / 2 + index * spotWidthSteps;
};

const buildSpotAtSteps = (params: {
  name: string;
  positionSteps: number;
}): LightStageSpot => {
  return {
    name: params.name,
    placement: {
      positionMeters: params.positionSteps / stepsPerMeter,
      dropMeters: dropMeters,
    },
  };
};

const buildSpotsAWidthApart = (): LightStageSpot[] => {
  return Array.from({ length: spotCount }, (_, index) => {
    return buildSpotAtSteps({
      name: `spot ${String(index + 1)}`,
      positionSteps: toSpotPositionSteps(index),
    });
  });
};

describe('validateStageSpots', () => {
  it('passes fifteen spots a width apart, which fill the rail and keep their places', () => {
    expect(() => {
      validateStageSpots(buildSpotsAWidthApart());
    }).not.toThrow();
  });

  it('throws for a sixteenth spot on the place of another, since the full rail holds no free place for it', () => {
    const spots: LightStageSpot[] = [
      ...buildSpotsAWidthApart(),
      buildSpotAtSteps({
        name: 'sixteenth',
        positionSteps: toSpotPositionSteps(7),
      }),
    ];

    expect(() => {
      validateStageSpots(spots);
    }).toThrow('the rail holds no free place for it');
  });

  it('throws for two spots on one place of an otherwise empty rail, and names the nearest place a spot can sit', () => {
    const spots: LightStageSpot[] = [
      buildSpotAtSteps({ name: 'first', positionSteps: railCentreSteps }),
      buildSpotAtSteps({ name: 'second', positionSteps: railCentreSteps }),
    ];

    expect(() => {
      validateStageSpots(spots);
    }).toThrow(
      'The nearest place it can sit is 0.65 m along the rail, 0.25 m down the wall.',
    );
  });
});
