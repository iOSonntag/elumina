import { describe, expect, it } from 'vitest';

import type { SpotPlacement } from './model';

import {
  buildSpotStyle,
  clampSpotPlacement,
  clampSpotPlacementBeyond,
  findFreeSpotPlacement,
  findNearestPressedSpot,
  projectLightPool,
} from './model';
import { stageGeometry } from './stage';

// The expected values are worked by hand from stageGeometry: a rail of 1.5 m, 1 m from the wall,
// a drop from 0.25 m to 1.6 m, a spot 0.1 m wide, a beam of 30°, steps of 0.01 m.
const clampOnEmptyRail = (
  positionMeters: number,
  dropMeters: number,
): SpotPlacement => {
  return clampSpotPlacement({
    placement: { positionMeters: positionMeters, dropMeters: dropMeters },
    occupiedPositionsMeters: [],
    geometry: stageGeometry,
  });
};

const clampPositionBeside = (
  positionMeters: number,
  occupiedPositionsMeters: number[],
): number => {
  return clampSpotPlacement({
    placement: { positionMeters: positionMeters, dropMeters: 1 },
    occupiedPositionsMeters: occupiedPositionsMeters,
    geometry: stageGeometry,
  }).positionMeters;
};

// Fifteen spots a width apart fill the rail of stageGeometry, so no place on it stays free.
const fullRailPositionsMeters = [
  0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95, 1.05, 1.15, 1.25,
  1.35, 1.45,
];

describe('clampSpotPlacement', () => {
  it('brings a placement beyond either end back onto the rail with its whole foot, so no spot hangs off an end', () => {
    expect(clampOnEmptyRail(-0.3, 1).positionMeters).toBe(0.05);
    expect(clampOnEmptyRail(0, 1).positionMeters).toBe(0.05);
    expect(clampOnEmptyRail(2, 1).positionMeters).toBe(1.45);
    expect(clampOnEmptyRail(1.5, 1).positionMeters).toBe(1.45);
  });

  it('brings a drop outside its range back inside, so no light falls above the reach of the beam or off the wall', () => {
    expect(clampOnEmptyRail(0.75, 0.1).dropMeters).toBe(0.25);
    expect(clampOnEmptyRail(0.75, 3).dropMeters).toBe(1.6);
  });

  it('keeps a free placement as it is, so the light stays under the hand', () => {
    expect(clampOnEmptyRail(0.75, 0.8)).toEqual({
      positionMeters: 0.75,
      dropMeters: 0.8,
    });
  });

  it('rounds a placement to whole steps, so the light stands where its range input says', () => {
    expect(clampOnEmptyRail(0.7349, 0.8051)).toEqual({
      positionMeters: 0.73,
      dropMeters: 0.81,
    });
  });

  it('lets two spots sit exactly one width apart, so a spot is not pushed away from a neighbour it merely touches', () => {
    expect(clampPositionBeside(0.7, [0.8])).toBe(0.7);
    expect(clampPositionBeside(0.9, [0.8])).toBe(0.9);
  });

  it('rests a spot that barely overlaps another beside it on the side it came from, so it never shares a place', () => {
    expect(clampPositionBeside(0.74, [0.8])).toBe(0.7);
    expect(clampPositionBeside(0.86, [0.8])).toBe(0.9);
  });

  it('rests a spot carried past the middle of another beyond it, as a hand lifts it over', () => {
    expect(clampPositionBeside(0.82, [0.8])).toBe(0.9);
    expect(clampPositionBeside(0.78, [0.8])).toBe(0.7);
  });

  it('puts a spot dropped into a gap too narrow for it beside the pair, not between them where it would touch one of the two', () => {
    expect(clampPositionBeside(0.55, [0.5, 0.62])).toBe(0.4);
    expect(clampPositionBeside(0.58, [0.5, 0.62])).toBe(0.72);
  });

  it('rests a spot beside a neighbour at the end of the rail on the open side, not off the rail', () => {
    expect(clampPositionBeside(0.05, [0.1])).toBe(0.2);
    expect(clampPositionBeside(1.45, [1.4])).toBe(1.3);
  });

  it('keeps the request on a full rail, which leaves no free place, so the spot stays where the hand holds it', () => {
    expect(clampPositionBeside(0.75, fullRailPositionsMeters)).toBe(0.75);
  });
});

