import { beamAngle } from '@/product/facts';

export type StageGeometry = {
  railLengthMeters: number;
  wallDistanceMeters: number;
  dropRangeMeters: { minimum: number; maximum: number };
  spotWidthMeters: number;
  beamAngleDegrees: number;
  wallHeightMeters: number;
  stepMeters: number;
};

// The beam angle is the product's; every other value is assumed for the illustration.
export const stageGeometry: StageGeometry = {
  railLengthMeters: 1.5,
  wallDistanceMeters: 1,
  dropRangeMeters: { minimum: 0.25, maximum: 1.6 },
  spotWidthMeters: 0.1,
  beamAngleDegrees: beamAngle.degrees,
  wallHeightMeters: 1.9,
  stepMeters: 0.01,
};
