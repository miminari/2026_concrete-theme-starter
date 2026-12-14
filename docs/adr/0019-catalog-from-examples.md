# 0019. Component catalogs: one page per component, generated from templates and examples

- Status: Proposed
- Date: 2026-12-11

## Context

0002 decided that the component catalog is readable by agents (curl, Playwright), as pages on Concrete or static HTML, and left the approach to a later ADR. Two catalogs exist after the proof of concept:

- The Concrete catalog: `packages/<handle>/single_pages/catalog.php`, at `/catalog` on the local site. One page, written by hand. Only the card is rendered from its template and `card.example.json`. It also has usage examples of the Lit components, a form that posts the switches to PHP, and a test of token overrides in Shadow DOM. `scripts/check-catalog.mjs` checks this page.
- The Vite preview: `preview/index.html` and `src/preview.ts`, at `/preview/` on the Vite dev server. One page that renders every template that has a `*.example.json` with handlebars.js, without PHP (0014). It only runs on the dev server: the build's only input is `src/main.ts`. It is rendered in the browser, so curl cannot read it.

Problems found (2026-12-11):

- In the hand-written Concrete catalog, the button is written again by hand, with different classes from the `button` template, and the token list is a hand-written array that misses `brand-contrast`.
- `layout-two-column` mixed the page (`<main>` and the page title) with the two-column layout. Rendered inside a one-page catalog, it ended up as a second `<main>` inside the page's `<main>`. The Vite preview already did this.

Terms used here: a layout is a component that arranges content in columns, which may change with the screen width (for example one column on mobile and two on desktop, or two and three). A page is a page template such as `default.php`.

The previous kit, which the people using this kit know, wrote its Handlebars templates as `.html` files. Checked with handlebars.js: HTML without `{{` is output unchanged, and `{{ message }}` written for Vue in server HTML is removed unless it is escaped as `\{{`.

## Decision (proposed)

### Two catalogs from the same sources

- Keep both catalogs:
  - the Concrete catalog checks components inside the real theme and Concrete;
  - the Vite catalog shows them without PHP (0016).
- Both are generated from the same templates and their `*.example.json`. Nothing is written twice.

### One page per component

