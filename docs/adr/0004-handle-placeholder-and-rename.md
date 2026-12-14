# 0004. Use a placeholder handle and rename it per project

- Status: Accepted
- Date: 2026-12-11

## Context

In a Concrete package, the package handle appears in many places that cannot be parameterized:

- The folder name `packages/<handle>/`.
- PHP namespaces, which Concrete derives from the handle (`Concrete\Package\<Handle>`, `...\Theme\<Handle>`).
- `$pkgHandle` in `controller.php` and the theme handle passed to `Theme::add()`.
- Paths in build and environment configuration.

Once a package is installed, the handle is also stored in the site's database. Renaming it then means uninstalling and installing the package again.

Each project needs its own handle, so the kit needs a way to change it.

## Decision

- The kit uses one placeholder handle. It appears in exactly two forms: `starter_theme` (snake case) and `StarterTheme` (Pascal case).
- The theme handle is the same as the package handle. A short theme handle such as `starter` would also match ordinary words in text (for example "Starter theme") and make search-and-replace unsafe.
- Tools that need the handle (build and environment configuration) read it from a single place instead of repeating it.
- A rename script replaces both forms in file contents and renames the folders. It is run once at the start of a project, before the package is installed on any site. This follows the same idea as WordPress's underscores (`_s`) starter theme.

## Consequences

- Starting a project is one command plus a review of the result.
- PHP files still contain the literal handle. That is unavoidable, and the rename script handles it.
- Renaming after installation is not supported. It requires uninstalling and reinstalling the package.
- Not decided yet:
  - ~~The single place that stores the handle.~~ Decided in [0006](0006-handle-in-package-json.md).
  - The rename script itself. It does not exist yet.
