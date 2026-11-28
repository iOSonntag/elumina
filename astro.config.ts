import { defineConfig, fontProviders } from 'astro/config';

import { SHOP_ORIGIN } from './src/shop/addresses.ts';

export default defineConfig({
  output: 'static',
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Archivo',
      cssVariable: '--font-archivo',
      // Astro derives metric-matched local fallbacks from the generic family, so the swap does not shift the layout.
      fallbacks: ['sans-serif'],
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
        ],
      },
    },
  ],
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        `connect-src 'self' ${SHOP_ORIGIN}`,
        "img-src 'self'",
        "media-src 'self'",
        "font-src 'self'",
      ],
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
