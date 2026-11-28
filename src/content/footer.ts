import type { ShopPage } from '@/shop/addresses';

type LegalLink = {
  label: string;
  page: ShopPage;
};

export const companyName = 'SLARK GmbH';

// The section links the shop's host name between the two halves of this sentence.
export const shopNote = {
  beforeHost: 'Bestellt wird im Shop von LightIT unter',
  afterHost: '.',
};

export const legalNavigationLabel = 'Rechtliches';

export const legalLinks: LegalLink[] = [
  { label: 'Impressum', page: 'imprint' },
  { label: 'Datenschutz', page: 'privacy' },
  { label: 'Widerruf', page: 'withdrawal' },
  { label: 'Versand', page: 'shipping' },
];
