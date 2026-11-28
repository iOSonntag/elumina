import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, test } from 'vitest';

import { buildModuleImportBlocks, findModuleCycle } from './module-edges.ts';

import type { ModuleTable } from './module-edges.ts';

type SampleModule = 'media' | 'facts' | 'shop' | 'content';

const sampleTable: ModuleTable<SampleModule> = {
  media: { surface: 'every-file', imports: [] },
  facts: { surface: ['facts.ts'], imports: [] },
  shop: { surface: ['addresses.ts', 'Price.astro'], imports: [] },
  content: {
    surface: 'every-file',
    imports: [
      { module: 'media', access: 'whole' },
      { module: 'facts', access: 'whole' },
      { module: 'shop', access: 'types-only' },
    ],
  },
};

const lintContentSource = (source: string): string[] => {
  const linter = new Linter({ configType: 'flat' });
  const messages = linter.verify(
    source,
    [
      {
        files: ['**/*.ts'],
        languageOptions: { parser: tseslint.parser },
        plugins: { '@typescript-eslint': tseslint.plugin },
      },
      ...buildModuleImportBlocks(sampleTable),
    ],
    { filename: 'src/content/hero.ts' },
  );

  return messages.map((message) => {
    return message.message;
  });
};

describe('findModuleCycle', () => {
  test('names the cycle of a table', () => {
    const cyclicTable: ModuleTable<SampleModule> = {
      media: { surface: 'every-file', imports: [] },
      facts: {
        surface: ['facts.ts'],
        imports: [{ module: 'content', access: 'whole' }],
      },
      shop: { surface: ['addresses.ts'], imports: [] },
      content: {
        surface: 'every-file',
        imports: [{ module: 'facts', access: 'types-only' }],
      },
    };

    expect(findModuleCycle(cyclicTable)).toEqual(['facts', 'content', 'facts']);
    expect(() => {
      return buildModuleImportBlocks(cyclicTable);
    }).toThrow(
      'the module table of eslint.config.ts holds a cycle: facts -> content -> facts',
    );
  });

  test('finds no cycle in an acyclic table', () => {
    expect(findModuleCycle(sampleTable)).toBeNull();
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

  test('refuses an import past a surface', () => {
    expect(
      lintContentSource(`import { beam } from '@/facts/beam';`),
    ).toHaveLength(1);
  });

  test('refuses a module the row does not grant', () => {
    expect(
      lintContentSource(`import { label } from '@/design/Label.astro';`),
    ).toHaveLength(1);
  });

  test('refuses an import with a parent segment', () => {
    expect(
      lintContentSource(`import { BEAM } from '../facts/facts';`),
    ).toHaveLength(1);
  });

  test('refuses a value import of a module granted for types alone', () => {
    expect(
      lintContentSource(`import { shopUrl } from '@/shop/addresses';`),
    ).toHaveLength(1);
    expect(
      lintContentSource(`import Price from '@/shop/Price.astro';`),
    ).toHaveLength(1);
  });

  test('passes a type import of a module granted for types alone', () => {
    expect(
      lintContentSource(`import type { ShopPage } from '@/shop/addresses';`),
    ).toEqual([]);
  });
});
