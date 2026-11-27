import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerClient } from '@supabase/ssr';
import { env, dbConfigured } from './env';
import { db } from './db';

export type Admin = { user_id: string; email: string; name: string | null; role: string };

/** Supabase client bound to the request cookies (used only for the admin sign-in session). */
export async function authClient() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* called from a server component: ignore */ }
      },
    },
  });
}

/** The signed-in admin, or null. A signed-in user who is not in admin_users is not an admin. */
export async function getAdmin(): Promise<Admin | null> {
  if (!dbConfigured()) return null;
  const sb = await authClient();
  const { data } = await sb.auth.getUser();
  if (!data?.user) return null;
  const { data: row } = await db().from('admin_users').select('user_id,email,name,role').eq('user_id', data.user.id).maybeSingle();
  return (row as Admin) || null;
}

/** For admin pages: send visitors who aren't signed in to the login page. */
export async function requireAdmin(): Promise<Admin> {
  const a = await getAdmin();
  if (!a) redirect('/admin/login');
  return a;
}

const ROLE_AREAS: Record<string, string[]> = {
  super_admin: ['*'],
  product_manager: ['products', 'categories', 'gallery', 'coupons'],
  order_manager: ['orders', 'customers', 'shipping', 'enquiries'],
  content_manager: ['home', 'gallery', 'banners', 'testimonials', 'pages', 'subscribers', 'enquiries'],
};
export function can(admin: Admin | null, area: string) {
  if (!admin) return false;
  const a = ROLE_AREAS[admin.role] || [];
  return a.includes('*') || a.includes(area);
}

/** For admin API routes: returns the admin or a 401/403 Response. */
export async function adminApi(area?: string): Promise<Admin | Response> {
  const a = await getAdmin();
  if (!a) return Response.json({ error: 'Please sign in again.' }, { status: 401 });
  if (area && !can(a, area)) return Response.json({ error: 'Your admin role can’t change this section.' }, { status: 403 });
  return a;
}
