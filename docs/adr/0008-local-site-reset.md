# 0008. A local site to work in freely, easy to reset

- Status: Accepted
- Date: 2026-12-11

## Context

The local Concrete site (docker5, see 0005) is where the theme is developed and checked. Working on a theme means changing the site's content: adding dummy pages and blocks, removing them, trying different layouts in edit mode.

docker5 keeps the database inside the container:

- `docker compose stop` / `start` keeps the container, so the site's data survives.
- `docker compose down` removes the container, so the next start is a fresh install.
- `docker compose up` silently recreates the container when `compose.yaml` has changed (image tag, mounts, ports, ...). With docker5 this also discards the site's data. This happened during the proof of concept.

The previous `cms:down` script ran `docker compose down`, so it threw away all content every time the site was stopped.

## Decision

- The local site is a place to work in freely: content can be added and removed as needed.
- Stopping the site keeps its data. Work continues where it left off after the next start.
- Returning to a fresh site is a separate, explicit command, and it is easy to run at any time.
- Commands work on both a fresh and an existing site.

Commands:

| Command | What it does | Site data |
| --- | --- | --- |
| `cms:start` | If the container exists, `docker compose start` (never recreates it). Otherwise create it with `docker compose up`. Then install the package if needed and activate the theme (0007). | Kept |
| `cms:stop` | `docker compose stop`. The container stays. | Kept |
| `cms:reset` | Remove the container, then run `cms:start`. Result: a fresh site with the package installed. | Discarded |
| `cms:destroy` | `docker compose down`. Remove the container and stop there, to free resources when work is done. | Discarded |
| `cms:c5` | Run a Concrete CLI command in the container, for example `npm run cms:c5 -- c5:info`. | — |

- Changes to `compose.yaml` are applied only by `cms:reset`, never implicitly by `cms:start`.
- `cms:up` and `cms:down` are replaced by `cms:start` and `cms:stop`. `cms:install` is no longer a separate command; `cms:start` includes it.

## Consequences

- Stopping and resetting are different commands, so content is not lost by accident.
- After `cms:start`, the site is always ready to use, whether it was fresh or not.
- Developers and agents can always get back to a known state with `cms:reset`.
- Not decided yet:
  - Whether `cms:start` warns when `compose.yaml` has changed since the container was created (and suggests `cms:reset`).
  - Whether content needed for checks (catalog pages, sample blocks) is created by a command from the repository, and how.
  - Whether a separate, clean site for automated tests is needed in addition to the working site.
