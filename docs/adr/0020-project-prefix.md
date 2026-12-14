# 0020. Prefixes for design tokens: a short project prefix, and a fixed `ckee` prefix

- Status: Proposed
- Date: 2026-12-11

## Context

The design tokens in `src/styles/tokens.css` are named `--color-brand`, `--color-line`, `--color-muted` and `--color-brand-contrast`. Tailwind turns them into utilities such as `bg-brand`.

- A name such as `--color-line` does not say that it belongs to the project. It can clash with variables from Tailwind, Concrete, add-ons or other libraries on the same page. Checked in Concrete 9.5.8 core CSS (`concrete/css`, `concrete/themes`): custom properties use the prefixes `--bs-` (Bootstrap), `--ts-` and `--icon-`.
- The token list in the catalogs (0019) has to pick the project's tokens out of the built CSS. There, Tailwind's own variables (`--color-white`, `--font-mono`, `--font-weight-bold`, …) are in the same `:root` block, so the names alone cannot tell them apart.
- A trial on 2026-12-11 wrote the values as plain custom properties on `:root` (`--brand`, `--line`, …) and linked them to Tailwind with `@theme inline` in a second file, so that they are emitted in a block of their own. It worked, but the names say neither the type nor the owner.

Content written in the rich text editor (CKEditor in Concrete 9.5.8) is output as plain HTML without classes (`<h2>`, `<p>`, …): the Content block's `view.php` prints it unchanged. Its headings cannot use classes such as `text-ckee-3xl`; they need CSS for plain elements. The previous kit styled them under `.cke_editable`, the class CKEditor gives the element being edited.

A prefix only helps if it differs between projects. 0004 replaces the handle per project in two forms (`starter_theme`, `StarterTheme`). The handle is long, so a separate, short prefix is wanted.

## Decision (proposed)

- Each project has a short prefix, separate from the handle.
- The prefix is made from the handle: remove the vowels and take the first four letters (for example `example_theme` gives `xmpl`). A fixed rule saves choosing one each time.
- Design token names are `--<type>-<prefix>-<name>`, for example `--color-xmpl-brand`. The type stays first, so the tokens stay in Tailwind's namespaces and become utilities such as `bg-xmpl-brand`.
- Custom elements (Web Components made with Lit) are named `<prefix>-<name>`, for example `xmpl-switch` (`strk-switch` in the kit).
- Like the handle, the prefix is a placeholder in the kit and is replaced at the start of a project. This adds a third form to the two in 0004; when this ADR is accepted, 0004 is superseded by it.
- Tokens that the CSS for editor content also uses have a second, fixed prefix: `ckee`, the same in every project and not replaced. They are not reserved for editor content: templates and components use them too. Setting a `ckee` token also updates the default styles of editor content (under `.cke_editable`). Tokens with this prefix are named `--<type>-ckee-<name>`. Font sizes use names on a size scale (for example `--text-ckee-md`, `--text-ckee-lg`) and become utilities such as `text-ckee-lg`. The CSS for editor content assigns them to elements under `.cke_editable`, as the previous kit did, for example `.cke_editable h2 { @apply text-ckee-lg; }`.
- The font size scale has eight steps, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl` and `4xl`, each with a line height. In editor content, h1 to h5 use `4xl` down to `lg`, and h6, paragraphs and links use `md`. Templates and components use the same scale for their text (page headings `4xl`). The values are written as numbers. The CSS for editor content is `src/styles/editor.css`, imported by `main.css`. Because the font sizes come from these tokens, a project changes the token values instead of the CSS. The values may refer to project tokens (`var(--text-strk-…)`). `ckee` occurs nowhere else in the repository or in Concrete's core CSS and JavaScript (checked on 2026-12-11).
- Provisional (2026-12-12; how editor content is marked may differ case by case): in the published page, the theme marks editor content itself, with an element with the class `cke_editable` around the output of the rich text editor only: the theme overrides the Content block's `view.php` to wrap `$content`, and block templates wrap their rich text fields. Areas are not wrapped, so other blocks in an area (for example the pagination of a Page List) are not styled as editor content. This follows several existing projects (checked on 2026-12-11 and 2026-12-12 in projects A and B of 0024: the Content block's `view.php` wraps `$content`, and FAQ, Accordion and author profile templates wrap their rich text fields). One other project wraps whole areas in its containers, which also styles the other blocks in them; on 2026-12-12 a Page List's pagination in a wrapped area got list bullets and underlines from the CSS for editor content. The class has the same name as the one CKEditor adds while editing, but here it only means "editor content".
- The placeholder in the kit is `strk` (short for "starter kit"). It does not follow the rule (`starter_theme` would give `strt`), but a placeholder only has to be unique: `strk` occurs nowhere in the repository, `node_modules/` and `vendor/` included (checked case-insensitively on 2026-12-11), so plain search-and-replace is safe. `strt` occurs in PHP function names (`strtolower`, `strtr`; found in `vendor/`).

## Consequences

- Utility class names get longer (`bg-brand` becomes `bg-strk-brand` in the kit).
- Only names with a prefix (the project prefix or `ckee`) are the project's own tokens. This is visible in the CSS, in class names in templates, and in the catalogs.
- `ckee` and `cke_editable` are tied to CKEditor by name. If Concrete changes its editor, the names stay.
- Concrete core does not wrap the Content block's output (checked on 2026-12-11: a Content block with `<h2>` and `<p>` was output unwrapped in the published page). The theme's override of its `view.php` adds the wrapper; empty blocks in edit mode keep Concrete's own placeholder.
- Rich text in other block types (core or the kit's own) is styled as editor content only where their templates wrap it. Core blocks with rich text fields need a template from the theme for that.
- The project's tokens can be picked out of the built CSS by name (`--*-<prefix>-*` and `--*-ckee-*`). The token list in the catalogs does not need a separate file or a separate `:root` block, so the trial above is not needed.
- Not decided yet:
  - Where the prefix is stored (the project file of 0011, or derived from the handle by the tools).
  - How editor content is marked with `cke_editable`. The way above is a provisional default; which cases need another way is not known yet.
  - Which `ckee` tokens there are besides font sizes. The CSS for editor content does not cover everything yet (for example lists); it will. The previous kit also styled spacing between blocks, heading weight, images, figures and tables.
  - Edge cases of the rule: `y`, handles with fewer than four consonants, two projects with the same prefix, and whether the rule is a default that a person may override.
