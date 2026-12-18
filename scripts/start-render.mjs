import { existsSync, mkdirSync, closeSync, openSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync, spawn } from 'node:child_process';

const dbUrl = process.env.DATABASE_URL || 'file:./dev.db';
process.env.DATABASE_URL = dbUrl;

if (dbUrl.startsWith('file:')) {
  const rawPath = dbUrl.slice(5).split('?')[0];
  // Prisma resolves relative file: URLs against prisma/schema.prisma
  const dbPath = rawPath.startsWith('/') ? rawPath : resolve('prisma', rawPath);
  const dir = dirname(dbPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  if (!existsSync(dbPath)) closeSync(openSync(dbPath, 'a'));
}

const push = spawnSync('npx', ['prisma', 'db', 'push', '--skip-generate'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: process.env,
});

if (push.status !== 0) {
  console.error('Failed to push Prisma schema on startup.');
  process.exit(push.status ?? 1);
}

const port = process.env.PORT || '3000';
const child = spawn('npx', ['next', 'start', '--hostname', '0.0.0.0', '--port', port], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: process.env,
});

child.on('exit', (code) => process.exit(code ?? 0));
