import type { Locator, Page } from '@playwright/test';

import { sectionIds } from '../src/content/anchors';
import { stageGeometry } from '../src/light-scene/stage';
import {
  dragByPixels,
  findLightScene,
  findSpot,
  findSpotInput,
  readSpotOnWall,
} from './light-stage';
import type { SpotInputAxis } from './light-stage';
import { scrollToCoverProgress } from './scrolling';
import { expect, test } from './test';

// At the 720 px of the desktop default a scene is taller than the viewport where its travel ends, so the
// rail and the spots on it stand above the screen, where no pointer reaches them.
test.use({ viewport: { width: 1280, height: 1000 } });

const METER_TOLERANCE = 0.004;
const DRAG_TOLERANCE_METERS = 0.015;

// The definitions of src/content import their pictures, which the loader of Playwright cannot read, so
// the spec states the placements they define.
const definedPlacements = {
  gallery: [{ spotName: 'Galerie', positionMeters: 0.76, dropMeters: 0.78 }],
  home: [
    { spotName: 'Blumen', positionMeters: 0.32, dropMeters: 1.02 },
    { spotName: 'Welle', positionMeters: 0.95, dropMeters: 0.58 },
    { spotName: 'Iris', positionMeters: 1.27, dropMeters: 1.1 },
  ],
};
const GALLERY_TRAVEL_START_POSITION_METERS = 1.38;
const RAIL_END_POSITION_METERS =
  stageGeometry.railLengthMeters - stageGeometry.spotWidthMeters / 2;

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

const readInlineSpotMeters = async (params: {
  scene: Locator;
  spotName: string;
  property: '--spot-position' | '--spot-drop';
}): Promise<number> => {
  return Number(
    await findSpot(params.scene, params.spotName).evaluate(
      (spot: HTMLElement, property) => spot.style.getPropertyValue(property),
      params.property,
    ),
  );
};

const scrollGalleryPastTravel = async (gallery: Locator): Promise<void> => {
  await scrollToCoverProgress(gallery, COVER_PAST_TRAVEL);
  await expect.poll(() => readTravelledPositionMeters(gallery)).toBe(0.76);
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
        travelledPositionMeters > 0.8 &&
        travelledPositionMeters < GALLERY_TRAVEL_START_POSITION_METERS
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
  axis: SpotInputAxis;
}): Promise<number> => {
  return Number(await findSpotInput(params).inputValue());
};

