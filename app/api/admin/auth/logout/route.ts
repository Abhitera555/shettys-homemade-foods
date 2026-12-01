import { endSession } from '@/lib/auth';
import { ok, handle } from '@/lib/http';
export const dynamic = 'force-dynamic';
export const POST = handle(async () => { await endSession(); return ok({ ok: true }); });
