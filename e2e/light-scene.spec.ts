import type { Locator, Page } from '@playwright/test';

import {
  dragByPixels,
  findSpot,
  findSpotInput,
  readSpotOnWall,
  scrollToCoverProgress,
} from './light-stage';
import { expect, test } from './test';

// At the 720 px of the desktop default a scene is taller than the viewport where its travel ends, so the
// rail and the spots on it stand above the screen, where no pointer reaches them.
test.use({ viewport: { width: 1280, height: 1000 } });

const METER_TOLERANCE = 0.004;
const DRAG_TOLERANCE_METERS = 0.015;

const definedPlacements = {
  gallery: [{ spotName: 'Galerie', positionMeters: 0.76, dropMeters: 0.78 }],
  home: [
    { spotName: 'Blumen', positionMeters: 0.32, dropMeters: 1.02 },
    { spotName: 'Welle', positionMeters: 0.95, dropMeters: 0.58 },
    { spotName: 'Iris', positionMeters: 1.27, dropMeters: 1.1 },
  ],
};

const findGalleryScene = (page: Page): Locator => {
  return page.locator('#lichtszene light-scene');
};

const findHomeScene = (page: Page): Locator => {
  return page.locator('#zuhause light-scene');
};

// Past the middle of the cover range the travel of the gallery spot has ended at its definition, and
// the whole scene still stands in the viewport.
const COVER_PAST_TRAVEL = 0.52;

const readTravelledPositionMeters = async (
  gallery: Locator,
): Promise<number> => {
  return Number(
    await findSpot(gallery, 'Galerie').evaluate((spot) =>
      getComputedStyle(spot).getPropertyValue('--spot-position'),
    ),
  );
};

const scrollGalleryPastTravel = async (gallery: Locator): Promise<void> => {
  await scrollToCoverProgress(gallery, COVER_PAST_TRAVEL);
  await expect.poll(() => readTravelledPositionMeters(gallery)).toBe(0.76);
};

const expectSpotStandsAt = async (params: {
  scene: Locator;
  spotName: string;
  positionMeters: number;
  dropMeters: number;
}): Promise<void> => {
  await expect
    .poll(
      async () => {
        const spotOnWall = await readSpotOnWall(params.scene, params.spotName);

        return (
          Math.abs(spotOnWall.bodyPositionMeters - params.positionMeters) <
            METER_TOLERANCE &&
          Math.abs(spotOnWall.lightPositionMeters - params.positionMeters) <
            METER_TOLERANCE &&
          Math.abs(spotOnWall.lightDropMeters - params.dropMeters) <
            METER_TOLERANCE
        );
      },
      `${params.spotName} stands at ${String(params.positionMeters)} m and aims at ${String(params.dropMeters)} m`,
    )
    .toBe(true);
};

const readInputMeters = async (
  scene: Locator,
  spotName: string,
  axis: 'position' | 'drop',
): Promise<number> => {
  return Number(await findSpotInput(scene, spotName, axis).inputValue());
};

test.describe('built as shipped, with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test('each spot and its light stand lit at the place their disabled inputs name', async ({
    page,
  }) => {
    await page.goto('/');
    const scenes = [
      { scene: findGalleryScene(page), placements: definedPlacements.gallery },
      { scene: findHomeScene(page), placements: definedPlacements.home },
    ];

    for (const entry of scenes) {
      await scrollToCoverProgress(entry.scene, COVER_PAST_TRAVEL);

      for (const placement of entry.placements) {
        const positionInput = findSpotInput(
          entry.scene,
          placement.spotName,
          'position',
        );
        const dropInput = findSpotInput(
          entry.scene,
          placement.spotName,
          'drop',
        );
        await expect(positionInput).toBeDisabled();
        await expect(dropInput).toBeDisabled();
        await expect(positionInput).toHaveValue(
          String(placement.positionMeters),
        );
        await expect(dropInput).toHaveValue(String(placement.dropMeters));
        await expectSpotStandsAt({
          scene: entry.scene,
          spotName: placement.spotName,
          positionMeters: placement.positionMeters,
          dropMeters: placement.dropMeters,
        });
        const spotOnWall = await readSpotOnWall(
          entry.scene,
          placement.spotName,
        );
        expect(spotOnWall.poolRadiusAcrossPixels).toBeGreaterThan(0);
        expect(spotOnWall.poolRadiusAlongPixels).toBeGreaterThan(0);
      }
    }
  });
});

