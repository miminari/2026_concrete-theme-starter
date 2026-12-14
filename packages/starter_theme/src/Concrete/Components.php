<?php

namespace Concrete\Package\StarterTheme;

use DevTheorem\Handlebars\Handlebars;

defined('C5_EXECUTE') or die('Access Denied.');

/**
 * SPIKE: renders the theme's Handlebars components (themes/<handle>/components/*.html).
 * Those files, and themes/<handle>/catalog/*.html, are written by the front-end tooling
 * from src/components/ and catalog/templates/ (docs/adr/0023): do not edit them here.
 * The same templates are rendered with handlebars.js in the Vite catalog.
 * No custom helpers, so the PHP and JS output stay the same.
 */
class Components
{
    public static function themeDir(): string
    {
        return dirname(__DIR__, 2) . '/themes/starter_theme';
    }

    public static function dir(): string
    {
        return self::themeDir() . '/components';
    }

    /** Render a component (components/<name>.html). */
    public static function render(string $name, array $data): string
    {
        return self::renderFile(self::dir() . "/$name.html", $data);
    }

    /** Render a page of the component catalog (catalog/<name>.html), shared with the Vite catalog. */
    public static function renderCatalog(string $name, array $data): string
    {
        return self::renderFile(self::themeDir() . "/catalog/$name.html", $data);
    }

    /**
     * Components shown in the catalogs: templates that have a <name>.example.json.
     *
     * @return string[]
     */
    public static function catalogNames(): array
    {
        $names = [];
        foreach (glob(self::dir() . '/*.example.json') ?: [] as $file) {
            $name = basename($file, '.example.json');
            if (is_file(self::dir() . "/$name.html")) {
                $names[] = $name;
            }
        }
        sort($names);

        return $names;
    }

    private static function renderFile(string $file, array $data): string
    {
        $compile = fn (string $path) => Handlebars::compile((string) file_get_contents($path));

        return $compile($file)($data, [
            // Partials ({{> button}}) are components (components/<name>.html).
            'partialResolver' => fn (string $partial) => is_file(self::dir() . "/$partial.html") ? $compile(self::dir() . "/$partial.html") : null,
        ]);
    }

    public static function example(string $name): array
    {
        return json_decode((string) file_get_contents(self::dir() . "/$name.example.json"), true);
    }
}
