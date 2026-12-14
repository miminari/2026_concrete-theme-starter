# 0003. The kit is a theme package only

- Status: Accepted
- Date: 2026-12-11

## Context

Most projects that need this kit are content sites built on Concrete CMS. Application-style projects are the exception.

Earlier approaches built the front end separately from Concrete: Storybook in the previous kit, and an Astro mock in an application-style project. In both, the HTML had to be ported to PHP templates by hand afterwards.

A full site skeleton (for example concrete5cojp/concrete5-dev-git-boilerplate) was also considered as the base of the kit.

## Decision

The repository contains a Concrete CMS theme package and the tools to build and check it:

- `packages/<handle>/`: the theme package (the deliverable).
- Front-end sources and build configuration (Vite and related tools).
- Configuration for a local development environment that runs the package on Concrete.

Concrete core and site-level files (the `application/` folder, site configuration, database) are not part of the repository.

## Consequences

- Templates are written as Concrete theme files from the start. There is no step that ports mock HTML to PHP.
- The package can be dropped into any site setup (a site skeleton, Lagoon, docker5) by placing it in the site's `packages/` folder.
- The kit has to document how to run the package locally (see 0005).
- Anything a site needs beyond the package (for example sample content for a catalog) has to be shipped inside the package.
