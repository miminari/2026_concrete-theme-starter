# 0005. Run Concrete locally with docker5

- Status: Accepted
- Date: 2026-12-11

## Context

The theme package (see 0003) has to run on a real Concrete CMS during development, so that templates, edit mode and the catalog can be checked by people and agents.

Options considered:

- [concrete5-community/docker5](https://github.com/concrete5-community/docker5): images with Concrete CMS pre-installed (`atomik_blank` or `atomik_full` starting points), arm64 and amd64, admin `admin` / `12345`. Its run-command wizard maps a host package folder to `/app/packages/<handle>`.
- concrete5cojp/concrete5-dev-git-boilerplate (PR #2 branch): a site skeleton with PHP-FPM, nginx and MySQL. It is meant to be the repository of a site, not of a package (see 0003).
- Other Docker Hub images and Laradock: need more setup, such as a separate database container and a manual install.

## Decision

Use the docker5 image to run Concrete locally. The repository's packages are mounted into the container.

## Consequences

- Concrete starts already installed. The package is installed and the theme activated with the Concrete CLI inside the container.
- docker5 keeps the database inside the container. When the container is recreated (for example after changing `compose.yaml`), the site returns to the fresh install, and the package has to be installed again. This also means every developer and agent starts from the same state.
- Content created in the CMS does not survive a recreated container. Whether and how to persist or seed content is still open.
- Details of the current `compose.yaml` were chosen without discussion and are reviewed separately:
  - The image tag `9.5.8`.
  - Mounting the whole `packages/` folder instead of one package folder.
  - `TERM=dumb`, which keeps the container running in the background.
  - The exposed ports `8080` (web) and `8025` (mail).
  - The PHP-FPM override `opcache.revalidate_freq = 0`.
