import { beamAngle } from '@/product/facts';

// The beam angle is the product's; every other value is assumed for the illustration.
export const stageGeometry = {
  railLengthMeters: 1.5,
  wallDistanceMeters: 1,
  dropRangeMeters: { minimum: 0.25, maximum: 1.6 },
  spotWidthMeters: 0.1,
  beamAngleDegrees: beamAngle.degrees,
  wallHeightMeters: 1.9,
  // The wall above the rail, and the least wall the stage shows beside each end of the rail.
  ceilingMeters: 0.1,
  sideMarginMeters: 0.08,
  stepMeters: 0.01,
};

export type StageGeometry = typeof stageGeometry;
