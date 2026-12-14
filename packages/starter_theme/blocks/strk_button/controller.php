<?php

namespace Concrete\Package\StarterTheme\Block\StrkButton;

use Concrete\Package\StarterTheme\ComponentBlockController;

defined('C5_EXECUTE') or die('Access Denied.');

/** SPIKE (docs/adr/0025): the button component as a block. */
class Controller extends ComponentBlockController
{
    protected $btTable = 'btStrkButton';

    protected $component = 'button';
}
