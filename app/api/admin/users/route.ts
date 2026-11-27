import { adminApi } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { emailOk } from '@/lib/format';
export const dynamic = 'force-dynamic';
const ROLES = ['super_admin', 'product_manager', 'order_manager', 'content_manager'];

export const GET = handle(async () => {
  const a = await adminApi(); if (a instanceof Response) return a;
  const { data } = await db().from('admin_users').select('user_id,email,name,role,created_at').order('created_at');
  return ok({ me: a, users: a.role === 'super_admin' ? data : (data || []).filter((u: any) => u.user_id === a.user_id) });
});
export const POST = handle(async (req) => {
  const a = await adminApi(); if (a instanceof Response) return a;
  if (a.role !== 'super_admin') return fail('Only the owner account can add admins.', 403);
  const b = await body(req);
  const email = String(b.email || '').trim().toLowerCase(), name = String(b.name || '').trim(), role = ROLES.includes(b.role) ? b.role : 'order_manager', password = String(b.password || '');
  const fields: any = {};
  if (!name) fields.name = 'Enter a name.'; if (!emailOk(email)) fields.email = 'Enter a valid email.'; if (password.length < 10) fields.password = 'At least 10 characters.';
  if (Object.keys(fields).length) return fail('Please check the highlighted fields.', 422, { fields });
  const { data, error } = await db().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
  if (error || !data.user) return fail(/already/i.test(error?.message || '') ? 'An account with this email already exists.' : error?.message || 'Couldn’t create the account.');
  await db().from('admin_users').insert({ user_id: data.user.id, email, name, role });
  return ok({ ok: true });
});
export const DELETE = handle(async (req) => {
  const a = await adminApi(); if (a instanceof Response) return a;
  if (a.role !== 'super_admin') return fail('Only the owner account can remove admins.', 403);
  const id = new URL(req.url).searchParams.get('id') || '';
  if (id === a.user_id) return fail('You can’t remove your own account.');
  await db().from('admin_users').delete().eq('user_id', id);
  await db().auth.admin.deleteUser(id);
  return ok({ ok: true });
});
