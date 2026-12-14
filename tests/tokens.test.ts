/** Reading design tokens from CSS (catalog/tokens.ts, docs/adr/0019, 0020). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { parseTokens, tokenGroups, type TokenType } from '../catalog/tokens.ts';
import tokenTypes from '../catalog/token-types.json' with { type: 'json' };

const types = tokenTypes.types as TokenType[];

describe('parseTokens', () => {
	test('reads custom properties with the project prefix or ckee', () => {
		const tokens = parseTokens(':root{--color-strk-brand:#1a1a1a;--text-ckee-xs: 0.75rem; --color-red-500: red; --spacing: 0.25rem}');
		assert.deepEqual([...tokens.keys()], ['--color-strk-brand', '--text-ckee-xs']);
		assert.equal(tokens.get('--color-strk-brand')?.type, 'color');
		assert.equal(tokens.get('--text-ckee-xs')?.value, '0.75rem');
	});

	test('reads names after "--" as parts of a token', () => {
		const tokens = parseTokens('--text-ckee-xs: 0.75rem; --text-ckee-xs--line-height: 1.333;');
		assert.deepEqual([...tokens.keys()], ['--text-ckee-xs']);
		assert.deepEqual(tokens.get('--text-ckee-xs')?.parts, [{ part: 'line-height', name: '--text-ckee-xs--line-height', value: '1.333' }]);
	});

	test('keeps the first value of a token declared twice', () => {
		assert.equal(parseTokens('--color-strk-line: #ddd; --color-strk-line: #000;').get('--color-strk-line')?.value, '#ddd');
	});

	test('reads minified CSS', () => {
		assert.deepEqual([...parseTokens(':root,:host{--color-strk-a:#fff;--color-strk-b:#000}').keys()], ['--color-strk-a', '--color-strk-b']);
	});
});

describe('tokenGroups', () => {
	test('groups tokens by type in the order of token-types.json, with their preview style', () => {
		const groups = tokenGroups(parseTokens('--text-ckee-xs: 0.75rem; --text-ckee-xs--line-height: 1.333; --color-strk-brand: #000;'), types);
		assert.deepEqual(
			groups.map((g) => g.heading),
			['Color', 'Font size'],
		);
		const [color, text] = groups.map((g) => g.tokens as { name: string; style: string; isBox: boolean; isText: boolean }[]);
		assert.equal(color[0].style, 'background-color: var(--color-strk-brand)');
		assert.ok(color[0].isBox);
		assert.equal(text[0].style, 'font-size: var(--text-ckee-xs); line-height: var(--text-ckee-xs--line-height)');
		assert.ok(text[0].isText);
	});

	test('shows types that are not listed under "other"', () => {
		const groups = tokenGroups(parseTokens('--unknown-strk-a: 1;'), types);
		assert.deepEqual(
			groups.map((g) => g.heading),
			['Other'],
		);
	});

	test('every token in src/styles/tokens.css has a listed type', () => {
		const tokens = parseTokens(fs.readFileSync('src/styles/tokens.css', 'utf8'));
		assert.ok(tokens.size > 0);
		const listed = new Set(types.map((t) => t.type));
		const unlisted = [...tokens.values()].filter((t) => !listed.has(t.type)).map((t) => t.type);
		assert.deepEqual(unlisted, []);
	});
});
