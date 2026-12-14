# 0007. Make `cms:install` idempotent

- Status: Accepted
- Date: 2026-12-11

## Context

`npm run cms:install` installs the theme package on the local Concrete site and activates its theme (see 0005, 0006). Installing a package that is already installed fails with `The package '<handle>' (...) is already installed`, so the command stops before activating the theme.

Whether the package is installed depends on the container's history. docker5 keeps the database inside the container, so a recreated container is a fresh site again (0005). Developers and agents should not have to know that history before running the command.

Ways to detect whether the package is installed, checked on 2026-12-11 with Concrete 9.5.8 (docker5):

1. `c5:info`: its `# Packages` section lists display names such as `Starter Theme (0.1.0)`, not handles. Display names can be translated or changed, so they cannot identify the package.
2. Run the install and treat the error text `is already installed` as success: works, but depends on the wording and language of a Concrete error message.
3. `c5:exec` with a PHP script that calls `PackageService::getByHandle($handle)` and `isPackageInstalled()`: returned `installed` for `starter_theme` and `not installed` for an unknown handle. A custom return value (tested with `10`) is passed through as the command's exit code.
4. Query the database directly: depends on Concrete's table structure. Not tried.

## Decision

- `cms:install` checks first, then:
  - not installed: install the package, then activate the theme;
  - installed: skip the install and only activate the theme.
- The check uses option 3. The PHP script exits with:
  - `0`: installed;
  - `10`: not installed;
  - any other code: the check itself failed, and `cms:install` stops.
- The PHP script lives in the repository's `scripts/` folder, not in the theme package (the deliverable). It is piped into `/tmp` in the container on each run.

## Consequences

- `cms:install` can be run any number of times, on a fresh or an existing container, with the same end state.
- The check relies on Concrete's PHP API (`PackageService`, `isPackageInstalled()`) instead of on message text.
- Updating an installed package to a new version (`c5:package:update`) is not covered. Not decided yet.
