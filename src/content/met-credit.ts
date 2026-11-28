import type { ObjectLabelText } from '@/design/object-label';

const MUSEUM_NAME = 'The Metropolitan Museum of Art, New York';
const PUBLIC_DOMAIN_NOTE = 'Gemeinfrei';

// The museum label of a work of the Met's open access collection; the title and the credit line stand as its record gives them.
export const buildMetCredit = (params: {
  artist: string;
  title: string;
  year: string;
  material: string;
  creditLine: string;
}): ObjectLabelText => {
  return {
    title: params.artist,
    lines: [
      `${params.title}, ${params.year}`,
      params.material,
      `${MUSEUM_NAME}, ${params.creditLine}`,
      PUBLIC_DOMAIN_NOTE,
    ],
  };
};
