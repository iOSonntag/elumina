# Elumina

The static site of Elumina, the magnetic rail light: one German page, built with Astro. It ships no framework to the browser and loads nothing from outside the site but the prices of the shop.

## Commands

- `pnpm dev`: the dev server.
- `pnpm check`: every check CI runs; the `check` script of `package.json` names its steps.

## Where each rule lives

- The modules of `src/` and their edges: the module table in `eslint.config.ts`.
- The pure cores: the `include` of `tsconfig.core.json`.
- The browsers of the end-to-end tests: `playwright.config.ts`.
