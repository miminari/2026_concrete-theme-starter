<?php
defined('C5_EXECUTE') or die('Access Denied.');

/*
 * Wrapper for single pages without the page content width (max-w-strk-content),
 * chosen by a controller with setThemeViewTemplate('view_full_width.php').
 * Used by the catalog, whose previews (tokens, layouts) need the full width.
 * SPIKE: page parts written as HTML in PHP, which goes against keeping markup
 * out of PHP (docs/adr/0014). Kept until pages are looked at (docs/adr/0019).
 */
$this->inc('elements/header.php');
?>
<main class="px-6 py-10">
    <?php View::element('system_errors', ['format' => 'block', 'error' => $error ?? null, 'success' => $success ?? null, 'message' => $message ?? null]); ?>
    <?= $innerContent ?>
</main>
<?php $this->inc('elements/footer.php'); ?>
