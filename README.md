# Concrete CMS theme starter

A proof of concept of a starter kit for [Concrete CMS](https://www.concretecms.org/) themes, built on one idea: **each component's markup has a single source**, a Handlebars template with example data ([0014](docs/adr/0014-handlebars-markup-templates.md)).

From that one source:

- the Concrete theme renders it (PHP, [0016](docs/adr/0016-template-data-and-language.md)),
- a block type uses it, with an edit form built from the template's documented data (trial, [0025](docs/adr/0025-component-blocks.md)),
- a component catalog shows it without Concrete or PHP (Vite, during development, [0019](docs/adr/0019-catalog-from-examples.md)).

Nothing is ported to PHP by hand, and tests check that PHP and JavaScript give the same HTML ([0026](docs/adr/0026-tests.md)).

Status: experimental. Most decisions are still `Proposed`, and code marked `SPIKE` is provisional. Expect breaking changes.

## Also in the kit

- A theme package only ([0003](docs/adr/0003-theme-package-only.md)), aimed first at content sites ([0015](docs/adr/0015-target-content-sites.md)).
- Tailwind CSS with project-prefixed design tokens ([0020](docs/adr/0020-project-prefix.md)), and Lit for interactive parts (the current examples are under review: [#1](https://github.com/miminari/2026_concrete-theme-starter/issues/1)).
- A local Concrete site in Docker, for trying things out freely ([0005](docs/adr/0005-docker5-for-local-concrete.md), [0008](docs/adr/0008-local-site-reset.md)).

## Requirements

- Node.js 24 (see `.node-version`)
- Docker
- Google Chrome, for the page tests (`npm test`)

## Getting started

```sh
npm install
npm run cms:up        # start Concrete CMS 9.5.8 in Docker (docker5)
npm run cms:install   # install the theme package and activate its theme
npm run dev           # Vite dev server
```

- Site: http://localhost:8080 (admin / `12345`, for local use only)
- Concrete catalog: http://localhost:8080/_kit_catalog
- Vite catalog: http://localhost:5173/_kit_catalog/ (while `npm run dev` runs)

Stop the site with `docker compose stop` (the data is kept). `npm run cms:down` removes the container and resets the site.

## Commands

| Command | |
| --- | --- |
| `npm run dev` | Vite dev server. The Concrete site loads its assets from it while it runs ([0013](docs/adr/0013-vite-dev-server-marker.md)). |
| `npm run build` | Build into the theme's `dist/`. Without the dev server, the site uses this build. |
| `npm run typecheck` | Type check browser code, Node code and tests separately. |
| `npm test` | Tests in `tests/` with Node's test runner ([0026](docs/adr/0026-tests.md)). Needs the running container, and `npm run build` first unless the dev server runs. The Vite catalog is tested only while `npm run dev` runs. |
| `npm run cms:up` / `cms:install` / `cms:down` | The local site (see above). |

`npm run rename` (renaming the placeholder handle per project, [0004](docs/adr/0004-handle-placeholder-and-rename.md)) is not implemented yet.

## Layout

| Path | |
| --- | --- |
| `src/components/<name>/` | A component: Handlebars template (`.html`), example data (`.example.json`), and a Lit element (`.ts`) when it has one ([0023](docs/adr/0023-component-sources-and-build-output.md)). |
| `src/styles/` | CSS sources: design tokens, site CSS, editor CSS. |
| `catalog/` | The kit's component catalog (a development tool, not part of the site). See [catalog/README.md](catalog/README.md). |
| `packages/starter_theme/` | The Concrete package with the theme. Templates, examples and the build are copied into it by Vite. |
| `tests/` | Tests. |
| `scripts/` | Scripts for the local site. |
| `docs/adr/` | Design decisions. |

The handle `starter_theme` and the prefix `strk` are placeholders, to be renamed per project.

## Design decisions

Decisions are recorded as ADRs in [`docs/adr/`](docs/adr/), with their reasons and what is not decided yet. Start with [0001](docs/adr/0001-record-decisions-as-adr.md). Agents working in this repository follow [CLAUDE.md](CLAUDE.md).

## License

[MIT](LICENSE)
