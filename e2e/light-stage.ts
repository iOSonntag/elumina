import type { Locator, Page } from '@playwright/test';

import type { SpotControlAxis } from '../src/light-scene/definition';
import { stageGeometry } from '../src/light-scene/stage';

type SpotOnWall = {
  bodyPositionMeters: number;
  lightPositionMeters: number;
  lightDropMeters: number;
  poolRadiusAcrossPixels: number;
  poolRadiusAlongPixels: number;
  pixelsPerMeter: number;
};

export const findLightScene = (page: Page, sectionId: string): Locator => {
  return page.locator(`#${sectionId} light-scene`);
};

export const findSpot = (scene: Locator, spotName: string): Locator => {
  return scene.locator(`.light-stage-spot[data-spot-name="${spotName}"]`);
};

export const findSpotInput = (params: {
  scene: Locator;
  spotName: string;
  axis: SpotControlAxis;
}): Locator => {
  return params.scene.locator(
    `input[type=range][data-spot-name="${params.spotName}"][data-axis="${params.axis}"]`,
  );
};

// The place of the spot and of its light as the screen shows them: the body by its box, the light by the
// centre of the first radial gradient of its pool, both measured against the rail.
export const readSpotOnWall = async (
  scene: Locator,
  spotName: string,
): Promise<SpotOnWall> => {
  const spot = findSpot(scene, spotName);
  const rail = scene.locator('.light-stage-rail').first();

  return await spot.evaluate(
    (spotElement, params) => {
      const body = spotElement.querySelector('.light-stage-spot-body');
      const pool = spotElement.querySelector('.light-stage-pool');

      if (body === null || pool === null) {
        throw new Error('the spot lacks its body or its pool');
      }

      const railBox = params.railElement.getBoundingClientRect();
      const bodyBox = body.getBoundingClientRect();
      const poolBox = pool.getBoundingClientRect();
      const pixelsPerMeter = railBox.width / params.railLengthMeters;
      const gradient = getComputedStyle(pool, '::before').backgroundImage;
      const geometry =
        /radial-gradient\(([\d.]+)px ([\d.]+)px at ([\d.]+)px ([\d.]+)px/.exec(
          gradient,
        );

      if (geometry === null) {
        throw new Error(
          `the pool draws no sized and placed light: ${gradient}`,
        );
      }

      const railLineY = railBox.top + railBox.height / 2;

      return {
        bodyPositionMeters:
          (bodyBox.left + bodyBox.width / 2 - railBox.left) / pixelsPerMeter,
        lightPositionMeters:
          (poolBox.left + Number(geometry[3]) - railBox.left) / pixelsPerMeter,
        lightDropMeters:
          (poolBox.top + Number(geometry[4]) - railLineY) / pixelsPerMeter,
        poolRadiusAcrossPixels: Number(geometry[1]),
        poolRadiusAlongPixels: Number(geometry[2]),
        pixelsPerMeter: pixelsPerMeter,
      };
    },
    {
      railElement: await rail.elementHandle(),
      railLengthMeters: stageGeometry.railLengthMeters,
    },
  );
};

export const dragByPixels = async (params: {
  page: Page;
  handle: Locator;
  deltaXPixels: number;
  deltaYPixels: number;
}): Promise<void> => {
  const box = await params.handle.boundingBox();

  if (box === null) {
    throw new Error('the handle has no box to grab');
  }

  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await params.page.mouse.move(startX, startY);
  await params.page.mouse.down();
  await params.page.mouse.move(
    startX + params.deltaXPixels,
    startY + params.deltaYPixels,
    { steps: 8 },
  );
  await params.page.mouse.up();
};
