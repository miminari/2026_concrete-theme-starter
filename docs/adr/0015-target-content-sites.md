# 0015. Target content sites first

- Status: Proposed
- Date: 2026-12-11

## Context

Concrete CMS sites built with this kit fall into two broad kinds:

- Content sites: pages built by editors from blocks in areas, with page types and page templates. The theme's markup, layouts and block templates, and their behavior in edit mode, matter most.
- Application-like sites, such as a reservation system: forms, custom logic and interactive screens. In one such project, the front end is built with Astro and React islands, and its PHP is written by hand from a handoff document.

The kit was first studied by looking at that project's approach. Most sites are expected to be content sites, and application-like sites are a special case.

## Decision (proposed)

Design the kit for content sites first. Features that only application-like sites need are not a priority.

## Consequences

- Priorities: layouts and page templates, block templates, compatibility with edit mode, the component catalog and preview, and separating markup from PHP (0014).
- Application-like needs (client-side state, API mocks, large interactive screens) are out of scope for now. Lit components cover small interactive parts.
- Not decided yet: whether application-like sites later get their own guidance or a separate kit.
