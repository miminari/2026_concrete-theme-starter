<?php
/**
 * Component catalog (docs/adr/0019), rendered by controllers/catalog.php through
 * a route (SPIKE): the index, the token page, the editor page or one component's
 * page, from themes/<handle>/catalog/*.html.
 */
defined('C5_EXECUTE') or die('Access Denied.');

/** @var string $content */
// The Vite catalog has the same paths, so each page says which one rendered it (docs/adr/0019).
?>
<p class="mb-6 text-ckee-xs text-strk-muted" data-catalog-renderer>Rendered by Concrete (PHP)</p>
<?= $content ?>
