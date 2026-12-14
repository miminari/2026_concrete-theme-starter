<?php
defined('C5_EXECUTE') or die('Access Denied.');

/*
 * The Content block's output, wrapped in `cke_editable` so that the CSS for
 * editor content applies to it (docs/adr/0020). Otherwise the same as Concrete's
 * own view.php (concrete/blocks/content/view.php, 9.5.8).
 */
/** @var \Concrete\Block\Content\Controller $controller */
/** @var string $content */

$c = \Concrete\Core\Page\Page::getCurrentPage();
if (!$content && is_object($c) && $c->isEditMode()) {
    ?>
    <div class="ccm-edit-mode-disabled-item"><?= t('Empty Content Block.') ?></div>
    <?php
} else {
    ?>
    <div class="cke_editable"><?= $content ?></div>
    <?php
}
