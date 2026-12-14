# 0002. Do not use Storybook

- Status: Accepted
- Date: 2026-12-11

## Context

The previous front-end setup for Concrete CMS (a private starter kit, called "the previous kit" in these ADRs) used Storybook for the component catalog and Chromatic for visual diffs.

This kit is developed together with agents (such as Claude). Agents have no way to load and inspect the components that Storybook builds and renders.

## Decision

Do not use Storybook or Chromatic.

Provide the component catalog and previews in a form that agents can fetch and read with curl or Playwright: pages on Concrete itself, or static HTML. The exact approach is decided in a separate ADR.

## Consequences

- The catalog is rendered by the real Concrete theme. There is no step that ports HTML to PHP.
- Replacements for Storybook controls, add-ons and Chromatic visual regression testing have to be provided by the kit itself.
- How to build the catalog and how to run visual regression tests are still open (to be covered by separate ADRs).
