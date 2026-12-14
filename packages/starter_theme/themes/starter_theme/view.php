<?php
defined('C5_EXECUTE') or die('Access Denied.');

/*
 * Wrapper for single pages (e.g. /catalog).
 * SPIKE: page parts written as HTML in PHP, which goes against keeping markup
 * out of PHP (docs/adr/0014). Kept until pages are looked at (docs/adr/0019).
 */
$this->inc('elements/header.php');
?>
<main class="mx-auto max-w-strk-content px-6 py-10">
    <?php View::element('system_errors', ['format' => 'block', 'error' => $error ?? null, 'success' => $success ?? null, 'message' => $message ?? null]); ?>
    <?= $innerContent ?>
</main>
<?php $this->inc('elements/footer.php'); ?>
