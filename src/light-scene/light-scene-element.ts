import type { SpotPlacement } from './model';

import {
  buildSpotStyle,
  clampSpotPlacement,
  clampSpotPlacementBeyond,
} from './model';
import { stageGeometry } from './stage';

type SpotControlAxis = 'position' | 'drop';

type DragHandle = 'spot' | 'light';

type SpotControl = {
  spot: HTMLElement;
  positionInput: HTMLInputElement;
  dropInput: HTMLInputElement;
};

type SpotDrag = {
  control: SpotControl;
  handle: DragHandle;
  pointerId: number;
  // The pointer's place on the wall minus the spot's, so a grab never jumps.
  grabOffset: SpotPlacement;
};

const HANDLE_SELECTOR = '.light-stage-spot-body, .light-stage-aim';

// The drop grows down the wall, so the arrow down and the page down aim the light lower.
const dropStepCountsByKey = new Map<string, number>([
  ['ArrowDown', 1],
  ['ArrowUp', -1],
  ['PageDown', 10],
  ['PageUp', -10],
]);

const getRangeInput = (params: {
  root: HTMLElement;
  spotName: string;
  axis: SpotControlAxis;
}): HTMLInputElement => {
  const input = params.root.querySelector(
    `input[data-spot-name="${CSS.escape(params.spotName)}"][data-axis="${params.axis}"]`,
  );

  if (!(input instanceof HTMLInputElement)) {
    throw new Error(
      `The light scene lacks the ${params.axis} input of the spot "${params.spotName}".`,
    );
  }

  return input;
};

const readSpotPositionMeters = (spot: HTMLElement): number => {
  return Number(spot.style.getPropertyValue('--spot-position'));
};

