# 0017. Install the package's Composer dependencies in `cms:install`

- Status: Proposed
- Date: 2026-12-11

## Context

The theme package has Composer dependencies (`php-handlebars`, see 0014 and 0016). The package controller loads `vendor/autoload.php` in `on_start()`. `packages/*/vendor/` is ignored by Git and is rebuilt from `composer.lock`.

No command or document said how to rebuild it. When the site was rebuilt from a fresh state (2026-12-11: `cms:down`, then `node_modules/`, `vendor/` and `dist/` removed), `composer install` had to be run by hand in the container. Without `vendor/`, the catalog page and every page using the default page template cannot render.

Facts:

- `vendor/` is needed only by Concrete. The Vite build and the preview do not use it.
- The local Concrete site already needs Docker (0005), and the docker5 image has Composer.
- `composer.json` sets `config.platform.php` to `8.2`, the PHP version of the container.
- `composer install` with a `composer.lock` gives the same result each time it is run.
- Run as `www-data` in the container, the files in the mounted `packages/` folder belonged to the host user (checked on macOS with Docker Desktop).

Options considered:

- A. Run `composer install` in the container as part of `cms:install`.
- B. A separate command (for example `cms:composer`), added as a step in 0010's manual steps. Easy to forget, and the site does not work when it is forgotten.
- C. An npm `postinstall` script: needs Docker to be running during `npm install`.
- D. Composer on the host: needs PHP on the host.

## Decision (proposed)

A: `cms:install` runs `composer install` in the container for the package, before it installs the package (0007), when the package has a `composer.json`.

When 0008 is implemented, `cms:start` includes `cms:install`, so it does the same.

## Consequences

- One command still sets up the site, fresh or existing (0007, 0008). 0010's manual steps do not change.
- No PHP is needed on the host.
- `cms:install` takes a little longer, even when nothing has changed.
- Not decided yet:
  - The exact `composer install` options (for example `--no-dev`; there are no dev dependencies now).
  - What `cms:install` does when `composer install` fails.
- Out of scope: how `vendor/` reaches production (open in 0014).
