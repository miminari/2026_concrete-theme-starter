<?php

namespace Concrete\Package\StarterTheme;

use Concrete\Core\Package\Package;
use Concrete\Core\Page\Theme\Theme;
use Concrete\Package\StarterTheme\Controller\Catalog;

defined('C5_EXECUTE') or die('Access Denied.');

class Controller extends Package
{
    protected $pkgHandle = 'starter_theme';

    protected $appVersionRequired = '9.2.0';

    protected $pkgVersion = '0.1.0';

    public function getPackageName()
    {
        return t('Starter Theme');
    }

    public function getPackageDescription()
    {
        return t('Theme starter kit: Vite, Tailwind CSS and Lit.');
    }

    public function on_start()
    {
        // SPIKE: Concrete does not load a package's Composer autoloader by itself.
        $autoload = __DIR__ . '/vendor/autoload.php';
        if (is_file($autoload)) {
            require_once $autoload;
        }

        // SPIKE (docs/adr/0019): the component catalog is a route, so that its path can be changed.
        $router = $this->app->make('router');
        $router->get(Catalog::PATH, Catalog::class . '::view');
        // <PATH>/samples/... are pages on the site (sample pages), not catalog pages.
        $router->get(Catalog::PATH . '/{name}', Catalog::class . '::view')
            ->setRequirements(['name' => '(?!samples$)[a-z0-9-]+']);

        // SPIKE (docs/adr/0024): Concrete's pagination renders the theme's template.
        $this->app->extend('manager/view/pagination', function ($manager) {
            $manager->extend('application', fn () => new PaginationView());

            return $manager;
        });
    }

    public function install()
    {
        $pkg = parent::install();
        Theme::add('starter_theme', $pkg);

        return $pkg;
    }
}
