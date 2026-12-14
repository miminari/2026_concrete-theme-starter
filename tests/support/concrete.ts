/**
 * Helpers for tests that need the local Concrete site (docs/adr/0026).
 * The site runs in the container started by `npm run cms:up`.
 */
import { execFileSync } from 'node:child_process';
import pkg from '../../package.json' with { type: 'json' };

export const handle = pkg.config.handle;
/** The package's PHP namespace segment (starter_theme → StarterTheme). */
export const namespace = handle.replace(/(^|_)(\w)/g, (_: string, _sep: string, c: string) => c.toUpperCase());
export const site = 'http://localhost:8080';
/** The catalog's path (Catalog::PATH; where it is set once is not decided, docs/adr/0019). */
export const catalogPath = '/_kit_catalog';
export const admin = { user: 'admin', password: '12345' };

const compose = (args: string[], input?: string) => {
	try {
		return execFileSync('docker', ['compose', ...args], { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
	} catch (error) {
		const e = error as { stderr?: string; stdout?: string; message: string };
		throw new Error(`docker compose ${args.join(' ')} failed. Is the local site running (npm run cms:up)?\n${e.stderr || e.stdout || e.message}`);
	}
};

/** Runs PHP code in the container, without starting Concrete. */
export function php(code: string): string {
	return compose(['exec', '-T', 'concrete', 'php'], code);
}

/**
 * Runs PHP code inside Concrete (c5:exec) and returns the value the code
 * passes to `result(...)`, decoded from JSON.
 */
export function concrete<T = unknown>(code: string): T {
	const file = `/tmp/kit-test-${process.pid}-${Date.now()}.php`;
	const script = `<?php
function result($value) { echo "\\n__RESULT__" . json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\\n"; }
${code}
return 0;`;
	const output = compose(['exec', '-T', 'concrete', 'sh', '-c', `cat > ${file} && /app/concrete/bin/concrete c5:exec ${file}; status=$?; rm -f ${file}; exit $status`], script);
	const line = output.split('\n').find((l) => l.startsWith('__RESULT__'));
	if (!line) throw new Error(`No result from c5:exec. Output:\n${output}`);
	return JSON.parse(line.slice('__RESULT__'.length)) as T;
}
