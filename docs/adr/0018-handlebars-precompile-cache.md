# 0018. Precompile Handlebars templates at run time and cache them

- Status: Proposed
- Date: 2026-12-11

## Context

`Components::render()` (0014, `SPIKE`) parses and compiles each template and partial on every request. 0014 left this open.

`php-handlebars` can precompile a template to PHP code. Facts:

- Its README reports, for a complex template, 2.8 ms to compile and 1.4 ms to run (PHP 8.5 with JIT). The cost in this theme was not measured.
- The precompiled code still needs the library: precompiling `card.hbs` gave code that refers to `DevTheorem\Handlebars\Runtime` (checked in the container). So precompiling does not remove `vendor/` (0017).
- The README says precompiled code must be regenerated when the library is updated, and recommends generating it at deployment instead of committing it.
- Partials are not embedded in the template that uses them. `{{> button}}` compiles to a call by name (`invokePartial`), and the partial is supplied when the template is rendered (`partialResolver`). Version 2.0 removed the compile-time option that embedded partials, because each partial was compiled again in every template that used it. Each template, partials included, is precompiled on its own. handlebars.js works the same way.

Options considered:

- a. At run time: on the first render after a change, compile the template, save the PHP code in a cache folder, and load the saved code on later requests.
- b. At deployment: compile every template in a separate step. Fastest at run time, but adds a step that runs PHP to the deployment, and templates must be recompiled after each change during development.

Both keep the Vite build and the preview free of PHP (0016).

## Decision (proposed)

a: precompile at run time and cache the result.

- A cached template is used while it is newer than its `.hbs` file and was made by the same version of `php-handlebars`. Otherwise it is compiled again.
- Partials (for example `button.hbs`, used by `card.hbs`) are precompiled and cached the same way, each on its own.

## Consequences

- After the first render, requests load saved PHP instead of compiling. Each request still checks the cache (file times).
- Nothing changes for the front end, the preview or the deployment.
- The first request after a template changes is slower.
- The cache folder must be writable by the web server. With several servers, each server builds its own cache.
- Not decided yet:
  - Where the cache lives (for example inside Concrete's cache folder, so that clearing Concrete's cache clears it too).
  - Whether to measure the effect before and after.
