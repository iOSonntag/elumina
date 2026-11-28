type SectionName =
  | 'hero'
  | 'museumLight'
  | 'galleryScene'
  | 'museumProof'
  | 'homeScene'
  | 'realLight'
  | 'systemSteps'
  | 'offer'
  | 'questions'
  | 'plannedRooms';

// The id of each section, which its own block carries and every link to it reads.
export const sectionIds = {
  hero: 'start',
  museumLight: 'licht',
  galleryScene: 'lichtszene',
  museumProof: 'museum',
  homeScene: 'zuhause',
  realLight: 'aufnahmen',
  systemSteps: 'system',
  offer: 'set',
  questions: 'fragen',
  plannedRooms: 'planung',
} as const satisfies Record<SectionName, string>;
