import { adminApi } from '@/lib/auth';
import { clearAll } from '@/lib/cache';
import { ok, handle } from '@/lib/http';
export const dynamic = 'force-dynamic';
/** Clears the whole public read cache. Normal admin saves already clear their own module. */
export const POST = handle(async () => {
  const a = await adminApi(); if (a instanceof Response) return a;
  clearAll();
  return ok({ ok: true });
});
