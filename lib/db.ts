import 'server-only';
import { neon } from '@neondatabase/serverless';
import { env } from './env';
import { client, type DB } from './pgq';
import { clearForTable } from './cache';

let c: DB | null = null;

/** Server-only database client (Neon Postgres over HTTP). Never import this from a client component. */
export function db(): DB {
  if (!c) {
    if (!env.databaseUrl) throw new Error('The database is not configured. Add DATABASE_URL in Vercel → Settings → Environment Variables.');
    const sql = neon(env.databaseUrl);
    c = client((text, params) => sql.query(text, params as any[]) as Promise<any[]>, clearForTable);
  }
  return c;
}

/** Throw a readable error when a database call fails. */
export function must<T>(res: { data: T; error: any }, what = 'Database request'): T {
  if (res.error) throw new Error(`${what} failed: ${res.error.message}`);
  return res.data;
}
