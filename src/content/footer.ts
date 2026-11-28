import { SHOP_DOMAIN, shopPageUrls } from '@/shop/addresses';

export const companyName = 'SLARK GmbH';

// The section sets the link to the shop, named by its domain, between the two halves of this sentence.
export const shopNote = {
  beforeLink: 'Bestellt wird im Shop von LightIT unter',
  link: { label: SHOP_DOMAIN, href: shopPageUrls.home },
  afterLink: '.',
};

export const legalNavigationLabel = 'Rechtliches';

export const legalLinks = [
  { label: 'Impressum', href: shopPageUrls.imprint },
  { label: 'Datenschutz', href: shopPageUrls.privacy },
  { label: 'Widerruf', href: shopPageUrls.withdrawal },
  { label: 'Versand', href: shopPageUrls.shipping },
];
