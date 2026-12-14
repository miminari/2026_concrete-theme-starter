/**
 * The form of a component block in Concrete's edit mode (docs/adr/0025, 0026).
 * A temporary page with a card block is created and removed. Needs the local
 * site (npm run cms:up), with the strk_card block type installed (see
 * component-blocks.test.ts, which installs it).
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Browser } from 'playwright-core';
import { concrete, handle } from './support/concrete.ts';
import { editMode, launch, logIn } from './support/browser.ts';

type Setup = { pageID: number; path: string; fID: number; stored: Record<string, unknown> };
let setup: Setup;
let browser: Browser;

const storedData = (pageID: number) =>
	concrete<Record<string, unknown>>(`
$page = \\Concrete\\Core\\Page\\Page::getByID(${pageID}, 'RECENT');
$blocks = array_values(array_filter($page->getBlocks('Main'), fn ($b) => $b->getBlockTypeHandle() === 'strk_card'));
result(json_decode($blocks[0]->getController()->data, true));
`);

before(async () => {
	setup = concrete<Setup>(`
use Concrete\\Core\\Block\\BlockType\\BlockType;
use Concrete\\Core\\File\\Import\\FileImporter;
use Concrete\\Core\\Package\\Package;
use Concrete\\Core\\Page\\Page;
use Concrete\\Core\\Page\\Template;
use Concrete\\Core\\Page\\Type\\Type;

$card = BlockType::getByHandle('strk_card') ?: BlockType::installBlockType('strk_card', Package::getByHandle('${handle}'));
$fv = app(FileImporter::class)->importLocalFile('/app/concrete/images/background-slider-default.png', 'kit-test-image.png');
$fID = (int) $fv->getFileID();
$home = Page::getByID(Page::getHomePageID());
$page = $home->add(Type::getByHandle('page'), ['cName' => 'Kit test: block form', 'cHandle' => 'kit-test-block-form-' . time()], Template::getByHandle('full'));
$b = $page->addBlock($card, 'Main', [
    'component' => ['title' => 'Form test', 'lead' => 'Lead', 'tags' => [['label' => 'One'], ['label' => 'Two']]],
    'component__image' => $fID,
    'component__button__which' => 'external_url',
    'component__button_external_url' => 'https://example.com/?a=1&b=2',
    'component__button_label' => 'External',
]);
result([
    'pageID' => (int) $page->getCollectionID(),
    'path' => $page->getCollectionPath(),
    'fID' => $fID,
    'stored' => json_decode(\\Concrete\\Core\\Block\\Block::getByID($b->getBlockID(), $page, 'Main')->getController()->data, true),
]);
`);
	browser = await launch();
});

after(async () => {
	await browser?.close();
	if (!setup) return;
	concrete(`
$page = \\Concrete\\Core\\Page\\Page::getByID(${setup.pageID});
if ($page && !$page->isError()) { $page->delete(); }
$file = \\Concrete\\Core\\File\\File::getByID(${setup.fID});
if ($file) { $file->delete(); }
result(true);
`);
});

test('the form shows an input for each @param with the stored values, and saving it changes only what was edited', async () => {
	const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await logIn(page);
	await editMode(page, setup.path);

	const block = page.locator('[data-block-type-handle="strk_card"]').first();
	const box = (await block.boundingBox())!;
	await page.mouse.click(box.x + 20, box.y + 10);
	await page.locator('.popover a:visible', { hasText: 'Edit Block' }).first().click();
	const dialog = page.locator('.ui-dialog:visible');
	await dialog.locator('input[name="component[title]"]').waitFor();

	assert.equal(await dialog.locator('input[name="component[title]"]').inputValue(), 'Form test');
	assert.equal(await dialog.locator('input[name="component[lead]"]').inputValue(), 'Lead');
	assert.equal(await dialog.locator('input[name="component[tags][0][label]"]').inputValue(), 'One');
	assert.equal(await dialog.locator('input[name="component[tags][1][label]"]').inputValue(), 'Two');
	assert.equal(await dialog.locator('input[name="component[tags][4][label]"]').count(), 1, 'three empty rows after the filled ones');
	assert.equal(await dialog.locator('[name="component__image"]').inputValue(), String(setup.fID));
	assert.equal(await dialog.locator('select[name="component__button__which"]').inputValue(), 'external_url');
	assert.equal(await dialog.locator('input[name="component__button_label"]').inputValue(), 'External');

	await dialog.locator('input[name="component[lead]"]').fill('Lead, edited');
	await dialog.locator('button.btn-primary', { hasText: 'Save' }).click();
	await page.locator('[data-block-type-handle="strk_card"] p', { hasText: 'Lead, edited' }).waitFor({ timeout: 10000 });
	assert.deepEqual(storedData(setup.pageID), { ...setup.stored, lead: 'Lead, edited' });
	assert.deepEqual(errors, []);
	await page.close();
});

test('an empty required field is reported and not saved', async () => {
	const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
	await logIn(page);
	await editMode(page, setup.path);
	const block = page.locator('[data-block-type-handle="strk_card"]').first();
	const box = (await block.boundingBox())!;
	await page.mouse.click(box.x + 20, box.y + 10);
	await page.locator('.popover a:visible', { hasText: 'Edit Block' }).first().click();
	const dialog = page.locator('.ui-dialog:visible').first();
	await dialog.locator('input[name="component[title]"]').fill('');
	await dialog.locator('button.btn-primary', { hasText: 'Save' }).click();
	await page.locator('.ui-dialog:visible', { hasText: 'title is required.' }).waitFor({ timeout: 10000 });
	assert.equal(storedData(setup.pageID).title, setup.stored.title);
	await page.close();
});
