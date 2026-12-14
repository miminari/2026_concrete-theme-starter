#!/usr/bin/env node
/**
 * Install the package's Composer dependencies, install the theme package in the local
 * Concrete container (if needed) and activate its theme.
 * Safe to run any number of times (see docs/adr/0007).
 *
 * The handle is read from package.json (`config.handle`) instead of
 * `$npm_package_config_handle`, which Yarn Berry does not set (see docs/adr/0006).
 *
 *   npm run cms:install
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const INSTALLED = 0;
const NOT_INSTALLED = 10;

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const handle = pkg.config?.handle;
if (!handle) {
	console.error('[cms:install] config.handle is missing in package.json');
	process.exit(1);
}

/** Run a command in the Concrete container as the web server user. */
function inContainer(args, options = {}) {
	return spawnSync('docker', ['compose', 'exec', '-T', '-u', 'www-data', 'concrete', ...args], {
		stdio: options.input === undefined ? 'inherit' : ['pipe', 'inherit', 'inherit'],
		input: options.input,
	});
}

/** Run a Concrete CLI command; stop on failure. */
function c5(...args) {
	const result = inContainer(['c5', ...args]);
	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

/** Pipe the check script into /tmp in the container and run it with c5:exec. */
function packageInstalled() {
	const php = readFileSync(new URL('./concrete/package-installed.php', import.meta.url), 'utf8');
	const shell = 'f=/tmp/package-installed-$$.php; cat > "$f" && cd /app && c5 c5:exec "$f" "$1"; rc=$?; rm -f "$f"; exit $rc';
	const result = inContainer(['sh', '-c', shell, 'sh', handle], { input: php });
	if (result.status === INSTALLED) {
		return true;
	}
	if (result.status === NOT_INSTALLED) {
		return false;
	}
	console.error(`[cms:install] could not check whether "${handle}" is installed (exit ${result.status})`);
	process.exit(result.status ?? 1);
}

/** Install the package's Composer dependencies with the container's Composer (see docs/adr/0017). */
function composerInstall() {
	if (!existsSync(new URL(`../packages/${handle}/composer.json`, import.meta.url))) {
		return;
	}
	const result = inContainer(['composer', 'install', '--no-interaction', `--working-dir=/app/packages/${handle}`]);
	if (result.status !== 0) {
		console.error(`[cms:install] composer install failed for "${handle}" (exit ${result.status})`);
		process.exit(result.status ?? 1);
	}
}

composerInstall();
if (packageInstalled()) {
	console.log(`[cms:install] "${handle}" is already installed; skipping install.`);
} else {
	c5('c5:package:install', handle);
}
c5('concrete:theme:activate', handle);