// The value the build wrote into the input from the definition, before any script or hand moved it.
const readDefinedInputMeters = async (input: Locator): Promise<number> => {
  return await input.evaluate((element: HTMLInputElement) =>
    Number(element.defaultValue),
  );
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
        placements: definedPlacements.gallery,
      },
      {
        scene: findLightScene(page, sectionIds.homeScene),
        placements: definedPlacements.home,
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
      spotName: 'Galerie',
      axis: 'position',
    });
    const blumenPositionInput = findSpotInput({
      scene: home,
      spotName: 'Blumen',
      axis: 'position',
    });
    const irisDropInput = findSpotInput({
      scene: home,
      spotName: 'Iris',
      axis: 'drop',
    });

    await expect(galleryPositionInput).toBeEnabled();
    await expect(galleryPositionInput).toHaveAttribute(
      'aria-valuetext',
      '0,76 Meter',
    );
    await expect(
      findSpotInput({ scene: gallery, spotName: 'Galerie', axis: 'drop' }),
    ).toHaveAttribute('aria-valuetext', '0,78 Meter');
    await expect(blumenPositionInput).toBeEnabled();
    await expect(blumenPositionInput).toHaveAttribute(
      'aria-valuetext',
      '0,32 Meter',
    );
    await expect(irisDropInput).toBeEnabled();
    await expect(irisDropInput).toHaveAttribute('aria-valuetext', '1,10 Meter');
  });

  test('an arrow key on the place input of the gallery spot moves the spot and its light by one step', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const positionInput = findSpotInput({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'position',
    });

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
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const dropInput = findSpotInput({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'drop',
    });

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

  test('the page keys on the drop input step the gallery light ten times as far as the arrows, in the same direction', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const dropInput = findSpotInput({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'drop',
    });
    const definedDropMeters = await readDefinedInputMeters(dropInput);
    const pageStepMeters = 10 * stageGeometry.stepMeters;
    const keyCases = [
      { key: 'PageDown', stepMeters: pageStepMeters, backKey: 'PageUp' },
      { key: 'PageUp', stepMeters: -pageStepMeters, backKey: 'PageDown' },
      {
        key: 'ArrowDown',
        stepMeters: stageGeometry.stepMeters,
        backKey: 'ArrowUp',
      },
      {
        key: 'ArrowUp',
        stepMeters: -stageGeometry.stepMeters,
        backKey: 'ArrowDown',
      },
    ];
    const expectDropAt = async (dropMeters: number): Promise<void> => {
      expect(Number(await dropInput.inputValue())).toBeCloseTo(dropMeters, 5);
      expect(
        await readInlineSpotMeters({
          scene: gallery,
          spotName: 'Galerie',
          property: '--spot-drop',
        }),
      ).toBeCloseTo(dropMeters, 5);
    };

    await dropInput.focus();

    for (const keyCase of keyCases) {
      await dropInput.press(keyCase.key);
      await expectDropAt(definedDropMeters + keyCase.stepMeters);

      await dropInput.press(keyCase.backKey);
      await expectDropAt(definedDropMeters);
    }
  });

  test('a drag of the light moves the gallery spot along the rail and aims it where it is let go', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    await scrollGalleryPastTravel(gallery);
    const before = await readSpotOnWall(gallery, 'Galerie');

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, 'Galerie').locator('.light-stage-aim'),
      deltaXPixels: -0.2 * before.pixelsPerMeter,
      deltaYPixels: 0.3 * before.pixelsPerMeter,
    });

    const positionMeters = await readInputMeters({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'position',
    });
    const dropMeters = await readInputMeters({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'drop',
    });
    expect(Math.abs(positionMeters - 0.56)).toBeLessThan(DRAG_TOLERANCE_METERS);
    expect(Math.abs(dropMeters - 1.08)).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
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
    const before = await readSpotOnWall(gallery, 'Galerie');

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, 'Galerie').locator('.light-stage-spot-body'),
      deltaXPixels: -0.2 * before.pixelsPerMeter,
      deltaYPixels: 0.3 * before.pixelsPerMeter,
    });

    const positionMeters = await readInputMeters({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'position',
    });
    expect(Math.abs(positionMeters - 0.56)).toBeLessThan(DRAG_TOLERANCE_METERS);
    await expect(
      findSpotInput({ scene: gallery, spotName: 'Galerie', axis: 'drop' }),
    ).toHaveValue('0.78');
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: positionMeters,
      dropMeters: 0.78,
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
      spotName: 'Galerie',
      axis: 'drop',
    });
    await dropInput.focus();
    await dropInput.press('Home');
    await expect(dropInput).toHaveValue(
      String(stageGeometry.dropRangeMeters.minimum),
    );
    const head = findSpot(gallery, 'Galerie').locator('.light-stage-spot-head');

    expect(await findTopmostSpotAtCentreOf(head)).toEqual({
      spotName: 'Galerie',
      insideBody: true,
    });

    const before = await readSpotOnWall(gallery, 'Galerie');
    await dragByPixels({
      page: page,
      handle: head,
      deltaXPixels: -0.2 * before.pixelsPerMeter,
      deltaYPixels: 0.1 * before.pixelsPerMeter,
    });

    const positionMeters = await readInputMeters({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'position',
    });
    expect(Math.abs(positionMeters - 0.56)).toBeLessThan(DRAG_TOLERANCE_METERS);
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
    const before = await readSpotOnWall(gallery, 'Galerie');

    await dragByPixels({
      page: page,
      handle: findSpot(gallery, 'Galerie').locator('.light-stage-spot-body'),
      deltaXPixels: 0.9 * before.pixelsPerMeter,
      deltaYPixels: 0,
    });

    await expect(
      findSpotInput({ scene: gallery, spotName: 'Galerie', axis: 'position' }),
    ).toHaveValue(String(RAIL_END_POSITION_METERS));
    await expectSpotStandsAt({
      scene: gallery,
      spotName: 'Galerie',
      positionMeters: RAIL_END_POSITION_METERS,
      dropMeters: 0.78,
    });
  });

  test('at home a spot carried onto another comes to rest beside it', async ({
    page,
  }) => {
    await page.goto('/');
    const home = findLightScene(page, sectionIds.homeScene);
    await scrollToCoverProgress(home, 0.5);
    const before = await readSpotOnWall(home, 'Blumen');

    await dragByPixels({
      page: page,
      handle: findSpot(home, 'Blumen').locator('.light-stage-spot-body'),
      deltaXPixels: (0.95 - 0.32) * before.pixelsPerMeter,
      deltaYPixels: 0,
    });

    const restingPositionMeters = await readInputMeters({
      scene: home,
      spotName: 'Blumen',
      axis: 'position',
    });
    expect(
      Math.abs(
        Math.abs(restingPositionMeters - 0.95) - stageGeometry.spotWidthMeters,
      ),
    ).toBeLessThan(0.005);
    await expect(
      findSpotInput({ scene: home, spotName: 'Welle', axis: 'position' }),
    ).toHaveValue('0.95');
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

  test('at home a press on the head of a spot takes that spot, not the light of its neighbour aimed below it', async ({
    page,
  }) => {
    await page.goto('/');
    const home = findLightScene(page, sectionIds.homeScene);
    await scrollToCoverProgress(home, 0.5);
    const welleDropInput = findSpotInput({
      scene: home,
      spotName: 'Welle',
      axis: 'drop',
    });
    await welleDropInput.focus();
    await welleDropInput.press('Home');
    await expect(welleDropInput).toHaveValue(
      String(stageGeometry.dropRangeMeters.minimum),
    );
    await setInputByScript(
      findSpotInput({ scene: home, spotName: 'Iris', axis: 'position' }),
      '1.05',
    );
    await expectSpotStandsAt({
      scene: home,
      spotName: 'Iris',
      positionMeters: 1.05,
      dropMeters: 1.1,
    });
    const irisHead = findSpot(home, 'Iris').locator('.light-stage-spot-head');

    expect(await findTopmostSpotAtCentreOf(irisHead)).toEqual({
      spotName: 'Iris',
      insideBody: true,
    });

    const before = await readSpotOnWall(home, 'Iris');
    await dragByPixels({
      page: page,
      handle: irisHead,
      deltaXPixels: 0.1 * before.pixelsPerMeter,
      deltaYPixels: 0.1 * before.pixelsPerMeter,
    });

    const irisPositionMeters = await readInputMeters({
      scene: home,
      spotName: 'Iris',
      axis: 'position',
    });
    expect(Math.abs(irisPositionMeters - 1.15)).toBeLessThan(
      DRAG_TOLERANCE_METERS,
    );
    await expect(
      findSpotInput({ scene: home, spotName: 'Welle', axis: 'position' }),
    ).toHaveValue('0.95');
    await expect(welleDropInput).toHaveValue(
      String(stageGeometry.dropRangeMeters.minimum),
    );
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
        await findSpotInput({
          scene: gallery,
          spotName: 'Galerie',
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
        spotName: 'Galerie',
        axis: 'position',
      });
      const travelledPositionMeters = await scrollGalleryIntoTravel(gallery);

      await expect(positionInput).toHaveValue('0.76');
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
      const heldPositionMeters = await readInputMeters({
        scene: gallery,
        spotName: 'Galerie',
        axis: 'position',
      });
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

  test('a value set on the place input with no touch, key, or focus before it ends the travel and stands', async ({
    page,
  }) => {
    await page.goto('/');
    const gallery = findLightScene(page, sectionIds.galleryScene);
    const positionInput = findSpotInput({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'position',
    });
    const dropInput = findSpotInput({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'drop',
    });
    await scrollGalleryIntoTravel(gallery);

    await setInputByScript(positionInput, '0.9');

    await expect(gallery).toHaveAttribute('data-state', 'held');
    expect(
      await readInlineSpotMeters({
        scene: gallery,
        spotName: 'Galerie',
        property: '--spot-position',
      }),
    ).toBe(0.9);
    await expect.poll(() => readTravelledPositionMeters(gallery)).toBe(0.9);
    await expect(positionInput).toHaveValue('0.9');
    await expect(positionInput).toHaveAttribute('aria-valuetext', '0,90 Meter');
    await expect(dropInput).toHaveValue(
      String(await readDefinedInputMeters(dropInput)),
    );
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
        spotName: 'Galerie',
        positionMeters: 0.76,
        dropMeters: 0.78,
      });
    }

    const positionInput = findSpotInput({
      scene: gallery,
      spotName: 'Galerie',
      axis: 'position',
    });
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
      Math.abs(
        (await readInputMeters({
          scene: gallery,
          spotName: 'Galerie',
          axis: 'position',
        })) - 0.95,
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
