/** Browser helpers for page tests (docs/adr/0026): Playwright with the installed Chrome. */
import { chromium, type Browser, type Page } from 'playwright-core';
import { admin, site } from './concrete.ts';

export async function launch(): Promise<Browser> {
	return chromium.launch({ channel: 'chrome' });
}

/** Whether a URL answers, for parts that need a server that may not be running. */
export async function reachable(url: string): Promise<boolean> {
	try {
		await fetch(url, { signal: AbortSignal.timeout(2000) });
		return true;
	} catch {
		return false;
	}
}

export async function logIn(page: Page): Promise<void> {
	await page.goto(`${site}/index.php/login`);
	await page.fill('input[name="uName"]', admin.user);
	await page.fill('input[name="uPassword"]', admin.password);
	await Promise.all([page.waitForNavigation(), page.click('form.concrete-login-form button.btn-primary')]);
}

/** Opens a page of the site in edit mode. */
export async function editMode(page: Page, path: string): Promise<void> {
	await page.goto(site + path, { waitUntil: 'networkidle' });
	if (!(await page.evaluate(() => (window as unknown as { CCM_EDIT_MODE?: boolean }).CCM_EDIT_MODE))) {
		const checkOut = await page.getAttribute('#ccm-toolbar a[data-toolbar-action="check-out"]', 'href');
		await page.goto(checkOut!, { waitUntil: 'networkidle' });
	}
}
