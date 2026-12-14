/**
 * PHP and JavaScript render the same HTML (docs/adr/0026, 0014).
 * For every component with example data: handlebars.js renders the source in
 * src/components/<name>/, PHP renders the copy in the theme package
 * (Components::render(), in the local site's container, without starting
 * Concrete), and the two strings must be equal.
 * Needs the container: npm run cms:up.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import Handlebars from 'handlebars';
import { handle, namespace, php } from './support/concrete.ts';

const sourceDir = path.resolve('src/components');
const copyDir = path.resolve(`packages/${handle}/themes/${handle}/components`);

const names = fs
	.readdirSync(sourceDir)
	.filter((name) => fs.existsSync(path.join(sourceDir, name, `${name}.html`)))
	.sort();
const withExample = names.filter((name) => fs.existsSync(path.join(sourceDir, name, `${name}.example.json`)));
const read = (file: string) => fs.readFileSync(file, 'utf8');

test('the theme package has up-to-date copies of the templates and example data', () => {
	for (const name of names) {
		for (const file of [`${name}.html`, `${name}.example.json`]) {
			const source = path.join(sourceDir, name, file);
			if (!fs.existsSync(source)) continue;
			const copy = path.join(copyDir, file);
			assert.ok(fs.existsSync(copy), `${copy} is missing. Run npm run build, or start npm run dev.`);
			assert.equal(read(copy), read(source), `${copy} differs from its source. Run npm run build, or start npm run dev.`);
		}
	}
});

/** Renders every component with its example data in PHP, in the container. */
function renderWithPhp(): Record<string, string> {
	const code = `<?php
define('C5_EXECUTE', true);
require '/app/packages/${handle}/vendor/autoload.php';
require '/app/packages/${handle}/src/Concrete/Components.php';
use Concrete\\Package\\${namespace}\\Components;
$out = [];
foreach (${JSON.stringify(withExample)} as $name) {
    $out[$name] = Components::render($name, Components::example($name));
}
echo json_encode($out);
`;
	return JSON.parse(php(code));
}

/** Renders every component with its example data with handlebars.js, as the Vite catalog does. */
function renderWithJs(): Record<string, string> {
	const hbs = Handlebars.create();
	for (const name of names) {
		hbs.registerPartial(name, read(path.join(sourceDir, name, `${name}.html`)));
	}
	return Object.fromEntries(
		withExample.map((name) => {
			const template = hbs.compile(read(path.join(sourceDir, name, `${name}.html`)));
			return [name, template(JSON.parse(read(path.join(sourceDir, name, `${name}.example.json`))))];
		}),
	);
}

test('PHP and handlebars.js render the same HTML', async (t) => {
	const fromPhp = renderWithPhp();
	const fromJs = renderWithJs();
	for (const name of withExample) {
		await t.test(name, () => {
			assert.equal(fromPhp[name], fromJs[name]);
		});
	}
});
