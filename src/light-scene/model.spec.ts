import { describe, expect, it } from 'vitest';

import type { SpotPlacement } from './model';

import { buildSpotStyle, clampSpotPlacement, projectLightPool } from './model';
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
