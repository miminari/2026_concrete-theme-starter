import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import pkg from './package.json' with { type: 'json' };
import { parseTemplateDoc } from './catalog/docs.ts';

// The package/theme handle lives only in package.json ("config.handle").
// `npm run rename -- <new_handle>` updates it together with the PHP code.
const handle = pkg.config.handle;
const themeDir = `packages/${handle}/themes/${handle}`;
const themeUrl = `/${themeDir}/`;
const devServer = 'http://localhost:5173';
// The front-end entries are fixed by convention (ADR 0011, 0021).
// elements/vite.php looks up the same paths in the build manifest (ADR 0013).
const entry = 'src/main.ts';
const cssEntry = 'src/styles/main.css';
// Loaded only on catalog pages, by the catalog's controller (ADR 0019).
const catalogEntry = 'catalog/catalog.ts';
// SPIKE: the catalog's path, the same as Catalog::PATH in the package's controllers/catalog.php.
// Where it is set once for both is not decided yet (ADR 0019).
const catalogPath = '/_kit_catalog';

/**
 * Concrete integration for the dev server (ADR 0013):
 * - writes `<themeDir>/vite-dev-server.json` so elements/vite.php loads assets
 *   from Vite (HMR), and deletes it when the dev server stops,
 * - reloads the browser when a PHP file in the package changes.
 */
function concrete(): Plugin {
	const markerFile = path.resolve(themeDir, 'vite-dev-server.json');
	const removeMarker = () => fs.rmSync(markerFile, { force: true });

	return {
		name: 'concrete',
		apply: 'serve',
		configureServer(server) {
			fs.writeFileSync(markerFile, JSON.stringify({ url: devServer, entry }, null, '\t') + '\n');
			process.once('exit', removeMarker);
			process.once('SIGINT', () => process.exit());
			process.once('SIGTERM', () => process.exit());

			server.watcher.add(path.resolve('packages'));
			server.watcher.on('change', (file) => {
				if (file.endsWith('.php')) {
					server.ws.send({ type: 'full-reload' });
				}
			});
		},
	};
}

/**
 * Vite catalog (ADR 0019): every path under the catalog's path is answered with
 * catalog/index.html; catalog/vite-catalog.ts renders the page the path names,
 * with the same paths as the Concrete catalog (<path>/tokens, <path>/<name>).
 */
function catalogPages(): Plugin {
	return {
		name: 'catalog-pages',
		apply: 'serve',
		configureServer(server) {
			server.middlewares.use((req, _res, next) => {
				const url = req.url ?? '';
				const [pathname] = url.split('?');
				const rest = pathname.startsWith(catalogPath) ? pathname.slice(catalogPath.length) : null;
				if (rest !== null && /^(\/[a-z0-9-]*)?\/?$/.test(rest)) {
					req.url = '/catalog/index.html';
				}
				next();
			});
		},
	};
}

/**
 * Writes the files that PHP reads into the theme package (ADR 0023), because the
 * local site mounts only packages/: the templates and example data of the
 * components (src/components/<name>/) into <themeDir>/components/, and the
 * templates of the catalog pages (catalog/templates/) into <themeDir>/catalog/.
 * The build writes them all. The dev server writes them when it starts and again
 * when a source changes, and reloads the page.
 * SPIKE (ADR 0025): next to a component's template, also writes <name>.doc.json,
 * the description and @param of the template, which component blocks read.
 */
function themeFiles(): Plugin {
	const targets = [
		{ from: path.resolve('src/components'), to: path.resolve(themeDir, 'components'), match: /\.(html|example\.json)$/ },
		{ from: path.resolve('catalog/templates'), to: path.resolve(themeDir, 'catalog'), match: /\.html$/ },
	];
	const targetOf = (file: string) => targets.find((t) => file.startsWith(t.from + path.sep) && t.match.test(file));
	const copy = (file: string, to: string) => {
		fs.copyFileSync(file, path.join(to, path.basename(file)));
		if (to.endsWith(`${path.sep}components`) && file.endsWith('.html')) {
			const doc = parseTemplateDoc(fs.readFileSync(file, 'utf8'));
			fs.writeFileSync(path.join(to, path.basename(file, '.html') + '.doc.json'), JSON.stringify(doc, null, '\t') + '\n');
		}
	};
	const writeAll = () => {
		for (const t of targets) {
			fs.rmSync(t.to, { recursive: true, force: true });
			fs.mkdirSync(t.to, { recursive: true });
			for (const file of fs.readdirSync(t.from, { recursive: true, encoding: 'utf8' })) {
				if (t.match.test(file)) copy(path.join(t.from, file), t.to);
			}
		}
	};
	let isBuild = false;

	return {
		name: 'theme-files',
		configResolved(config) {
			isBuild = config.command === 'build';
		},
		buildStart() {
			if (isBuild) writeAll();
		},
		configureServer(server) {
			writeAll();
			const update = (file: string, removed = false) => {
				const t = targetOf(file);
				if (!t) return;
				if (removed) {
					fs.rmSync(path.join(t.to, path.basename(file)), { force: true });
					fs.rmSync(path.join(t.to, path.basename(file, '.html') + '.doc.json'), { force: true });
				} else {
					copy(file, t.to);
				}
				server.ws.send({ type: 'full-reload' });
			};
			server.watcher.on('add', (file) => update(file));
			server.watcher.on('change', (file) => update(file));
			server.watcher.on('unlink', (file) => update(file, true));
		},
	};
}

export default defineConfig(({ command }) => ({
	// Built asset URLs are absolute from the site root.
	// (A site installed in a subdirectory would need this prefixed.)
	base: command === 'build' ? `${themeUrl}dist/` : '/',
	plugins: [tailwindcss(), concrete(), catalogPages(), themeFiles()],
	server: {
		port: 5173,
		strictPort: true,
		origin: devServer,
		cors: { origin: /^http:\/\/localhost(:\d+)?$/ },
	},
	build: {
		outDir: `${themeDir}/dist`,
		emptyOutDir: true,
		manifest: true,
		rollupOptions: {
			input: [entry, cssEntry, catalogEntry],
		},
	},
}));
