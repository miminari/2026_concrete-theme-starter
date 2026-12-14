<?php
defined('C5_EXECUTE') or die('Access Denied.');

/*
 * SPIKE: page parts written as HTML in PHP, which goes against keeping markup
 * out of PHP (docs/adr/0014). Kept until pages are looked at (docs/adr/0019).
 */
/** @var \Concrete\Core\Page\Page $c */
/** @var \Concrete\Core\Page\View\PageView $view */

/*
 * Concrete's toolbar (logged-in users) is output after the page content, and
 * Concrete adds `ccm-toolbar-visible` to <html> only from a script at the end
 * of the page. Until then the page is painted without the 48px space for the
 * toolbar, and moves down when it arrives. Add the class from the start, with
 * the condition Concrete uses (elements/header_required.php and
 * elements/page_controls_header.php in Concrete 9.5.8).
 * See docs/adr/0022.
 */
// $c is not set on pages rendered by a route (for example the catalog).
$c = $c ?? null;
$toolbarVisible = is_object($c)
    && (new Permissions($c))->canViewToolbar()
    && !View::getRequestInstance()->isEditingDisabled();
?>
<!DOCTYPE html>
<html lang="<?= Localization::activeLanguage() ?>"<?= $toolbarVisible ? ' class="ccm-toolbar-visible"' : '' ?>>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php if ($toolbarVisible) { ?>
        <?php /* Wait with the first paint until the toolbar has arrived, so it does not blink (Chrome 124+; ignored elsewhere). */ ?>
        <link rel="expect" href="#ccm-toolbar" blocking="render">
    <?php } ?>
    <?php View::element('header_required', ['pageTitle' => $pageTitle ?? null]); ?>
    <?php $view->inc('elements/vite.php'); ?>
</head>
<body>
<div class="<?= is_object($c) ? $c->getPageWrapperClass() : 'ccm-page' ?>">
    <header class="border-b border-strk-line">
        <div class="mx-auto flex max-w-strk-content items-center justify-between px-6 py-4">
            <a href="<?= h(\URL::to('/')) ?>" class="text-ckee-lg font-bold text-strk-brand">Starter</a>
            <nav aria-label="<?= h(t('Main')) ?>">
                <a href="<?= h(\URL::to(\Concrete\Package\StarterTheme\Controller\Catalog::PATH)) ?>" class="text-ckee-sm underline">Catalog</a>
            </nav>
        </div>
    </header>
