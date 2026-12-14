<?php

namespace Concrete\Package\StarterTheme\Theme\StarterTheme;

use Concrete\Core\Page\Theme\Theme;

defined('C5_EXECUTE') or die('Access Denied.');

class PageTheme extends Theme
{
    public function getThemeName()
    {
        return t('Starter');
    }

    public function getThemeDescription()
    {
        return t('Starter theme built with Vite, Tailwind CSS and Lit.');
    }
}
