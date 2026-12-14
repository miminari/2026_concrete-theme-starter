# 0022. Show Concrete's toolbar from the first paint

- Status: Proposed
- Date: 2026-12-11

## Context

For logged-in users, Concrete shows a 48px toolbar at the top of the page. Checked in Concrete 9.5.8 (`concrete/elements/header_required.php`, `concrete/elements/page_controls_header.php`):

- The toolbar's HTML (`#ccm-toolbar`) is output after the page content, near the end of `<body>`.
- The page is moved below the toolbar by `html.ccm-toolbar-visible .ccm-page { margin-top: 48px }` in `cms.css`, loaded in `<head>`. The class `ccm-toolbar-visible` is added by a script that runs when the page has loaded.
- The toolbar is shown when `(new Permissions($c))->canViewToolbar()` is true and editing is not disabled for the request view.

Browsers paint a page while its HTML arrives. On every load the page was first painted without the toolbar and without the 48px space, then the header moved down and the toolbar appeared. This was reported on 2026-12-11 as the header jumping and the toolbar blinking. It did not show in headless Chrome on the local site, where the HTML arrives at once.

A CSS rule that reserved the space while `#ccm-toolbar` exists (`:has(#ccm-toolbar)`) did not help: the toolbar's HTML arrives after the content that is painted first.

## Decision (proposed)

When the toolbar will be shown (the same condition as Concrete), the theme's `elements/header.php`:

- outputs `<html class="ccm-toolbar-visible">`, so Concrete's own rule reserves the space from the first paint;
- adds `<link rel="expect" href="#ccm-toolbar" blocking="render">` to `<head>`, so the browser does not paint the page before the toolbar's HTML has arrived.

## Consequences

- The header no longer moves and the toolbar no longer blinks for logged-in users. Confirmed by the user on 2026-12-11 in Chrome and in Safari.
- `rel="expect"` with `blocking="render"`: checked on 2026-12-11 in Chrome 158 with a test server that delays the end of the HTML by one second: the first contentful paint moved from 40 ms to 1016 ms. `relList.supports('expect')` returns false there even though it works. Why Safari no longer blinks was not checked; Safari may ignore the element, in which case the class on `<html>` or Safari's own handling of page loads explains it.
- For logged-in users, the first paint waits for the whole page content before the toolbar. If the toolbar is not output after all, the browser paints when the HTML has been parsed.
- Visitors who are not logged in get neither the class nor the element.
- The condition copies Concrete's. If Concrete changes it, the theme has to follow.
