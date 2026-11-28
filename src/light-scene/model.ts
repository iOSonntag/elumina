import type { StageGeometry } from './stage';

export type SpotPlacement = {
  positionMeters: number;
  dropMeters: number;
};

export type DragHandle = 'spot' | 'light';

type PressedSpot<TSpot> = {
  spot: TSpot;
  placement: SpotPlacement;
};

type LightPool = {
  radiusAcrossMeters: number;
  radiusAlongMeters: number;
  strength: number;
};

type PlacementRange = StageGeometry['dropRangeMeters'];

type SpotPlacementLimits = {
  positionMeters: PlacementRange;
  dropMeters: PlacementRange;
};

type FreePositionSteps = {
  stepsPerMeter: number;
  targetStep: number;
  freeSteps: number[];
  dropStep: number;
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
export const buildSpotPlacementLimits = (
  geometry: StageGeometry,
): SpotPlacementLimits => {
  return {
    positionMeters: {
      minimum: geometry.spotWidthMeters / 2,
      maximum: geometry.railLengthMeters - geometry.spotWidthMeters / 2,
    },
    dropMeters: geometry.dropRangeMeters,
  };
};

// A free place is the request itself or a place touching an occupied one, on the rail and a width from every other.
const listFreePositionSteps = (params: {
  placement: SpotPlacement;
  occupiedPositionsMeters: number[];
  geometry: StageGeometry;
}): FreePositionSteps => {
  const limits = buildSpotPlacementLimits(params.geometry);
  const stepsPerMeter = Math.round(1 / params.geometry.stepMeters);
  const toSteps = (meters: number): number => {
    return Math.round(meters * stepsPerMeter);
  };
  const minimumStep = toSteps(limits.positionMeters.minimum);
  const maximumStep = toSteps(limits.positionMeters.maximum);
  const targetStep = clampNumber(
    toSteps(params.placement.positionMeters),
    minimumStep,
    maximumStep,
  );
  const occupiedSteps = params.occupiedPositionsMeters.map(toSteps);
  const widthSteps = toSteps(params.geometry.spotWidthMeters);
  const isFree = (step: number): boolean => {
    return (
      step >= minimumStep &&
      step <= maximumStep &&
      occupiedSteps.every(
        (occupiedStep) => Math.abs(step - occupiedStep) >= widthSteps,
      )
    );
  };

  return {
    stepsPerMeter: stepsPerMeter,
    targetStep: targetStep,
    freeSteps: [
      targetStep,
      ...occupiedSteps.flatMap((occupiedStep) => [
        occupiedStep - widthSteps,
        occupiedStep + widthSteps,
      ]),
    ].filter(isFree),
    dropStep: clampNumber(
      toSteps(params.placement.dropMeters),
      toSteps(limits.dropMeters.minimum),
      toSteps(limits.dropMeters.maximum),
    ),
  };
};

// Of two steps at one distance the lower wins, so a tie rests on the same side every time.
const findNearestStep = (
  targetStep: number,
  steps: number[],
): number | null => {
  return steps.reduce<number | null>((nearestStep, step) => {
    if (nearestStep === null) {
      return step;
    }

    const distance = Math.abs(step - targetStep);
    const nearestDistance = Math.abs(nearestStep - targetStep);

    if (distance < nearestDistance) {
      return step;
    }

    if (distance === nearestDistance && step < nearestStep) {
      return step;
    }

    return nearestStep;
  }, null);
};

const toSpotPlacement = (
  positionSteps: FreePositionSteps,
  positionStep: number,
): SpotPlacement => {
  return {
    positionMeters: positionStep / positionSteps.stepsPerMeter,
    dropMeters: positionSteps.dropStep / positionSteps.stepsPerMeter,
  };
};

const findNearestSpotPlacement = (
  positionSteps: FreePositionSteps,
): SpotPlacement | null => {
  const nearestStep = findNearestStep(
    positionSteps.targetStep,
    positionSteps.freeSteps,
  );

  if (nearestStep === null) {
    return null;
  }

  return toSpotPlacement(positionSteps, nearestStep);
};

// `null` on a full rail; clampSpotPlacement then keeps the request instead.
export const findFreeSpotPlacement = (params: {
  placement: SpotPlacement;
  occupiedPositionsMeters: number[];
  geometry: StageGeometry;
}): SpotPlacement | null => {
  return findNearestSpotPlacement(listFreePositionSteps(params));
};

// Every place is a whole number of steps, so a clamped place is the value its range input shows.
export const clampSpotPlacement = (params: {
  placement: SpotPlacement;
  occupiedPositionsMeters: number[];
  geometry: StageGeometry;
}): SpotPlacement => {
  const positionSteps = listFreePositionSteps(params);

  // A full rail leaves no free place; the spot then stays where the hand holds it.
  return (
    findNearestSpotPlacement(positionSteps) ??
    toSpotPlacement(positionSteps, positionSteps.targetStep)
  );
};

// A step into a neighbour lifts the spot over it: it rests at the free place nearest the request beyond where it stood.
export const clampSpotPlacementBeyond = (params: {
  placement: SpotPlacement;
  fromPositionMeters: number;
  occupiedPositionsMeters: number[];
  geometry: StageGeometry;
}): SpotPlacement => {
  const positionSteps = listFreePositionSteps(params);
  const fromStep = Math.round(
    params.fromPositionMeters * positionSteps.stepsPerMeter,
  );
  const direction = Math.sign(positionSteps.targetStep - fromStep);
  const beyondStep = findNearestStep(
    positionSteps.targetStep,
    positionSteps.freeSteps.filter(
      (step) => Math.sign(step - fromStep) === direction,
    ),
  );

  if (direction === 0 || beyondStep === null) {
    return clampSpotPlacement(params);
  }

  return toSpotPlacement(positionSteps, beyondStep);
};

// The targets of neighbours overlap, so a press takes the spot whose handle is centred nearest the pointer:
// a body by its place on the rail, a light by its centre on the wall. Of two at one distance the first wins.
export const findNearestPressedSpot = <TSpot>(params: {
  pointer: SpotPlacement;
  handle: DragHandle;
  pressedSpots: PressedSpot<TSpot>[];
}): TSpot | null => {
  const measureDistanceMeters = (placement: SpotPlacement): number => {
    const alongMeters =
      placement.positionMeters - params.pointer.positionMeters;

    switch (params.handle) {
      case 'spot': {
        return Math.abs(alongMeters);
      }
      case 'light': {
        return Math.hypot(
          alongMeters,
          placement.dropMeters - params.pointer.dropMeters,
        );
      }
    }
  };
  const nearest = params.pressedSpots.reduce<PressedSpot<TSpot> | null>(
    (nearestSpot, pressedSpot) => {
      if (
        nearestSpot === null ||
        measureDistanceMeters(pressedSpot.placement) <
          measureDistanceMeters(nearestSpot.placement)
      ) {
        return pressedSpot;
      }

      return nearestSpot;
    },
    null,
  );

  if (nearest === null) {
    return null;
  }

  return nearest.spot;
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
