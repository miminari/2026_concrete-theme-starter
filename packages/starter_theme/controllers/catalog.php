<?php

namespace Concrete\Package\StarterTheme\Controller;

use Concrete\Core\Controller\Controller;
use Concrete\Core\Http\ResponseFactoryInterface;
use Concrete\Core\Page\Page;
use Concrete\Core\Support\Facade\Url;
use Concrete\Package\StarterTheme\Components;

defined('C5_EXECUTE') or die('Access Denied.');

/**
 * Component catalog (docs/adr/0019). SPIKE: a route registered by the package
 * (controller.php), not a single page, so that its path (PATH) is a string that
 * can be changed if it collides with a project's pages.
 * <PATH> is the index, <PATH>/tokens lists the design tokens, <PATH>/editor
 * shows sample editor content, <PATH>/<name> shows one component with its
 * example data. Components named "tokens", "editor" or "samples" would be
 * hidden by those pages and by the sample pages (<PATH>/samples/<name>).
 * The markup is in themes/<handle>/catalog/*.html, shared with the Vite catalog.
 */
class Catalog extends Controller
{
    /** The catalog's path. Where it is set for both PHP and Vite is not decided yet (ADR 0019). */
    public const PATH = '/_kit_catalog';

    protected $viewPath = '/catalog';

    public function view($name = null)
    {
        $this->setTheme('starter_theme');
        // Previews (tokens, layouts) need the full width, not the page content width.
        $this->setThemeViewTemplate('view_full_width.php');
        // Builds the component list and the token list in the browser (ADR 0019); elements/vite.php loads it.
        $this->set('viteEntries', ['catalog/catalog.ts']);
        $names = Components::catalogNames();

        if ($name === null) {
            $this->set('pageTitle', 'Catalog (Concrete)');
            $this->set('content', Components::renderCatalog('index', [
                'tokensHref' => (string) Url::to(self::PATH, 'tokens'),
                'editorHref' => (string) Url::to(self::PATH, 'editor'),
                'catalogHref' => rtrim((string) Url::to(self::PATH), '/'),
            ]));

            return;
        }

        if ($name === 'tokens') {
            $this->set('pageTitle', 'Design Tokens – Catalog (Concrete)');
            $this->set('content', Components::renderCatalog('tokens', ['indexHref' => (string) Url::to(self::PATH)]));

            return;
        }

        if ($name === 'editor') {
            $this->set('pageTitle', 'Editor Styles – Catalog (Concrete)');
            $this->set('content', Components::renderCatalog('editor', ['indexHref' => (string) Url::to(self::PATH)]));

            return;
        }

        // The name is used in a file path: accept only listed components.
        if (!in_array($name, $names, true)) {
            return $this->app->make(ResponseFactoryInterface::class)->notFound(t('Page Not Found'));
        }

        // A sample page shows the component in real Concrete output (ADR 0019).
        $sample = Page::getByPath(self::PATH . "/samples/$name");

        $this->set('pageTitle', "$name – Catalog (Concrete)");
        $this->set('content', Components::renderCatalog('component', [
            'name' => $name,
            'sampleHref' => $sample->isError() ? null : (string) Url::to($sample),
            'indexHref' => (string) Url::to(self::PATH),
            'html' => Components::render($name, Components::example($name)),
        ]));
    }
}
