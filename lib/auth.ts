import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHmac, randomBytes, scrypt as _scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { env, dbConfigured } from './env';
import { db } from './db';

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number, opts: any) => Promise<Buffer>;
export type Admin = { user_id: string; email: string; name: string | null; role: string };

const COOKIE = 'shf_admin';
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days
const SC = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/** scrypt hash stored as scrypt$<salt b64>$<hash b64>. */
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const h = await scrypt(pw, salt, 64, SC);
  return `scrypt$${salt.toString('base64')}$${h.toString('base64')}`;
}
export async function checkPassword(pw: string, stored: string | null | undefined) {
  if (!stored) return false;
  const [kind, s, h] = stored.split('$');
  if (kind !== 'scrypt' || !s || !h) return false;
  const want = Buffer.from(h, 'base64');
  const got = await scrypt(pw, Buffer.from(s, 'base64'), want.length, SC);
  return got.length === want.length && timingSafeEqual(got, want);
}

const sign = (data: string) => createHmac('sha256', env.sessionSecret).update(data).digest('base64url');

/** Sets the signed session cookie. `v` is the admin's session_version: bumping it signs out every device. */
export async function startSession(user_id: string, v: number) {
  const payload = Buffer.from(JSON.stringify({ u: user_id, v, e: Math.floor(Date.now() / 1000) + MAX_AGE })).toString('base64url');
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: MAX_AGE });
}
export async function endSession() {
  (await cookies()).set(COOKIE, '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 });
}

async function readSession(): Promise<{ u: string; v: number } | null> {
  if (!env.sessionSecret) return null;
  const raw = (await cookies()).get(COOKIE)?.value || '';
  const [payload, mac] = raw.split('.');
  if (!payload || !mac) return null;
  const want = Buffer.from(sign(payload)), got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!s.u || !(s.e > Date.now() / 1000)) return null;
    return { u: String(s.u), v: Number(s.v) };
  } catch { return null; }
}

/** The signed-in admin, or null. */
export async function getAdmin(): Promise<Admin | null> {
  if (!dbConfigured()) return null;
  const s = await readSession();
  if (!s) return null;
  const { data: row } = await db().from('admin_users').select('user_id,email,name,role,session_version').eq('user_id', s.u).maybeSingle();
  if (!row || Number(row.session_version) !== s.v) return null;
  const { session_version: _v, ...a } = row;
  return a as Admin;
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