test.describe('with JavaScript', () => {
  test('the inputs are enabled and each says its value in metres in German', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findGalleryScene(page);
    const home = findHomeScene(page);

    await expect(findSpotInput(gallery, 'Galerie', 'position')).toBeEnabled();
    await expect(findSpotInput(gallery, 'Galerie', 'position')).toHaveAttribute(
      'aria-valuetext',
      '0,76 Meter',
    );
    await expect(findSpotInput(gallery, 'Galerie', 'drop')).toHaveAttribute(
      'aria-valuetext',
      '0,78 Meter',
    );
    await expect(findSpotInput(home, 'Blumen', 'position')).toBeEnabled();
    await expect(findSpotInput(home, 'Blumen', 'position')).toHaveAttribute(
      'aria-valuetext',
      '0,32 Meter',
    );
    await expect(findSpotInput(home, 'Iris', 'drop')).toBeEnabled();
    await expect(findSpotInput(home, 'Iris', 'drop')).toHaveAttribute(
      'aria-valuetext',
      '1,10 Meter',
    );
  });

  test('an arrow key on the place input of the gallery spot moves the spot and its light by one step', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findGalleryScene(page);
    await scrollGalleryPastTravel(gallery);
    const positionInput = findSpotInput(gallery, 'Galerie', 'position');

    await positionInput.focus();
    await positionInput.press('ArrowRight');

    await expect(positionInput).toHaveValue('0.77');
    await expect(positionInput).toHaveAttribute('aria-valuetext', '0,77 Meter');
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: 0.77,
      dropMeters: 0.78,
    });
  });

  test('the arrow down on the drop input aims the gallery light one step lower, the arrow up higher', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findGalleryScene(page);
    await scrollGalleryPastTravel(gallery);
    const dropInput = findSpotInput(gallery, 'Galerie', 'drop');

    await dropInput.focus();
    await dropInput.press('ArrowDown');

    await expect(dropInput).toHaveValue('0.79');
    await expect(dropInput).toHaveAttribute('aria-valuetext', '0,79 Meter');
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: 0.76,
      dropMeters: 0.79,
    });

    await dropInput.press('ArrowUp');
    await dropInput.press('ArrowUp');

    await expect(dropInput).toHaveValue('0.77');
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: 0.76,
      dropMeters: 0.77,
    });
  });

  test('a drag of the light moves the gallery spot along the rail and aims it where it is let go', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findGalleryScene(page);
    await scrollGalleryPastTravel(gallery);
    const before = await readSpotOnWall(gallery, 'Galerie');

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, 'Galerie').locator('.light-stage-aim'),
      deltaXPixels: -0.2 * before.pixelsPerMeter,
      deltaYPixels: 0.3 * before.pixelsPerMeter,
    });

    expect(
      Math.abs((await readInputMeters(gallery, 'Galerie', 'position')) - 0.56),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    expect(
      Math.abs((await readInputMeters(gallery, 'Galerie', 'drop')) - 1.08),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: await readInputMeters(gallery, 'Galerie', 'position'),
      dropMeters: await readInputMeters(gallery, 'Galerie', 'drop'),
    });
  });

  test('a drag of the gallery spot moves it along the rail and keeps its aim', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findGalleryScene(page);
    await scrollGalleryPastTravel(gallery);
    const before = await readSpotOnWall(gallery, 'Galerie');

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, 'Galerie').locator('.light-stage-spot-body'),
      deltaXPixels: -0.2 * before.pixelsPerMeter,
      deltaYPixels: 0.3 * before.pixelsPerMeter,
    });

    expect(
      Math.abs((await readInputMeters(gallery, 'Galerie', 'position')) - 0.56),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expect(findSpotInput(gallery, 'Galerie', 'drop')).toHaveValue('0.78');
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: await readInputMeters(gallery, 'Galerie', 'position'),
      dropMeters: 0.78,
    });
  });

  test('the gallery spot dragged past the right end of the rail stops at the end', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findGalleryScene(page);
    await scrollGalleryPastTravel(gallery);
    const before = await readSpotOnWall(gallery, 'Galerie');

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, 'Galerie').locator('.light-stage-spot-body'),
      deltaXPixels: 0.9 * before.pixelsPerMeter,
      deltaYPixels: 0,
    });

    await expect(findSpotInput(gallery, 'Galerie', 'position')).toHaveValue(
      '1.45',
    );
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: 1.45,
      dropMeters: 0.78,
    });
  });

  test('at home a spot carried onto another comes to rest beside it', async ({
    page,
  }) => {
    await page.goto('/');
    const home = findHomeScene(page);
    await scrollToCoverProgress(home, 0.5);
    const before = await readSpotOnWall(home, 'Blumen');

    await dragByPixels({
      page: page,
      handle: findSpot(home, 'Blumen').locator('.light-stage-spot-body'),
      deltaXPixels: (0.95 - 0.32) * before.pixelsPerMeter,
      deltaYPixels: 0,
    });

    const restingPositionMeters = await readInputMeters(
      home,
      'Blumen',
      'position',
    );
    expect(Math.abs(Math.abs(restingPositionMeters - 0.95) - 0.1)).toBeLessThan(
      0.005,
    );
    await expect(findSpotInput(home, 'Welle', 'position')).toHaveValue('0.95');
    await expectSpotStandsAt({
      scene: home,
      spotName: 'Blumen',
      positionMeters: restingPositionMeters,
      dropMeters: 1.02,
    });
    await expectSpotStandsAt({
      scene: home,
      spotName: 'Welle',
      positionMeters: 0.95,
      dropMeters: 0.58,
    });
  });
});

