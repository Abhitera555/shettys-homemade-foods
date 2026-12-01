import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { dbConfigured } from '@/lib/env';
import { LoginForm } from '@/components/admin/AuthForms';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in' };
export default async function Login() {
  if (!dbConfigured()) return <div className="adm adm-auth"><div className="box"><h1>Not connected yet</h1><p className="muted">Add DATABASE_URL and SESSION_SECRET in Vercel first.</p></div></div>;
  if (await getAdmin()) redirect('/admin');
  const { count } = await db().from('admin_users').select('user_id', { count: 'exact', head: true });
  if (!count) redirect('/admin/setup');
  return (
    <div className="adm adm-auth"><div className="box">
      <img src="/img/logo.webp" alt="" width={72} height={72} />
      <h1>Admin sign in</h1>
      <p className="muted">Manage products, orders and the website.</p>
      <LoginForm />
      <a className="muted" href="/">← Back to the shop</a>
    </div></div>
  );
}
