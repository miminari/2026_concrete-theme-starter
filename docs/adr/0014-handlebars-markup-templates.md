# 0014. Keep markup in Handlebars templates shared by PHP and the preview

- Status: Proposed
- Date: 2026-12-11

## Context

The goal is to separate PHP from HTML in the theme:

- In Concrete's page templates and block templates, PHP only prepares data (area output, page values, translated strings). The markup lives elsewhere.
- The markup can be seen and changed without running Concrete.
- Behavior (toggles, form controls) lives in Lit components (see the catalog).

### Previous approaches

- The previous kit: markup was written as Handlebars templates (86 `.html` files under `src/`) and rendered only in Storybook with `handlebars` (JS), including a custom `ifEquals` helper. The repository has no PHP files, so the Concrete PHP was presumably rewritten by hand from that markup (inferred, not confirmed).
- An application-style project: markup is built with Astro and React; PHP templates are written by hand, following a handoff document. Only Tailwind classes, form field names and initial JSON data are shared.

In both, the markup exists twice: once for the front-end tool and once in PHP.

### Template languages compared (2026-12-11)

Requirement: the same template renders the same HTML in PHP (Concrete) and in JavaScript (preview).

The same card component (with a button partial) was written in each language and rendered with two data cases. One case had text that needs escaping (`& < > " ' ` =`), Japanese text, raw HTML, an image, a list and a button. The other had an empty string, `null`, an empty list and a number. PHP ran in the docker5 image (PHP 8.2). JavaScript ran in Node.

| Language | Implementations | PHP and JS output | Notes |
| --- | --- | --- | --- |
| Mustache | `mustache/mustache` 3.2.0, `mustache` 4.2.0 | Differ by default (escaping), identical once escaping is aligned | `mustache.php` does not escape `'` by default (`ENT_QUOTES` needed). No value comparison in templates; flags such as `isFeatured` must be in the data. |
| Handlebars | `devtheorem/php-handlebars` 2.2.0, `handlebars` 4.7.10 | Identical with default settings | Custom helpers (here `ifEquals`) must be written in both PHP and JS. Escapes `=` as `&#x3D;`. The PHP implementation needs PHP 8.2 or later and has a small maintainer base (42 stars). `zordius/lightncandy`, the project it was forked from, is described there as no longer maintained (last release 2021). |
| Twig | Twig 3.11.3 bundled with Concrete, `twig` (twig.js) 3.0.0 | Identical, once autoescaping is enabled in twig.js | twig.js has autoescaping off by default. No extra PHP dependency. Output indentation and blank lines are not cleaned up. The comparison used few Twig features, so compatibility beyond that is unknown. |

Mustache and Handlebars without custom helpers are close in practice. Neither can compare values in a template (`#if` only tests truthiness). Handlebars adds `@index`, `@first`, `@last`, parent references (`../`), and the option of helpers.

Handlebars was chosen for the first trial. It was the language suggested first, the previous kit used it, its output matched without configuration, and helpers remain possible if they are ever needed.

### Trial inside Concrete (2026-12-11)

Changes made for the trial (all marked `SPIKE` in the code; names and locations are provisional):

- `packages/starter_theme/composer.json` requires `devtheorem/php-handlebars`. The package controller's `on_start()` loads `vendor/autoload.php`, because Concrete autoloads a package's own classes (`src/Concrete/`) but not its Composer dependencies.
- `src/Concrete/Components.php` renders `themes/starter_theme/components/<name>.hbs`; other templates in that folder are available as partials.
- `components/card.hbs`, `button.hbs` and `card.example.json`: a card shown on the catalog page.
- `components/layout-two-column.hbs`: the layout of `default.php`. PHP captures the output of the `Main` and `Sidebar` areas with output buffering and passes it in as HTML (`{{{main}}}`), together with the page name and a translated heading.
- `preview/index.html` and `src/preview.ts`: a Vite page that renders every component with its `*.example.json` using `handlebars` in the browser, without Concrete.

Results:

- The card rendered by PHP on the catalog page and the card rendered by `handlebars` from the same files were identical as strings, and identical as DOM in the browser (same size, 384×395).
- The layout template rendered the areas and their blocks. In edit mode, both areas were recognised inside the template, and editing a block worked by hand.
- The preview could not load an image whose example data used a path on the Concrete site (`/concrete/images/logo.svg`), because the preview runs on another origin.

## Decision (proposed)

- Markup for layouts and components lives in Handlebars templates in the theme. PHP prepares the data, including captured area output and translated strings, and renders the template.
- No custom helpers by default. If a helper becomes necessary, it is implemented in both PHP and JS with shared tests.
- The same templates are rendered with example data in a preview outside Concrete.

## Consequences

- One copy of the markup serves Concrete and the preview.
- The theme package has a Composer dependency and a `vendor/` folder. For now `packages/*/vendor/` is ignored by Git and rebuilt from `composer.lock`.
- The package then needs PHP 8.2 or later, which is stricter than what `appVersionRequired` (9.2.0) alone implies.
- Not decided yet:
  - How `vendor/` reaches production (committed, or installed at deploy time), and what happens if another package ships a different version of the same library.
  - Template compilation cost: templates are compiled on every render now. `php-handlebars` can precompile templates to PHP.
  - How example data refers to images and URLs so that they work in both Concrete and the preview.
  - Whether block types written for the theme follow the same pattern (block `view.php` preparing data for a template). Not tried yet.
  - Folder names, file naming (`*.example.json`), the renderer's name and location.
  - Whether this works well at the scale of a real site, and whether it is pleasant to write.
- If Handlebars causes problems, alternatives are Mustache, Twig, or a small template renderer of our own.
- Block templates, a comparison with Twig rendered natively by Concrete 9.5, and a comparison with Mustache are in [0016](0016-template-data-and-language.md).
- The file extension of templates is changed to `.html` by [0019](0019-catalog-from-examples.md).
