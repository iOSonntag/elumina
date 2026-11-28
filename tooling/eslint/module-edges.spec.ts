import { describe, expect, test } from 'vitest';

import { lintTypeScriptSource } from './lint-typescript-source.ts';
import { buildModuleImportBlocks } from './module-edges.ts';

const sampleBlocks = buildModuleImportBlocks({
  media: { surface: 'every-file', imports: [] },
  facts: { surface: ['facts.ts'], imports: [] },
  shop: { surface: ['addresses.ts', 'Price.astro'], imports: [] },
  design: { surface: 'every-file', imports: [] },
  content: {
    surface: 'every-file',
    imports: [
      { module: 'media', access: 'whole' },
      { module: 'facts', access: 'whole' },
      { module: 'shop', access: 'types-only' },
      { module: 'design', access: 'types-only' },
    ],
  },
});

const lintContentSource = (source: string): string[] => {
  return lintTypeScriptSource({
    source: source,
    filename: 'src/content/hero.ts',
    blocks: sampleBlocks,
  });
};

describe('the module cycle', () => {
  test('names the cycle of a table', () => {
    expect(() => {
      return buildModuleImportBlocks({
        facts: {
          surface: ['facts.ts'],
          imports: [{ module: 'content', access: 'whole' }],
        },
        content: {
          surface: 'every-file',
          imports: [{ module: 'facts', access: 'types-only' }],
        },
      });
    }).toThrow(
      'the module table of eslint.config.ts holds a cycle: facts -> content -> facts',
    );
  });
});

describe('buildModuleImportBlocks', () => {
  test('passes a granted surface import and an import inside the module', () => {
    const source = `
import { BEAM } from '@/facts/facts';
import { hero } from './hero-copy';
`;

    expect(lintContentSource(source)).toEqual([]);
  });

  test('passes any file of a module whose surface is every file', () => {
    expect(
      lintContentSource(`import hall from '@/media/photos/hall.jpg';`),
    ).toEqual([]);
  });

  test.each([
    ['an import past a surface', `import { beam } from '@/facts/beam';`],
    [
      'a module the row does not grant',
      `import { label } from '@/assets/Label.astro';`,
    ],
    [
      'an import with a parent segment',
      `import { BEAM } from '../facts/facts';`,
    ],
    [
      'a value import of a surface file granted for types alone',
      `import { shopUrl } from '@/shop/addresses';`,
    ],
    [
      'a value import of an .astro file granted for types alone',
      `import Price from '@/shop/Price.astro';`,
    ],
    [
      'a value import of a module of every file granted for types alone',
      `import Section from '@/design/Section.astro';`,
    ],
  ])('refuses %s', (_, source) => {
    expect(lintContentSource(source)).toEqual(['no-restricted-imports']);
  });

  test.each([
    `import type { ShopPage } from '@/shop/addresses';`,
    `import type { SectionTone } from '@/design/section-tone';`,
  ])('passes a type import granted for types alone: %s', (source) => {
    expect(lintContentSource(source)).toEqual([]);
  });

  test.each([
    ['a dynamic import', `const price = await import('@/shop/price');`],
    [
      'a type query of an import',
      `type ParsePrices = typeof import('@/shop/price').parseShopPrices;`,
    ],
    ['an import type', `type Prices = import('@/shop/price').ShopPrices;`],
  ])('refuses %s, which no-restricted-imports does not read', (_, source) => {
    expect(lintContentSource(source)).toEqual(['no-restricted-syntax']);
  });
});