describe('findFreeSpotPlacement', () => {
  const findFreePlacementBeside = (
    positionMeters: number,
    occupiedPositionsMeters: number[],
  ): SpotPlacement | null => {
    return findFreeSpotPlacement({
      placement: { positionMeters: positionMeters, dropMeters: 1 },
      occupiedPositionsMeters: occupiedPositionsMeters,
      geometry: stageGeometry,
    });
  };

  it('keeps the request where it is free, with its drop', () => {
    expect(
      findFreeSpotPlacement({
        placement: { positionMeters: 0.75, dropMeters: 0.8 },
        occupiedPositionsMeters: [],
        geometry: stageGeometry,
      }),
    ).toEqual({ positionMeters: 0.75, dropMeters: 0.8 });
  });

  it('finds the free place nearest the request where the request is taken', () => {
    expect(findFreePlacementBeside(0.82, [0.8])).toEqual({
      positionMeters: 0.9,
      dropMeters: 1,
    });
    expect(findFreePlacementBeside(0.75, [0.75])).toEqual({
      positionMeters: 0.65,
      dropMeters: 1,
    });
  });

  it('finds no place on a full rail, which leaves none', () => {
    expect(findFreePlacementBeside(0.75, fullRailPositionsMeters)).toBeNull();
  });
});

describe('clampSpotPlacementBeyond', () => {
  const clampPositionBeyond = (params: {
    positionMeters: number;
    fromPositionMeters: number;
    occupiedPositionsMeters: number[];
  }): number => {
    return clampSpotPlacementBeyond({
      placement: { positionMeters: params.positionMeters, dropMeters: 1 },
      fromPositionMeters: params.fromPositionMeters,
      occupiedPositionsMeters: params.occupiedPositionsMeters,
      geometry: stageGeometry,
    }).positionMeters;
  };

  it('lifts a spot stepped into its neighbour over it, so a key never pushes it back where it stood', () => {
    expect(
      clampPositionBeyond({
        positionMeters: 0.71,
        fromPositionMeters: 0.7,
        occupiedPositionsMeters: [0.8],
      }),
    ).toBe(0.9);
    expect(
      clampPositionBeyond({
        positionMeters: 0.89,
        fromPositionMeters: 0.9,
        occupiedPositionsMeters: [0.8],
      }),
    ).toBe(0.7);
  });

  it('crosses a chain of two neighbours in one step, so the spot rests at the first free place beyond both', () => {
    expect(
      clampPositionBeyond({
        positionMeters: 0.61,
        fromPositionMeters: 0.6,
        occupiedPositionsMeters: [0.7, 0.8],
      }),
    ).toBe(0.9);
  });

  it('keeps the plain clamp when no room is left beyond the neighbour, so the spot stays where it stood', () => {
    expect(
      clampPositionBeyond({
        positionMeters: 1.36,
        fromPositionMeters: 1.35,
        occupiedPositionsMeters: [1.45],
      }),
    ).toBe(1.35);
  });

  it('is the plain clamp for a request with no move along the rail, such as a change of the drop alone', () => {
    expect(
      clampPositionBeyond({
        positionMeters: 0.7,
        fromPositionMeters: 0.7,
        occupiedPositionsMeters: [0.8],
      }),
    ).toBe(0.7);
  });

  it('is the plain clamp for a move away from the neighbour', () => {
    expect(
      clampPositionBeyond({
        positionMeters: 0.69,
        fromPositionMeters: 0.7,
        occupiedPositionsMeters: [0.8],
      }),
    ).toBe(0.69);
  });
});

