<?php

namespace Concrete\Package\StarterTheme;

use Concrete\Core\Search\Pagination\View\ViewInterface;
use Pagerfanta\PagerfantaInterface;

defined('C5_EXECUTE') or die('Access Denied.');

/**
 * SPIKE (docs/adr/0024): replaces Concrete's default pagination view
 * (the `application` driver of `manager/view/pagination`, Bootstrap 5 markup)
 * with the theme's `components/pagination.html`. PHP only prepares the data.
 * Registered in the package controller's on_start().
 */
class PaginationView implements ViewInterface
{
    public function getName()
    {
        return 'starter_theme';
    }

    /** Options merged into render(): pages shown on each side of the current page. */
    public function getArguments()
    {
        return ['proximity' => 1];
    }

    public function render(PagerfantaInterface $pagerfanta, $routeGenerator, array $options = [])
    {
        $current = (int) $pagerfanta->getCurrentPage();
        $last = (int) $pagerfanta->getNbPages();
        if ($last <= 1) {
            return '';
        }
        $proximity = (int) ($options['proximity'] ?? 1);
        // Concrete's route generator returns HTML-escaped URLs (&amp;); the template escapes them itself.
        $link = fn (int $page) => html_entity_decode((string) $routeGenerator($page), ENT_QUOTES | ENT_HTML5);

        $numbers = array_unique(array_merge(
            [1],
            range(max(1, $current - $proximity), min($last, $current + $proximity)),
            [$last]
        ));
        sort($numbers);

        $pages = [];
        $previousNumber = 0;
        foreach ($numbers as $number) {
            if ($number - $previousNumber > 1) {
                $pages[] = ['number' => 0, 'href' => '', 'current' => false, 'gap' => true];
            }
            $pages[] = ['number' => $number, 'href' => $link($number), 'current' => $number === $current, 'gap' => false];
            $previousNumber = $number;
        }

        $data = ['label' => t('Pagination'), 'pages' => $pages];
        if ($pagerfanta->hasPreviousPage()) {
            $data['previous'] = ['href' => $link((int) $pagerfanta->getPreviousPage()), 'label' => t('Previous')];
        }
        if ($pagerfanta->hasNextPage()) {
            $data['next'] = ['href' => $link((int) $pagerfanta->getNextPage()), 'label' => t('Next')];
        }

        return Components::render('pagination', $data);
    }
}
