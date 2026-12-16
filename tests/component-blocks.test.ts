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
	safeUrls: Record<string, boolean>;
	printed: Record<string, { raw: string[]; url: string[] }>;
	flaggedInputs: Record<string, unknown>;
	unsafeHref: { errors: string[]; stored: Record<string, unknown>; html: string };
	unsafeLink: { stored: Record<string, unknown>; html: string };
	rawParams: { inputs: [string, string | null][]; errors: string[]; html: string };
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
use Concrete\\Package\\${namespace}\\Components;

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

$unsafe = $page->addBlock(BlockType::getByHandle('strk_button'), 'Main', ['component' => ['href' => 'javascript:alert(1)', 'label' => 'Go']]);
$unsafe = Block::getByID($unsafe->getBlockID(), $page, 'Main')->getController();
$unsafe->view();

$unsafeLink = $page->addBlock($card, 'Main', ['component' => ['title' => 'Unsafe link'], 'component__button__which' => 'external_url', 'component__button_external_url' => 'javascript:alert(1)', 'component__button_label' => 'Bad']);
$unsafeLink = Block::getByID($unsafeLink->getBlockID(), $page, 'Main')->getController();
$unsafeLink->view();

// The disclosure component prints body unescaped ({{{body}}}). It has no block type: a controller is enough.
$disclosure = new class extends ComponentBlockController {
    protected $component = 'disclosure';

    public function inputs(): array
    {
        return array_map(fn ($p) => [$p['name'], self::input($p)['kind'] ?? null], $this->params());
    }
};
$disclosure->data = json_encode(['summary' => 'Summary', 'body' => '<script>alert(1)</script>']);
$disclosure->view();

$safeUrls = [];
foreach (['/a?b=1&c=2', 'page.html', '#top', '?q=1', '//example.com/', 'https://example.com/', 'HTTP://example.com/', 'a/b:c', '', 'javascript:alert(1)', ' JavaScript:alert(1)', "java\\tscript:alert(1)", "\\x01javascript:alert(1)", 'data:text/html,x', 'vbscript:x', 'mailto:a@example.com', ':x'] as $url) {
    $safeUrls[$url] = ComponentBlockController::isSafeUrl($url);
}
$printed = [];
foreach (['button', 'card', 'disclosure', 'layout-two-column'] as $name) {
    $printed[$name] = ComponentBlockController::printedNames(file_get_contents(Components::dir() . "/$name.html"));
}
foreach (['<a href={{a}} title="{{t}}"><img src=\\'{{#if b}}{{c.d}}{{/if}}\\' data-src="{{e}}"></a>', '{{& f}} {{~{g}~}} {{!-- {{{h}}} <a href="{{i}}"> --}}'] as $template) {
    $printed[$template] = ComponentBlockController::printedNames($template);
}
$flaggedInputs = [];
foreach ([['type' => 'string', 'url' => true], ['type' => 'string', 'raw' => true], ['type' => 'Link', 'raw' => true], ['type' => 'Link', 'url' => true], ['type' => 'Array<{href: string}>', 'url' => true]] as $param) {
    $flaggedInputs[json_encode($param)] = ComponentBlockController::input($param);
}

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
    'safeUrls' => $safeUrls,
    'printed' => $printed,
    'flaggedInputs' => $flaggedInputs,
    'unsafeHref' => [
        'errors' => array_map('strval', $button->getController()->validate(['component' => ['href' => "java\\tscript:alert(1)", 'label' => 'Go']])->getList()),
        'stored' => json_decode($unsafe->data, true),
        'html' => $unsafe->getSets()['html'],
    ],
    'unsafeLink' => ['stored' => json_decode($unsafeLink->data, true), 'html' => $unsafeLink->getSets()['html']],
    'rawParams' => [
        'inputs' => $disclosure->inputs(),
        'errors' => array_map('strval', $disclosure->validate(['component' => ['summary' => 'Summary']])->getList()),
        'html' => $disclosure->getSets()['html'],
    ],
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

	test('allows only relative URLs and http(s) URLs', () => {
		assert.deepEqual(result.safeUrls, {
			'/a?b=1&c=2': true,
			'page.html': true,
			'#top': true,
			'?q=1': true,
			'//example.com/': true,
			'https://example.com/': true,
			'HTTP://example.com/': true,
			'a/b:c': true,
			'': true,
			'javascript:alert(1)': false,
			' JavaScript:alert(1)': false,
			'java\tscript:alert(1)': false,
			'\x01javascript:alert(1)': false,
			'data:text/html,x': false,
			'vbscript:x': false,
			'mailto:a@example.com': false,
			':x': false,
		});
	});

	test('reads which names a template prints unescaped and in URL attributes', () => {
		assert.deepEqual(result.printed, {
			button: { raw: [], url: ['href'] },
			card: { raw: [], url: ['image', 'src'] },
			disclosure: { raw: ['body'], url: [] },
			'layout-two-column': { raw: ['main', 'sidebar'], url: [] },
			'<a href={{a}} title="{{t}}"><img src=\'{{#if b}}{{c.d}}{{/if}}\' data-src="{{e}}"></a>': { raw: [], url: ['a', 'if', 'b', 'c', 'd'] },
			'{{& f}} {{~{g}~}} {{!-- {{{h}}} <a href="{{i}}"> --}}': { raw: ['f', 'g'], url: [] },
		});
	});

	test('gives no input to a param printed unescaped, and checks a string printed in a URL attribute', () => {
		assert.deepEqual(result.flaggedInputs, {
			'{"type":"string","url":true}': { kind: 'url' },
			'{"type":"string","raw":true}': null,
			'{"type":"Link","raw":true}': null,
			'{"type":"Link","url":true}': { kind: 'Link' },
			'{"type":"Array<{href: string}>","url":true}': null,
		});
	});

	test('reports a URL with another scheme, and does not render it', () => {
		assert.deepEqual(result.unsafeHref.errors, ['href must be a relative URL or start with http:// or https://.']);
		// Saved without the form (no validation): stored as given, left out when rendered.
		assert.deepEqual(result.unsafeHref.stored, { href: 'javascript:alert(1)', label: 'Go' });
		assert.match(result.unsafeHref.html, /^<a [^>]*href="">Go<\/a>/);
		assert.doesNotMatch(result.unsafeHref.html, /javascript/i);
	});

	test('does not render a link to an external URL with another scheme', () => {
		assert.deepEqual(result.unsafeLink.stored.button, { type: 'external_url', value: 'javascript:alert(1)', label: 'Bad' });
		assert.doesNotMatch(result.unsafeLink.html, /<a |javascript/i);
	});

	test('does not edit, require or render a param printed unescaped', () => {
		assert.deepEqual(result.rawParams.inputs, [
			['summary', 'string'],
			['body', null],
		]);
		assert.deepEqual(result.rawParams.errors, []);
		assert.match(result.rawParams.html, />Summary<\/button>/);
		assert.doesNotMatch(result.rawParams.html, /script/);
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