- Each catalog has an index page that links to one page per component: on Concrete, `/_kit_catalog` and `/_kit_catalog/<name>`; in the Vite catalog, the same paths on the Vite dev server (`/_kit_catalog/`, `/_kit_catalog/tokens`, `/_kit_catalog/editor`, `/_kit_catalog/<name>`). The dev server answers every path under `/_kit_catalog/` with `catalog/index.html`, and `catalog/vite-catalog.ts` renders the page that the path names. Each page shows which of the two catalogs rendered it ("Rendered by Concrete (PHP)" or "Rendered by Vite (JS)"), also in the page title, because the paths are the same and only the port differs.
- The catalogs are at `/_kit_catalog`, not `/catalog`, so that a project's own pages can use `/catalog` (for example a product catalog). The leading `_` marks it as internal. If the path still collides with a project's pages, it should be possible to change it in one place; for now it is written in `Catalog::PATH` (PHP) and in `vite.config.ts`. Trial (SPIKE, 2026-12-12): the Concrete catalog is a route that the package registers with that path, not a single page. A single page would tie the path to file and class names (and Concrete drops a leading `_` when it makes the class name, so `/_catalog` would need the class `Catalog`, the same as a single page `/catalog`).
- The list of components on the index is built in the browser by `catalog/catalog.ts`, from the templates included in its build, like the token list. PHP renders only the frame (the heading and the links to the foundation pages). The list has two headings: "Components", and "Concrete-defined" for templates marked with `@concrete-defined` (docs/adr/0024).
- Sample pages: a component can have a sample page on the Concrete site, at `/_kit_catalog/samples/<name>`, where it is seen in real Concrete output (for example the pagination of a Page List). On Concrete, the component's catalog page links to its sample page when the page exists. The Vite catalog cannot show sample pages; it says that they exist only on the Concrete site and how to open them. `npm run cms:install` creates the sample pages from definitions in the repository, written in Concrete's content import format (CIF, XML), which the Vite catalog also reads to know which components have one.
- The index also links to foundation pages: a token page (on Concrete, `/_kit_catalog/tokens`) and an editor page (`/_kit_catalog/editor`) with sample editor content inside `cke_editable`, to check the CSS for editor content (0020).
- The Concrete catalog pages use a theme wrapper without the page content width (`view_full_width.php`, chosen by the catalog's controller), so that previews such as container widths and breakpoints are shown at their real size.
- The Concrete catalog is also on the production site, with restricted access (for example Basic authentication). A project that does not want it there must be able to leave it out.

### Documentation from the code

- Lit components are documented with JSDoc in their source.
- Templates are documented with a Handlebars comment (`{{!-- … --}}`) at the top of the file. It is not part of the rendered HTML.
- The comment is written in JSDoc syntax, like the Lit components: a description, then a `@param` tag for each item of the data (type, name and description). Other tags are added when they are needed (`@concrete-defined`, docs/adr/0024). For example:

  ```hbs
  {{!--
    A link styled as a button.
    @param {string} href - Link target.
    @param {string} label - Link text.
  --}}
  ```
- Both catalogs show this documentation on the component's page. No separate documentation files, and no Markdown rendering.
- The documentation is read in the browser, like the token page, by the same code in `catalog/catalog.ts` for both catalogs: the templates and the Lit components' sources are included in its build as text, and their comments are parsed there by the kit's own code (only the description and `@param` are read, so no library is added). PHP does not read them, and the Lit sources do not have to be in the theme package. The catalog's JavaScript contains the text of the Lit sources.
- A component's page shows the documentation of the Lit components it uses. They are found in two ways, and both are used: a Lit source with the same name as the template (`components/switch.html` and `src/components/switch.ts`), and Lit sources that register (`customElements.define`) a custom element whose tag appears in the template (`<strk-switch`). The file name does not depend on the custom element's name.
- Example data stays in `*.example.json`.

### What the catalogs contain

- Components are templates with example data, including the markup that uses Lit components (for example a disclosure and a switch). The Lit code stays in `src/components/`.
- Layouts are components and are shown in the catalogs. `layout-two-column` keeps only the layout; the page parts moved out of it.
- Pages are not handled by the catalogs for now. Their page parts (`<main>`, the page title) are written in the page template's PHP until pages are looked at.
- Every template in `components/` is a component shown in the catalogs, including templates that other templates use as partials (such as `button`). Every component has a `*.example.json`.
- Tests are not part of the catalogs. They live in `scripts/check-catalog.mjs`, which builds what it needs around a component's page: for example it wraps the switch in an element that overrides `--color-strk-brand`, or in a `<form>` to read its value with `FormData`. The form test no longer posts to PHP, so it checks the value the browser would submit, not what PHP receives.
- The hand-written button, disclosure and switch are removed (their templates cover them). The hand-written token list is replaced by the token page.

### Tokens

- The token page lists the project's tokens: the custom properties whose names carry a prefix (0020). Tailwind's default variables are not listed.
- The token page is built in the browser, in both catalogs, by the same code: it reads the stylesheets loaded on the page and renders `catalog/templates/tokens.html`. So the list always shows the CSS the page actually uses, also while the Vite dev server runs, and PHP does not read the CSS. The code is a separate Vite entry, `catalog/catalog.ts`, loaded only on catalog pages, so that other pages do not load the Handlebars runtime.
- `tokens.css` uses `@theme static`, so tokens that nothing uses yet are emitted and listed too.
- Tokens are grouped by type (the part of the name before the prefix), each with a heading and a preview that uses the token itself (`var(--…)`): a swatch for colors, sample text for fonts and font sizes, a box for radius and shadows, a padded box for spacing, a bar for container widths and breakpoints, the value only for the rest. The types, their order, headings and previews are in `catalog/token-types.json`, read by both catalogs.

### File type

- Templates use the `.html` extension, and every template is rendered by Handlebars. A template without data is plain HTML. This replaces `.hbs` in 0014.

## Consequences

- The two catalogs cannot drift apart for components, and adding a template with an example adds it to both.
- Each component has its own URL, which agents can fetch and check one by one.
- Documentation lives next to the code it describes.
- People who know the previous kit see the same file type.
- The extension no longer says that a file is a Handlebars template.
- Vue templates written directly in server HTML need `\{{`. Vue single-file components (`.vue`) are not affected: their templates are compiled into JavaScript and never pass through Handlebars.
- HTML tools do not fully understand Handlebars syntax in `.html` files. Checked with Prettier 3.10.2 (`--parser html`, not a dependency of the kit): `layout-two-column.html` (before the page parts were moved out) is unchanged; `card.html` is reformatted (`{{#if button}}` … `{{/if}}` joined on one line, `<img>` written as `<img />`), which changes whitespace in the output but not its meaning; a template with a tag name from data (`<{{titleTag}}>`) fails with a syntax error and is left as it is. How to handle this (for example keeping templates out of Prettier, or avoiding tag names from data) is not decided.
- Not decided yet:
  - Whether layouts are kept in a separate folder from other components.
  - Whether a component can have more than one example (for example a switch that is checked, or disabled). Each has one for now.
  - How a project leaves the catalog out of production (for example a separate package that is not deployed), and how access to it is restricted.
  - Whether the breakpoint preview shows if the current window width matches.
  - Whether sample text on the token page includes Japanese.
  - The details of the documentation on a component's page (headings, the table of `@param`, how Lit documentation is shown), and the wording of the templates' comments, which were first drafted by an agent (2026-12-12).
  - Where the sample page definitions are kept.
  - How the catalog's path is set in one place (for example a setting in `concrete-project.json`, 0011, which PHP cannot read inside the container).
  - What to do with settings that CIF cannot express (for example a block that refers to another page), if any.
  - Publishing the Vite catalog as static files, and making it readable with curl. Left to the later work on choosing and mixing front-end frameworks, where Astro is to be looked at.
- The catalog's JavaScript is a separate entry (`catalog/catalog.ts`), loaded only on catalog pages, but its CSS is not separated: Tailwind also scans `catalog/` and the copies of the catalog templates in the package, so utilities used only by the catalog end up in the site's CSS (on 2026-12-12 a few, for example `border-dashed`, `gap-6`, `h-2`, `mb-12`). It should be separated before it grows (for example a catalog CSS entry, and `@source not` in `main.css`); left for later.
- The token page needs JavaScript.
- The token page shows values as written in the CSS the page loads: after a build they may differ from `tokens.css` (`0.5rem` becomes `.5rem`, `rgb(0 0 0 / 0.2)` becomes `#0003`).
- Components named `tokens`, `editor` or `samples` would be hidden by the token page, the editor page and the sample pages.
- 0016 and 0018 say `.hbs`; with this ADR the same applies to `.html` templates.
