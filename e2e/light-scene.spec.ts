import type { Locator, Page } from '@playwright/test';

import { sectionIds } from '../src/content/anchors';
import type { SpotControlAxis } from '../src/light-scene/definition';
import { stageGeometry } from '../src/light-scene/stage';
import {
  dragByPixels,
  findLightScene,
  findSpot,
  findSpotInput,
  readSpotOnWall,
} from './light-stage';
import { scrollToCoverProgress } from './scrolling';
import { expect, test } from './test';

// At the 720 px of the desktop default a scene is taller than the viewport where its travel ends, so the
// rail and the spots on it stand above the screen, where no pointer reaches them.
test.use({ viewport: { width: 1280, height: 1000 } });

const METER_TOLERANCE = 0.004;
const DRAG_TOLERANCE_METERS = 0.015;

// The definitions of src/content import their pictures, which the loader of Playwright cannot read, so
// the spec states what they decide; the test without JavaScript pins that the build writes these values.
const definedPlacements = {
  gallery: {
    spotName: 'Galerie',
    positionMeters: 0.76,
    dropMeters: 0.78,
    travelStartPositionMeters: 1.38,
  },
  home: {
    blumen: { spotName: 'Blumen', positionMeters: 0.32, dropMeters: 1.02 },
    welle: { spotName: 'Welle', positionMeters: 0.95, dropMeters: 0.58 },
    iris: { spotName: 'Iris', positionMeters: 1.27, dropMeters: 1.1 },
  },
};
const RAIL_END_POSITION_METERS =
  stageGeometry.railLengthMeters - stageGeometry.spotWidthMeters / 2;

// Past the middle of the cover range the travel of the gallery spot has ended at its definition, and
// the whole scene still stands in the viewport.
const COVER_PAST_TRAVEL = 0.52;

const readTravelledPositionMeters = async (
  gallery: Locator,
): Promise<number> => {
  return Number(
    await findSpot(gallery, definedPlacements.gallery.spotName).evaluate(
      (spot) => getComputedStyle(spot).getPropertyValue('--spot-position'),
    ),
  );
};

const readInlineSpotMeters = async (params: {
  scene: Locator;
  spotName: string;
  axis: SpotControlAxis;
}): Promise<number> => {
  return Number(
    await findSpot(params.scene, params.spotName).evaluate(
      (spot: HTMLElement, property) => spot.style.getPropertyValue(property),
      `--spot-${params.axis}`,
    ),
  );
};

const scrollGalleryPastTravel = async (gallery: Locator): Promise<void> => {
  await scrollToCoverProgress(gallery, COVER_PAST_TRAVEL);
  await expect
    .poll(() => readTravelledPositionMeters(gallery))
    .toBe(definedPlacements.gallery.positionMeters);
};

// The scene travels until about the middle of its cover range, so at a fifth the spot is on its way.
const scrollGalleryIntoTravel = async (gallery: Locator): Promise<number> => {
  await scrollToCoverProgress(gallery, 0.2);
  await expect(gallery).toHaveAttribute('data-state', 'travelling');
  await expect
    .poll(async () => {
      const travelledPositionMeters =
        await readTravelledPositionMeters(gallery);

      return (
        travelledPositionMeters > definedPlacements.gallery.positionMeters &&
        travelledPositionMeters <
          definedPlacements.gallery.travelStartPositionMeters
      );
    }, 'the spot stands on its way from its start to its definition')
    .toBe(true);

  return await readTravelledPositionMeters(gallery);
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

const readInputMeters = async (params: {
  scene: Locator;
  spotName: string;
  axis: SpotControlAxis;
}): Promise<number> => {
  return Number(await findSpotInput(params).inputValue());
};

const setInputByScript = async (
  input: Locator,
  value: string,
): Promise<void> => {
  await input.evaluate((element: HTMLInputElement, newValue) => {
    element.value = newValue;
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
};

const findTopmostSpotAtCentreOf = async (
  target: Locator,
): Promise<{ spotName: string | null; insideBody: boolean }> => {
  return await target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const topmost = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2,
    );
    const spot = topmost?.closest<HTMLElement>('.light-stage-spot') ?? null;

    return {
      spotName: spot?.dataset.spotName ?? null,
      insideBody: topmost?.closest('.light-stage-spot-body') !== null,
    };
  });
};

