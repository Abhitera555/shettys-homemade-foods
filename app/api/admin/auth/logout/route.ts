import { authClient } from '@/lib/auth';
import { ok, handle } from '@/lib/http';
export const dynamic = 'force-dynamic';
export const POST = handle(async () => { const sb = await authClient(); await sb.auth.signOut(); return ok({ ok: true }); });
