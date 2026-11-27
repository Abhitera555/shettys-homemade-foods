import 'server-only';
export const ok = (data: any, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
export const fail = (message: string, status = 400, extra: any = {}) => Response.json({ error: message, ...extra }, { status, headers: { 'Cache-Control': 'no-store' } });
export async function body<T = any>(req: Request): Promise<T> {
  try { return (await req.json()) as T; } catch { return {} as T; }
}
export function handle(fn: (req: Request, ctx: any) => Promise<Response>) {
  return async (req: Request, ctx: any) => {
    try { return await fn(req, ctx); }
    catch (e: any) {
      console.error(e);
      if (e?.status && e?.message) return fail(e.message, e.status, e.extra || {});
      return fail(e?.message?.includes('not configured') ? e.message : 'Something went wrong. Please try again.', 500);
    }
  };
}
