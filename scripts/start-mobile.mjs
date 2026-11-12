import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

// Resolve from this script, never the shell's current directory or the Next.js package.
const mobileRoot = fileURLToPath(new URL('../mobile/', import.meta.url));
const cli = join(mobileRoot, 'node_modules', 'expo', 'bin', 'cli');
if (!existsSync(cli)) {
  console.error('Сначала установите мобильные зависимости: npm run mobile:install');
  process.exit(1);
}
const args=process.argv.slice(2);
const child = spawn(process.execPath, [cli, 'start', args.includes('--go')?'--go':'--dev-client', '--lan', ...args.filter(a=>a!=='--go')], {
  cwd: mobileRoot,
  stdio: 'inherit',
  env:{...process.env,SCREENQUEST_PREVIEW:args.includes('--go')?'1':'0'},
});
child.on('error', (error) => { console.error(error.message); process.exitCode = 1; });
child.on('exit', (code) => { process.exitCode = code ?? 1; });
