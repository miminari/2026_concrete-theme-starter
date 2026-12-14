<?php
/**
 * Run with `c5 c5:exec <this file> <package_handle>` inside the Concrete container.
 * Used by scripts/cms-install.mjs (see docs/adr/0007).
 *
 * Exit codes:
 *   0  the package is installed
 *   10 the package is not installed
 *   (anything else means the check itself failed)
 *
 * @var array $args
 * @var \Symfony\Component\Console\Output\OutputInterface $output
 */

use Concrete\Core\Package\PackageService;
use Concrete\Core\Support\Facade\Application;

$handle = $args[0] ?? '';
if ($handle === '') {
    $output->writeln('Usage: c5 c5:exec package-installed.php <package_handle>');

    return 2;
}

$package = Application::getFacadeApplication()->make(PackageService::class)->getByHandle($handle);
$installed = $package !== null && $package->isPackageInstalled();
$output->writeln($installed ? "{$handle}: installed" : "{$handle}: not installed");

return $installed ? 0 : 10;
