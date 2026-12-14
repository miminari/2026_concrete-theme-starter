<?php
defined('C5_EXECUTE') or die('Access Denied.');

use Concrete\Package\StarterTheme\Components;

/*
 * SPIKE: the page parts (<main>, the page title) are HTML in PHP, which goes
 * against keeping markup out of PHP (docs/adr/0014). They stay here, like
 * elements/header.php, elements/footer.php and view.php, until pages are
 * looked at (docs/adr/0019).
 * The two-column layout is components/layout-two-column.html. PHP only
 * prepares its data: the areas' HTML (captured) and translated labels.
 */
$capture = function (string $areaHandle) use ($c): string {
    ob_start();
    (new Area($areaHandle))->display($c);

    return (string) ob_get_clean();
};

$this->inc('elements/header.php');
?>
<main class="mx-auto max-w-strk-content px-6 py-10">
    <h1 class="mb-6 text-ckee-4xl font-bold"><?= h($c->getCollectionName()) ?></h1>
    <?= Components::render('layout-two-column', [
        'main' => $capture('Main'),
        'sidebarHeading' => t('Sidebar'),
        'sidebar' => $capture('Sidebar'),
    ]) ?>
</main>
<?php
$this->inc('elements/footer.php');
