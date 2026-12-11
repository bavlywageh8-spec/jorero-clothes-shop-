import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

const holder = globalThis as unknown as { _postgresPool?: Pool };

/**
 * One connection string is enough (Supabase, Neon, Render...):
 *   DATABASE_URL  (or SUPABASE_DB_URL, which Supabase Edge Functions provide automatically)
 * The older SQL_HOST / SQL_USER / SQL_PASSWORD / SQL_DB_NAME settings still work.
 */
function connectionStringFromEnv(): string | undefined {
  const raw = (process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || '').trim();
  if (!raw) return undefined;
  try {
    // Hosted databases use their own certificate; the ssl option below replaces sslmode.
    const url = new URL(raw);
    url.searchParams.delete('sslmode');
    return url.toString();
  } catch {
    return raw;
  }
}

export const createPool = () => {
  if (!holder._postgresPool) {
    const connectionString = connectionStringFromEnv();
    const max = Number(process.env.DB_POOL_MAX) || (connectionString ? 3 : 10);
    holder._postgresPool = connectionString
      ? new Pool({
          connectionString,
          ssl: /localhost|127\.0\.0\.1/.test(connectionString) ? undefined : { rejectUnauthorized: false },
          max,
          connectionTimeoutMillis: 15000,
        })
      : new Pool({
          host: process.env.SQL_HOST,
          port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined,
          ssl: process.env.SQL_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
          user: process.env.SQL_USER,
          password: process.env.SQL_PASSWORD,
          database: process.env.SQL_DB_NAME,
          max,
          connectionTimeoutMillis: 15000,
        });

    holder._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return holder._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
