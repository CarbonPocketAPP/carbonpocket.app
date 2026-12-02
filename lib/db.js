import { attachDatabasePool } from '@vercel/functions';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

// pg currently treats sslmode=require as verify-full and warns about it on
// every cold start. Say verify-full explicitly: same behavior, no warning,
// and it stays strict when pg v9 switches to libpq semantics.
function normalizeSslMode(url) {
  if (!url || /uselibpqcompat=/i.test(url)) return url;
  return url.replace(/([?&]sslmode=)(prefer|require|verify-ca)\b/i, '$1verify-full');
}

const g = globalThis;
const pool = g.__cpPool ?? new Pool({
  connectionString: normalizeSslMode(process.env.DATABASE_URL),
  max: 5,
  idleTimeoutMillis: 10000,
  // Neon suspends idle computes; waking one can take several seconds,
  // so 3s was timing out the first request after a quiet period.
  connectionTimeoutMillis: 10000,
});

attachDatabasePool(pool);
if (process.env.NODE_ENV !== 'production') g.__cpPool = pool;

export const db = drizzle(pool, { schema });

const TRANSIENT_CODES = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EPIPE',
  '57P01', // admin_shutdown (compute restarted)
  '57P03', // cannot_connect_now
  '08000',
  '08003',
  '08006',
]);

export function isTransientDbError(error) {
  if (!error) return false;
  if (TRANSIENT_CODES.has(error.code)) return true;
  const message = String(error.message || '');
  return /timeout|terminated|Connection terminated|ECONNRESET/i.test(message);
}

// Run a read query, retrying once if the connection dropped or timed out.
export async function withDbRetry(run) {
  try {
    return await run();
  } catch (error) {
    if (!isTransientDbError(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 300));
    return run();
  }
}
