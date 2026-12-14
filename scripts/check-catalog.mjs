#!/usr/bin/env node
/**
 * Check the Concrete component catalog in the installed Chrome and print the results as JSON.
 * Agents and people can run this instead of looking at the pages.
 *
 * The catalog has an index and one page per component (docs/adr/0019). Tests are not on
 * the pages: this script builds what it needs around a component (a <form>, a wrapper that
 * overrides a token).
 *
 *   node scripts/check-catalog.mjs [--url http://localhost:8080/_kit_catalog] [--screenshot out.png]
 *
 * --url is the catalog index. --screenshot saves the index page.
 */
import { chromium } from 'playwright-core';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
	options: {
		url: { type: 'string', default: 'http://localhost:8080/_kit_catalog' },
		screenshot: { type: 'string' },
	},
});

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const consoleErrors = [];
page.on('console', (msg) => msg.type() === 'error' && consoleErrors.push(`${page.url()}: ${msg.text()}`));
page.on('pageerror', (err) => consoleErrors.push(`${page.url()}: ${err.message}`));
const failedRequests = [];
page.on('response', (res) => res.status() >= 400 && failedRequests.push(`${res.status()} ${res.url()}`));

const report = {};

// Index: every listed component has a page that renders.
await page.goto(values.url, { waitUntil: 'networkidle' });
await page.waitForSelector('[data-catalog-index][data-ready]'); // the list is built in the browser (ADR 0019)
const components = await page.$$eval('[data-catalog-components] a', (links) => links.map((a) => ({ name: a.textContent.trim(), href: a.href })));
const tokensHref = await page.locator('[data-catalog-foundations] a', { hasText: 'Design Tokens' }).evaluate((a) => a.href);
const editorHref = await page.locator('[data-catalog-foundations] a', { hasText: 'Editor' }).evaluate((a) => a.href);
if (values.screenshot) {
	await page.screenshot({ path: values.screenshot, fullPage: true });
	report.screenshot = values.screenshot;
}
report.components = {};
for (const { name, href } of components) {
	const response = await page.goto(href, { waitUntil: 'networkidle' });
	report.components[name] = {
		status: response?.status(),
		rendered: (await page.locator(`[data-catalog-component="${name}"] > *`).count()) > 0,
	};
}
// Tokens: the page lists every custom property with the project prefix or `ckee` in the served CSS (ADR 0019, 0020).
await page.goto(tokensHref, { waitUntil: 'networkidle' });
await page.waitForSelector('[data-catalog-tokens][data-ready]'); // built in the browser (ADR 0019)
report.tokens = await page.evaluate(async () => {
	const listed = [...document.querySelectorAll('[data-token]')].map((el) => el.dataset.token);
	const served = new Set();
	for (const sheet of document.styleSheets) {
		// <link> sheets: fetch the served file; <style> sheets (Vite dev server): read the element.
		const text = sheet.href ? await (await fetch(sheet.href)).text() : sheet.ownerNode.textContent;
		for (const match of [...text.matchAll(/--([a-z][a-z0-9-]*?)-(strk|ckee)-([a-z0-9-]+?)(?=--|\s*:)/g)]) {
			served.add(`--${match[1]}-${match[2]}-${match[3]}`);
		}
	}
	return { listed, served: served.size, servedButNotListed: [...served].filter((n) => !listed.includes(n)) };
});

// Editor: font sizes of the sample editor content (src/styles/editor.css, ADR 0020).
await page.goto(editorHref, { waitUntil: 'networkidle' });
report.editor = await page.evaluate(() =>
	Object.fromEntries(
		['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'].map((tag) => {
			const el = document.querySelector(`[data-catalog-editor] ${tag}`);
			return [tag, el ? getComputedStyle(el).fontSize : null];
		}),
	),
);

const open = async (name) => {
	await page.goto(components.find((c) => c.name === name).href, { waitUntil: 'networkidle' });
	await page.waitForFunction(() => customElements.get('strk-switch') && customElements.get('strk-disclosure'));
	return page.locator(`[data-catalog-component="${name}"]`);
};

// Disclosure (Light DOM)
let root = await open('disclosure');
const trigger = root.locator('[data-trigger]');
const panel = root.locator('[data-panel]');
report.disclosure = {
	before: { expanded: await trigger.getAttribute('aria-expanded'), panelVisible: await panel.isVisible() },
};
await trigger.click();
report.disclosure.after = { expanded: await trigger.getAttribute('aria-expanded'), panelVisible: await panel.isVisible() };

// Switch (Shadow DOM): found by role + accessible name; its value read from a <form> built around it
root = await open('switch');
const newsletter = page.getByRole('switch', { name: 'Receive the newsletter' });
report.switch = { foundByRoleAndName: (await newsletter.count()) === 1 };
const formValue = () =>
	page.evaluate(() => {
		const container = document.querySelector('[data-catalog-component="switch"]');
		let form = container.querySelector('form');
		if (!form) {
			form = document.createElement('form');
			form.append(...container.childNodes);
			container.append(form);
		}
		return Object.fromEntries(new FormData(form));
	});
report.switch.formValueBefore = await formValue();
await newsletter.click();
report.switch.checkedAfterClick = await newsletter.getAttribute('aria-checked');
report.switch.formValueAfter = await formValue();

// Token override: a wrapper sets --color-strk-brand: #b00020. Does it reach Light DOM and Shadow DOM?
const override = (name, read) =>
	page.evaluate(
		({ name, read }) => {
			const container = document.querySelector(`[data-catalog-component="${name}"]`);
			container.style.setProperty('--color-strk-brand', '#b00020');
			const el =
				read === 'button'
					? container.querySelector('a')
					: container.querySelector('strk-switch').shadowRoot.querySelector('[part="track"]');
			// Colors may transition (transition-colors): start them, finish them, then read.
			getComputedStyle(el).backgroundColor;
			el.getAnimations().forEach((a) => a.finish());
			return getComputedStyle(el).backgroundColor;
		},
		{ name, read },
	);
report.tokenOverride = { shadowDomSwitchTrackBackground: await override('switch', 'switch') }; // the switch is checked above
await open('button');
report.tokenOverride.lightDomButtonBackground = await override('button', 'button');

report.consoleErrors = consoleErrors;
report.failedRequests = failedRequests;

console.log(JSON.stringify(report, null, 2));
await browser.close();
