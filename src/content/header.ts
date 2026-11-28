import { shopPageUrls } from '@/shop/addresses';

import { sectionIds } from './anchors';

export const skipLinkLabel = 'Zum Inhalt springen';

export const navigationLabel = 'Seitenbereiche';

export const navigationLinks = [
  { label: 'Das Licht', href: `#${sectionIds.museumLight}` },
  { label: 'Das System', href: `#${sectionIds.systemSteps}` },
  { label: 'Das Set', href: `#${sectionIds.offer}` },
];

export const shopLink = { label: 'Zum Shop', href: shopPageUrls.home };
