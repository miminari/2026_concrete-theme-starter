/**
 * Catalog pages only (docs/adr/0019), in both catalogs: builds the list of
 * components on the index and the documentation on a component's page from the
 * sources included in the build, and the token list from the stylesheets the
 * page loads. Loaded on Concrete by the catalog's controller, not by other pages.
 */
import Handlebars from 'handlebars';
import { definedTags, parseLitDoc, parseTemplateDoc } from './docs';
import { pageCss, parseTokens, tokenGroups, type TokenType } from './tokens';

const catalogTemplates = import.meta.glob<string>('/catalog/templates/*.html', { query: '?raw', import: 'default', eager: true });
const catalogTemplate = (name: string) => Object.entries(catalogTemplates).find(([path]) => path.endsWith(`/templates/${name}.html`))![1];
const componentTemplates = import.meta.glob<string>('/src/components/*/*.html', { query: '?raw', import: 'default', eager: true });
const examples = import.meta.glob('/src/components/*/*.example.json');
// The Lit sources, as text, for their documentation (docs/adr/0019).
const litSources = import.meta.glob<string>('/src/components/*/*.ts', { query: '?raw', import: 'default', eager: true });
const nameOf = (path: string) => path.split('/').pop()!.replace(/\.(html|example\.json)$/, '');
const types = Object.values(
	import.meta.glob<{ types: TokenType[] }>('/catalog/token-types.json', { import: 'default', eager: true }),
)[0].types;

async function renderTokens(root: HTMLElement) {
	const groups = tokenGroups(parseTokens(await pageCss()), types);
	root.innerHTML = Handlebars.compile(catalogTemplate('token-list'))({ groups });
	root.dataset.ready = '';
}

/** Components shown in the catalogs: templates that have a <name>.example.json (as in Components::catalogNames()). */
function renderIndex(root: HTMLElement) {
	const withExample = new Set(Object.keys(examples).map(nameOf));
	const components = Object.entries(componentTemplates)
		.map(([path, source]) => ({ name: nameOf(path), doc: parseTemplateDoc(source) }))
		.filter((c) => withExample.has(c.name))
		.sort((a, b) => a.name.localeCompare(b.name));
	const link = (c: { name: string }) => ({ name: c.name, href: `${root.dataset.catalogHref}/${c.name}` });
	const groups = [
		{ heading: 'Components', components: components.filter((c) => !c.doc.concreteDefined).map(link) },
		{ heading: 'Concrete-defined', components: components.filter((c) => c.doc.concreteDefined).map(link) },
	].filter((g) => g.components.length);
	root.innerHTML = Handlebars.compile(catalogTemplate('component-list'))({ groups });
	root.dataset.ready = '';
}

/** A component's documentation: its template's comment, and the Lit sources it uses (same name, or a custom element of theirs in the template). */
function renderDocs(root: HTMLElement) {
	const name = root.dataset.catalogDocs!;
	const source = Object.entries(componentTemplates).find(([path]) => nameOf(path) === name)?.[1] ?? '';
	const lit = Object.entries(litSources)
		.filter(([path, lit]) => path.endsWith(`/${name}.ts`) || definedTags(lit).some((tag) => source.includes(`<${tag}`)))
		.map(([path, lit]) => ({ file: path.slice(1), tags: definedTags(lit).join(', '), description: parseLitDoc(lit).description }));
	root.innerHTML = Handlebars.compile(catalogTemplate('component-docs'))({ ...parseTemplateDoc(source), lit });
	root.dataset.ready = '';
}

const docsRoot = document.querySelector<HTMLElement>('[data-catalog-docs]');
if (docsRoot) {
	renderDocs(docsRoot);
}

const indexRoot = document.querySelector<HTMLElement>('[data-catalog-index]');
if (indexRoot) {
	renderIndex(indexRoot);
}

const tokensRoot = document.querySelector<HTMLElement>('[data-catalog-tokens]');
if (tokensRoot) {
	void renderTokens(tokensRoot);
}
