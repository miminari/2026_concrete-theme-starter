/**
 * Reads documentation comments in JSDoc syntax (docs/adr/0019): a description,
 * then tags. Only the description, `@param` and `@concrete-defined`
 * (docs/adr/0024) are read.
 * - Templates: the `{{!-- … --}}` comment at the top of the file.
 * - Lit sources: the `/** … *\/` comment of the exported class.
 */

export type Param = { type: string; name: string; optional: boolean; description: string };
export type Doc = { description: string; params: Param[]; concreteDefined: string | null };

/** Removes the indentation that all non-empty lines share, and leading and trailing empty lines. */
function dedent(lines: string[]): string[] {
	const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^\s*/)![0].length);
	const indent = indents.length ? Math.min(...indents) : 0;
	const out = lines.map((l) => l.slice(indent).trimEnd());
	while (out.length && !out[0]) out.shift();
	while (out.length && !out[out.length - 1]) out.pop();
	return out;
}

/** Splits `{type} rest` where the type may contain nested braces. */
function takeType(text: string): [string, string] {
	if (!text.startsWith('{')) return ['', text];
	let depth = 0;
	for (let i = 0; i < text.length; i++) {
		if (text[i] === '{') depth++;
		if (text[i] === '}' && --depth === 0) return [text.slice(1, i).trim(), text.slice(i + 1).trim()];
	}
	return ['', text];
}

function parseParam(text: string): Param {
	const [type, rest] = takeType(text);
	const [, rawName = '', description = ''] = rest.match(/^(\S+)\s*(?:-\s*)?([\s\S]*)$/) ?? [];
	const optional = rawName.startsWith('[') && rawName.endsWith(']');
	return { type, name: optional ? rawName.slice(1, -1) : rawName, optional, description: description.trim() };
}

/** Parses the text of a comment, without its delimiters. The description keeps its line breaks and indentation. */
function parseDoc(body: string): Doc {
	const description: string[] = [];
	const tags: { tag: string; text: string }[] = [];
	for (const line of body.split('\n')) {
		const tag = line.trim().match(/^@([\w-]+)\s*(.*)$/);
		if (tag) tags.push({ tag: tag[1], text: tag[2] });
		else if (tags.length) tags[tags.length - 1].text += line.trim() ? ' ' + line.trim() : '';
		else description.push(line);
	}
	return {
		description: dedent(description).join('\n'),
		params: tags.filter((t) => t.tag === 'param').map((t) => parseParam(t.text.trim())),
		concreteDefined: tags.find((t) => t.tag === 'concrete-defined')?.text.trim() || null,
	};
}

/** The documentation of a template: its leading `{{!-- … --}}` comment. */
export function parseTemplateDoc(source: string): Doc {
	const match = source.match(/^\s*\{\{!--([\s\S]*?)--\}\}/);
	return parseDoc(match ? match[1] : '');
}

/** The documentation of a Lit source: the JSDoc comment right before its exported class. */
export function parseLitDoc(source: string): Doc {
	// The body may not contain "*/", so that an earlier comment is not taken in.
	const match = source.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+(?:default\s+)?class\b/);
	const body = match ? match[1].split('\n').map((l) => l.replace(/^\s*\* ?/, '')).join('\n') : '';
	return parseDoc(body);
}

/** The custom elements that a source registers with `customElements.define('<tag>', …)`. */
export function definedTags(source: string): string[] {
	return [...source.matchAll(/customElements\.define\(\s*['"]([a-z][a-z0-9]*-[a-z0-9-]*)['"]/g)].map((m) => m[1]);
}
