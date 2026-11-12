import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma config files opt out of automatic .env loading.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { seed: 'tsx prisma/seed.ts' },
});
