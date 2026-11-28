import type { StageGeometry } from './stage';

export type SpotPlacement = {
  positionMeters: number;
  dropMeters: number;
};

type LightPool = {
  radiusAcrossMeters: number;
  radiusAlongMeters: number;
  strength: number;
};

type SpotPlacementLimits = {
  positionMeters: { minimum: number; maximum: number };
  dropMeters: { minimum: number; maximum: number };
};

type SpotStyle = Record<
  | '--spot-position'
  | '--spot-drop'
  | '--pool-radius-across'
  | '--pool-radius-along'
  | '--pool-strength',
  string
>;

const STYLE_DECIMALS = 4;

const clampNumber = (
  value: number,
  minimum: number,
  maximum: number,
): number => {
  return Math.min(Math.max(value, minimum), maximum);
};

const formatStyleNumber = (value: number): string => {
  return String(Number(value.toFixed(STYLE_DECIMALS)));
};

// A spot sits with its whole foot on the rail, so its middle keeps half a width from either end.
export const getSpotPlacementLimits = (
  geometry: StageGeometry,
): SpotPlacementLimits => {
  return {
    positionMeters: {
      minimum: geometry.spotWidthMeters / 2,
      maximum: geometry.railLengthMeters - geometry.spotWidthMeters / 2,
    },
    dropMeters: {
      minimum: geometry.dropRangeMeters.minimum,
      maximum: geometry.dropRangeMeters.maximum,
    },
  };
};

const findNearestFreeStep = (params: {
  targetStep: number;
  occupiedSteps: number[];
  widthSteps: number;
  minimumStep: number;
  maximumStep: number;
}): number => {
  const isFree = (step: number): boolean => {
    return (
      step >= params.minimumStep &&
      step <= params.maximumStep &&
      params.occupiedSteps.every(
        (occupiedStep) => Math.abs(step - occupiedStep) >= params.widthSteps,
      )
    );
  };
  const candidateSteps = [
    params.targetStep,
    ...params.occupiedSteps.flatMap((occupiedStep) => [
      occupiedStep - params.widthSteps,
      occupiedStep + params.widthSteps,
    ]),
  ].filter(isFree);

  // A full rail leaves no free place; the spot then stays where the hand holds it.
  return candidateSteps.reduce((nearestStep, step) => {
    const distance = Math.abs(step - params.targetStep);
    const nearestDistance = Math.abs(nearestStep - params.targetStep);

    if (distance < nearestDistance) {
      return step;
    }

    if (distance === nearestDistance && step < nearestStep) {
      return step;
    }

    return nearestStep;
  }, candidateSteps[0] ?? params.targetStep);
};

// Every place is a whole number of steps, so a clamped place is the value its range input shows.
export const clampSpotPlacement = (params: {
  placement: SpotPlacement;
  occupiedPositionsMeters: number[];
  geometry: StageGeometry;
}): SpotPlacement => {
  const limits = getSpotPlacementLimits(params.geometry);
  const stepsPerMeter = Math.round(1 / params.geometry.stepMeters);
  const toSteps = (meters: number): number => {
    return Math.round(meters * stepsPerMeter);
  };
  const minimumStep = toSteps(limits.positionMeters.minimum);
  const maximumStep = toSteps(limits.positionMeters.maximum);
  const positionStep = findNearestFreeStep({
    targetStep: clampNumber(
      toSteps(params.placement.positionMeters),
      minimumStep,
      maximumStep,
    ),
    occupiedSteps: params.occupiedPositionsMeters.map(toSteps),
    widthSteps: toSteps(params.geometry.spotWidthMeters),
    minimumStep: minimumStep,
    maximumStep: maximumStep,
  });
  const dropStep = clampNumber(
    toSteps(params.placement.dropMeters),
    toSteps(limits.dropMeters.minimum),
    toSteps(limits.dropMeters.maximum),
  );

  return {
    positionMeters: positionStep / stepsPerMeter,
    dropMeters: dropStep / stepsPerMeter,
  };
};

export const projectLightPool = (
  dropMeters: number,
  geometry: StageGeometry,
): LightPool => {
  const throwMeters = Math.hypot(geometry.wallDistanceMeters, dropMeters);
  const incidenceCosine = geometry.wallDistanceMeters / throwMeters;
  const halfBeamAngleRadians =
    (geometry.beamAngleDegrees / 2) * (Math.PI / 180);
  const radiusAcrossMeters = throwMeters * Math.tan(halfBeamAngleRadians);

  return {
    radiusAcrossMeters: radiusAcrossMeters,
    radiusAlongMeters: radiusAcrossMeters / incidenceCosine,
    // The illuminance I·cos/throw² over I/distance², the beam meeting the wall square on, is cos³.
    strength: incidenceCosine ** 3,
  };
};

export const buildSpotStyle = (
  placement: SpotPlacement,
  geometry: StageGeometry,
): SpotStyle => {
  const pool = projectLightPool(placement.dropMeters, geometry);

  return {
    '--spot-position': String(placement.positionMeters),
    '--spot-drop': String(placement.dropMeters),
    '--pool-radius-across': formatStyleNumber(pool.radiusAcrossMeters),
    '--pool-radius-along': formatStyleNumber(pool.radiusAlongMeters),
    '--pool-strength': formatStyleNumber(pool.strength),
  };
};
