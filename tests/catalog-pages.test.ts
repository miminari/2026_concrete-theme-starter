/**
 * The catalog pages, in a browser (docs/adr/0019, 0026).
 * - Concrete catalog: needs the local site (npm run cms:up). Without the dev
 *   server, the site uses the build, so run npm run build first.
 * - Vite catalog: tested only while the dev server runs (npm run dev); skipped otherwise.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright-core';
import { parseTemplateDoc } from '../catalog/docs.ts';
import { parseTokens } from '../catalog/tokens.ts';
import { catalogPath, site } from './support/concrete.ts';
import { launch, reachable } from './support/browser.ts';

const vite = 'http://localhost:5173';
const sourceDir = path.resolve('src/components');
const components = fs
	.readdirSync(sourceDir)
	.filter((name) => fs.existsSync(path.join(sourceDir, name, `${name}.html`)) && fs.existsSync(path.join(sourceDir, name, `${name}.example.json`)))
	.sort();
const concreteDefined = components.filter((name) => parseTemplateDoc(fs.readFileSync(path.join(sourceDir, name, `${name}.html`), 'utf8')).concreteDefined);
const tokenNames = [...parseTokens(fs.readFileSync('src/styles/tokens.css', 'utf8')).keys()].sort();

let browser: Browser;
before(async () => {
	browser = await launch();
});
after(async () => {
	await browser?.close();
});

/** Opens a page and collects uncaught script errors. */
async function open(url: string): Promise<{ page: Page; status: number | undefined; errors: string[] }> {
	const page = await browser.newPage();
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const response = await page.goto(url, { waitUntil: 'networkidle' });
	return { page, status: response?.status(), errors };
}

function catalogTests(name: string, base: string, renderer: string, title: string) {
	describe(name, () => {
		test('the index lists every component with example data, Concrete-defined ones under their own heading', async () => {
			const { page, status, errors } = await open(`${base}${catalogPath}/`);
			assert.equal(status, 200);
			await page.waitForSelector('[data-catalog-index][data-ready]');
			const groups = await page.$$eval('[data-catalog-index] h2', (headings) =>
				headings.map((h) => ({ heading: h.textContent!.trim(), names: [...h.nextElementSibling!.querySelectorAll('a')].map((a) => a.textContent!.trim()) })),
			);
			assert.deepEqual(groups, [
				{ heading: 'Components', names: components.filter((n) => !concreteDefined.includes(n)) },
				...(concreteDefined.length ? [{ heading: 'Concrete-defined', names: concreteDefined }] : []),
			]);
			assert.equal(await page.textContent('[data-catalog-renderer]'), renderer);
			assert.equal(await page.title(), `Catalog (${title})`);
			assert.deepEqual(errors, []);
			await page.close();
		});

		for (const component of components) {
			test(`${component}: the page shows the documentation and the example`, async () => {
				const { page, status, errors } = await open(`${base}${catalogPath}/${component}`);
				assert.equal(status, 200);
				await page.waitForSelector('[data-catalog-docs][data-ready]');
				assert.equal(await page.textContent('h1'), component);
				assert.ok((await page.locator(`[data-catalog-component="${component}"] > *`).count()) > 0, 'the example is not rendered');
				const doc = parseTemplateDoc(fs.readFileSync(path.join(sourceDir, component, `${component}.html`), 'utf8'));
				const shown = await page.$$eval('[data-catalog-docs] tbody tr td:first-child', (cells) => cells.map((c) => c.textContent!.trim()));
				assert.deepEqual(shown, doc.params.map((p) => p.name));
				assert.equal(await page.title(), `${component} – Catalog (${title})`);
				assert.deepEqual(errors, []);
				await page.close();
			});
		}

		test('the token page lists every token in tokens.css', async () => {
			const { page, status, errors } = await open(`${base}${catalogPath}/tokens`);
			assert.equal(status, 200);
			await page.waitForSelector('[data-catalog-tokens][data-ready]');
			const listed = await page.$$eval('[data-token]', (els) => els.map((el) => (el as HTMLElement).dataset.token!));
			assert.deepEqual([...listed].sort(), tokenNames);
			assert.deepEqual(errors, []);
			await page.close();
		});

		test('the editor page shows sample editor content', async () => {
			const { page, status } = await open(`${base}${catalogPath}/editor`);
			assert.equal(status, 200);
			assert.ok((await page.locator('[data-catalog-editor] h2').count()) > 0);
			assert.ok((await page.locator('[data-catalog-editor] table').count()) > 0);
			await page.close();
		});

		test('the disclosure opens, and the switch takes part in a form and takes token overrides', async () => {
			const { page } = await open(`${base}${catalogPath}/disclosure`);
			await page.waitForFunction(() => customElements.get('strk-disclosure'));
			const trigger = page.locator('[data-catalog-component="disclosure"] [data-trigger]');
			const panel = page.locator('[data-catalog-component="disclosure"] [data-panel]');
			assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
			assert.equal(await panel.isVisible(), false);
			await trigger.click();
			assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
			assert.equal(await panel.isVisible(), true);

			await page.goto(`${base}${catalogPath}/switch`, { waitUntil: 'networkidle' });
			await page.waitForFunction(() => customElements.get('strk-switch'));
			const formValue = () =>
				page.evaluate(() => {
					const container = document.querySelector('[data-catalog-component="switch"]')!;
					let form = container.querySelector('form');
					if (!form) {
						form = document.createElement('form');
						form.append(...container.childNodes);
						container.append(form);
					}
					return Object.fromEntries(new FormData(form));
				});
			const control = page.getByRole('switch', { name: 'Receive the newsletter' });
			assert.equal(await control.count(), 1);
			assert.deepEqual(await formValue(), {});
			await control.click();
			assert.equal(await control.getAttribute('aria-checked'), 'true');
			assert.deepEqual(await formValue(), { newsletter: 'on' });
			const track = await page.evaluate(() => {
				const container = document.querySelector<HTMLElement>('[data-catalog-component="switch"]')!;
				container.style.setProperty('--color-strk-brand', '#b00020');
				const el = container.querySelector('strk-switch')!.shadowRoot!.querySelector('[part="track"]')!;
				getComputedStyle(el).backgroundColor;
				el.getAnimations().forEach((a) => a.finish());
				return getComputedStyle(el).backgroundColor;
			});
			assert.equal(track, 'rgb(176, 0, 32)');
			await page.close();
		});
	});
}

catalogTests('Concrete catalog', site, 'Rendered by Concrete (PHP)', 'Concrete');

describe('Concrete catalog only', () => {
	test('an unknown name is a 404', async () => {
		const { page, status } = await open(`${site}${catalogPath}/no-such-component`);
		assert.equal(status, 404);
		await page.close();
	});

	test('a component page links to its sample page when one exists', async () => {
		for (const component of components) {
			const sample = await fetch(`${site}${catalogPath}/samples/${component}`);
			const { page } = await open(`${site}${catalogPath}/${component}`);
			const link = page.locator('[data-catalog-sample] a');
			if (sample.status === 200) {
				assert.equal(new URL((await link.getAttribute('href'))!).pathname, `${catalogPath}/samples/${component}`);
			} else {
				assert.equal(await link.count(), 0, `${component} links to a sample page that does not exist`);
			}
			await page.close();
		}
	});
});

const viteRunning = await reachable(`${vite}${catalogPath}/`);
if (viteRunning) {
	catalogTests('Vite catalog', vite, 'Rendered by Vite (JS)', 'Vite');
} else {
	test('Vite catalog', { skip: 'the dev server is not running (npm run dev)' }, () => {});
}
