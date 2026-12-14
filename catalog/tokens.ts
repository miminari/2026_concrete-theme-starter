/**
 * Data for the catalog's token page (docs/adr/0019): the custom properties whose
 * names carry the project prefix or the fixed prefix for editor content,
 * --<type>-<prefix>-<name> (docs/adr/0020), read from CSS text. Names with "--"
 * after the token name (Tailwind's --text-<name>--line-height) are parts of that token.
 */

/** The project prefix (`strk` is the kit's placeholder) and the fixed prefix for editor content. */
export const prefixes = ['strk', 'ckee'];

export type TokenType = {
	type: string;
	heading: string;
	preview: 'box' | 'text' | 'space' | 'bar' | 'none';
	style?: string;
	parts?: Record<string, string>;
};

type Token = { type: string; value: string; parts: { part: string; name: string; value: string }[] };

export function parseTokens(css: string): Map<string, Token> {
	const tokens = new Map<string, Token>();
	const parts = new Map<string, Map<string, string>>();
	const pattern = new RegExp(`--([a-z][a-z0-9-]*?)-(${prefixes.join('|')})-([a-z0-9][a-z0-9-]*)\\s*:\\s*([^;}]+)`, 'g');
	for (const [, type, prefix, rest, value] of css.matchAll(pattern)) {
		const [key, part] = rest.split(/--(.*)/s);
		const name = `--${type}-${prefix}-${key}`;
		if (part) {
			if (!parts.has(name)) parts.set(name, new Map());
			if (!parts.get(name)!.has(part)) parts.get(name)!.set(part, value.trim());
			continue;
		}
		if (!tokens.has(name)) tokens.set(name, { type, value: value.trim(), parts: [] });
	}
	for (const [name, list] of parts) {
		for (const [part, value] of list) tokens.get(name)?.parts.push({ part, name: `${name}--${part}`, value });
	}
	return tokens;
}

/** Groups for catalog/tokens.html, in the order of token-types.json. */
export function tokenGroups(tokens: Map<string, Token>, types: TokenType[]) {
	const byType = new Map(types.map((t) => [t.type, t]));
	const groups = new Map<string, object[]>();
	for (const [name, token] of tokens) {
		const def = byType.get(token.type) ?? byType.get('other')!;
		let style = def.style?.replace('{var}', `var(${name})`) ?? '';
		for (const p of token.parts) {
			const property = def.parts?.[p.part];
			if (property) style += `; ${property}: var(${p.name})`;
		}
		if (!groups.has(def.type)) groups.set(def.type, []);
		groups.get(def.type)!.push({
			name,
			value: token.value,
			parts: token.parts.map(({ name, value }) => ({ name, value })),
			style,
			isBox: def.preview === 'box',
			isText: def.preview === 'text',
			isSpace: def.preview === 'space',
			isBar: def.preview === 'bar',
		});
	}
	return types.filter((t) => groups.has(t.type)).map((t) => ({ heading: t.heading, tokens: groups.get(t.type) }));
}

/** The text of every stylesheet on the page. A <link> is fetched as CSS (the Vite dev server answers with JavaScript otherwise). */
export async function pageCss(doc: Document = document): Promise<string> {
	const texts = await Promise.all(
		[...doc.styleSheets].map(async (sheet) => {
			if (!sheet.href) return sheet.ownerNode?.textContent ?? '';
			const response = await fetch(sheet.href, { headers: { Accept: 'text/css' } });
			return response.ok ? response.text() : '';
		}),
	);
	return texts.join('\n');
}
