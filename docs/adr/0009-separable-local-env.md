# 0009. Keep the local environment tooling separable

- Status: Proposed
- Date: 2026-12-11

## Context

0005, 0007 and 0008 define tooling that runs a local Concrete site with docker5: start, stop, reset, destroy, run Concrete CLI commands, and install packages and activate a theme.

This tooling is not specific to a theme starter kit. It is a way to run any Concrete package (a theme or an add-on) on a local Concrete site, and it could be reused in other projects.

The kit is still a proof of concept, and the tooling's behavior is still being designed. Moving it to its own repository now would mean designing across two repositories. Building it inside the kit without a boundary would let kit-specific assumptions leak into it.

### Existing tools (searched on 2026-12-11)

No existing tool was found that does this for Concrete: running a local site for package development, with start, stop, reset, CLI access and package installation driven by a project configuration.

- [docker5](https://github.com/concrete5-community/docker5) (concrete5-community): Docker images with Concrete pre-installed. It is an image, not a package development workflow. It is actively maintained (last commit 2026-12-10) and is what 0005 builds on.
- [DDEV](https://docs.ddev.com/en/stable/developers/project-types/): no Concrete project type. The generic `php` type would need a custom setup.
- [Lando](https://docs.lando.dev/core/v3/recipes.html): no Concrete recipe. Some existing Lagoon-based site setups carry `lando.type` labels in their Compose files, so they may be meant to run with Lando's Lagoon recipe. Not verified.
- [Laradock](https://laradock.io/docs/concrete-cms-on-docker): a guide for a generic PHP stack, set up by hand.
- Community Docker images (for example `nandogva/concrete-cms`): need a separate database container. Most images on GitHub are old (2014–2024).
- No official Concrete Docker repository was found under the `concretecms` organization.
- The npm names `concrete-env`, `concretecms-env`, `concrete5-env`, `c5-env` and `ccm-env` were unused.

Limits of the search: GitHub repository search returned nothing for DDEV or Lando combined with Concrete, which may mean the search was too narrow. Packagist was not searched in depth.

## Decision (proposed)

No existing tool was found, so the kit builds its own. If a suitable tool appears later, it should be possible to replace this one with it.

Keep the tooling in this repository for now, but structure it so that it can later be moved to its own repository (for example as an npm package with a CLI), or replaced by another tool.

Proposed layout:

```
env/                          # separable part
  compose.yaml
  docker/php-dev.ini
  bin/concrete-env.mjs        # start / stop / reset / destroy / c5
  concrete/package-installed.php
concrete-project.json         # project settings (optional, see 0011)
```

Rules:

- Code in `env/` does not reference anything outside `env/`, except the project settings file at the project root (`concrete-project.json`, 0011) and the package folders it points to.
- The tooling has its own defaults for every setting it uses (handle, Concrete version, starting point, ports, packages to mount and install, theme to activate). `concrete-project.json` overrides them. Without the file, the defaults apply.
- The kit's package scripts call the tooling through its entry point (for example `node env/bin/concrete-env.mjs start`). After extraction, they would call the installed CLI instead (for example `concrete-env start`).
- The rest of the kit depends only on the package scripts (`cms:start`, `cms:stop`, `cms:reset`, `cms:destroy`, `cms:c5`), on `concrete-project.json`, and on the site being reachable at its URL. Nothing else in the kit calls into `env/` or relies on how it works inside. To replace the tooling, only those scripts change, plus the mapping of `concrete-project.json` to the new tool's settings.

## Consequences

- Extraction later means moving `env/` and changing the package scripts, not redesigning.
- Replacing the tooling with an existing tool later means pointing the package scripts at that tool.
- The tooling needs defaults for all its settings from the start, even though only one project uses it now.
- 0005–0008 stay valid in substance, but they describe the tooling as part of the kit. Their location changes to `env/` if this ADR is accepted.
- Not decided yet:
  - ~~The exact configuration format and option names.~~ Decided in [0011](0011-concrete-project-json.md).
  - How `env/compose.yaml` finds the project's package folders (for example by running Docker Compose with the project root as its project directory).
  - Distribution after extraction (GitHub or a package registry).
  - Whether Lando with Lagoon (used by some existing Lagoon-based sites) could serve the same purpose.
