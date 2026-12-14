/** Reading documentation comments (catalog/docs.ts, docs/adr/0019). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { definedTags, parseLitDoc, parseTemplateDoc } from '../catalog/docs.ts';

describe('parseTemplateDoc', () => {
	test('reads the description and @param tags', () => {
		const doc = parseTemplateDoc(`{{!--
  A link styled as a button.
  Second line.
  @param {string} href - Link target.
  @param {string} [label] - Link text,
    continued on the next line.
--}}
<a href="{{href}}">{{label}}</a>`);
		assert.equal(doc.description, 'A link styled as a button.\nSecond line.');
		assert.deepEqual(doc.params, [
			{ type: 'string', name: 'href', optional: false, description: 'Link target.' },
			{ type: 'string', name: 'label', optional: true, description: 'Link text, continued on the next line.' },
		]);
		assert.equal(doc.concreteDefined, null);
	});

	test('reads types with nested braces and generics', () => {
		const doc = parseTemplateDoc(`{{!--
  @param {{href: string, label: string}} [previous] - Link.
  @param {Array<{number: number, current: boolean}>} pages - Pages.
--}}`);
		assert.deepEqual(
			doc.params.map((p) => [p.type, p.name, p.optional]),
			[
				['{href: string, label: string}', 'previous', true],
				['Array<{number: number, current: boolean}>', 'pages', false],
			],
		);
	});

	test('reads @concrete-defined', () => {
		assert.equal(parseTemplateDoc('{{!--\n  Pagination.\n  @concrete-defined pagination\n--}}').concreteDefined, 'pagination');
	});

	test('returns an empty documentation without a leading comment', () => {
		assert.deepEqual(parseTemplateDoc('<p>{{text}}</p>\n{{!-- not leading --}}'), { description: '', params: [], concreteDefined: null });
	});

	test('keeps the indentation of a code example in the description', () => {
		const doc = parseTemplateDoc('{{!--\n  Usage:\n\n    <strk-switch>Label</strk-switch>\n--}}');
		assert.equal(doc.description, 'Usage:\n\n  <strk-switch>Label</strk-switch>');
	});
});

describe('parseLitDoc', () => {
	test('reads the comment right before the exported class', () => {
		const doc = parseLitDoc(`import { LitElement } from 'lit';
/** Not this one. */
const x = 1;
/**
 * Shadow DOM widget.
 *
 *   <strk-switch>Label</strk-switch>
 */
export class StarterSwitch extends LitElement {}`);
		assert.equal(doc.description, 'Shadow DOM widget.\n\n  <strk-switch>Label</strk-switch>');
	});

	test('returns an empty description without a class comment', () => {
		assert.equal(parseLitDoc('export class A {}').description, '');
	});
});

describe('definedTags', () => {
	test('reads the custom elements a source registers', () => {
		assert.deepEqual(definedTags(`customElements.define('strk-switch', A);\ncustomElements.define("strk-other", B);`), ['strk-switch', 'strk-other']);
	});

	test('ignores names that are not valid custom element names', () => {
		assert.deepEqual(definedTags(`customElements.define('switch', A);`), []);
	});
});

describe('the kit components', () => {
	const dir = path.resolve('src/components');
	const names = fs.readdirSync(dir).filter((name) => fs.existsSync(path.join(dir, name, `${name}.html`)));

	for (const name of names) {
		test(`${name}: the template is documented, and every @param has a type and a description`, () => {
			const doc = parseTemplateDoc(fs.readFileSync(path.join(dir, name, `${name}.html`), 'utf8'));
			assert.notEqual(doc.description, '', 'no description');
			assert.ok(doc.params.length > 0, 'no @param');
			for (const param of doc.params) {
				assert.notEqual(param.type, '', `${param.name}: no type`);
				assert.notEqual(param.description, '', `${param.name}: no description`);
			}
		});
	}

	for (const name of names.filter((n) => fs.existsSync(path.join(dir, n, `${n}.ts`)))) {
		test(`${name}: the Lit source is documented and registers a custom element`, () => {
			const source = fs.readFileSync(path.join(dir, name, `${name}.ts`), 'utf8');
			assert.notEqual(parseLitDoc(source).description, '');
			assert.ok(definedTags(source).length > 0);
		});
	}
});
