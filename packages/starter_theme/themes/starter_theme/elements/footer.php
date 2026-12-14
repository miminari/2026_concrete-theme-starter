<?php
defined('C5_EXECUTE') or die('Access Denied.');

/*
 * SPIKE: page parts written as HTML in PHP, which goes against keeping markup
 * out of PHP (docs/adr/0014). Kept until pages are looked at (docs/adr/0019).
 */
?>
    <footer class="mt-16 border-t border-strk-line">
        <div class="mx-auto max-w-strk-content px-6 py-6 text-ckee-sm text-strk-muted">Starter theme</div>
    </footer>
</div>
<?php View::element('footer_required'); ?>
</body>
</html>
