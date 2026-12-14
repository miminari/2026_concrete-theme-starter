# 0023. Keep component sources together, and build what the theme needs

- Status: Proposed
- Date: 2026-12-12

## Context

A component is made of several files, and they are in two places now:

- In the theme package (`packages/<handle>/themes/<handle>/components/`): the Handlebars template (`switch.html`) and its example data (`switch.example.json`).
- Outside it (`src/components/`): the Lit source (`switch.ts`). The CSS sources are outside it too (`src/styles/`).

The split was explained as "production does not hold files it does not need" (agreed for the CSS sources). That explanation does not hold: the theme package also holds files that production pages do not use, such as the example data and the catalog's templates. The rule actually followed was "PHP reads it at run time". It also splits one component across two folders.

No PHP file is changed by a build now. PHP changes only once, when a project is created (the rename of 0004 and the prefix of 0020), and the Vite plugin writes only `vite-dev-server.json` (0013).

## Decision (proposed)

- The sources of a component (its Handlebars template, its Lit source and its example data) are kept together, outside the theme package. The CSS sources stay outside it as well.
- The build writes what the theme needs into the theme package: the templates, and the built JavaScript and CSS.
- PHP files (`controller.php`, page templates, single pages, classes) stay in the theme package and are written by hand there. The build does not write or change PHP.
- Adding or changing a component does not require editing PHP.
- Layout of the sources (2026-12-12): one folder per component, `src/components/<name>/`, with `<name>.html` (template), `<name>.example.json` (example data) and `<name>.ts` (Lit, only when the component has one). Decided before block types were considered; it may change when they are.
- The catalog is the kit's tool, not the project's source, so nothing of it is in `src/`. Its files are kept together in `catalog/` at the project root, with a README: the Vite catalog's page, the scripts of both catalogs (`vite-catalog.ts`, `catalog.ts`, `docs.ts`, `tokens.ts`), the templates of the catalog pages (`catalog/templates/`) and `token-types.json`. The PHP of the Concrete catalog stays in the package.
- The front-end tooling writes the templates and the example data into the theme package (`themes/<handle>/components/` and `themes/<handle>/catalog/`), where PHP reads them: the build writes them all, and the dev server writes them when it starts and again whenever a source changes, so that the local site, which mounts only `packages/` (0005), sees the change.
- These copies are not committed (`.gitignore`), like `dist/`. After a clone, the Concrete site shows no components until the build or the dev server has run once.

## Consequences

- One component is in one folder.
- What the theme package holds is decided by the build, so files that production does not need can be left out there.
- Not decided yet:
  - Whether `npm run cms:install` runs the build, so that a fresh clone works without a separate step.
  - Whether templates are copied as they are or precompiled by the build (compare 0018, which precompiles at run time).
  - How a project leaves the catalog's files (example data, catalog templates) out of production (0019). For now the tooling writes them like the rest.
  - How this changes 0004 (the placeholders move partly to the sources), 0014 (templates live in the theme), 0019 and 0021.
