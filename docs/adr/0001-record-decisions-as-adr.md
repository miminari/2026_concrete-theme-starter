# 0001. Record decisions as ADRs

- Status: Accepted
- Date: 2026-12-11

## Context

During the proof of concept, names, structure, dependencies and fixes were decided and implemented without discussion or any record. The code alone does not explain why things are the way they are, so the decisions cannot be reviewed later.

This kit is built by people and agents (such as Claude) working together. Both need to be able to read why each decision was made.

## Decision

Record design decisions in `docs/adr/`, one file per decision (Architecture Decision Record).

- File name: `NNNN-short-slug.md` (four-digit sequence number).
- Sections: Title / Status / Date / Context / Decision / Consequences (Nygard format).
- Status: `Proposed` / `Accepted` / `Tentative` / `Deprecated` / `Superseded by NNNN`.
- Editing rules:
  - Typo fixes, wording improvements and added links: edit in place.
  - Status updates (for example to `Superseded by NNNN`): edit in place.
  - While the ADR is `Proposed`: the content can be changed freely.
  - After it is `Accepted`: do not change the decision itself. Write a new ADR that explains what changed and why, and mark the old one `Superseded by NNNN`.
- Write the ADR before the implementation (at least as `Proposed` or `Tentative`).
- Write everything in the repository in English: ADRs and other docs, code comments, sample text, commit messages.

## Consequences

- The reasoning behind each decision stays in its own file. When a decision changes, the earlier reasoning is kept.
- People and agents can read only the decisions that matter to the task at hand.
- Each decision costs one short file.

## References

- Michael Nygard, [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) (2011)
