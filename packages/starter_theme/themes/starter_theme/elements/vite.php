<?php
/**
 * Outputs the theme's CSS/JS tags (ADR 0013).
 *
 * - Dev: while `npm run dev` runs, Vite writes `vite-dev-server.json` with the
 *   dev server URL and the entry. We load the Vite client and the entry from
 *   that server (HMR).
 * - Otherwise: `npm run build` writes `dist/.vite/manifest.json`.
 *   We look up the entry's hashed files in it.
 */
defined('C5_EXECUTE') or die('Access Denied.');

// The entry paths are fixed by convention (ADR 0011, 0021).
$entry = 'src/main.ts';
$cssEntry = 'src/styles/main.css';
// Extra script entries a controller asks for with $this->set('viteEntries', [...]).
$extraEntries = isset($viteEntries) && is_array($viteEntries) ? $viteEntries : [];
$themeDir = dirname(__DIR__);
$devServerFile = $themeDir . '/vite-dev-server.json';

if (is_file($devServerFile)) {
    $devServer = json_decode((string) file_get_contents($devServerFile), true);
    $url = rtrim((string) ($devServer['url'] ?? ''), '/');
    $devEntry = (string) ($devServer['entry'] ?? $entry);
    if ($url !== '') {
        // A stylesheet, so the page is not painted without the CSS (ADR 0021).
        echo '<link rel="stylesheet" href="' . h($url . '/' . $cssEntry) . "\">\n";
        echo '<script type="module" src="' . h($url . '/@vite/client') . "\"></script>\n";
        echo '<script type="module" src="' . h($url . '/' . $devEntry) . "\"></script>\n";
        foreach ($extraEntries as $extra) {
            echo '<script type="module" src="' . h($url . '/' . $extra) . "\"></script>\n";
        }

        return;
    }
    echo "<!-- starter_theme: vite-dev-server.json has no url; falling back to the build. -->\n";
}

$manifestFile = $themeDir . '/dist/.vite/manifest.json';
if (!is_file($manifestFile)) {
    echo "<!-- starter_theme: no Vite manifest. Run `npm run build` or `npm run dev`. -->\n";

    return;
}

$manifest = json_decode((string) file_get_contents($manifestFile), true);
$chunk = $manifest[$entry] ?? null;
if ($chunk === null) {
    echo '<!-- starter_theme: entry ' . h($entry) . " not found in manifest. -->\n";

    return;
}

$distUrl = $view->getThemePath() . '/dist/';
if (isset($manifest[$cssEntry]['file'])) {
    echo '<link rel="stylesheet" href="' . h($distUrl . $manifest[$cssEntry]['file']) . "\">\n";
}
foreach ($chunk['css'] ?? [] as $css) {
    echo '<link rel="stylesheet" href="' . h($distUrl . $css) . "\">\n";
}
echo '<script type="module" src="' . h($distUrl . $chunk['file']) . "\"></script>\n";
foreach ($extraEntries as $extra) {
    if (isset($manifest[$extra]['file'])) {
        echo '<script type="module" src="' . h($distUrl . $manifest[$extra]['file']) . "\"></script>\n";
    }
}
