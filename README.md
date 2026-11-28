# Elumina

The static site of Elumina, the magnetic rail light: one German page, built with Astro. It ships no framework to the browser and loads nothing from outside the site but the prices of the shop.

## Commands

- `pnpm dev`: the dev server.
- `pnpm check`: typecheck, lint, format, knip, unit tests, build, and the end-to-end tests on Chromium, Firefox, and WebKit, as CI runs them.

## Modules

Each folder of `src/` is a module: `assets`, `product`, `shop`, `design`, `light-scene`, `content`, `sections`, and the route in `pages`. The table in `eslint.config.ts` holds their edges: per module the files of its surface and the modules it imports, whole or for types alone. Lint refuses every import the table does not grant, an import past a surface, and any `..` path; inside a module, files import each other through `./`.

The pure cores are the `include` of `tsconfig.core.json`: they typecheck without the DOM, and lint refuses the clock and `Math.random` there.