test.describe('the travel of the gallery spot', () => {
  const holdCases = [
    {
      name: 'a pointer press on the spot',
      hold: async (page: Page, gallery: Locator): Promise<void> => {
        const box = await findSpot(gallery, 'Galerie')
          .locator('.light-stage-spot-body')
          .boundingBox();

        if (box === null) {
          throw new Error('the spot body has no box');
        }

        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.up();
      },
    },
    {
      name: 'a key press on the place input',
      hold: async (_page: Page, gallery: Locator): Promise<void> => {
        await findSpotInput(gallery, 'Galerie', 'position').press('Shift');
      },
    },
  ];

  for (const holdCase of holdCases) {
    test(`travels while it scrolls into view untouched, and after ${holdCase.name} is held for good where it stood`, async ({
      page,
    }) => {
      await page.goto('/');
      const gallery = findGalleryScene(page);
      await scrollToCoverProgress(gallery, 0.2);

      await expect(gallery).toHaveAttribute('data-state', 'travelling');
      await expect(findSpotInput(gallery, 'Galerie', 'position')).toHaveValue(
        '0.76',
      );
      await expect
        .poll(async () => {
          const travelledPositionMeters =
            await readTravelledPositionMeters(gallery);

          return (
            travelledPositionMeters > 0.8 && travelledPositionMeters < 1.38
          );
        }, 'the spot stands on its way from 1.38 m to 0.76 m')
        .toBe(true);
      const travelledPositionMeters =
        await readTravelledPositionMeters(gallery);
      const before = await readSpotOnWall(gallery, 'Galerie');

      await holdCase.hold(page, gallery);

      await expect(gallery).toHaveAttribute('data-state', 'held');
      const after = await readSpotOnWall(gallery, 'Galerie');
      expect(
        Math.abs(after.bodyPositionMeters - before.bodyPositionMeters) *
          after.pixelsPerMeter,
      ).toBeLessThan(1);
      expect(
        Math.abs(after.lightPositionMeters - before.lightPositionMeters) *
          after.pixelsPerMeter,
      ).toBeLessThan(1);
      const heldPositionMeters = await readInputMeters(
        gallery,
        'Galerie',
        'position',
      );
      expect(
        Math.abs(heldPositionMeters - travelledPositionMeters),
      ).toBeLessThan(0.006);

      await scrollToCoverProgress(gallery, COVER_PAST_TRAVEL);

      await expect(gallery).toHaveAttribute('data-state', 'held');
      await expectSpotStandsAt({
        scene: gallery,
        spotName: 'Galerie',
        positionMeters: heldPositionMeters,
        dropMeters: 0.78,
      });
    });
  }
});

test.describe('under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the gallery stands lit at the place of its definition, nothing travels, and key and pointer still move it', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findGalleryScene(page);

    for (const coverProgress of [0.15, 0.3, COVER_PAST_TRAVEL]) {
      await scrollToCoverProgress(gallery, coverProgress);
      await expectSpotStandsAt({
        scene: gallery,
        spotName: 'Galerie',
        positionMeters: 0.76,
        dropMeters: 0.78,
      });
    }

    const positionInput = findSpotInput(gallery, 'Galerie', 'position');
    await positionInput.focus();
    await positionInput.press('ArrowLeft');
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: 0.75,
      dropMeters: 0.78,
    });

    const before = await readSpotOnWall(gallery, 'Galerie');
    await dragByPixels({
      page: page,
      handle: findSpot(gallery, 'Galerie').locator('.light-stage-aim'),
      deltaXPixels: 0.2 * before.pixelsPerMeter,
      deltaYPixels: 0,
    });
    expect(
      Math.abs((await readInputMeters(gallery, 'Galerie', 'position')) - 0.95),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
  });
});