export class LightSceneElement extends HTMLElement {
  #controls: SpotControl[] = [];
  #drag: SpotDrag | null = null;
  #metersFormat = new Intl.NumberFormat(document.documentElement.lang, {
    style: 'unit',
    unit: 'meter',
    unitDisplay: 'long',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  connectedCallback(): void {
    this.#controls = this.#findSpotControls();

    for (const control of this.#controls) {
      control.positionInput.disabled = false;
      control.dropInput.disabled = false;
      this.#nameInputValues(control);
    }

    this.addEventListener('pointerdown', this.#holdScene, { capture: true });
    this.addEventListener('keydown', this.#holdScene, { capture: true });
    this.addEventListener('focusin', this.#holdScene, { capture: true });
    this.addEventListener('pointerdown', this.#startDrag);
    this.addEventListener('pointermove', this.#moveDrag);
    this.addEventListener('pointerup', this.#endDrag);
    this.addEventListener('pointercancel', this.#endDrag);
    this.addEventListener('input', this.#commitInputs);
    this.addEventListener('keydown', this.#stepDropByKey);
    this.addEventListener('focusin', this.#showFocusInPicture);
    this.addEventListener('focusout', this.#hideFocusInPicture);
  }

  #findSpotControls(): SpotControl[] {
    return [...this.querySelectorAll<HTMLElement>('.light-stage-spot')].map(
      (spot) => {
        const spotName = spot.dataset.spotName ?? '';

        return {
          spot: spot,
          positionInput: getRangeInput({
            root: this,
            spotName: spotName,
            axis: 'position',
          }),
          dropInput: getRangeInput({
            root: this,
            spotName: spotName,
            axis: 'drop',
          }),
        };
      },
    );
  }

  #findControlOfInput(target: EventTarget | null): SpotControl | null {
    return (
      this.#controls.find(
        (control) =>
          control.positionInput === target || control.dropInput === target,
      ) ?? null
    );
  }

  #readPlacement(control: SpotControl): SpotPlacement {
    return {
      positionMeters: control.positionInput.valueAsNumber,
      dropMeters: control.dropInput.valueAsNumber,
    };
  }

  #readOtherPositionsMeters(control: SpotControl): number[] {
    return this.#controls
      .filter((otherControl) => otherControl !== control)
      .map((otherControl) => otherControl.positionInput.valueAsNumber);
  }

  #clampAmongOthers(
    control: SpotControl,
    placement: SpotPlacement,
  ): SpotPlacement {
    return clampSpotPlacement({
      placement: placement,
      occupiedPositionsMeters: this.#readOtherPositionsMeters(control),
      geometry: stageGeometry,
    });
  }

  // A range input alone announces a bare number; assistive technology hears the place in metres.
  #nameInputValues(control: SpotControl): void {
    for (const input of [control.positionInput, control.dropInput]) {
      input.setAttribute(
        'aria-valuetext',
        this.#metersFormat.format(input.valueAsNumber),
      );
    }
  }

  #writePlacement(control: SpotControl, placement: SpotPlacement): void {
    control.positionInput.value = String(placement.positionMeters);
    control.dropInput.value = String(placement.dropMeters);
    this.#nameInputValues(control);

    for (const [name, value] of Object.entries(
      buildSpotStyle(placement, stageGeometry),
    )) {
      control.spot.style.setProperty(name, value);
    }
  }

  #readPointerOnWall(event: PointerEvent): SpotPlacement {
    const rail = this.querySelector('.light-stage-rail');

    if (rail === null) {
      throw new Error('The light scene lacks its rail.');
    }

    const railBounds = rail.getBoundingClientRect();
    const metersPerPixel = stageGeometry.railLengthMeters / railBounds.width;

    return {
      positionMeters: (event.clientX - railBounds.left) * metersPerPixel,
      dropMeters:
        (event.clientY - (railBounds.top + railBounds.height / 2)) *
        metersPerPixel,
    };
  }

  // The first touch takes the travelling spot where the scroll has carried it. The ease stays off until
  // the held style has settled, because Chromium and WebKit ease to it from the place of the definition.
  #holdScene = (): void => {
    if (this.dataset.state !== 'travelling') {
      return;
    }

    for (const control of this.#controls) {
      const travelledPositionMeters = Number(
        getComputedStyle(control.spot).getPropertyValue('--spot-position'),
      );

      control.spot.style.setProperty('transition', 'none');
      this.#writePlacement(
        control,
        this.#clampAmongOthers(control, {
          positionMeters: travelledPositionMeters,
          dropMeters: control.dropInput.valueAsNumber,
        }),
      );
    }

    this.dataset.state = 'held';

    for (const control of this.#controls) {
      // Reading a computed value settles the style.
      getComputedStyle(control.spot).getPropertyValue('--spot-position');
      control.spot.style.removeProperty('transition');
    }
  };

  // Assistive technology may set a value with no touch, key, or focus before it, so the input ends the
  // travel too. The request is read first, because the hold writes the travelled place into the inputs.
  #commitInputs = (event: Event): void => {
    const control = this.#findControlOfInput(event.target);

    if (control === null) {
      return;
    }

    const requested = this.#readPlacement(control);

    this.#holdScene();
    // A step into a neighbour lifts the spot over it, to the first free place beyond.
    this.#writePlacement(
      control,
      clampSpotPlacementBeyond({
        placement: requested,
        fromPositionMeters: readSpotPositionMeters(control.spot),
        occupiedPositionsMeters: this.#readOtherPositionsMeters(control),
        geometry: stageGeometry,
      }),
    );
  };

  #stepDropByKey = (event: KeyboardEvent): void => {
    const control = this.#findControlOfInput(event.target);

    if (control?.dropInput !== event.target) {
      return;
    }

    const stepCount = dropStepCountsByKey.get(event.key);

    if (stepCount === undefined) {
      return;
    }

    event.preventDefault();
    this.#writePlacement(
      control,
      this.#clampAmongOthers(control, {
        positionMeters: control.positionInput.valueAsNumber,
        dropMeters:
          control.dropInput.valueAsNumber +
          stepCount * stageGeometry.stepMeters,
      }),
    );
  };

  #startDrag = (event: PointerEvent): void => {
    if (!event.isPrimary || event.button !== 0) {
      return;
    }

    const handle =
      event.target instanceof Element
        ? event.target.closest(HANDLE_SELECTOR)
        : null;
    const control = this.#controls.find(
      (candidate) => handle !== null && candidate.spot.contains(handle),
    );

    if (handle === null || control === undefined) {
      return;
    }

    const pointer = this.#readPointerOnWall(event);
    const placement = this.#readPlacement(control);

    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    control.spot.dataset.dragging = '';
    this.#drag = {
      control: control,
      handle: handle.classList.contains('light-stage-aim') ? 'light' : 'spot',
      pointerId: event.pointerId,
      grabOffset: {
        positionMeters: pointer.positionMeters - placement.positionMeters,
        dropMeters: pointer.dropMeters - placement.dropMeters,
      },
    };
  };

  #moveDrag = (event: PointerEvent): void => {
    const drag = this.#drag;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    const pointer = this.#readPointerOnWall(event);
    const positionMeters =
      pointer.positionMeters - drag.grabOffset.positionMeters;

    switch (drag.handle) {
      case 'light': {
        this.#writePlacement(
          drag.control,
          this.#clampAmongOthers(drag.control, {
            positionMeters: positionMeters,
            dropMeters: pointer.dropMeters - drag.grabOffset.dropMeters,
          }),
        );

        return;
      }
      case 'spot': {
        this.#writePlacement(
          drag.control,
          this.#clampAmongOthers(drag.control, {
            positionMeters: positionMeters,
            dropMeters: drag.control.dropInput.valueAsNumber,
          }),
        );

        return;
      }
    }
  };

  #endDrag = (event: PointerEvent): void => {
    const drag = this.#drag;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    delete drag.control.spot.dataset.dragging;
    this.#drag = null;
  };

  #showFocusInPicture = (event: FocusEvent): void => {
    const control = this.#findControlOfInput(event.target);

    if (control === null) {
      return;
    }

    control.spot.dataset.focusedControl =
      event.target === control.positionInput ? 'position' : 'drop';
  };

  #hideFocusInPicture = (event: FocusEvent): void => {
    const control = this.#findControlOfInput(event.target);

    if (control === null) {
      return;
    }

    delete control.spot.dataset.focusedControl;
  };
}
