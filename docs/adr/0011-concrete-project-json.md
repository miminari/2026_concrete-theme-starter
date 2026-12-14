# 0011. Project settings in an optional `concrete-project.json`

- Status: Accepted
- Date: 2026-12-11
- Supersedes: [0006](0006-handle-in-package-json.md)
- Partly changed by: [0021](0021-css-entry.md) (the CSS is a second entry, `src/styles/main.css`)

## Context

The local environment tooling (0009) is meant to be independent of the kit, so it has its own settings, including the package handle. The kit's build (Vite) needs some of the same values. Values that depend on the project are currently hard-coded in several places: the Concrete version and ports in `compose.yaml`, the Vite port in `vite.config.ts`, the handle in `package.json` (0006).

0006 put the handle in `package.json` (`config.handle`). With a separate settings file for the environment tooling, that would leave the handle in two places.

## Decision

- Project settings live in one file at the project root: `concrete-project.json`. Both the environment tooling and the kit's build read it.
- The file is optional. Every setting has a default. A setting written in the file overrides its default; anything not written keeps the default. A project with no file works.
- `handle` defaults to the name of the folder under `packages/` (in Concrete, the package folder name is the handle). If `packages/` has more than one folder and `handle` is not set, the tools stop with an error that asks for `handle` in `concrete-project.json`.

Settings included now:

| Setting | Read by | Default |
| --- | --- | --- |
| `handle` | kit, environment | the only folder name under `packages/` |
| `concrete.version` | environment (docker5 image tag) | the version pinned by the environment tooling |
| `concrete.startingPoint` | environment | `atomik_blank` |
| `ports.site` | environment | `8080` |
| `ports.mail` | environment | `8025` |
| `ports.vite` | kit | `5173` |
| `packages` | environment (folders to mount) | `["./packages/<handle>"]` |
| `install` | environment (packages to install) | `["<handle>"]` |
| `theme` | environment (theme to activate) | `<handle>` |

Example that overrides two settings and keeps every other default:

```json
{
  "concrete": { "version": "9.5.7" },
  "ports": { "site": 8081 }
}
```

Not included:

- `entry`: the front-end entry is fixed by convention as `src/main.ts`.
- Admin login: fixed by docker5 (`admin` / `12345`).

Deferred until needed or investigated:

- `concrete.php`: no use case yet.
- `concrete.locale`: how to set up a Japanese-language site with docker5 has not been investigated.
- Content for checks (catalog pages, sample blocks): still open in 0008.

## Consequences

- Each value lives in one place. Most projects need no file, or a file with only a few settings.
- `config.handle` is removed from `package.json`, and the rename script (0004) no longer needs to update it.
- PHP code runs inside the container, where the project root is not mounted, so it cannot read `concrete-project.json`. Values that PHP needs (for example the entry file) have to reach it another way, such as the Vite `hot` file or the build manifest.
- Not decided yet:
  - Whether the file is validated (for example with a JSON Schema) and how unknown settings are reported.
