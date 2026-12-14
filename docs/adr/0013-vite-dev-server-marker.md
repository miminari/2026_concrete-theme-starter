# 0013. Tell PHP about the Vite dev server with `vite-dev-server.json`

- Status: Accepted
- Date: 2026-12-11
- Partly changed by: [0021](0021-css-entry.md) (PHP loads the CSS as its own entry with `<link>`)

## Context

The theme's PHP templates have to load front-end assets from one of two places:

- During development, from the Vite dev server running on the host (with HMR).
- Otherwise, from the built files in the theme's `dist/` folder.

PHP runs inside the Concrete container (0005), so it cannot see directly whether Vite is running on the host. It also cannot read `concrete-project.json` at the project root, because only the package folders are mounted (0011).

Existing approaches, checked on 2026-12-11:

- Laravel (`laravel/vite-plugin`, `laravel/framework`): the Vite plugin writes the dev server URL to a file (default `public/hot`) and deletes it on exit. PHP's `Vite::isRunningHot()` checks `is_file()` on that file. The proof of concept used the same mechanism and the same file name.
- WordPress (`kucrut/vite-for-wp`): its dev server plugin works with a file named `vite-dev-server.json`. Same family of approach (contents not inspected).
- Craft CMS (`nystudio107/craft-vite`): has a `checkDevServer` setting that probes the dev server from PHP. In this kit's Docker setup, that would require the container to reach the host (for example `host.docker.internal:5173`).

The name `hot` is a Laravel convention. It does not say what the file is for.

Outside development, Vite's build gives output files content-hashed names by default (`[name]-[hash].js`, set in Vite's default output options), so PHP cannot know the file names in advance. Ways to handle this that were considered:

1. Keep the hashed names and read the build manifest (`.vite/manifest.json`), which maps source files to output files.
2. Use fixed names and add the file's modification time as a query string.
3. Use fixed names and add a hash of the file's contents as a query string, computed by PHP.
4. Use fixed names and add the package version as a query string.
5. Use fixed names without cache busting.

Options 2–4 cannot add a query string to files that Vite splits off and loads from JavaScript (for example with `import()`). Option 1 is the standard approach, checked on 2026-12-11: Vite's backend integration guide (`docs/guide/backend-integration.md`) describes it, and Laravel (`Vite.php`), Symfony (`pentatrion/vite-bundle`), Rails (`vite_ruby`) and Craft CMS (`craft-vite`) read the manifest. The same idea predates Vite (`webpack-manifest-plugin`, created in 2015; Laravel Mix's `mix-manifest.json`).

## Decision

- While the Vite dev server runs, a Vite plugin in the kit writes `vite-dev-server.json` into the theme folder and deletes it when the dev server stops.
- The file is JSON, so it can carry more than the URL. It holds the dev server URL and the values PHP needs from the project settings, for example:

  ```json
  { "url": "http://localhost:5173", "entry": "src/main.ts" }
  ```

- The theme's PHP checks for the file. If it exists, PHP loads the Vite client and the entry from the dev server. If it does not exist, PHP loads the built files listed in the build manifest.
- The file is not committed (it is listed in `.gitignore`).
- Outside development, the build keeps Vite's default hashed file names and writes the manifest. PHP reads the manifest and outputs the entry's JS (`file`) and CSS (`css`).
- PHP looks up the entry in the manifest by its source path, the manifest key `src/main.ts`, as Vite's backend integration guide does. The entry path is fixed by convention (0011).

## Consequences

- No network access from the container to the host is needed. The file reaches PHP through the mounted package folder.
- PHP gets project values that it could not read otherwise.
- The proof of concept's `hot` file and the code that reads it have to be renamed and changed to JSON. Not done yet.
- Files that Vite splits off are handled by the manifest too, if they appear later.
- If the entry path convention changes, the PHP lookup has to change with it.
