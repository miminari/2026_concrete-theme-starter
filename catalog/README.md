# Catalog

The kit's component catalog: a tool for developing the theme, not part of the site. Nothing here is a source of the theme itself. See [ADR 0019](../docs/adr/0019-catalog-from-examples.md) and [ADR 0023](../docs/adr/0023-component-sources-and-build-output.md).

There are two catalogs with the same pages and the same paths:

| | URL | Rendered by |
| --- | --- | --- |
| Vite catalog | http://localhost:5173/_kit_catalog/ (while `npm run dev` runs) | handlebars.js, without PHP |
| Concrete catalog | http://localhost:8080/_kit_catalog | PHP, in the real theme |

Each page says which one rendered it.

## Pages

- `/_kit_catalog`: the index. Components are listed under "Components" and "Concrete-defined" (templates marked `@concrete-defined`, [ADR 0024](../docs/adr/0024-markup-prescribed-by-concrete.md)).
- `/_kit_catalog/tokens`: the design tokens, read from the CSS the page loads.
- `/_kit_catalog/editor`: sample editor content inside `cke_editable`.
- `/_kit_catalog/<name>`: one component, rendered with its example data.
- `/_kit_catalog/samples/<name>`: a sample page on the Concrete site, where a component is seen in real Concrete output (for example the pagination of a Page List). Only on Concrete; the component's catalog page links to it.

## What the catalog reads

- Components: `src/components/<name>/<name>.html` (template, with its documentation comment) and `<name>.example.json` (example data). A component without example data is not listed.
- Tokens: the stylesheets loaded on the page.

## Files here

| File | Role |
| --- | --- |
| `index.html` | The Vite catalog's page. The dev server serves it for every path under `/_kit_catalog/`. |
| `vite-catalog.ts` | Vite catalog only: renders the page that the path names. |
| `catalog.ts` | Both catalogs: builds the list of components on the index and the token list. Loaded on Concrete by the catalog's controller. |
| `docs.ts` | Reads the documentation comment of a template (JSDoc syntax). |
| `tokens.ts` | Reads the tokens from the CSS. |
| `templates/*.html` | The templates of the catalog pages, used by both catalogs. |
| `token-types.json` | Token types shown on the token page, with their headings and previews. |

The Concrete catalog's PHP is in the package: `controllers/catalog.php` and `views/catalog.php`, registered as a route in the package's `controller.php`.

## Generated files in the package

PHP reads the templates from the theme package, so the front-end tooling writes them there (`vite.config.ts`, `themeFiles()`):

- `src/components/<name>/*.html`, `*.example.json` → `themes/<handle>/components/`
- `catalog/templates/*.html` → `themes/<handle>/catalog/`

`npm run build` writes them all. `npm run dev` writes them when it starts and whenever a source changes. Do not edit the copies in the package.

## Checking

`node scripts/check-catalog.mjs` opens the Concrete catalog with Playwright and checks every page.
