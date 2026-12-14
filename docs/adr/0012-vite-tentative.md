# 0012. Use Vite for the front-end build (tentative)

- Status: Tentative
- Date: 2026-12-11

## Context

The theme needs a front-end build: Tailwind CSS, TypeScript and Lit components, output into the theme package. During the proof of concept, Vite was chosen without discussion and without comparing alternatives.

Reasons that were in mind at the time:

- The previous kit used Vite, configured to output into a Concrete theme folder.
- Tailwind CSS 4 has an official Vite plugin (`@tailwindcss/vite`).
- Korvin Szanto's Lit proof of concept for Concrete core (bedrock, `feature/lit` branch) used Vite. In concretecms/concretecms#12715 he wrote that Laravel Mix is unsupported and that v10 should be heading to Vite. Concrete core (bedrock) currently builds with Laravel Mix.
- Vite has a dev server with HMR and writes a build manifest, which makes it straightforward to connect PHP templates to the dev server and to hashed build files.

Alternatives that were not evaluated:

- Tailwind CLI plus esbuild (as in an application-style project's build): lighter, but no dev server or HMR; watching and reloading would have to be added.
- Laravel Mix: used by Concrete core today, but reported as unsupported.
- No bundler (import maps plus Tailwind CLI): fewest dependencies; npm packages such as Lit would need another way to be delivered.
- webpack, Rspack, Parcel and others: capable, but heavier than this kit seems to need.

## Decision

Use Vite for now. The rationale is weak: the alternatives above were not compared. Treat this as a provisional choice that can be revisited.

## Consequences

- Work on the build integration (dev server, manifest, Tailwind, Lit) can continue on Vite.
- If the choice is revisited, the parts that depend on Vite are the build configuration, the dev server connection used by the PHP templates (the `hot` file), and the manifest lookup.
- Not decided yet: a comparison with the alternatives, and the criteria for it.
