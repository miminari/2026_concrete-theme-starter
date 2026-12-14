# 0021. Load the CSS as its own Vite entry, with `<link>` in development too

- Status: Proposed
- Date: 2026-12-11
- Changes part of: [0011](0011-concrete-project-json.md), [0013](0013-vite-dev-server-marker.md)

## Context

`src/main.ts` imports the CSS (`import './styles/main.css'`). The theme loads the front end as 0013 decided:

- With the Vite dev server running, PHP outputs only `<script type="module">` for the Vite client and `src/main.ts`. The dev server serves the imported CSS as JavaScript that adds a `<style>` element when it runs. Module scripts run after the HTML is parsed, so the browser first paints the page without the theme's CSS, then the styles appear. On the local site the styles visibly flash on every load (reported on 2026-12-11).
- After `npm run build`, PHP reads the manifest and outputs `<link rel="stylesheet">` for the CSS of the `src/main.ts` chunk, so this does not happen.

Checked on 2026-12-11: the dev server answers `http://localhost:5173/src/styles/main.css` with JavaScript by default, and with CSS (`text/css`) when the request accepts `text/css`, as a `<link>` does.

The entry `src/main.ts` is fixed by convention in 0011, and 0013 has PHP look it up in the manifest.

## Decision (proposed)

- The CSS is a Vite entry of its own, `src/styles/main.css`, fixed by convention like `src/main.ts`. `src/main.ts` no longer imports it.
- PHP outputs `<link rel="stylesheet">` for the CSS entry before the scripts, in development and after a build:
  - With the dev server: `<url>/src/styles/main.css`.
  - After a build: the entry's file in the manifest (key `src/styles/main.css`).

## Consequences

- Development and production load the CSS the same way, as a stylesheet in the HTML, so the page is not painted without it.
- There are two entry paths to keep in step between `vite.config.ts` and `elements/vite.php`.
- 0011 (the entry convention) and 0013 (what PHP loads) stay Accepted; each links to this ADR for the part it changes.
