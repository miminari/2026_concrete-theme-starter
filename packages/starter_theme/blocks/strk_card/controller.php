<?php

namespace Concrete\Package\StarterTheme\Block\StrkCard;

use Concrete\Package\StarterTheme\ComponentBlockController;

defined('C5_EXECUTE') or die('Access Denied.');

/** SPIKE (docs/adr/0025): the card component as a block. */
class Controller extends ComponentBlockController
{
    protected $btTable = 'btStrkCard';

    protected $component = 'card';
}
