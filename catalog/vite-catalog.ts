/**
 * Vite catalog (docs/adr/0019): renders the catalog page that the path names
 * (<catalog>/, <catalog>/tokens, <catalog>/editor, <catalog>/<name>) with handlebars.js,
 * from the same templates as the Concrete catalog. The lists on the index and the
 * token page are then built by catalog.ts, as on Concrete.
 */
import Handlebars from 'handlebars';

const catalogTemplates = import.meta.glob<string>('/catalog/templates/*.html', { query: '?raw', import: 'default', eager: true });
const templates = import.meta.glob<string>('/src/components/*/*.html', { query: '?raw', import: 'default', eager: true });
const examples = import.meta.glob<Record<string, unknown>>('/src/components/*/*.example.json', { import: 'default', eager: true });

const nameOf = (path: string) => path.split('/').pop()!.replace(/\.(html|example\.json)$/, '');
const find = (files: Record<string, string>, name: string) => Object.entries(files).find(([path]) => nameOf(path) === name)?.[1];

// Every component template can be used as a partial ({{> button}}), as in Components.php.
for (const [path, source] of Object.entries(templates)) {
	Handlebars.registerPartial(nameOf(path), source);
}

// The dev server serves this page at the catalog's path (vite.config.ts): its first segment.
const base = `/${location.pathname.split('/')[1]}`;
const page = location.pathname.slice(base.length).replace(/^\/|\/$/g, '');
const render = (name: string, data: object) => Handlebars.compile(find(catalogTemplates, name)!)(data);
const root = document.getElementById('catalog')!;
let title = page;

if (page === '') {
	title = 'Catalog';
	root.innerHTML = render('index', { tokensHref: `${base}/tokens`, editorHref: `${base}/editor`, catalogHref: base });
} else if (page === 'tokens' || page === 'editor') {
	title = page === "tokens" ? "Design Tokens" : "Editor Styles";
	root.innerHTML = render(page, { indexHref: `${base}/` });
} else {
	const example = Object.entries(examples).find(([path]) => nameOf(path) === page)?.[1];
	const source = find(templates, page);
	if (example && source) {
		root.innerHTML = render('component', { name: page, indexHref: `${base}/`, html: Handlebars.compile(source)(example) });
	} else {
		title = 'Not found';
		root.innerHTML = `<p class="mb-4 text-ckee-sm"><a class="underline" href="${base}/">Catalog</a></p><p>No catalog page named “${page.replace(/[<>&"]/g, '')}”.</p>`;
	}
}
document.title = page === '' ? 'Catalog (Vite)' : `${title} – Catalog (Vite)`;

// Builds the component list and the token list, as on Concrete.
await import('./catalog');
