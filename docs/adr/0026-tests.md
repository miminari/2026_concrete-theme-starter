# 0026. Tests, starting with the same output from PHP and JavaScript

- Status: Proposed
- Date: 2026-12-12

## Context

As of 2026-12-12 the kit has no tests. There is a type check (`npm run typecheck`) and `scripts/check-catalog.mjs`, which opens the Concrete catalog and prints what it finds as JSON, without deciding whether it passed. Other checks (block data, CIF export, search, comparing the two catalogs) were done with throwaway scripts that are not in the repository, so nobody can repeat them.

What could be tested:

| Subject | Examples | Runs in |
| --- | --- | --- |
| TypeScript functions | reading documentation comments (`catalog/docs.ts`), reading tokens from CSS (`catalog/tokens.ts`) | Node |
| Same output from PHP and JavaScript | the same template and example data give the same HTML in PHP and in handlebars.js | Node and the container's PHP |
| The component block base class | saving and converting each type, required fields, CIF export and import | Concrete, in the container |
| Pages | every page of both catalogs, saving a block's form | Playwright and the local site |

0014 and 0016 rest on the same template giving the same HTML in Concrete (PHP) and in the Vite catalog (JavaScript). When that breaks, the Vite catalog shows something the site does not, and nothing reports it.

## Decision

- Every subject above has tests, in `tests/`, run by `npm test` with Node's built-in runner (`node --test`), which runs TypeScript without a build step in Node 24. No dependency is added: page tests use `playwright-core` (already a dev dependency) with the installed Chrome.
- The test files run one at a time (`--test-concurrency=1`), because several of them use the same local site.

| File | Subject | Needs |
| --- | --- | --- |
| `render-parity.test.ts` | The copies in the theme package match the sources (0023); every component with example data gives the same HTML string from handlebars.js in Node and from PHP (`Components::render()`, without starting Concrete) | the container |
| `docs.test.ts` | Reading documentation comments; every kit template and Lit source is documented | — |
| `tokens.test.ts` | Reading tokens from CSS and grouping them; every token in `tokens.css` has a listed type | — |
| `component-blocks.test.ts` | The component block base class inside Concrete: inputs by type, stored JSON, rendering, search text, required fields, CIF export and import | the container |
| `block-form.test.ts` | A block's form in edit mode: inputs and values, saving an edit, a missing required field | the container |
| `catalog-pages.test.ts` | Every page of the Concrete catalog, and of the Vite catalog while the dev server runs (skipped otherwise): lists, documentation, tokens, editor page, the Lit examples, sample page links, 404 | the container; the dev server for the Vite part |

- Tests that need Concrete run PHP in the container (`tests/support/concrete.ts`). They create temporary pages and files and remove them afterwards; they install the trial block types if they are missing.
- Without the dev server the Concrete site uses the build, so the page tests check the last `npm run build`.
- `tests/` has its own type configuration (`tsconfig.test.json`), with both Node and browser types, because page tests run code in the browser.

## Consequences

- The test needs the local site's container to be running (`npm run cms:up`), because PHP runs there.
- Writing the tests found two bugs, fixed with them: `parseLitDoc` read from an earlier JSDoc comment in the file, and a block's link to the home page was empty when rendered without a request (CLI).
- `scripts/check-catalog.mjs` checks the same things as `catalog-pages.test.ts`, without deciding pass or fail.
- Not decided yet:
  - Whether `scripts/check-catalog.mjs` is removed.
  - Whether a test runner with more features (for example Vitest or Playwright Test) is needed later.
  - Whether tests run in CI, and how the container is provided there.
