import { defineConfig, fontProviders } from 'astro/config';

import { SHOP_ORIGIN } from './src/shop/addresses.ts';

export default defineConfig({
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Archivo',
      cssVariable: '--font-archivo',
      options: {
        variants: [
          {
            // The Latin subset with both axes; the ranges are the axes of its fvar table.
            src: [
              './node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
            ],
            weight: '100 900',
            stretch: '62% 125%',
            style: 'normal',
          },
          {
            // The italic of the same subset and axes, which the lead of the hero stresses a phrase in.
            src: [
              './node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-italic.woff2',
            ],
            weight: '100 900',
            stretch: '62% 125%',
            style: 'italic',
          },
        ],
      },
    },
  ],
  security: {
    csp: {
      directives: ["default-src 'self'", `connect-src 'self' ${SHOP_ORIGIN}`],
      styleDirective: {
        // The build-time state of a light scene reaches the page as style attributes.
        resources: [
          { resource: "'self'", kind: 'element' },
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },
  markdown: {
    // The site holds no Markdown, and Shiki's inline styles would break the policy.
    syntaxHighlight: false,
  },
  vite: {
    // The end-to-end tests reach the preview on one fixed port.
    preview: { strictPort: true },
  },
});
