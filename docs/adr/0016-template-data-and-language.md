# 0016. Prepare template data in PHP, and keep Handlebars for now

- Status: Proposed
- Date: 2026-12-11

## Context

0014 proposed Handlebars templates shared by PHP (Concrete) and a JavaScript preview. Two things were not known when it was written:

- Concrete 9.5.0 (released 2026-04-28) renders `.html.twig` templates natively: block views and custom templates, page templates, single pages and elements. For a given `.php` name, the `.html.twig` file is looked up first. It came from concretecms/concretecms#12500 and closed #12099 ("Complete switch to TWIG"). Nothing found says that v10 will move the core views to Twig.
- Block templates had not been tried.

### Requirement for the preview

The preview can be developed and built without PHP, and published as static files (for example on Cloudflare Pages) so that components can be shared without a Concrete site. Rendering the templates in JavaScript is what makes this possible without PHP in development, in CI, or for live changes to example data. Static files alone could also come from PHP rendering at build time (not tried).

### Trials (2026-12-11, Concrete 9.5.8, PHP 8.2)

The core Feature block was given three custom templates in the theme (`themes/<handle>/blocks/feature/templates/`, marked `SPIKE`), all on one page with the same data: text that needs escaping, Japanese text, rich text, an image and a link.

1. Native Twig (`spike_twig.html.twig`): the template uses the block controller's variables directly.
2. PHP prepares plain data, Handlebars renders it (`spike_hbs.php` and `components/feature.hbs`).
3. PHP prepares plain data, Concrete's Twig renders it (`spike_twig_data.php` renders `components/feature.html.twig` through `TemplateService`).

All three rendered, worked in edit mode, and were listed in "Design & Block Template". The three outputs were the same DOM.

The native Twig template met these problems. All of them come from calling Concrete objects in the template, not from Twig itself:

- `html_image(f)` returns `Concrete\Core\Html\Image`, which cannot be printed (500 error). `.tag` is needed.
- The tag is escaped by autoescaping, so `|raw` is needed. HtmlObject does not escape attribute values either, so `alt` came out broken (`alt="Tea house "Kyoto" & garden"`) until it was escaped in the template.
- `f.title` fails (500 error): the File entity's `__call` forwards it to the file version, which has no `title()`. `f.getTitle()` works.
- Such templates cannot be rendered in the preview, where these functions and objects do not exist.

With plain data, the Twig and Handlebars templates look almost the same.

### Shared output in PHP and JavaScript

Compared as strings unless noted.

| | PHP | JavaScript | Same output |
| --- | --- | --- | --- |
| Handlebars | `devtheorem/php-handlebars` 2.2.0 | `handlebars` 4.7.10 | Yes (Feature, card). One difference found, see below |
| Twig | Twig bundled with Concrete, through `TemplateService` | `twig` (twig.js) 3.0.0 | Yes, with `autoescape: true` in twig.js |
| Mustache | `mustache/mustache` 3.2.0 | `mustache` 4.2.0 | Same DOM for the main case only; see below |

Partials (a card that includes a button):

- Handlebars: PHP resolves `{{> button}}` to a file in the same folder, the preview registers every template by name. One form, symmetric.
- Twig: `{% include 'button.html.twig' %}` and `{% include '@theme/components/button.html.twig' %}` work in PHP. twig.js needs `allowInlineIncludes: true` and a template registered under the exact string used in PHP, or it fails ("Cannot extend an inline template"). The function form `{{ include(...) }}` is replaced by Concrete with a PHP file include: in PHP the button silently disappears, and `with_context` is a syntax error. twig.js 3.0.0 has no `include()` function.

Mustache-compatible templates in all four implementations (php-handlebars, handlebars.js, mustache.php, mustache.js):

- A section does not see its parent in Handlebars: `{{#lead}}{{lead}}{{/lead}}` printed nothing. `{{.}}` works in all four.
- Truthiness of values in a section differs:

  | Value | php-handlebars | handlebars.js | mustache.php | mustache.js |
  | --- | --- | --- | --- | --- |
  | `""` | false | true | false | false |
  | `"0"` | true | true | false | true |

  The `""` case is a difference between the two Handlebars implementations. With `{{#if}}` (0014) they agreed.
