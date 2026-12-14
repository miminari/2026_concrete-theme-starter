# 0006. Store the handle in package.json `config.handle`

- Status: Superseded by [0011](0011-concrete-project-json.md)
- Date: 2026-12-11

## Context

0004 decided that tools needing the package/theme handle read it from a single place, but did not decide where.

Current consumers of the handle:

- `vite.config.ts`: the theme folder (build output, `hot` file, `base` URL).
- The npm script that installs the package and activates the theme in Concrete.
- The rename script (0004), which needs to know the current handle.

`compose.yaml` does not need the handle at the moment.

Options considered:

- A. `config.handle` in `package.json`: committed, no extra file, readable from Node and, in npm scripts, as `$npm_package_config_handle`.
- B. `.env`: read natively by Docker Compose and Vite, but `.env` is conventionally git-ignored for secrets, so the handle would not be committed.
- C. Derive it from the only folder under `packages/`: no configuration, but breaks as soon as another package (for example an add-on used during development) is placed there.
- D. A dedicated config file (for example `kit.config.json`): tool-neutral, but one more file, and npm scripts need extra work to read it.

`$npm_package_config_handle` was checked on 2026-12-11 with a minimal `package.json`:

| Package manager | Result |
| --- | --- |
| npm 11.19.1 | Set (`starter_theme`) |
| pnpm 10.34.10 | Set (`starter_theme`) |
| Yarn 1.22.22 (Classic) | Set (`starter_theme`) |
| Yarn 4.14.1 (Berry) | Not set (`Unbound variable "npm_package_config_handle"`) |

The previous kit used Yarn 3 (Berry), so Berry may be used in projects.

## Decision

- Store the handle as `config.handle` in `package.json` (option A).
- Tools read `package.json` directly instead of relying on `$npm_package_config_handle`. Package scripts that need the handle call a small Node script that reads it, so they work with every package manager above, including Yarn Berry.

## Consequences

- The handle is committed and lives in one place. The rename script updates it together with the PHP code.
- `vite.config.ts` already reads `package.json` directly and needs no change.
- The current `cms:install` script uses `$npm_package_config_handle` and has to be replaced with a Node script. Not done yet.
