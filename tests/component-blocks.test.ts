/**
 * Component blocks (ComponentBlockController, docs/adr/0025), run inside
 * Concrete in the container. A temporary page and image are created and
 * removed. The trial block types (strk_button, strk_card) are installed if
 * they are not yet.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { concrete, handle, namespace } from './support/concrete.ts';

type Result = {
	pageID: number;
	fID: number;
	targetPath: string;
	inputs: Record<string, unknown>;
	stored: Record<string, unknown>;
	html: string;
	searchable: string;
	exported: string;
	reimported: Record<string, unknown>;
	missingTitle: string[];
	withTitle: string[];
	emptyOptional: Record<string, unknown>;
	buttonStored: Record<string, unknown>;
	buttonHtml: string;
};

let result: Result;

before(() => {
	result = concrete<Result>(`
use Concrete\\Core\\Block\\Block;
use Concrete\\Core\\Block\\BlockType\\BlockType;
use Concrete\\Core\\File\\Import\\FileImporter;
use Concrete\\Core\\Package\\Package;
use Concrete\\Core\\Page\\Page;
use Concrete\\Core\\Page\\Template;
use Concrete\\Core\\Page\\Type\\Type;
use Concrete\\Core\\Support\\Facade\\Url;
use Concrete\\Package\\${namespace}\\ComponentBlockController;

$pkg = Package::getByHandle('${handle}');
foreach (['strk_button', 'strk_card'] as $h) {
    if (!BlockType::getByHandle($h)) {
        BlockType::installBlockType($h, $pkg);
    }
}
$fv = app(FileImporter::class)->importLocalFile('/app/concrete/images/background-slider-default.png', 'kit-test-image.png');
$fv->updateTitle('Kit test image');
$fID = (int) $fv->getFileID();
$home = Page::getByID(Page::getHomePageID());
$page = $home->add(Type::getByHandle('page'), ['cName' => 'Kit test: component blocks', 'cHandle' => 'kit-test-component-blocks-' . time()], Template::getByHandle('full'));
$target = $home;

$card = BlockType::getByHandle('strk_card');
$args = [
    'component' => [
        'title' => 'Tea & <Sweets> "Kyoto"',
        'lead' => '京都の茶屋',
        'tags' => [['label' => 'Food'], ['label' => ''], ['label' => 'Culture & <History>']],
    ],
    'component__image' => $fID,
    'component__button__which' => 'page',
    'component__button_page' => $target->getCollectionID(),
    'component__button_label' => 'Read more',
];
$b = $page->addBlock($card, 'Main', $args);
$b = Block::getByID($b->getBlockID(), $page, 'Main');
$c = $b->getController();
$c->view();

$xml = new SimpleXMLElement('<blocks/>');
$b->export($xml);
$imported = $card->getController()->import($page, 'Main', $xml->block);

$button = $page->addBlock(BlockType::getByHandle('strk_button'), 'Main', ['component' => ['href' => '/a?b=1&c=2', 'label' => 'Go']]);
$button = Block::getByID($button->getBlockID(), $page, 'Main');
$bc = $button->getController();
$bc->view();

$empty = $page->addBlock($card, 'Main', ['component' => ['title' => 'Only a title', 'lead' => '  ', 'tags' => [['label' => '']]], 'component__image' => 0, 'component__button__which' => 'none']);
$empty = Block::getByID($empty->getBlockID(), $page, 'Main');

$inputs = [];
foreach (['string', 'boolean', 'Image', 'Link', 'Array<{label: string}>', 'Array<{label: string, note: string}>', 'Array<{n: number}>', '{href: string}', 'number'] as $type) {
    $inputs[$type] = ComponentBlockController::input(['type' => $type]);
}

result([
    'pageID' => (int) $page->getCollectionID(),
    'fID' => $fID,
    'targetPath' => (string) Url::to($target) ?: '/',
    'inputs' => $inputs,
    'stored' => json_decode($c->data, true),
    'html' => $c->getSets()['html'],
    'searchable' => $c->getSearchableContent(),
    'exported' => $xml->asXML(),
    'reimported' => json_decode($imported->getController()->data, true),
    'missingTitle' => array_map('strval', $card->getController()->validate(['component' => ['title' => ' ']])->getList()),
    'withTitle' => array_map('strval', $card->getController()->validate(['component' => ['title' => 'A']])->getList()),
    'emptyOptional' => json_decode($empty->getController()->data, true),
    'buttonStored' => json_decode($bc->data, true),
    'buttonHtml' => $bc->getSets()['html'],
]);
`);
});

after(() => {
	if (!result) return;
	const removed = concrete<{ page: boolean; file: boolean }>(`
$page = \\Concrete\\Core\\Page\\Page::getByID(${result.pageID});
if ($page && !$page->isError()) { $page->delete(); }
$file = \\Concrete\\Core\\File\\File::getByID(${result.fID});
if ($file) { $file->delete(); }
$db = app('database');
result([
    'page' => (int) $db->fetchOne('select count(*) from Pages where cID = ?', [${result.pageID}]) === 0,
    'file' => (int) $db->fetchOne('select count(*) from Files where fID = ?', [${result.fID}]) === 0,
]);
`);
	assert.deepEqual(removed, { page: true, file: true }, 'the temporary page or image was not removed');
});

describe('ComponentBlockController', () => {
	test('chooses an input by @param type', () => {
		assert.deepEqual(result.inputs, {
			string: { kind: 'string' },
			boolean: { kind: 'boolean' },
			Image: { kind: 'Image' },
			Link: { kind: 'Link' },
			'Array<{label: string}>': { kind: 'rows', fields: ['label'] },
			'Array<{label: string, note: string}>': { kind: 'rows', fields: ['label', 'note'] },
			'Array<{n: number}>': null,
			'{href: string}': null,
			number: null,
		});
	});

	test('stores the data as JSON: text, rows without empty ones, the image file ID and the link', () => {
		assert.deepEqual(result.stored, {
			title: 'Tea & <Sweets> "Kyoto"',
			lead: '京都の茶屋',
			image: result.fID,
			tags: [{ label: 'Food' }, { label: 'Culture & <History>' }],
			button: { type: 'page', value: result.stored.button && (result.stored.button as { value: number }).value, label: 'Read more' },
		});
		assert.equal((result.stored.button as { type: string }).type, 'page');
	});

	test('leaves out empty optional data', () => {
		assert.deepEqual(result.emptyOptional, { title: 'Only a title', tags: [] });
	});

	test('renders the component with the image as {src, alt} and the link as {href, label}, escaped', () => {
		assert.match(result.html, /<h3 class="[^"]*">Tea &amp; &lt;Sweets&gt; &quot;Kyoto&quot;<\/h3>/);
		assert.match(result.html, /<img [^>]*src="\/application\/files\/[^"]+kit-test-image\.png"[^>]*alt="Kit test image"/);
		assert.match(result.html, new RegExp(`<a [^>]*href="${result.targetPath.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}"[^>]*>Read more</a>`));
		assert.match(result.html, /<li [^>]*>Culture &amp; &lt;History&gt;<\/li>/);
	});

	test('renders a block whose data is all text (button)', () => {
		assert.deepEqual(result.buttonStored, { href: '/a?b=1&c=2', label: 'Go' });
		assert.match(result.buttonHtml, /^<a [^>]*href="\/a\?b&#x3D;1&amp;c&#x3D;2">Go<\/a>/);
	});

	test('gives page search the text, not URLs or IDs', () => {
		assert.equal(result.searchable, 'Tea & <Sweets> "Kyoto" 京都の茶屋 Food Culture & <History> Read more');
	});

	test('requires non-optional text', () => {
		assert.equal(result.missingTitle.length, 1);
		assert.match(result.missingTitle[0], /title/);
		assert.deepEqual(result.withTitle, []);
	});

	test('exports the JSON to CIF and imports it back unchanged', () => {
		assert.match(result.exported, /<block type="strk_card"[^>]*><data table="btStrkCard"><record><data><!\[CDATA\[\{/);
		assert.deepEqual(result.reimported, result.stored);
	});
});
