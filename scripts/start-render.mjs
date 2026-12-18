import { existsSync, mkdirSync, closeSync, openSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync, spawn } from 'node:child_process';

if (existsSync('.env') && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile('.env');
}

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

const prismaCli = resolve('node_modules/prisma/build/index.js');
const nextCli = resolve('node_modules/next/dist/bin/next');

const push = spawnSync(
  process.execPath,
  [prismaCli, 'db', 'push', '--skip-generate', '--accept-data-loss'],
  { stdio: 'inherit', env: process.env },
);

if (push.status !== 0) {
  console.error('Failed to push Prisma schema on startup.');
  process.exit(push.status ?? 1);
}

const port = process.env.PORT || '3000';
const child = spawn(
  process.execPath,
  [nextCli, 'start', '--hostname', '0.0.0.0', '--port', port],
  { stdio: 'inherit', env: process.env },
);

child.on('exit', (code) => process.exit(code ?? 0));
