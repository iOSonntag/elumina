import type { ImageMetadata } from 'astro';

import type { ColourTemperatureKelvin } from '@/product/facts';

import type { SpotPlacement } from './model';

export type LightStageSpot = {
  // Unique in its definition: a build that finds a spot misplaced names it.
  name: string;
  placement: SpotPlacement;
};

// The museum label of an artwork, in the form ObjectLabel takes.
export type ArtworkCredit = {
  title: string;
  lines: string[];
};

// The place is the middle of the framed artwork, in the coordinates of a spot placement.
type LightStageArtwork = {
  image: ImageMetadata;
  alt: string;
  credit: ArtworkCredit;
  centrePositionMeters: number;
  centreDropMeters: number;
  widthMeters: number;
  heightMeters: number;
};

export type LightStageDefinition = {
  colourTemperatureKelvin: ColourTemperatureKelvin;
  spots: LightStageSpot[];
  artworks: LightStageArtwork[];
};

type LightSceneSpot = LightStageSpot & {
  controlNames: {
    position: string;
    drop: string;
  };
};

export type LightSceneDefinition = Omit<LightStageDefinition, 'spots'> & {
  spots: LightSceneSpot[];
  caption: string;
  // The place on the rail where the one spot of the scene starts its travel by scroll.
  travelStartPositionMeters: number | null;
};
