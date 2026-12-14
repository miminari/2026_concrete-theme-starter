# 0025. Custom blocks from components, with a shared base class

- Status: Proposed
- Date: 2026-12-12

## Context

Not every component has to be a block. A project chooses some components and turns them into custom block types, so that editors can add them to areas. This should be easy, and automatic where possible.

A block type lives in `packages/<handle>/blocks/<block_handle>/`: `controller.php` and `view.php` are required; a block with fields also needs `db.xml` (its table) and `add.php` / `edit.php` (its form). The default save stores only the columns of the block's table. Some core blocks store their data as JSON in one column. Installing the package does not install its block types by itself. (Checked in Concrete 9.5.8.)

0023 keeps the build from writing PHP, and adding or changing a component should not require editing PHP. Every template documents its data with `@param` (0019).

Two directions were considered:

1. A command that writes the PHP of a block once (controller, form, table, view), which is then edited by hand. Simple, but a change to the template's `@param` needs a change to the PHP.
2. A shared base class: a block's own PHP only says which component it renders; the base class builds the form, saves and renders, from a description of the data that the tooling writes from `@param`. The data is stored as JSON in one column, so changing `@param` needs no change to the table.

## Decision

Direction 2, tried small first (SPIKE, 2026-12-12): one block for the button component, with text fields only.

What the trial should show:

- The block can be added, edited and rendered with the component's template.
- Data stored as JSON in one column works with Concrete's page search (the block's searchable content) and with content export (CIF).
- Later: whether a form built from the data description can use Concrete's own inputs (file, page and link selectors).

Choosing inputs (2026-12-12): the kit names types for data that needs one of Concrete's inputs, and templates use those names in `@param` (for example `@param {Image} [image]`, `@param {Link} [button]`). For each named type the kit decides the input, what is stored and what the template receives. The other types are read from their shape: `string` (text input), `boolean` (checkbox), and arrays of objects with `string` fields (rows of text inputs). Tried with the card component (SPIKE):

| Type | Input | Stored | The template receives |
| --- | --- | --- | --- |
| `Image` | Concrete's image selector (file manager) | file ID | `{src, alt}` |
| `Link` | Concrete's destination picker (page, file, external URL) and a text input for the label | the picker's type and value, and the label | `{href, label}` |

## Consequences

- Not decided yet:
  - The names: block type handles, the base class, the data description file.
  - The list of named types and their names (more will be needed, for example rich text), and where their shapes are written down for readers (for example `@typedef` in one file).
  - Where an image's alt text comes from.
  - Whether a block's few PHP files are written by a command or by hand.
  - How block types are installed (package install and upgrade, `cms:install`).
