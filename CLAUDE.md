# Working in this repository

This is a proof of concept of a starter kit for Concrete CMS themes (a theme package only). It is built by people and agents together. These rules apply to agents such as Claude Code.

## Decisions

- Design decisions are recorded as ADRs in `docs/adr/`. Read [0001](docs/adr/0001-record-decisions-as-adr.md) for the format and the editing rules.
- Before naming something, choosing a structure, adding a dependency or picking an approach, ask first. Do not decide alone.
- Write the ADR before the implementation, as `Proposed` or `Tentative`. Mark an ADR `Accepted` only after the people deciding have agreed. A direction stated in a conversation may be the start of a discussion, not a decision.
- Existing ADRs are not constraints. Judge options on their design merit. When a better design contradicts an `Accepted` ADR, write a new ADR and mark the old one `Superseded by NNNN`, instead of bending the design to keep the old ADR.

## Working style

- Work in small steps. After each item, report what was done and what was found, then agree on the next item.
- If you find a problem outside the current item, report it and ask before fixing it.
- Separate facts from guesses. Say what was verified and how, and what was not.
- Write everything in the repository in English: docs, ADRs, code comments, sample text, commit messages.
- Do not commit or push unless asked.

## Local Concrete site

The local site (docker5, see [0005](docs/adr/0005-docker5-for-local-concrete.md)) is for trying things out freely, including adding and removing content.

- Start and install the theme: `npm run cms:up` then `npm run cms:install`. The site runs at http://localhost:8080 (admin / `12345`).
- Stop it with `docker compose stop`; the data is kept. `npm run cms:down` removes the container and resets the site.
- These commands will be replaced by the ones in [0008](docs/adr/0008-local-site-reset.md) (not implemented yet).
- Do not leave the container or the Vite dev server running without saying so.

## Front end

- `npm run dev`: Vite dev server (see [0013](docs/adr/0013-vite-dev-server-marker.md)). The Vite catalog is at http://localhost:5173/_kit_catalog/ (the Concrete catalog is at http://localhost:8080/_kit_catalog).
- `npm run build`: build into the theme's `dist/`.
- `npm run typecheck`: type check (browser code and Node code separately).
- `npm test`: tests in `tests/` (Node's test runner, see [0026](docs/adr/0026-tests.md)). The local site's container must be running. Without the dev server the site uses the build, so run `npm run build` first; the Vite catalog is tested only while `npm run dev` runs.
- The catalog on the local site is http://localhost:8080/_kit_catalog. `node scripts/check-catalog.mjs` checks it with Playwright.
- Markup in Handlebars templates is a trial ([0014](docs/adr/0014-handlebars-markup-templates.md), `Proposed`). Code marked `SPIKE` is provisional.