test.describe('built as shipped, with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test('each spot and its light stand lit at the place their disabled inputs name', async ({
    page,
  }) => {
    await page.goto('/');
    const scenes = [
      {
        scene: findLightScene(page, sectionIds.galleryScene),
        placements: [definedPlacements.gallery],
      },
      {
        scene: findLightScene(page, sectionIds.homeScene),
        placements: Object.values(definedPlacements.home),
      },
    ];

    for (const entry of scenes) {
      await scrollToCoverProgress(entry.scene, COVER_PAST_TRAVEL);

      for (const placement of entry.placements) {
        const positionInput = findSpotInput({
          scene: entry.scene,
          spotName: placement.spotName,
          axis: 'position',
        });
        const dropInput = findSpotInput({
          scene: entry.scene,
          spotName: placement.spotName,
          axis: 'drop',
        });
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
    const gallery = findLightScene(page, sectionIds.galleryScene);
    const home = findLightScene(page, sectionIds.homeScene);
    const galleryPositionInput = findSpotInput({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'position',
    });
    const blumenPositionInput = findSpotInput({
      scene: home,
      spotName: definedPlacements.home.blumen.spotName,
      axis: 'position',
    });
    const irisDropInput = findSpotInput({
      scene: home,
      spotName: definedPlacements.home.iris.spotName,
      axis: 'drop',
    });

    await expect(galleryPositionInput).toBeEnabled();
    await expect(galleryPositionInput).toHaveAttribute(
      'aria-valuetext',
      '0,76 Meter',
    );
    await expect(
      findSpotInput({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        axis: 'drop',
      }),
    ).toHaveAttribute('aria-valuetext', '0,78 Meter');
    await expect(blumenPositionInput).toBeEnabled();
    await expect(blumenPositionInput).toHaveAttribute(
      'aria-valuetext',
      '0,32 Meter',
    );
    await expect(irisDropInput).toBeEnabled();
    await expect(irisDropInput).toHaveAttribute('aria-valuetext', '1,10 Meter');
  });

  test('a key on an input of the gallery spot steps the spot or its light, the page keys ten times as far as the arrows, and its back key returns it', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const pageStepMeters = 10 * stageGeometry.stepMeters;
    // The drop grows down the wall, so the arrow down and the page down aim the light lower.
    const keyCases: {
      axis: SpotControlAxis;
      key: string;
      backKey: string;
      stepMeters: number;
      valueText: string;
    }[] = [
      {
        axis: 'position',
        key: 'ArrowRight',
        backKey: 'ArrowLeft',
        stepMeters: stageGeometry.stepMeters,
        valueText: '0,77 Meter',
      },
      {
        axis: 'drop',
        key: 'ArrowDown',
        backKey: 'ArrowUp',
        stepMeters: stageGeometry.stepMeters,
        valueText: '0,79 Meter',
      },
      {
        axis: 'drop',
        key: 'ArrowUp',
        backKey: 'ArrowDown',
        stepMeters: -stageGeometry.stepMeters,
        valueText: '0,77 Meter',
      },
      {
        axis: 'drop',
        key: 'PageDown',
        backKey: 'PageUp',
        stepMeters: pageStepMeters,
        valueText: '0,88 Meter',
      },
      {
        axis: 'drop',
        key: 'PageUp',
        backKey: 'PageDown',
        stepMeters: -pageStepMeters,
        valueText: '0,68 Meter',
      },
    ];
    const expectGalleryAt = async (params: {
      axis: SpotControlAxis;
      input: Locator;
      positionMeters: number;
      dropMeters: number;
    }): Promise<void> => {
      const axisMeters =
        params.axis === 'position' ? params.positionMeters : params.dropMeters;

      expect(Number(await params.input.inputValue())).toBeCloseTo(
        axisMeters,
        5,
      );
      expect(
        await readInlineSpotMeters({
          scene: gallery,
          spotName: definedPlacements.gallery.spotName,
          axis: params.axis,
        }),
      ).toBeCloseTo(axisMeters, 5);
      await expectSpotStandsAt({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        positionMeters: params.positionMeters,
        dropMeters: params.dropMeters,
      });
    };

    for (const keyCase of keyCases) {
      const input = findSpotInput({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        axis: keyCase.axis,
      });
      await input.focus();

      await input.press(keyCase.key);

      await expect(input).toHaveAttribute('aria-valuetext', keyCase.valueText);
      await expectGalleryAt({
        axis: keyCase.axis,
        input: input,
        positionMeters:
          definedPlacements.gallery.positionMeters +
          (keyCase.axis === 'position' ? keyCase.stepMeters : 0),
        dropMeters:
          definedPlacements.gallery.dropMeters +
          (keyCase.axis === 'drop' ? keyCase.stepMeters : 0),
      });

      await input.press(keyCase.backKey);

      await expectGalleryAt({
        axis: keyCase.axis,
        input: input,
        positionMeters: definedPlacements.gallery.positionMeters,
        dropMeters: definedPlacements.gallery.dropMeters,
      });
    }
  });

  test('a drag of the light moves the gallery spot along the rail and aims it where it is let go', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const before = await readSpotOnWall(
      gallery,
      definedPlacements.gallery.spotName,
    );
    const dragPositionMeters = -0.2;
    const dragDropMeters = 0.3;

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, definedPlacements.gallery.spotName).locator(
        '.light-stage-aim',
      ),
      deltaXPixels: dragPositionMeters * before.pixelsPerMeter,
      deltaYPixels: dragDropMeters * before.pixelsPerMeter,
    });

    const positionMeters = await readInputMeters({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'position',
    });
    const dropMeters = await readInputMeters({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'drop',
    });
    expect(
      Math.abs(
        positionMeters -
          (definedPlacements.gallery.positionMeters + dragPositionMeters),
      ),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    expect(
      Math.abs(
        dropMeters - (definedPlacements.gallery.dropMeters + dragDropMeters),
      ),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expectSpotStandsAt({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      positionMeters: positionMeters,
      dropMeters: dropMeters,
    });
  });

  test('a drag of the gallery spot moves it along the rail and keeps its aim', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const before = await readSpotOnWall(
      gallery,
      definedPlacements.gallery.spotName,
    );
    const dragPositionMeters = -0.2;

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, definedPlacements.gallery.spotName).locator(
        '.light-stage-spot-body',
      ),
      deltaXPixels: dragPositionMeters * before.pixelsPerMeter,
      deltaYPixels: 0.3 * before.pixelsPerMeter,
    });

    const positionMeters = await readInputMeters({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'position',
    });
    expect(
      Math.abs(
        positionMeters -
          (definedPlacements.gallery.positionMeters + dragPositionMeters),
      ),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expect(
      findSpotInput({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        axis: 'drop',
      }),
    ).toHaveValue(String(definedPlacements.gallery.dropMeters));
    await expectSpotStandsAt({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      positionMeters: positionMeters,
      dropMeters: definedPlacements.gallery.dropMeters,
    });
  });

  test('a press on the head of the gallery spot takes the spot, not its light, even with the light aimed right below it', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const dropInput = findSpotInput({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'drop',
    });
    await dropInput.focus();
    await dropInput.press('Home');
    await expect(dropInput).toHaveValue(
      String(stageGeometry.dropRangeMeters.minimum),
    );
    const head = findSpot(gallery, definedPlacements.gallery.spotName).locator(
      '.light-stage-spot-head',
    );

    expect(await findTopmostSpotAtCentreOf(head)).toEqual({
      spotName: definedPlacements.gallery.spotName,
      insideBody: true,
    });

    const before = await readSpotOnWall(
      gallery,
      definedPlacements.gallery.spotName,
    );
    const dragPositionMeters = -0.2;
    await dragByPixels({
      page: page,
      handle: head,
      deltaXPixels: dragPositionMeters * before.pixelsPerMeter,
      deltaYPixels: 0.1 * before.pixelsPerMeter,
    });

    const positionMeters = await readInputMeters({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'position',
    });
    expect(
      Math.abs(
        positionMeters -
          (definedPlacements.gallery.positionMeters + dragPositionMeters),
      ),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expect(dropInput).toHaveValue(
      String(stageGeometry.dropRangeMeters.minimum),
    );
  });

  test('the gallery spot dragged past the right end of the rail stops at the end', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const before = await readSpotOnWall(
      gallery,
      definedPlacements.gallery.spotName,
    );

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, definedPlacements.gallery.spotName).locator(
        '.light-stage-spot-body',
      ),
      deltaXPixels: 0.9 * before.pixelsPerMeter,
      deltaYPixels: 0,
    });

    await expect(
      findSpotInput({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        axis: 'position',
      }),
    ).toHaveValue(String(RAIL_END_POSITION_METERS));
    await expectSpotStandsAt({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      positionMeters: RAIL_END_POSITION_METERS,
      dropMeters: definedPlacements.gallery.dropMeters,
    });
  });

  test('at home a spot carried onto another comes to rest beside it', async ({
    page,
  }) => {
    await page.goto('/');
    const home = findLightScene(page, sectionIds.homeScene);
    const blumen = definedPlacements.home.blumen;
    const welle = definedPlacements.home.welle;
    await scrollToCoverProgress(home, 0.5);
    const before = await readSpotOnWall(home, blumen.spotName);

    await dragByPixels({
      page: page,
      handle: findSpot(home, blumen.spotName).locator('.light-stage-spot-body'),
      deltaXPixels:
        (welle.positionMeters - blumen.positionMeters) * before.pixelsPerMeter,
      deltaYPixels: 0,
    });

    const restingPositionMeters = await readInputMeters({
      scene: home,
      spotName: blumen.spotName,
      axis: 'position',
    });
    expect(
      Math.abs(
        Math.abs(restingPositionMeters - welle.positionMeters) -
          stageGeometry.spotWidthMeters,
      ),
    ).toBeLessThan(0.005);
    await expect(
      findSpotInput({
        scene: home,
        spotName: welle.spotName,
        axis: 'position',
      }),
    ).toHaveValue(String(welle.positionMeters));
    await expectSpotStandsAt({
      scene: home,
      spotName: blumen.spotName,
      positionMeters: restingPositionMeters,
      dropMeters: blumen.dropMeters,
    });
    await expectSpotStandsAt({
      scene: home,
      spotName: welle.spotName,
      positionMeters: welle.positionMeters,
      dropMeters: welle.dropMeters,
    });
  });

  test('at home a press on the head of a spot takes that spot, not the light of its neighbour aimed below it', async ({
    page,
  }) => {
    await page.goto('/');
    const home = findLightScene(page, sectionIds.homeScene);
    const welle = definedPlacements.home.welle;
    const iris = definedPlacements.home.iris;
    await scrollToCoverProgress(home, 0.5);
    const welleDropInput = findSpotInput({
      scene: home,
      spotName: welle.spotName,
      axis: 'drop',
    });
    await welleDropInput.focus();
    await welleDropInput.press('Home');
    await expect(welleDropInput).toHaveValue(
      String(stageGeometry.dropRangeMeters.minimum),
    );
    const besideWellePositionMeters =
      welle.positionMeters + stageGeometry.spotWidthMeters;
    await setInputByScript(
      findSpotInput({ scene: home, spotName: iris.spotName, axis: 'position' }),
      String(besideWellePositionMeters),
    );
    await expectSpotStandsAt({
      scene: home,
      spotName: iris.spotName,
      positionMeters: besideWellePositionMeters,
      dropMeters: iris.dropMeters,
    });
    const irisHead = findSpot(home, iris.spotName).locator(
      '.light-stage-spot-head',
    );

    expect(await findTopmostSpotAtCentreOf(irisHead)).toEqual({
      spotName: iris.spotName,
      insideBody: true,
    });

    const before = await readSpotOnWall(home, iris.spotName);
    const dragPositionMeters = 0.1;
    await dragByPixels({
      page: page,
      handle: irisHead,
      deltaXPixels: dragPositionMeters * before.pixelsPerMeter,
      deltaYPixels: 0.1 * before.pixelsPerMeter,
    });

    const irisPositionMeters = await readInputMeters({
      scene: home,
      spotName: iris.spotName,
      axis: 'position',
    });
    expect(
      Math.abs(
        irisPositionMeters - (besideWellePositionMeters + dragPositionMeters),
      ),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expect(
      findSpotInput({
        scene: home,
        spotName: welle.spotName,
        axis: 'position',
      }),
    ).toHaveValue(String(welle.positionMeters));
    await expect(welleDropInput).toHaveValue(
      String(stageGeometry.dropRangeMeters.minimum),
    );
  });
});

