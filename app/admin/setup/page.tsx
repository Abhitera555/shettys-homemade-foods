import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { dbConfigured } from '@/lib/env';
import { SetupForm } from '@/components/admin/AuthForms';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin setup' };
export default async function Setup() {
  if (!dbConfigured()) redirect('/admin/login');
  const { count } = await db().from('admin_users').select('user_id', { count: 'exact', head: true });
  const reset = !!count;
  return (
    <div className="adm adm-auth"><div className="box">
      <img src="/img/logo.webp" alt="" width={72} height={72} />
      <h1>{reset ? 'Reset your password' : 'Create the owner account'}</h1>
      <p className="muted">{reset ? 'Enter the setup code, your admin email and a new password. Other admins can also be reset by the owner in My account.' : 'Creates the first admin. You need the setup code from your developer.'}</p>
      <SetupForm reset={reset} />
    </div></div>
  );
}
