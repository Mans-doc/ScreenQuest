import { existsSync, copyFileSync, closeSync, openSync, readFileSync, appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
if (!existsSync('.env')) copyFileSync('.env.example', '.env');
// Pre-create the file for the Windows Prisma schema engine.
if (!existsSync('prisma/dev.db')) closeSync(openSync('prisma/dev.db', 'a'));
// Provision a private local admin password instead of a shared demo credential.
if (!process.env.ADMIN_PASSWORD && !/^ADMIN_PASSWORD\s*=\s*["']?[^\s"']+/m.test(readFileSync('.env','utf8'))) {
  appendFileSync('.env', `\nADMIN_PASSWORD="${randomBytes(24).toString('base64url')}"\n`);
  console.log('Created a private admin password in .env (ADMIN_PASSWORD).');
}
