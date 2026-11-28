import path from 'node:path';

import { defineConfig, includeIgnoreFile } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

import tsconfigCore from './tsconfig.core.json' with { type: 'json' };
import { buildModuleImportBlocks } from './tooling/eslint/module-edges.ts';
import { buildPureCoreBlock } from './tooling/eslint/pure-core.ts';

export default defineConfig(
  includeIgnoreFile(path.join(import.meta.dirname, '.gitignore')),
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
      // A default never stands for a member of a union, so a new member fails at every switch.
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: false },
      ],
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
  // The edges of the modules of src/: per module its surface and what it may import.
  buildModuleImportBlocks({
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
        'object-label.ts',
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
        { module: 'shop', access: 'whole' },
        { module: 'design', access: 'types-only' },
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
  }),
  buildPureCoreBlock(tsconfigCore.include),
);