test.describe('on a phone', () => {
  // About 217 px to the metre: two spots a width apart stand closer than the target of a finger is wide.
  test.use({ viewport: { width: 360, height: 740 } });

  test('at home a press on the head of a spot beside another takes that spot, though the target of its neighbour reaches over it', async ({
    page,
  }) => {
    await page.goto('/');
    const home = findLightScene(page, sectionIds.homeScene);
    const blumen = definedPlacements.home.blumen;
    const welle = definedPlacements.home.welle;
    await scrollToCoverProgress(home.locator('.light-stage'), 0.5);
    const besideWellePositionMeters =
      welle.positionMeters - stageGeometry.spotWidthMeters;
    await setInputByScript(
      findSpotInput({
        scene: home,
        spotName: blumen.spotName,
        axis: 'position',
      }),
      String(besideWellePositionMeters),
    );
    await expectSpotStandsAt({
      scene: home,
      spotName: blumen.spotName,
      positionMeters: besideWellePositionMeters,
      dropMeters: blumen.dropMeters,
    });
    const blumenHead = findSpot(home, blumen.spotName).locator(
      '.light-stage-spot-head',
    );

    expect(await findTopmostSpotAtCentreOf(blumenHead)).toEqual({
      spotName: welle.spotName,
      insideBody: true,
    });

    const before = await readSpotOnWall(home, blumen.spotName);
    const dragPositionMeters = -0.2;
    await dragByPixels({
      page: page,
      handle: blumenHead,
      deltaXPixels: dragPositionMeters * before.pixelsPerMeter,
      deltaYPixels: 0,
    });

    const blumenPositionMeters = await readInputMeters({
      scene: home,
      spotName: blumen.spotName,
      axis: 'position',
    });
    expect(
      Math.abs(
        blumenPositionMeters - (besideWellePositionMeters + dragPositionMeters),
      ),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expect(
      findSpotInput({
        scene: home,
        spotName: welle.spotName,
        axis: 'position',
      }),
    ).toHaveValue(String(welle.positionMeters));
  });
});

test.describe('the travel of the gallery spot', () => {
  const holdCases = [
    {
      name: 'a pointer press on the spot',
      hold: async (page: Page, gallery: Locator): Promise<void> => {
        const box = await findSpot(gallery, definedPlacements.gallery.spotName)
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
        await findSpotInput({
          scene: gallery,
          spotName: definedPlacements.gallery.spotName,
          axis: 'position',
        }).press('Shift');
      },
    },
  ];

  for (const holdCase of holdCases) {
    test(`travels while it scrolls into view untouched, and after ${holdCase.name} is held for good where it stood`, async ({
      page,
    }) => {
      await page.goto('/');
      const gallery = findLightScene(page, sectionIds.galleryScene);
      const positionInput = findSpotInput({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        axis: 'position',
      });
      const travelledPositionMeters = await scrollGalleryIntoTravel(gallery);

      await expect(positionInput).toHaveValue(
        String(definedPlacements.gallery.positionMeters),
      );
      const before = await readSpotOnWall(
        gallery,
        definedPlacements.gallery.spotName,
      );

      await holdCase.hold(page, gallery);

      await expect(gallery).toHaveAttribute('data-state', 'held');
      const after = await readSpotOnWall(
        gallery,
        definedPlacements.gallery.spotName,
      );
      expect(
        Math.abs(after.bodyPositionMeters - before.bodyPositionMeters) *
          after.pixelsPerMeter,
      ).toBeLessThan(1);
      expect(
        Math.abs(after.lightPositionMeters - before.lightPositionMeters) *
          after.pixelsPerMeter,
      ).toBeLessThan(1);
      const heldPositionMeters = await readInputMeters({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        axis: 'position',
      });
      expect(
        Math.abs(heldPositionMeters - travelledPositionMeters),
      ).toBeLessThan(0.006);

      await scrollToCoverProgress(gallery, COVER_PAST_TRAVEL);

      await expect(gallery).toHaveAttribute('data-state', 'held');
      await expectSpotStandsAt({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        positionMeters: heldPositionMeters,
        dropMeters: definedPlacements.gallery.dropMeters,
      });
    });
  }

  test('a value set on the place input with no touch, key, or focus before it ends the travel and stands', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    const positionInput = findSpotInput({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'position',
    });
    const dropInput = findSpotInput({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'drop',
    });
    await scrollGalleryIntoTravel(gallery);

    await setInputByScript(positionInput, '0.9');

    await expect(gallery).toHaveAttribute('data-state', 'held');
    expect(
      await readInlineSpotMeters({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        axis: 'position',
      }),
    ).toBe(0.9);
    await expect.poll(() => readTravelledPositionMeters(gallery)).toBe(0.9);
    await expect(positionInput).toHaveValue('0.9');
    await expect(positionInput).toHaveAttribute('aria-valuetext', '0,90 Meter');
    await expect(dropInput).toHaveValue(
      String(definedPlacements.gallery.dropMeters),
    );
  });

  test('a value set on the drop input with no touch, key, or focus before it ends the travel and keeps the spot where it stands', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    const positionInput = findSpotInput({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'position',
    });
    const dropInput = findSpotInput({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'drop',
    });
    const requestedDropMeters = 0.5;
    await scrollGalleryIntoTravel(gallery);
    await expect(positionInput).toHaveValue(
      String(definedPlacements.gallery.positionMeters),
    );
    const before = await readSpotOnWall(
      gallery,
      definedPlacements.gallery.spotName,
    );

    await setInputByScript(dropInput, String(requestedDropMeters));

    await expect(gallery).toHaveAttribute('data-state', 'held');
    await expect(dropInput).toHaveValue(String(requestedDropMeters));
    const heldPositionMeters = await readInputMeters({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'position',
    });
    // The spot eases to the place it is set to, so its wall is read once the style has settled.
    await expect
      .poll(() => readTravelledPositionMeters(gallery))
      .toBe(heldPositionMeters);
    const after = await readSpotOnWall(
      gallery,
      definedPlacements.gallery.spotName,
    );
    // The hold snaps the travelled place to the step of 0.01 m, so the spot may stand half a step off it.
    expect(
      Math.abs(after.bodyPositionMeters - before.bodyPositionMeters),
    ).toBeLessThan(0.006);
    expect(
      Math.abs(after.lightPositionMeters - before.lightPositionMeters),
    ).toBeLessThan(0.006);
    await expectSpotStandsAt({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      positionMeters: heldPositionMeters,
      dropMeters: requestedDropMeters,
    });
  });
});

