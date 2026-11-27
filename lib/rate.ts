import 'server-only';
import { headers } from 'next/headers';
import { db } from './db';

export async function clientIp() {
  const h = await headers();
  return (h.get('x-forwarded-for') || h.get('x-real-ip') || 'unknown').split(',')[0].trim();
}

/** Returns true when this key has gone over `max` hits in `windowSec` seconds. */
export async function limited(key: string, max: number, windowSec: number) {
  const since = new Date(Date.now() - windowSec * 1000).toISOString();
  const sb = db();
  const { count } = await sb.from('rate_hits').select('key', { count: 'exact', head: true }).eq('key', key).gte('at', since);
  if ((count || 0) >= max) return true;
  await sb.from('rate_hits').insert({ key });
  if (Math.random() < 0.02) await sb.from('rate_hits').delete().lt('at', new Date(Date.now() - 86400000).toISOString());
  return false;
}
