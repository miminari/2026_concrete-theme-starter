# 0010. Create a project in one command, built on manual steps

- Status: Proposed
- Date: 2026-12-11

## Context

Starting a project with the kit currently means several manual steps: get a copy of the kit, rename the placeholder handle (0004), install the dependencies, and start the local site (0008).

Project settings live in an optional `concrete-project.json` (0011). Every setting has a default, and the handle defaults to the package folder name, so a new project works without that file.

A starter kit should let a project be created with a single command. At the same time, each step should stay understandable and usable on its own: people and agents need to be able to run, inspect and repeat a single step.

## Decision (proposed)

### Manual steps

Every step of project creation is a command that can be run by hand on its own:

1. Copy the kit's template into a new project folder.
2. Rename the handle: `npm run rename -- <handle>` (0004). This renames the package folder, so the default handle (0011) follows without any settings file.
3. Install the dependencies: `npm install`.
4. Start the local site: `npm run cms:start` (0008).

Running the steps by hand gives the same result as the creation command. No settings file is created by default; people add `concrete-project.json` by hand when they want to override a default (0011).

### Creation command

A creation command is layered on top of the manual steps. It runs them in order and has no logic of its own beyond asking questions and checking prerequisites.

- It asks for what it needs, interactively:
  - Theme name. After the answer, it shows the derived names (see below) so they can be checked.
  - Whether to start the local site now (steps 3 and 4).
- Every answer can also be given as a command-line argument or option. When all answers are given, it asks nothing and runs to the end. Agents and CI cannot answer prompts and use this path.
- If the user chooses to start the local site, it first checks that Docker is available. If Docker is not available, it stops before creating anything and says so.

### Names

The theme name is the only name the user enters. The other names are derived from it:

- Project folder: kebab case, for example `example-theme`.
- Handle: snake case, for example `example_theme` (also the package folder name, 0004).
- PHP namespace part: Pascal case, for example `ExampleTheme` (0004).
- Input may use `-` or `_` between words. It must start with a lowercase letter and contain only lowercase letters, digits, `-` and `_`.

## Consequences

- Each step can be tested, debugged and re-run separately.
- The creation command stays thin, so the manual steps remain the single source of behavior.
- 0004 is unchanged: the rename script remains a command that is run by hand, and the creation command calls it.
- People get a guided setup; agents and CI get a non-interactive one with the same result.
- A new project has no settings file until someone needs to override a default.
- Not decided yet:
  - The command name and how it is distributed. One option is the npm `create` convention: `npm create <name>@latest <project>` runs a package named `create-<name>`, as with `npm create vite@latest`.
  - Where the template comes from (this repository, a published package, or a Git URL).
  - The exact argument and option names.
  - Whether it asks about other settings (for example a site port) and writes the answers to `concrete-project.json`.