describe('findNearestPressedSpot', () => {
  it('takes the body whose place on the rail is nearest the pointer, not the one listed first, so a neighbour whose target reaches over is not taken', () => {
    expect(
      findNearestPressedSpot({
        pointer: { positionMeters: 0.851, dropMeters: 0.1 },
        handle: 'spot',
        pressedSpots: [
          {
            spot: 'Welle',
            placement: { positionMeters: 0.95, dropMeters: 0.58 },
          },
          {
            spot: 'Blumen',
            placement: { positionMeters: 0.85, dropMeters: 1.02 },
          },
        ],
      }),
    ).toBe('Blumen');
  });

  it('measures a body along the rail alone, so the drop of its light does not count', () => {
    expect(
      findNearestPressedSpot({
        pointer: { positionMeters: 0.88, dropMeters: 0.05 },
        handle: 'spot',
        pressedSpots: [
          {
            spot: 'near',
            placement: { positionMeters: 0.85, dropMeters: 1.6 },
          },
          {
            spot: 'far',
            placement: { positionMeters: 0.95, dropMeters: 0.05 },
          },
        ],
      }),
    ).toBe('near');
  });

  it('takes the light whose centre on the wall is nearest the pointer, across and down', () => {
    expect(
      findNearestPressedSpot({
        pointer: { positionMeters: 0.9, dropMeters: 0.7 },
        handle: 'light',
        pressedSpots: [
          {
            spot: 'higher',
            placement: { positionMeters: 0.9, dropMeters: 0.6 },
          },
          {
            spot: 'beside',
            placement: { positionMeters: 0.95, dropMeters: 0.72 },
          },
        ],
      }),
    ).toBe('beside');
  });

  it('keeps the first of two at one distance, so a tie takes the handle on top as before', () => {
    expect(
      findNearestPressedSpot({
        pointer: { positionMeters: 0.9, dropMeters: 0 },
        handle: 'spot',
        pressedSpots: [
          { spot: 'top', placement: { positionMeters: 0.95, dropMeters: 1 } },
          { spot: 'below', placement: { positionMeters: 0.85, dropMeters: 1 } },
        ],
      }),
    ).toBe('top');
  });

  it('takes the one handle under the pointer, and none where none lies', () => {
    expect(
      findNearestPressedSpot({
        pointer: { positionMeters: 0.5, dropMeters: 0 },
        handle: 'light',
        pressedSpots: [
          { spot: 'only', placement: { positionMeters: 0.9, dropMeters: 1 } },
        ],
      }),
    ).toBe('only');
    expect(
      findNearestPressedSpot({
        pointer: { positionMeters: 0.5, dropMeters: 0 },
        handle: 'spot',
        pressedSpots: [],
      }),
    ).toBeNull();
  });
});

describe('projectLightPool', () => {
  it('casts a round pool of the beam at full strength when the beam meets the wall square on', () => {
    const pool = projectLightPool(0, stageGeometry);

    // 1 m × tan 15° = 2 − √3.
    expect(pool.radiusAcrossMeters).toBeCloseTo(0.26795, 5);
    expect(pool.radiusAlongMeters).toBeCloseTo(0.26795, 5);
    expect(pool.strength).toBeCloseTo(1, 5);
  });

  it('widens the pool by the throw and stretches it down the wall by the incidence', () => {
    const pool = projectLightPool(0.75, stageGeometry);

    // Throw 1.25 m (a 3-4-5 triangle), incidence cosine 0.8.
    expect(pool.radiusAcrossMeters).toBeCloseTo(0.33494, 5);
    expect(pool.radiusAlongMeters).toBeCloseTo(0.41867, 5);
  });

  it('dims the pool with the inverse square of the throw and the cosine of the incidence', () => {
    // 0.8 / 1.25² = 0.512 = 0.8³.
    expect(projectLightPool(0.75, stageGeometry).strength).toBeCloseTo(
      0.512,
      5,
    );
    // Throw √2 m, incidence cosine 1/√2: (1/√2)³.
    expect(projectLightPool(1, stageGeometry).strength).toBeCloseTo(0.35355, 5);
  });

  it('grows and dims a pool as the drop grows', () => {
    const higherPool = projectLightPool(0.75, stageGeometry);
    const lowerPool = projectLightPool(1, stageGeometry);

    // Throw √2 m: 0.37894 across, and along 2 × tan 15° = 0.53590.
    expect(lowerPool.radiusAcrossMeters).toBeCloseTo(0.37894, 5);
    expect(lowerPool.radiusAlongMeters).toBeCloseTo(0.5359, 5);
    expect(lowerPool.radiusAlongMeters).toBeGreaterThan(
      higherPool.radiusAlongMeters,
    );
    expect(lowerPool.strength).toBeLessThan(higherPool.strength);
  });
});

describe('buildSpotStyle', () => {
  it('names the same place the range inputs show, so the light and its control never disagree', () => {
    const placement = clampOnEmptyRail(0.7349, 0.7503);
    const style = buildSpotStyle(placement, stageGeometry);

    expect(style['--spot-position']).toBe('0.73');
    expect(style['--spot-drop']).toBe('0.75');
  });

  it('carries the pool of its drop, so the picture draws the light the model projects', () => {
    const style = buildSpotStyle(
      { positionMeters: 0.73, dropMeters: 0.75 },
      stageGeometry,
    );

    expect(style['--pool-radius-across']).toBe('0.3349');
    expect(style['--pool-radius-along']).toBe('0.4187');
    expect(style['--pool-strength']).toBe('0.512');
  });
});
