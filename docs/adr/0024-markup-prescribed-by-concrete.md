# 0024. Parts whose markup Concrete prescribes

- Status: Proposed
- Date: 2026-12-12

## Context

Some parts of a page are output by Concrete, not by the theme's own templates. The theme can change them only in the places Concrete provides. Checked in Concrete 9.5.8 core and its theme Atomik on 2026-12-12:

| Part | How Concrete outputs it, and where a theme or package can change it | Checked |
| --- | --- | --- |
| Pagination | Blocks call `$pagination->renderDefaultView()` (Page List, Search, Document Library, Express Entry List, …). The `application` driver of `manager/view/pagination` returns `ConcreteBootstrap5View` (Pagerfanta's `TwitterBootstrap5View`): `<div class="ccm-pagination-wrapper"><ul class="pagination">…`. The manager extends Laravel's `Manager`, so `extend('application', …)` can replace the driver. Themes have no hook for it. | Code read; replacing the driver not tried |
| Output of core blocks | `themes/<handle>/blocks/<block>/view.php` or `templates/*.php`. Atomik overrides 13 block types this way (for example autonav, page_list, gallery, image_slider). | Files listed |
| Forms | The `view.php` of Form, Express Form, Search and Survey output Bootstrap form classes (`form-control`, …). | Found with grep; templates of attribute form controls not checked |
| Containers | `themes/<handle>/elements/containers/*.php` (six in Atomik). | Files listed |
| Area layouts (columns) | The theme's grid framework (`getThemeGridFrameworkHandle()`, `bootstrap5` in `BedrockThemeTrait`) and the templates of `core_area_layout`. | Code read |
| Summary templates and boards | `elements/summary/templates/*.php`, `elements/boards/`. | Files listed |
| Styles offered in the editor | `getThemeEditorClasses()` in `page_theme.php`. | Code read |
| Responsive images | `getThemeResponsiveImageMap()` in `page_theme.php` (a width per breakpoint). | Code read |
| Features the theme supports | `getThemeSupportedFeatures()` in `page_theme.php`; blocks declare `getRequiredFeatures()`. What Concrete does when a feature is not supported (for example loading its own CSS) was not checked. | Declarations read |
| Theme customizer | `css/presets`, `skins`, `styles.xml` in Atomik (SCSS). | Files listed |
| System pages | Account and profile pages; Atomik has `account.php` and `profile.php`. | File names listed |

The kit's `page_theme.php` returns only the theme's name and description.

How existing projects handle these parts, from the local copies of three private Concrete projects (A, B with three themes, and C; read on 2026-12-12 for the mechanisms only, not for their design):

- Pagination: project B (last commit 2024-07) binds `manager/view/pagination` to its own manager in the package's `on_start()`. Its view extends Pagerfanta's `TemplateView`, and its template class writes the markup in PHP strings with Tailwind classes in options. Project A passes options (`css_container_class`) to `renderDefaultView()` in a Page List template.
- Forms: project B replaces the Express form controller (`setStandardController()`), so that a form context looks for form control templates in the package first, and attribute templates named `site` or `register` (`attributes/<type>/site.php`). The templates are PHP with Tailwind classes. Four of the five themes override the `express_form` block.
- Output of core blocks: all themes override block views or add block templates, most often for Page List. Packages also hold templates for core blocks (`packages/<pkg>/blocks/<core block>/templates/`).
- Block types of their own: common (for example 14 block types in project C, and several in project B). The one checked (a button block in project C) is a full block folder (`controller.php`, `db.xml`, `add.php`, `edit.php`, `view.php`).
- Containers: in four of the five themes, from one to more than twenty.
- `page_theme.php`: `registerAssets()` in all five; `getThemeEditorClasses()` in four; `getThemeSupportedFeatures()` in three; `getThemeBlockClasses()` in two; grid framework `bootstrap3` in two; `getThemeResponsiveImageMap()` in none.

## Decision (proposed)

This ADR collects the parts so that they are decided one by one. Decided so far:

- A template that renders one of these parts (for example the pagination) is a component like the others: it has example data and a page in the catalogs. It differs in that Concrete decides where it appears and the shape of its data, so it cannot be written freely. The catalogs list such components under their own heading, "Concrete-defined", apart from the other components.
- Two things mark them, with different roles: the PHP that replaces Concrete's output renders the template (this is what actually makes it Concrete-defined), and the template's comment says so with the JSDoc tag `@concrete-defined <part>` (for example `@concrete-defined pagination`), which the catalogs read. The tag has the heading's name, so that it says what kind of component it is. The catalog check compares the two.

Trial (2026-12-12, code marked SPIKE): pagination. The package's `on_start()` replaces the `application` driver of `manager/view/pagination` with `PaginationView`, a PHP class that only prepares the data (pages, links, translated labels) and renders the theme's `components/pagination.html`. The template has example data, so it appears in the catalogs like other components. Concrete's route generator returns HTML-escaped URLs, so the class decodes them before the template escapes them again.

## Consequences

- Not decided yet:
  - How the catalog check finds the templates that the PHP renders.
  - Which of these parts the kit covers, and in which order.
  - Whether each part is rendered from the kit's templates (for example one PHP class for pagination that renders a `pagination` template), styled as Concrete outputs it, or left to projects.
  - The settings in `page_theme.php` (grid framework, editor classes, responsive image map, supported features), and how they relate to the design tokens (for example breakpoints).
  - Whether the theme customizer is supported.
