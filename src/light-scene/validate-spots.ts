import type { LightSceneDefinition, LightStageSpot } from './definition';
import type { SpotPlacement } from './model';

import { findFreeSpotPlacement } from './model';
import { stageGeometry } from './stage';

const formatPlacement = (placement: SpotPlacement): string => {
  return `${String(placement.positionMeters)} m along the rail, ${String(placement.dropMeters)} m down the wall`;
};

const validateSpotPlacement = (params: {
  spotName: string;
  placement: SpotPlacement;
  occupiedPositionsMeters: number[];
}): void => {
  const freePlacement = findFreeSpotPlacement({
    placement: params.placement,
    occupiedPositionsMeters: params.occupiedPositionsMeters,
    geometry: stageGeometry,
  });

  if (freePlacement === null) {
    throw new Error(
      `The spot "${params.spotName}" cannot sit at ${formatPlacement(params.placement)}: the rail holds no free place for it.`,
    );
  }

  if (
    freePlacement.positionMeters !== params.placement.positionMeters ||
    freePlacement.dropMeters !== params.placement.dropMeters
  ) {
    throw new Error(
      `The spot "${params.spotName}" cannot sit at ${formatPlacement(params.placement)}: off the rail, outside the range of the drop, off the step of ${String(stageGeometry.stepMeters)} m, or within a spot's width of another. The nearest place it can sit is ${formatPlacement(freePlacement)}.`,
    );
  }
};

export const validateStageSpots = (spots: LightStageSpot[]): void => {
  for (const spot of spots) {
    const otherSpots = spots.filter((otherSpot) => otherSpot !== spot);

    if (otherSpots.some((otherSpot) => otherSpot.name === spot.name)) {
      throw new Error(
        `Two spots of one light stage share the name "${spot.name}".`,
      );
    }

    validateSpotPlacement({
      spotName: spot.name,
      placement: spot.placement,
      occupiedPositionsMeters: otherSpots.map(
        (otherSpot) => otherSpot.placement.positionMeters,
      ),
    });
  }
};

type SceneTravel = {
  startPositionMeters: number;
  endPositionMeters: number;
};

// `null` when the scene stands still. A scene that travels has one spot, and a start that spot can sit at.
export const findSceneTravel = (
  definition: LightSceneDefinition,
): SceneTravel | null => {
  if (definition.travelStartPositionMeters === null) {
    return null;
  }

  const [travellingSpot, ...otherSpots] = definition.spots;

  if (travellingSpot === undefined || otherSpots.length > 0) {
    throw new Error(
      `A light scene travels by scroll with one spot, and this one has ${String(definition.spots.length)}.`,
    );
  }

  validateSpotPlacement({
    spotName: travellingSpot.name,
    placement: {
      positionMeters: definition.travelStartPositionMeters,
      dropMeters: travellingSpot.placement.dropMeters,
    },
    occupiedPositionsMeters: [],
  });

  return {
    startPositionMeters: definition.travelStartPositionMeters,
    endPositionMeters: travellingSpot.placement.positionMeters,
  };
};