- Escaping differs (same DOM): `'` is `&#x27;` (Handlebars), `&#39;` (mustache.js) or not escaped at all (mustache.php by default). mustache.js also escapes `/`.

### Maintenance (2026-12-11)

| | PHP | JavaScript |
| --- | --- | --- |
| Handlebars | `devtheorem/php-handlebars`: about 20,000 downloads a month, 7 dependents. One maintainer in practice, very active (90 commits in the past year, three releases in 2026). It is a rewrite of `zordius/lightncandy`, which stopped (last release 2021). | `handlebars`: about 60 million downloads a week, release in 2026-10. |
| Mustache | `mustache/mustache`: about 1.7 million downloads a month, 357 dependents, releases in 2026. One maintainer. | `mustache`: about 28 million downloads a week, but last release 2021-03 and last commit 2023-01. |
| Twig | Bundled with Concrete. | twig.js: not checked. |

## Decision (proposed)

1. PHP prepares the data, and templates receive plain data only (strings, numbers, booleans, null, arrays). Templates do not call Concrete functions or objects.
2. Conditions use booleans, null or lists. Do not rely on the truthiness of strings or numbers (for example, pass `hasLead` instead of testing `lead`).
3. Keep Handlebars (0014) for now, without helpers, because the preview must render the same templates in JavaScript.
4. Record the risk of `php-handlebars` (one maintainer) and keep a way out. The likely way out is Twig through Concrete, not Mustache.

## Consequences

- One copy of the markup serves Concrete and the preview, as in 0014.
- Every template needs a small PHP file to prepare its data. Features of Concrete's image helper (thumbnails, `picture`, lazy loading) are only available if PHP turns them into data.
- The rule in Decision 1 is not enforced by the code in PHP or JavaScript. Handlebars enforces part of it, because a template cannot call methods.
- Moving to Twig later means: Concrete 9.5 or later, twig.js with `autoescape` and `allowInlineIncludes`, one include form, and no `include()` function. The card was converted from Handlebars to Twig mechanically.
- Not decided yet:
  - How HTML that is already safe (area output, rich text) is passed: as data printed unescaped on purpose (`{{{body}}}`, as in the trials), or otherwise.
  - Whether block templates follow the same pattern (a `.php` custom template prepares data and renders a component), instead of native Twig block templates.
  - Whether to report the `""` difference to `php-handlebars`.
  - How to follow the health of `php-handlebars`, and what would trigger a move.
  - Whether the preview could be rendered by PHP at build time instead, which would favor Twig.
  - Alternative, recorded for later: render the preview with PHP compiled to WebAssembly (php-wasm), in the browser. The preview would use the same PHP and template engine as Concrete (for example Concrete's Twig), so `php-handlebars`, its precompile cache and the PHP/JavaScript differences would go away, and the preview could still be published as static files. Not tried: size and start-up time of the WebAssembly build, how it fits with Vite, and how the template engine's PHP code is loaded. No use with Concrete CMS was found (2026-12-11); WordPress Playground and Joomla Playground use `@php-wasm`, and TYPO3 has a proposal. To be looked at again if Handlebars causes problems.
- The trial files and the scripts used for the comparisons are kept on the `spike/template-comparison` branch only (see `spike/README.md` there), and are to be deleted eventually.
- The open questions of 0014 (`vendor/` in production, compile cost, image URLs in example data, names) still apply.

## References

- concretecms/concretecms#12500 (Twig support), #12099, #12972 (Twig namespaces for packages), #12715 (Replace Vue 2, Lit discussion)
- [9.5.0 Release Notes](https://documentation.concretecms.org/9-x/developers/introduction/version-history/950-release-notes)
- [devtheorem/php-handlebars](https://github.com/devtheorem/php-handlebars)
