// Applies every SQL file in db/migrations, in name order.
// Run it as: node --env-file=<env file> scripts/db-migrate.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(here, '..', 'db', 'migrations');

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set');
  }

  const entries = await fs.readdir(migrationsDir);
  const files = entries.filter(f => f.endsWith('.sql')).sort();

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    for (const file of files) {
      const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
      await client.query('begin');
      try {
        await client.query(sql);
        await client.query('commit');
        console.log(`applied ${file}`);
      } catch (err) {
        await client.query('rollback');
        throw new Error(`${file}: ${err.message}`);
      }
    }
    console.log(`applied ${files.length} migration file(s)`);
  } finally {
    await client.end();
  }
}

main().catch(err => {
  console.error(`migration failed: ${err.message}`);
  process.exitCode = 1;
});
