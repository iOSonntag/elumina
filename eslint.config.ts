import { defineConfig, globalIgnores } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

import tsconfigCore from './tsconfig.core.json' with { type: 'json' };
import { buildModuleImportBlocks } from './tooling/eslint/module-edges.ts';

import type { ModuleTable } from './tooling/eslint/module-edges.ts';

type SourceModule =
  | 'assets'
  | 'product'
  | 'shop'
  | 'design'
  | 'light-scene'
  | 'content'
  | 'sections'
  | 'pages';

// The edges of the modules of src/: per module its surface and what it may import.
const moduleTable: ModuleTable<SourceModule> = {
  assets: { surface: 'every-file', imports: [] },
  product: { surface: ['facts.ts'], imports: [] },
  shop: { surface: ['addresses.ts', 'Price.astro'], imports: [] },
  design: {
    surface: [
      'tokens.css',
      'base.css',
      'Ground.astro',
      'Dawn.astro',
      'Rail.astro',
      'Section.astro',
      'Photo.astro',
      'ActionLink.astro',
      'ObjectLabel.astro',
      'Wordmark.astro',
    ],
    imports: [],
  },
  'light-scene': {
    surface: ['LightStage.astro', 'LightScene.astro', 'definition.ts'],
    imports: [
      { module: 'product', access: 'whole' },
      { module: 'design', access: 'whole' },
    ],
  },
  content: {
    surface: 'every-file',
    imports: [
      { module: 'product', access: 'whole' },
      { module: 'assets', access: 'whole' },
      { module: 'shop', access: 'types-only' },
      { module: 'light-scene', access: 'types-only' },
    ],
  },
  sections: {
    surface: 'every-file',
    imports: [
      { module: 'content', access: 'whole' },
      { module: 'design', access: 'whole' },
      { module: 'light-scene', access: 'whole' },
      { module: 'shop', access: 'whole' },
    ],
  },
  pages: {
    surface: [],
    imports: [
      { module: 'sections', access: 'whole' },
      { module: 'design', access: 'whole' },
    ],
  },
};

const IMPURE_CORE_MESSAGE =
  'A core file of tsconfig.core.json is pure: its caller passes the time or the randomness in.';

export default defineConfig(
  globalIgnores(['dist/', '.astro/']),
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        extraFileExtensions: ['.astro'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
    },
  },
  astro.configs.recommended,
  astro.configs['jsx-a11y-strict'],
  {
    // astro-eslint-parser reads no project service; it finds the tsconfig.json of the file.
    files: ['**/*.astro'],
    languageOptions: {
      parserOptions: { projectService: false, project: true },
    },
    rules: {
      // The markup of a template has no type the rule can read, so an arrow that returns markup trips it.
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  {
    // The scripts of an .astro file are virtual files outside the project service.
    files: ['**/*.astro/*.ts'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  buildModuleImportBlocks(moduleTable),
  {
    name: 'elumina/pure-core',
    files: tsconfigCore.include,
    ignores: tsconfigCore.exclude,
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='Date'][property.name='now']",
          message: IMPURE_CORE_MESSAGE,
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: IMPURE_CORE_MESSAGE,
        },
        {
          selector:
            "MemberExpression[object.name='Math'][property.name='random']",
          message: IMPURE_CORE_MESSAGE,
        },
      ],
    },
  },
);
