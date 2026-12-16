import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var __markdownDocsPool: Pool | undefined;
}

/**
 * Returns the one Pool shared by the server process.
 *
 * The pool is cached on globalThis so that a dev reload does not open a new
 * pool for every module load. Only server code may import this file.
 */
export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set for the markdown-docs backend');
  }

  if (!globalThis.__markdownDocsPool) {
    const pool = new Pool({ connectionString, max: 5 });
    pool.on('error', err => {
      // An idle client failed; the pool reconnects on the next query.
      console.error('markdown-docs: idle database client failed', err.message);
    });
    globalThis.__markdownDocsPool = pool;
  }

  return globalThis.__markdownDocsPool;
}