test.describe('under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the gallery stands lit at the place of its definition, nothing travels, and key and pointer still move it', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);

    for (const coverProgress of [0.15, 0.3, COVER_PAST_TRAVEL]) {
      await scrollToCoverProgress(gallery, coverProgress);
      await expectSpotStandsAt({
        scene: gallery,
        spotName: definedPlacements.gallery.spotName,
        positionMeters: definedPlacements.gallery.positionMeters,
        dropMeters: definedPlacements.gallery.dropMeters,
      });
    }

    const positionInput = findSpotInput({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      axis: 'position',
    });
    const steppedPositionMeters =
      definedPlacements.gallery.positionMeters - stageGeometry.stepMeters;
    await positionInput.focus();
    await positionInput.press('ArrowLeft');
    await expectSpotStandsAt({
      scene: gallery,
      spotName: definedPlacements.gallery.spotName,
      positionMeters: steppedPositionMeters,
      dropMeters: definedPlacements.gallery.dropMeters,
    });

    const before = await readSpotOnWall(
      gallery,
      definedPlacements.gallery.spotName,
    );
    const dragPositionMeters = 0.2;
    await dragByPixels({
      page: page,
      handle: findSpot(gallery, definedPlacements.gallery.spotName).locator(
        '.light-stage-aim',
      ),
      deltaXPixels: dragPositionMeters * before.pixelsPerMeter,
      deltaYPixels: 0,
    });
    expect(
      Math.abs(
        (await readInputMeters({
          scene: gallery,
          spotName: definedPlacements.gallery.spotName,
          axis: 'position',
        })) -
          (steppedPositionMeters + dragPositionMeters),
      ),
    ).toBeLessThan(DRAG_TOLERANCE_METERS);
  });

  test('the answer of a question opens without easing', async ({ page }) => {
    await page.goto('/');
    const question = page.locator(`#${sectionIds.questions} details`).first();
    const answerEase = await question.evaluate((element) => {
      const style = getComputedStyle(element, '::details-content');

      return {
        supported: CSS.supports('selector(::details-content)'),
        transitionDurationsSeconds: style.transitionDuration
          .split(',')
          .map((duration) => Number.parseFloat(duration)),
      };
    });

    expect(answerEase).toEqual({
      supported: true,
      transitionDurationsSeconds: answerEase.transitionDurationsSeconds.map(
        () => 0,
      ),
    });
  });
});
